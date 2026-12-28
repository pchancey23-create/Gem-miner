import {
  GEMS, MINES, DIAMOND_RIFT_MINE, MINERS, RESEARCH_TECHS, SHOP_ITEMS, BOUNTIES, state, nextUnlockIndex, getStats,
  getEquipLevels, activeMiner, isMinerUnlocked, selectMiner, rollGemDrop, rollDiamondRiftDrop, clearCurrentMine, markPuzzleSolved,
  sellGem, sellAllGems, buyOrSelectMine, buyShopItem, activeBoostText, stealFromPlayer, applyKnockoutPenalty,
  canClaimDaily, claimDaily, claimBounty, canPrestige, doPrestige, saveState,
  currentFloor, advanceFloor, needsUpkeep, completeUpkeep, diamondCost, hasResearch, buyResearch,
  getColonySummary, recordVaultOpened, canEnterDiamondMine, diamondMineCooldownRemaining, startDiamondMineRun
} from './economy.js?v=15';
import { Mine3DRenderer } from './render3d.js?v=4';
import { renderIslandView, disposeIsland } from './island3d.js?v=5';
import { PUZZLE_NAMES, openPuzzle } from './puzzles.js?v=1';
import { UPKEEP_TITLES, openUpkeepActivity } from './upkeep.js?v=1';
import { renderCasino, disposeCasino } from './casino.js?v=5';
import { sfx, muted, toggleMute } from './sfx.js?v=1';
import { renderTrophyWall, playRescueCutscene, disposeStoryStages } from './story.js?v=2';

const canvas = document.getElementById('game');
const fxCanvas = document.getElementById('fx');
const stage = document.getElementById('stage');
const hudMine = document.getElementById('mine-label');
const hudHp = document.getElementById('hp-label');
const hudGold = document.getElementById('gold-label');
const hudDia = document.getElementById('dia-label');
const muteBtn = document.getElementById('mute-btn');
const boostBar = document.getElementById('boost-bar');
const panel = document.getElementById('panel');

muteBtn.textContent = muted ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => { muteBtn.textContent = toggleMute() ? '🔇' : '🔊'; });

const GRID = 21, CENTER = 10;
const view3d = new Mine3DRenderer(canvas, fxCanvas, GRID);
window.addEventListener('resize', () => view3d.resize());

let map = [], elev = [], player = { x: CENTER, y: CENTER };
let visElev = 0, shakeAmt = 0, playerAngle = 0;
let hp = getStats().maxHp, keysHeld = 0, floorTheme = '';
let inDiamondRift = false, riftDiaTotal = 0;
let stepPhase = 0, stunUntil = 0;
let digging = null, boss = null, puzzleOpen = false;
const enemies = [], floats = [];
let enemyId = 1, activeTab = 'island', lastFrame = performance.now();

const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');
let joyActive = false, joyTouchId = null, joyOriginX = 0, joyOriginY = 0, joyX = 0, joyY = 0;

function showFloatingJoy(cx, cy) {
  const rect = stage.getBoundingClientRect();
  joyOriginX = cx; joyOriginY = cy;
  joyBase.style.left = `${cx - rect.left - 54}px`; joyBase.style.top = `${cy - rect.top - 54}px`;
  joyBase.style.opacity = '1'; joyKnob.style.transform = 'translate(0px, 0px)';
}
function updateFloatingJoy(cx, cy) {
  let dx = cx - joyOriginX, dy = cy - joyOriginY;
  const dist = Math.hypot(dx, dy), maxR = 40;
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  if (dist < 6) { joyX = 0; joyY = 0; } else { joyX = dx / maxR; joyY = dy / maxR; }
}
function resetJoy() { joyActive = false; joyTouchId = null; joyX = 0; joyY = 0; joyBase.style.opacity = '0'; joyKnob.style.transform = 'translate(0px, 0px)'; }

stage.addEventListener('touchstart', (e) => {
  if (activeTab !== 'mine' || puzzleOpen) return;
  if (e.target.closest('#new-floor') || e.target.closest('#panel')) return;
  const t = e.changedTouches[0]; if (!t) return;
  e.preventDefault(); joyActive = true; joyTouchId = t.identifier; showFloatingJoy(t.clientX, t.clientY);
}, { passive: false });
stage.addEventListener('touchmove', (e) => {
  if (!joyActive) return;
  for (const t of e.changedTouches) if (t.identifier === joyTouchId) { e.preventDefault(); updateFloatingJoy(t.clientX, t.clientY); break; }
}, { passive: false });
stage.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === joyTouchId) resetJoy(); });
stage.addEventListener('touchcancel', resetJoy);
stage.addEventListener('mousedown', (e) => { if (activeTab !== 'mine' || puzzleOpen || e.target.closest('#new-floor') || e.target.closest('#panel')) return; joyActive = true; showFloatingJoy(e.clientX, e.clientY); });
window.addEventListener('mousemove', (e) => { if (joyActive && joyTouchId === null) updateFloatingJoy(e.clientX, e.clientY); });
window.addEventListener('mouseup', () => { if (joyActive && joyTouchId === null) resetJoy(); });

function addFloat(wx, wz, text, color, life = 55, wy = 1.15) {
  const el = elev[Math.round(wz)]?.[Math.round(wx)] || 0;
  floats.push({ wx, wy: wy + el * 0.72, wz, text, color, life });
}
function countRocks() { let n = 0; for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (map[y][x] >= 1 && map[y][x] <= 3) n++; return n; }

function sonarArrow() {
  if (!hasResearch('sonar') && !getStats(inDiamondRift).freeSonar) return '';
  let best = null, bestD = 999;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    const t = map[y][x];
    if (t === 9 || (t >= 1 && t <= 3)) { const d = Math.hypot(x - player.x, y - player.y); if (d < bestD) { bestD = d; best = { x, y, t }; } }
  }
  if (!best) return '';
  const dx = best.x - player.x, dy = best.y - player.y;
  return ` · 📡${best.t === 9 ? '🔑' : '🪨'}${Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '➡️' : '⬅️') : (dy > 0 ? '⬇️' : '⬆️')}`;
}

function isTileWalkable(gx, gy, fromEl) {
  if (gx < 1 || gx >= GRID - 1 || gy < 1 || gy >= GRID - 1) return false;
  const t = map[gy][gx]; if (t !== 0 && t !== 6 && t !== 7 && t !== 9) return false;
  const targetEl = elev[gy][gx] || 0;
  if (targetEl !== fromEl && t !== 6 && t !== 7) { const curT = map[Math.round(player.y)]?.[Math.round(player.x)]; if (curT !== 6 && curT !== 7) return false; }
  return true;
}
function canStandAt(wx, wy, radius = 0.28) {
  const curEl = elev[Math.round(player.y)]?.[Math.round(player.x)] || 0;
  for (const [px, py] of [[wx - radius, wy - radius], [wx + radius, wy - radius], [wx - radius, wy + radius], [wx + radius, wy + radius]]) if (!isTileWalkable(Math.round(px), Math.round(py), curEl)) return false;
  return true;
}
function canEnemyStandAt(wx, wy, fromEl, radius = 0.26) {
  for (const [px, py] of [[wx - radius, wy - radius], [wx + radius, wy - radius], [wx - radius, wy + radius], [wx + radius, wy + radius]]) {
    const gx = Math.round(px), gy = Math.round(py);
    if (gx < 1 || gx >= GRID - 1 || gy < 1 || gy >= GRID - 1) return false;
    const t = map[gy][gx]; if (t !== 0 && t !== 6 && t !== 7) return false;
    if ((elev[gy][gx] || 0) !== fromEl && t !== 6 && t !== 7) return false;
  }
  return true;
}

function generateFloor(diamondRift = false) {
  inDiamondRift = diamondRift; riftDiaTotal = 0;
  map = Array.from({ length: GRID }, () => Array(GRID).fill(5));
  elev = Array.from({ length: GRID }, () => Array(GRID).fill(0));
  const stats = getStats(inDiamondRift);
  keysHeld = (hasResearch('skeleton') ? 1 : 0) + (stats.extraKeys || 0);

  const carve = (x, y, val = 0, el = null) => { if (x >= 1 && x < GRID - 1 && y >= 1 && y < GRID - 1) { map[y][x] = val; if (el !== null) elev[y][x] = el; } };
  const carveRoom = (cx, cy, rx, ry, el = 0) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (x >= 1 && x < GRID - 1 && y >= 1 && y < GRID - 1) { map[y][x] = 0; elev[y][x] = el; } };
  const carveTunnel = (x1, y1, x2, y2, el = 0) => { let cx = x1, cy = y1; while (cx !== x2) { carve(cx, cy, 0, el); cx += Math.sign(x2 - cx); } while (cy !== y2) { carve(cx, cy, 0, el); cy += Math.sign(y2 - cy); } carve(x2, y2, 0, el); };

  const cur = state.currentMine, fl = currentFloor(cur);
  const layoutId = inDiamondRift ? 2 : (cur * 5 + fl * 3 + Math.floor(Math.random() * 6)) % 6;
  const themes = ['Crossroads Terraces', 'Serpent Caverns', 'Twin-Ring Spiral', 'Fractured Canyon', 'Honeycomb Chambers', 'Deep Labyrinth'];
  floorTheme = inDiamondRift ? '💎 Diamond Rift Cavern' : themes[layoutId];

  carveRoom(CENTER, CENTER, 2, 2, 0);
  let keyCandidates = [], clusterSpots = [], shrineSpot = [17, 17];

  if (inDiamondRift) {
    carveTunnel(CENTER, CENTER, 4, 10); carveTunnel(CENTER, CENTER, 16, 10); carveTunnel(CENTER, CENTER, 10, 4); carveTunnel(CENTER, CENTER, 10, 16);
    carveRoom(4, 10, 2, 2, 0); carveRoom(16, 10, 2, 2, 0); carveRoom(10, 4, 2, 2, 0); carveRoom(10, 16, 2, 2, 0);
    clusterSpots = [[4,10,4,false],[16,10,4,false],[10,4,4,true],[10,16,4,true]];
  } else if (layoutId === 0) {
    carveTunnel(CENTER, CENTER, 10, 3); carveTunnel(CENTER, CENTER, 3, 10); carveTunnel(CENTER, CENTER, 17, 10); carveTunnel(CENTER, CENTER, 10, 17);
    carveTunnel(4, 10, 4, 7); carveRoom(4, 4, 2, 2, 1); map[6][4] = 6; elev[6][4] = 0;
    carveTunnel(16, 10, 16, 7); carveRoom(16, 4, 2, 2, 1); map[6][16] = 7; elev[6][16] = 0;
    carveTunnel(4, 10, 4, 13); carveRoom(4, 16, 2, 2, 0); map[14][4] = 8;
    carveTunnel(16, 10, 16, 13); carveRoom(16, 16, 2, 2, 0); map[14][16] = 8;
    [[10, 3], [3, 10], [17, 10], [10, 17]].forEach(([x, y]) => carveRoom(x, y, 1, 1, 0));
    keyCandidates = [[3, 10], [17, 10], [10, 3], [4, 3], [16, 3]];
    clusterSpots = [[4,4,6,false],[16,4,6,false],[4,16,6,true],[16,16,6,true],[10,17,3,false],[10,3,3,false]]; shrineSpot = [17, 17];
  } else if (layoutId === 1) {
    carveTunnel(CENTER, CENTER, 3, 10); carveTunnel(3, 10, 3, 3); carveTunnel(3, 3, 17, 3);
    carveTunnel(CENTER, CENTER, 17, 10); carveTunnel(17, 10, 17, 17); carveTunnel(17, 17, 3, 17);
    carveRoom(16, 4, 2, 2, 1); map[3][13] = 6; elev[3][13] = 0;
    carveRoom(4, 16, 2, 2, 0); map[17][7] = 8;
    carveTunnel(10, 3, 10, 6); carveRoom(10, 6, 1, 1, 0); carveTunnel(10, 17, 10, 14); carveRoom(10, 14, 1, 1, 0);
    keyCandidates = [[3, 3], [10, 6], [17, 10], [10, 14]];
    clusterSpots = [[16,4,7,true],[4,16,7,true],[3,4,5,false],[17,16,5,false],[10,6,3,false],[10,14,3,false]]; shrineSpot = [3, 17];
  } else if (layoutId === 2) {
    for (let x = 3; x <= 17; x++) { carve(x, 3, 0); carve(x, 17, 0); }
    for (let y = 3; y <= 17; y++) { carve(3, y, 0); carve(17, y, 0); }
    carveTunnel(CENTER, CENTER, 10, 3); carveTunnel(CENTER, CENTER, 10, 17);
    carveRoom(4, 10, 1, 2, 1); map[7][3] = 7; elev[7][3] = 0; carveRoom(16, 10, 1, 2, 1); map[13][17] = 7; elev[13][17] = 0;
    carveRoom(4, 4, 1, 1, 0); map[3][5] = 8; map[5][3] = 5; carveRoom(16, 16, 1, 1, 0); map[17][15] = 8; map[15][17] = 5;
    keyCandidates = [[10, 3], [10, 17], [17, 3], [3, 17]];
    clusterSpots = [[4,10,6,false],[16,10,6,false],[4,4,5,true],[16,16,5,true],[17,3,4,false],[3,17,4,false]]; shrineSpot = [17, 3];
  } else if (layoutId === 3) {
    carveRoom(CENTER, 4, 6, 2, 1); carveRoom(CENTER, 16, 6, 2, 0);
    carveTunnel(6, 10, 6, 7); map[7][6] = 6; elev[7][6] = 0; carveTunnel(14, 10, 14, 7); map[7][14] = 7; elev[7][14] = 0;
    carveTunnel(CENTER, CENTER, 6, 10); carveTunnel(CENTER, CENTER, 14, 10); carveTunnel(CENTER, CENTER, CENTER, 14); map[13][CENTER] = 8;
    carveTunnel(6, 10, 2, 10); carveRoom(2, 10, 1, 2, 0); carveTunnel(14, 10, 18, 10); carveRoom(18, 10, 1, 2, 0);
    keyCandidates = [[2, 10], [18, 10], [6, 4], [14, 4]];
    clusterSpots = [[6,4,6,false],[14,4,6,false],[6,16,6,true],[14,16,6,true],[2,10,3,false],[18,10,3,false]]; shrineSpot = [16, 17];
  } else if (layoutId === 4) {
    [[4,4,1],[10,4,0],[16,4,1],[4,10,0],[16,10,0],[4,16,0],[10,16,0],[16,16,0]].forEach(([rx, ry, el]) => carveRoom(rx, ry, 2, 2, el));
    carveTunnel(CENTER, CENTER, 10, 4); carveTunnel(CENTER, CENTER, 10, 16); carveTunnel(CENTER, CENTER, 4, 10); carveTunnel(CENTER, CENTER, 16, 10);
    carveTunnel(4, 10, 4, 7); map[7][4] = 6; elev[7][4] = 0; carveTunnel(16, 10, 16, 7); map[7][16] = 7; elev[7][16] = 0;
    carveTunnel(4, 10, 4, 14); map[13][4] = 8; carveTunnel(16, 10, 16, 14); map[13][16] = 8;
    keyCandidates = [[10, 4], [10, 16], [4, 10], [16, 10]];
    clusterSpots = [[4,4,5,false],[16,4,5,false],[4,16,6,true],[16,16,6,true],[10,4,4,false],[10,16,4,false]]; shrineSpot = [10, 17];
  } else {
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
    for (let b = 0; b < 10; b++) {
      let cx = CENTER, cy = CENTER;
      for (let step = 0; step < 9; step++) { const [dx, dy] = dirs[Math.floor(Math.random() * 4)]; for (let k = 0; k < 2; k++) { cx = Math.max(2, Math.min(GRID - 3, cx + dx)); cy = Math.max(2, Math.min(GRID - 3, cy + dy)); carve(cx, cy, 0, 0); } }
      carveRoom(cx, cy, 1, 1, 0); clusterSpots.push([cx, cy, 4, b % 3 === 0]); if (b < 4) keyCandidates.push([cx, cy]);
    }
    carveTunnel(CENTER, CENTER, CENTER, 5); carveRoom(CENTER, 3, 2, 1, 1); map[5][CENTER] = 6; elev[5][CENTER] = 0;
    carveTunnel(CENTER, CENTER, CENTER, 15); carveRoom(CENTER, 17, 2, 1, 0); map[15][CENTER] = 8;
    clusterSpots.push([CENTER, 3, 5, false], [CENTER, 17, 6, true]); shrineSpot = [CENTER, 17];
  }

  if (!inDiamondRift) {
    keyCandidates = keyCandidates.filter(([x, y]) => map[y]?.[x] === 0 && Math.hypot(x - CENTER, y - CENTER) >= 3);
    keyCandidates.sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(2, keyCandidates.length); i++) map[keyCandidates[i][1]][keyCandidates[i][0]] = 9;
  }

  const mothMult = stats.motherlodeMult || 1;
  clusterSpots.forEach(([cx, cy, cnt, rich]) => {
    let placed = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (placed >= cnt) return;
      const rx = cx + dx, ry = cy + dy;
      if (map[ry]?.[rx] === 0 && Math.hypot(rx - CENTER, ry - CENTER) >= 3 && Math.random() < 0.72) {
        const r = Math.random(); map[ry][rx] = r < (rich ? 0.35 : 0.14) * mothMult ? 3 : r < (rich ? 0.85 : 0.48) ? 2 : 1; placed++;
      }
    }
  });

  if (!inDiamondRift && cur < MINES.length - 1 && !state.solvedPuzzles.includes(cur)) carve(shrineSpot[0], shrineSpot[1], 4, elev[shrineSpot[1]][shrineSpot[0]]);
  player = { x: CENTER, y: CENTER }; visElev = 0; hp = getStats(inDiamondRift).maxHp;
  digging = null; boss = null; stunUntil = 0; puzzleOpen = false; enemies.length = 0;
  view3d.clearBoss(); view3d.syncMap(map, elev, inDiamondRift ? DIAMOND_RIFT_MINE : MINES[state.currentMine]);
}

function launchUpkeep(targetMineIdx) {
  puzzleOpen = true; resetJoy(); panel.style.display = 'flex';
  openUpkeepActivity(targetMineIdx, panel, () => {
    const res = completeUpkeep(targetMineIdx); puzzleOpen = false; generateFloor(false); switchTab('mine');
    addFloat(CENTER, CENTER, `${MINES[targetMineIdx].name} OPEN! +${res.gold}g +${res.diamonds}💎`, '#00ff9d', 90, 1.5);
  }, () => { puzzleOpen = false; switchTab('mines'); });
}

function handleFloorCleared(now) {
  if (inDiamondRift) {
    sfx.jackpot(); inDiamondRift = false; generateFloor(false); switchTab('mines');
    alert(`💎 Diamond Rift Complete! You extracted ${riftDiaTotal} Diamonds! Next Rift opens in 13 hours.`); return;
  }
  const cur = state.currentMine, fl = currentFloor(cur), maxF = MINES[cur].floors;
  if (fl < maxF) {
    const res = advanceFloor(cur); sfx.shrine(); shakeAmt = 8; generateFloor(false);
    addFloat(CENTER, CENTER, `FLOOR ${res.floor}/${res.maxFloors}: ${floorTheme}! +${res.bonusGold}g`, '#38bdf8', 90, 1.5);
  } else spawnBoss(now);
}

function triggerShrinePuzzle(sx, sy, now) {
  puzzleOpen = true; resetJoy(); panel.style.display = 'flex';
  const cur = state.currentMine;
  openPuzzle(cur % PUZZLE_NAMES.length, panel, () => {
    map[sy][sx] = 0; view3d.removeTile(sx, sy); puzzleOpen = false; panel.style.display = 'none';
    const res = markPuzzleSolved(cur); sfx.shrine(); shakeAmt = 8; view3d.spawnParticles(sx, sy, '#c084fc', 20, elev[sy][sx]);
    if (res.unlockedIdx != null) { launchUpkeep(res.unlockedIdx); return; }
    addFloat(sx, sy, `SHRINE SOLVED! +1💎`, '#c084fc', 85);
    if (!boss && countRocks() === 0) handleFloorCleared(now);
  }, () => { puzzleOpen = false; panel.style.display = 'none'; });
}

function spawnEnemy(x, y, now) {
  const idx = state.currentMine, roll = Math.random();
  let kind = 'goblin', maxHp = 35 + idx * 35, dmg = 9 + idx * 6, spd = 1.05, atkMs = 1150, preferGold = false;
  if (idx >= 2 && roll < 0.35) { kind = 'bandit'; maxHp = 50 + idx * 45; dmg = 12 + idx * 8; spd = 1.25; atkMs = 1100; preferGold = true; }
  else if (idx >= 1 && roll < 0.65) { kind = 'golem'; maxHp = 70 + idx * 60; dmg = 15 + idx * 9; spd = 0.78; atkMs = 1450; }
  enemies.push({ id: enemyId++, kind, x, y, el: elev[Math.round(y)]?.[Math.round(x)] || 0, angle: 0, hp: maxHp, maxHp, dmg, spd, atkMs, preferGold, nextAtk: now + 800, hitFlash: 0 });
  addFloat(x, y, `AMBUSH! ${kind.toUpperCase()}!`, '#ef4444', 55);
}

function spawnBoss(now) {
  const mine = MINES[state.currentMine];
  if (Math.hypot(player.x - CENTER, player.y - CENTER) < 1.5) player.y = Math.min(GRID - 2, CENTER + 2.2);
  boss = { x: CENTER, y: CENTER, hp: mine.bossHp, maxHp: mine.bossHp, nextAttack: now + 2600, charging: false, chargeStart: 0, chargeMs: 1200, blastRadius: 2.35, hitFlash: 0, shieldStage: 0 };
  sfx.bossSlam(); shakeAmt = 10; view3d.spawnParticles(CENTER, CENTER, mine.vein, 24, 0);
  addFloat(CENTER, CENTER, 'FINAL FLOOR BOSS AWAKENED!', '#ef4444', 75, 1.5);
}

function dropShieldRocks(count) {
  let placed = 0;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].sort(() => Math.random() - 0.5)) {
    const rx = boss.x + dx, ry = boss.y + dy;
    if (rx >= 1 && rx < GRID - 1 && ry >= 1 && ry < GRID - 1 && Math.hypot(rx - player.x, ry - player.y) > 1 && map[ry][rx] === 0) {
      map[ry][rx] = 1; view3d.addTileMesh(rx, ry, 1, elev[ry][rx]); if (++placed >= count) break;
    }
  }
}

function damagePlayer(amount, label) {
  const stats = getStats(inDiamondRift), finalDmg = Math.max(1, Math.round(amount * (1 - stats.armorPct)));
  hp = Math.max(0, hp - finalDmg); sfx.hurt(); shakeAmt = 7;
  addFloat(player.x, player.y, label.replace(`-${amount}`, `-${finalDmg}`), '#ef4444', 60);
  if (hp <= 0) { const lost = applyKnockoutPenalty(); generateFloor(false); addFloat(player.x, player.y, lost ? 'KNOCKED OUT! Lost 15% bag gems' : 'VIP REVIVE! 0% gems lost!', lost ? '#ef4444' : '#00ff88', 90); }
}

generateFloor(false);

function updateHud() {
  const maxHp = getStats(inDiamondRift).maxHp, cur = state.currentMine, fl = currentFloor(cur), maxF = MINES[cur].floors;
  hudMine.textContent = activeTab === 'island' ? '🌸 3D Islands' : inDiamondRift ? '💎 Diamond Rift' : `${MINES[cur].name} · F${fl}/${maxF}`;
  hudHp.textContent = `HP ${Math.ceil(hp)}/${maxHp}`;
  hudGold.textContent = `${state.gold.toLocaleString()}g`;
  if (hudDia) hudDia.textContent = `💎${state.diamonds.toLocaleString()}`;

  let status;
  if (activeTab === 'island') status = 'Tap Chloe\'s Pink Villa 💖 to step inside, or switch to Celestial Isle (💎)!';
  else if (boss) status = `⚠️ BOSS HP: ${Math.ceil((boss.hp / boss.maxHp) * 100)}% (Defeat to rescue Friend #${cur + 1}!)`;
  else if (inDiamondRift) status = `💎 Diamond Rift · Rocks Left: ${countRocks()} · Extracted: +${riftDiaTotal}💎` + sonarArrow();
  else {
    const shrineHint = cur < MINES.length - 1 ? (state.solvedPuzzles.includes(cur) ? 'Shrine ✓' : '🔮 Shrine') : 'Finale';
    status = `${floorTheme} · Ore: ${countRocks()} · 🔑${keysHeld} · ${shrineHint}` + sonarArrow();
  }
  boostBar.textContent = activeBoostText(status);
}

document.getElementById('new-floor').addEventListener('click', () => { if (!inDiamondRift) generateFloor(false); });

function switchTab(tabId) {
  puzzleOpen = false; resetJoy(); disposeIsland(); disposeCasino(); disposeStoryStages(); activeTab = tabId;
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  panel.style.display = activeTab === 'mine' ? 'none' : 'flex';
  if (activeTab !== 'mine') renderPanel();
  updateHud();
}

document.querySelectorAll('.tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

function addCard(title, sub, btnText, disabled, onClick, diaBtnCfg = null) {
  const card = document.createElement('div'); card.className = 'card';
  const info = document.createElement('div'); info.innerHTML = `<div><strong>${title}</strong></div><div class="sub">${sub}</div>`;
  const bWrap = document.createElement('div'); bWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex-shrink:0;';
  const btn = document.createElement('button'); btn.className = 'act-btn'; btn.textContent = btnText; btn.disabled = disabled; btn.addEventListener('click', onClick); bWrap.appendChild(btn);
  if (diaBtnCfg) { const db = document.createElement('button'); db.className = 'act-btn'; db.style.cssText = 'background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;padding:5px 8px;font-size:11px;'; db.textContent = `💎 ${diaBtnCfg.cost}`; db.disabled = diaBtnCfg.disabled; db.addEventListener('click', diaBtnCfg.onClick); bWrap.appendChild(db); }
  card.append(info, bWrap); panel.appendChild(card);
}

function addSectionLabel(text) {
  const d = document.createElement('div'); d.style.cssText = 'font-size:12px;font-weight:800;color:#fbbf24;text-transform:uppercase;letter-spacing:0.6px;margin-top:6px;';
  d.textContent = text; panel.appendChild(d);
}
function fmtCooldown(ms) { return `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`; }

function renderPanel() {
  disposeIsland(); disposeCasino(); disposeStoryStages(); panel.innerHTML = ''; updateHud();

  if (activeTab === 'island') {
    renderIslandView(panel, updateHud, () => switchTab('wall'));
  } else if (activeTab === 'wall') {
    renderTrophyWall(panel, updateHud);
  } else if (activeTab === 'bag') {
    const vipTag = state.perks.vip ? ' (2× VIP!)' : '';
    const totalGold = Object.keys(GEMS).reduce((s, q) => s + Math.floor(state.gems[q] / GEMS[q].rate), 0);
    addCard(`Sell All Gems${vipTag}`, 'Convert all eligible gems into Gold (includes Colony, Lab, Mythic & Trophy bonuses!)', 'Sell', totalGold === 0, () => { if (sellAllGems() > 0) sfx.coin(); renderPanel(); });
    Object.entries(GEMS).forEach(([q, info]) => {
      const count = state.gems[q], units = Math.floor(count / info.rate);
      addCard(`${info.name} Gems: ${count.toLocaleString()}`, `${info.rate.toLocaleString()} = 1 Base Gold`, 'Sell', units === 0, () => { if (sellGem(q) > 0) sfx.coin(); renderPanel(); });
    });
  } else if (activeTab === 'lab') {
    if (canClaimDaily()) addCard(`🎁 Daily Bonus (Day ${Math.min(7, state.dailyStreak + 1)})`, 'Free Gold + 💎 Diamonds + Speed Boost on Day 3+', 'Claim!', false, () => { claimDaily(); sfx.jackpot(); renderPanel(); });
    const col = getColonySummary(), eq = getEquipLevels();
    addSectionLabel(`🔬 Colony Research Lab (Lv ${col.labLevel}/5)`);
    if (col.labLevel === 0) addCard('Build the Colony Research Lab', 'Build the Lab on Sakura Island (4,000g or 40💎) to unlock 10 techs!', 'Go Island', false, () => switchTab('island'));
    RESEARCH_TECHS.forEach((tech) => {
      const done = hasResearch(tech.id), locked = col.labLevel < tech.labLv, dCost = diamondCost(tech.cost);
      addCard(tech.name, `${tech.desc} ${locked ? `· Requires Lab Lv ${tech.labLv}` : ''}`, done ? 'Done ✓' : locked ? `Lab Lv${tech.labLv}` : `${tech.cost.toLocaleString()}g`,
        done || locked || state.gold < tech.cost, () => { if (buyResearch(tech.id, false) === 'ok') { hp = getStats().maxHp; sfx.jackpot(); } renderPanel(); },
        (!done && !locked) ? { cost: dCost, disabled: state.diamonds < dCost, onClick: () => { if (buyResearch(tech.id, true) === 'ok') { hp = getStats().maxHp; sfx.jackpot(); } renderPanel(); } } : null);
    });
    addSectionLabel(`⛏️ Colony-Driven Gear (Pick Lv${eq.pick} · Boots Lv${eq.boots} · Light Lv${eq.helmet})`);
    addCard('How Gear Upgrades Work', 'Upgrade Blacksmith Forge (Pickaxe), Lumber Mill (Boots) & Lighthouse (Helmet) on Sakura Island!', 'Island', false, () => switchTab('island'));
    addSectionLabel('🧑🏽‍🚀 Unlocked Miner Skins');
    MINERS.forEach((m, idx) => {
      const owned = isMinerUnlocked(idx), equipped = state.currentMiner === idx, reqTxt = m.req ? `Unlock via ${m.req.id.toUpperCase()} Lv ${m.req.lvl}` : 'Starter Skin';
      addCard(m.name, `${m.spd}× Spd · ${m.gems}× Gems · +${m.hp} HP · ${owned ? 'Unlocked ✓' : reqTxt}`, equipped ? 'Equipped' : owned ? 'Equip' : 'Locked', equipped || !owned, () => { if (selectMiner(idx)) { hp = getStats().maxHp; sfx.coin(); renderPanel(); } });
    });
    addSectionLabel('🏆 Bounties (Gold + Rare 💎)');
    BOUNTIES.forEach((b) => {
      const done = state.claimedBounties.includes(b.id), prog = Math.min(b.target, state.stats[b.stat]);
      addCard(`🏆 ${b.title} (${prog}/${b.target})`, `${b.desc} → +${b.reward}g & +${b.dia}💎`, done ? 'Claimed' : 'Claim!', done || prog < b.target, () => { if (claimBounty(b.id)) sfx.jackpot(); renderPanel(); });
    });
  } else if (activeTab === 'mines') {
    const riftReady = canEnterDiamondMine(), remMs = diamondMineCooldownRemaining();
    addSectionLabel('💎 Special 13-Hour Diamond Rift');
    addCard('💎 Diamond Rift Cavern', riftReady ? 'Mine rare raw 💎 Diamonds directly! Accessible once every 13 hours (small rare yields).' : `⏳ Rift recharging — ready in ${fmtCooldown(remMs)}`,
      riftReady ? 'Enter 💎 Rift' : `⏳ ${fmtCooldown(remMs)}`, !riftReady, () => {
        if (startDiamondMineRun()) { sfx.jackpot(); generateFloor(true); switchTab('mine'); addFloat(CENTER, CENTER, '💎 WELCOME TO THE DIAMOND RIFT!', '#38bdf8', 85, 1.5); }
      });

    if (canPrestige()) addCard(`✨ Prestige (Current: P${state.prestige})`, 'Reset mines for permanent +20% Gem, Gold & Colony boost', 'Prestige!', false, () => { if (confirm('Prestige resets mines for a permanent +20% boost (Islands, Trophy Wall, Lab & Diamonds stay!). Continue?')) { doPrestige(); sfx.jackpot(); generateFloor(false); renderPanel(); } });
    addSectionLabel('⛏️ 13 Mines (Rescue All 13 Missing Friends!)');
    const nextIdx = nextUnlockIndex();
    MINES.forEach((m, idx) => {
      const unlocked = state.unlockedMines.includes(idx), upkeepReq = needsUpkeep(idx), bossOk = state.clearedMines.includes(idx), puzOk = state.solvedPuzzles.includes(idx);
      const isCurrent = !inDiamondRift && state.currentMine === idx && !upkeepReq, isNext = idx === nextIdx, puzName = PUZZLE_NAMES[idx % PUZZLE_NAMES.length], fl = currentFloor(idx);
      const sub = upkeepReq ? `🛠️ Upkeep Required: ${UPKEEP_TITLES[idx % UPKEEP_TITLES.length]}` : unlocked ? `Floor ${fl}/${m.floors} · Boss: ${bossOk ? '✓' : '✗'} · Shrine (${puzName}): ${puzOk ? '✓' : 'Find 🔮'}` : isNext ? `${m.floors} Floors · Beat previous Boss + Shrine OR buy ${m.cost.toLocaleString()}g` : `${m.floors} Floors · Unlock previous mine first`;
      const label = upkeepReq ? '🛠️ Upkeep' : isCurrent ? 'Active' : unlocked ? 'Enter' : isNext ? `Buy ${m.cost.toLocaleString()}g` : 'Locked';
      const dCost = diamondCost(m.cost);
      const onSelect = (useDia) => {
        const res = buyOrSelectMine(idx, useDia);
        if (res === 'needs_upkeep' || res === 'bought_needs_upkeep') { sfx.coin(); launchUpkeep(idx); return; }
        if (res === 'selected') { sfx.coin(); generateFloor(false); switchTab('mine'); return; }
        renderPanel();
      };
      addCard(`${idx + 1}. ${m.name}`, sub, label, isCurrent || (!unlocked && (!isNext || state.gold < m.cost)), () => onSelect(false), (!unlocked && isNext) ? { cost: dCost, disabled: state.diamonds < dCost, onClick: () => onSelect(true) } : null);
    });
  } else if (activeTab === 'casino') {
    renderCasino(panel, updateHud);
  } else if (activeTab === 'shop') {
    addSectionLabel('💎 Diamond Packs & Premium Perks');
    SHOP_ITEMS.forEach((item) => {
      const owned = item.once && state.perks[item.type];
      addCard(item.name, item.desc, owned ? 'Owned ✓' : item.price, owned, async () => { if (await buyShopItem(item)) sfx.jackpot(); renderPanel(); });
    });
    addCard('Reset Progress', 'Start over from 0 Gold, 0 Diamonds & bare Island', 'Reset', false, () => { if (confirm('Erase all progress and start over?')) { localStorage.removeItem('gem_miner_save_v1'); location.reload(); } });
  }
}

switchTab('island');

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  updateHud();
  if (activeTab !== 'mine') { requestAnimationFrame(loop); return; }

  const stats = getStats(inDiamondRift), mine = inDiamondRift ? DIAMOND_RIFT_MINE : MINES[state.currentMine];
  const stunned = now < stunUntil, livePlay = !puzzleOpen;
  let digPct = 0;

  if (livePlay && stats.regenPerSec > 0 && hp < stats.maxHp) hp = Math.min(stats.maxHp, hp + stats.regenPerSec * dt);
  if (shakeAmt > 0.2) shakeAmt *= 0.85; else shakeAmt = 0;

  if (livePlay) {
    for (const e of enemies) {
      if (e.hitFlash > 0) e.hitFlash--;
      const dx = player.x - e.x, dy = player.y - e.y, dist = Math.hypot(dx, dy);
      if (dist > 0.05) e.angle = Math.atan2(dx, dy);
      if (dist <= 0.85) {
        if (now >= e.nextAtk) { e.nextAtk = now + e.atkMs; const stolen = stealFromPlayer(state.currentMine, e.preferGold); damagePlayer(e.dmg, stolen ? `-${e.dmg} HP · Stole ${stolen}!` : `-${e.dmg} HP!`); }
      } else {
        const vx = (dx / dist) * e.spd * dt, vy = (dy / dist) * e.spd * dt;
        if (canEnemyStandAt(e.x + vx, e.y, e.el)) e.x += vx;
        if (canEnemyStandAt(e.x, e.y + vy, e.el)) e.y += vy;
        e.el = elev[Math.round(e.y)]?.[Math.round(e.x)] || 0;
      }
    }
  }

  if (boss && livePlay) {
    if (boss.hitFlash > 0) boss.hitFlash--;
    if (!boss.charging && now >= boss.nextAttack) { boss.charging = true; boss.chargeStart = now; }
    else if (boss.charging && now - boss.chargeStart >= boss.chargeMs) {
      boss.charging = false; boss.nextAttack = now + 3200; sfx.bossSlam(); shakeAmt = 10; view3d.spawnParticles(boss.x, boss.y, '#ef4444', 18, 0);
      if (Math.hypot(player.x - boss.x, player.y - boss.y) <= boss.blastRadius) {
        stunUntil = now + Math.round(1100 * (1 - stats.stunReduce));
        boss.hp = Math.min(boss.maxHp, boss.hp + boss.maxHp * 0.12); dropShieldRocks(2);
        const bossDmg = 20 + state.currentMine * 12; damagePlayer(bossDmg, `-${bossDmg} HP · STUNNED!`);
      }
    }
  }

  const joyMag = Math.hypot(joyX, joyY);
  if (livePlay && joyMag > 0.08 && !stunned) {
    const nx = joyX / joyMag, ny = joyY / joyMag;
    playerAngle = Math.atan2(nx, ny);
    const step = stats.moveSpeed * Math.min(1, joyMag) * dt;
    let moved = false;
    if (canStandAt(player.x + nx * step, player.y)) { player.x += nx * step; moved = true; }
    if (canStandAt(player.x, player.y + ny * step)) { player.y += ny * step; moved = true; }
    if (moved) stepPhase += step * 5.2;

    const gx = Math.round(player.x), gy = Math.round(player.y);
    if (map[gy]?.[gx] === 9) {
      map[gy][gx] = 0; view3d.removeTile(gx, gy); keysHeld++; sfx.jackpot();
      view3d.spawnParticles(gx, gy, '#fde047', 16, elev[gy][gx]); addFloat(gx, gy, `🔑 FOUND MINE KEY! (${keysHeld})`, '#fde047', 65);
    }

    const px = Math.round(player.x + nx * 0.72), py = Math.round(player.y + ny * 0.72);
    const frontTile = map[py]?.[px];
    const nearEnemy = enemies.find((e) => Math.hypot(e.x - (player.x + nx * 0.55), e.y - (player.y + ny * 0.55)) < 0.75);

    if (nearEnemy) {
      digging = null; digPct = (now * 0.005) % 1;
      if (Math.random() < 0.15) sfx.hitEnemy();
      nearEnemy.hp -= stats.bossDps * dt; nearEnemy.hitFlash = 2;
      if (nearEnemy.hp <= 0) {
        enemies.splice(enemies.indexOf(nearEnemy), 1); state.stats.enemiesSlain++; saveState(); sfx.veinBreak();
        view3d.spawnParticles(nearEnemy.x, nearEnemy.y, '#ef4444', 16, nearEnemy.el);
        const drop = rollGemDrop(2); hp = Math.min(stats.maxHp, hp + 6); addFloat(nearEnemy.x, nearEnemy.y, `SLAIN! +${drop.qty} ${GEMS[drop.quality].name}`, '#00ff88', 55);
      }
    } else if (boss && Math.hypot(boss.x - (player.x + nx * 0.6), boss.y - (player.y + ny * 0.6)) < 1.15) {
      digging = null; digPct = (now * 0.004) % 1;
      if (Math.random() < 0.15) sfx.hitEnemy();
      boss.hp -= stats.bossDps * dt; boss.hitFlash = 2;
      if (boss.shieldStage === 0 && boss.hp <= boss.maxHp * 0.66) { boss.shieldStage = 1; dropShieldRocks(3); }
      if (boss.shieldStage === 1 && boss.hp <= boss.maxHp * 0.33) { boss.shieldStage = 2; dropShieldRocks(3); }
      if (boss.hp <= 0) {
        sfx.jackpot(); shakeAmt = 14; view3d.spawnParticles(boss.x, boss.y, '#fbbf24', 28, 0);
        const drop = rollGemDrop(3), res = clearCurrentMine(); hp = stats.maxHp; boss = null;
        const afterRescue = () => {
          if (res.unlockedIdx != null) launchUpkeep(res.unlockedIdx);
          else addFloat(CENTER, CENTER, `BOSS CLEARED! +${res.bonusGold}g +${res.diaBonus}💎 +${drop.qty} ${GEMS[drop.quality].name}`, '#00ff88', 95, 1.5);
        };
        if (res.newlyRescued) { puzzleOpen = true; resetJoy(); playRescueCutscene(res.rescuedMineIdx, () => { puzzleOpen = false; afterRescue(); }); }
        else afterRescue();
      }
    } else if (frontTile === 8) {
      digging = null;
      if (keysHeld > 0) { keysHeld--; map[py][px] = 0; view3d.removeTile(px, py); recordVaultOpened(); sfx.jackpot(); shakeAmt = 7; view3d.spawnParticles(px, py, '#fde047', 22, elev[py][px]); addFloat(px, py, '🔓 VAULT UNLOCKED!', '#fde047', 65); }
    } else if (frontTile === 4) {
      digging = null; triggerShrinePuzzle(px, py, now);
    } else if (frontTile >= 1 && frontTile <= 3) {
      if (!digging || digging.x !== px || digging.y !== py) digging = { x: px, y: py, start: now, duration: stats.mineTimeMs * (frontTile === 3 ? 2.5 : 1) };
      else if (now - digging.start >= digging.duration) {
        map[py][px] = 0; view3d.removeTile(px, py);
        if (inDiamondRift) {
          const dia = rollDiamondRiftDrop(frontTile); riftDiaTotal += dia;
          if (dia > 0) { sfx.jackpot(); view3d.spawnParticles(px, py, '#38bdf8', 22, 0); addFloat(px, py, `💎 +${dia} DIAMOND!`, '#38bdf8', 70); }
          else { sfx.rockBreak(); view3d.spawnParticles(px, py, '#94a3b8', 10, 0); addFloat(px, py, 'Empty Crystal', '#94a3b8', 40); }
        } else {
          const drop = rollGemDrop(frontTile);
          if (frontTile === 3) { sfx.jackpot(); shakeAmt = 9; } else if (frontTile === 2) sfx.veinBreak(); else sfx.rockBreak();
          view3d.spawnParticles(px, py, drop.diaFound ? '#00e5ff' : frontTile === 3 ? '#fbbf24' : mine.vein, frontTile === 3 ? 20 : 10, elev[py][px]);
          addFloat(px, py, `${drop.diaFound ? '💎 +1 DIAMOND! ' : ''}+${drop.qty} ${GEMS[drop.quality].name}`, drop.diaFound ? '#00e5ff' : GEMS[drop.quality].color, 50);
          if (!boss && enemies.length < 4 && Math.random() < 0.16) spawnEnemy(px, py, now);
        }
        digging = null;
        if (!boss && countRocks() === 0) handleFloorCleared(now);
      }
    } else digging = null;
  } else digging = null;

  const curTile = map[Math.round(player.y)]?.[Math.round(player.x)];
  const targetElev = (curTile === 6 || curTile === 7) ? 0.5 : (elev[Math.round(player.y)]?.[Math.round(player.x)] || 0);
  visElev += (targetElev - visElev) * Math.min(1, dt * 12);
  if (digging) digPct = Math.min(1, (now - digging.start) / digging.duration);

  view3d.render({ visX: player.x, visY: player.y, visElev, playerAngle, stepPhase, digPct, digging, boss, enemies, mine, miner: activeMiner(), hasDrone: state.perks.drone, stunned, visRadius: stats.visRadius, shakeAmt, floats, now });
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
