import {
  GEMS, MINES, MINERS, SHOP_ITEMS, BOUNTIES, state, upgradeCost, nextUnlockIndex, getStats,
  activeMiner, buyOrSelectMiner, rollGemDrop, clearCurrentMine, markPuzzleSolved, sellGem, sellAllGems,
  buyUpgrade, buyOrSelectMine, buyShopItem, activeBoostText, stealFromPlayer, applyKnockoutPenalty,
  canClaimDaily, claimDaily, claimBounty, canPrestige, doPrestige, saveState,
  currentFloor, advanceFloor, needsUpkeep, completeUpkeep
} from './economy.js?v=12';
import { Mine3DRenderer } from './render3d.js?v=1';
import { renderIslandView, disposeIsland } from './island3d.js?v=1';
import { PUZZLE_NAMES, openPuzzle } from './puzzles.js?v=1';
import { UPKEEP_TITLES, openUpkeepActivity } from './upkeep.js?v=1';
import { renderCasino, disposeCasino } from './casino.js?v=2';
import { sfx, muted, toggleMute } from './sfx.js?v=1';

const canvas = document.getElementById('game');
const fxCanvas = document.getElementById('fx');
const hudMine = document.getElementById('mine-label');
const hudHp = document.getElementById('hp-label');
const hudGold = document.getElementById('gold-label');
const muteBtn = document.getElementById('mute-btn');
const boostBar = document.getElementById('boost-bar');
const panel = document.getElementById('panel');

muteBtn.textContent = muted ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => { muteBtn.textContent = toggleMute() ? '🔇' : '🔊'; });

// Bigger 21x21 Tunnel & Cavern Mine!
const GRID = 21, CENTER = 10;
const view3d = new Mine3DRenderer(canvas, fxCanvas, GRID);
window.addEventListener('resize', () => view3d.resize());

let map = [], elev = [], player = { x: CENTER, y: CENTER };
let visX = CENTER, visY = CENTER, visElev = 0, shakeAmt = 0;
let hp = getStats().maxHp, keysHeld = 0;
let facing = 'down', stepPhase = 0;
let heldDir = null, lastMove = 0, stunUntil = 0;
let digging = null, boss = null, puzzleOpen = false;
const enemies = [], floats = [];
let enemyId = 1, activeTab = 'island', lastFrame = performance.now();

function addFloat(wx, wz, text, color, life = 55, wy = 1.15) {
  const el = elev[Math.round(wz)]?.[Math.round(wx)] || 0;
  floats.push({ wx, wy: wy + el * 0.72, wz, text, color, life });
}

function countRocks() {
  let n = 0;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (map[y][x] >= 1 && map[y][x] <= 3) n++;
  return n;
}

function canStepElev(x1, y1, x2, y2) {
  if (elev[y1][x1] === elev[y2][x2]) return true;
  const t1 = map[y1][x1], t2 = map[y2][x2];
  return t1 === 6 || t1 === 7 || t2 === 6 || t2 === 7;
}

function generateFloor() {
  map = Array.from({ length: GRID }, () => Array(GRID).fill(5));
  elev = Array.from({ length: GRID }, () => Array(GRID).fill(0));
  keysHeld = 0;

  const carve = (x, y, val = 0) => {
    if (x >= 1 && x < GRID - 1 && y >= 1 && y < GRID - 1) map[y][x] = val;
  };
  const carveRoom = (cx, cy, rx, ry, el = 0) => {
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        if (x >= 1 && x < GRID - 1 && y >= 1 && y < GRID - 1) {
          map[y][x] = 0;
          elev[y][x] = el;
        }
      }
    }
  };
  const carveTunnel = (x1, y1, x2, y2) => {
    let cx = x1, cy = y1;
    while (cx !== x2) { carve(cx, cy, 0); cx += Math.sign(x2 - cx); }
    while (cy !== y2) { carve(cx, cy, 0); cy += Math.sign(y2 - cy); }
    carve(x2, y2, 0);
  };

  carveRoom(CENTER, CENTER, 2, 2, 0);

  const rooms = [
    { x: 4,  y: 4,  rx: 2, ry: 2, el: 1, access: 'ramp' },
    { x: 16, y: 4,  rx: 2, ry: 2, el: 1, access: 'ladder' },
    { x: 4,  y: 16, rx: 2, ry: 2, el: 0, locked: true },
    { x: 16, y: 16, rx: 2, ry: 2, el: 0, locked: true },
    { x: 10, y: 3,  rx: 1, ry: 1, el: 0, deadEnd: true },
    { x: 3,  y: 10, rx: 1, ry: 1, el: 0, deadEnd: true },
    { x: 17, y: 10, rx: 1, ry: 1, el: 0, deadEnd: true },
    { x: 10, y: 17, rx: 1, ry: 1, el: 0, deadEnd: true }
  ];

  carveTunnel(CENTER, CENTER, 10, 3);
  carveTunnel(CENTER, CENTER, 3, 10);
  carveTunnel(CENTER, CENTER, 17, 10);
  carveTunnel(CENTER, CENTER, 10, 17);

  // NW Elevated Terrace via Sloped 3D Ramp (6)
  carveTunnel(4, 10, 4, 7);
  carveRoom(4, 4, 2, 2, 1);
  map[6][4] = 6;
  elev[6][4] = 0;

  // NE Elevated Terrace via Short 3D Ladder (7)
  carveTunnel(16, 10, 16, 7);
  carveRoom(16, 4, 2, 2, 1);
  map[6][16] = 7;
  elev[6][16] = 0;

  // SW & SE Locked Vault Chambers sealed by Locked Doors (8)
  carveTunnel(4, 10, 4, 13);
  carveRoom(4, 16, 2, 2, 0);
  map[14][4] = 8;

  carveTunnel(16, 10, 16, 13);
  carveRoom(16, 16, 2, 2, 0);
  map[14][16] = 8;

  rooms.filter((r) => r.deadEnd).forEach((r) => carveRoom(r.x, r.y, r.rx, r.ry, 0));

  // Place 2 Glowing Golden Mine Keys (9) in reachable dead-ends / elevated terraces
  const keySpots = [[3, 10], [17, 10], [10, 3], [4, 3], [16, 3]].sort(() => Math.random() - 0.5);
  map[keySpots[0][1]][keySpots[0][0]] = 9;
  map[keySpots[1][1]][keySpots[1][0]] = 9;

  // Scatter Mineable Ore Clusters inside chambers & dead-ends
  const placeCluster = (cx, cy, count, rich = false) => {
    let placed = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (placed >= count) return;
        const rx = cx + dx, ry = cy + dy;
        if (map[ry]?.[rx] === 0 && Math.hypot(rx - CENTER, ry - CENTER) >= 3 && Math.random() < 0.65) {
          const r = Math.random();
          map[ry][rx] = rich ? (r < 0.35 ? 3 : 2) : (r < 0.14 ? 3 : r < 0.45 ? 2 : 1);
          placed++;
        }
      }
    }
  };
  placeCluster(4, 4, 6, false);
  placeCluster(16, 4, 6, false);
  placeCluster(4, 16, 6, true);
  placeCluster(16, 16, 6, true);
  placeCluster(10, 17, 3, false);
  placeCluster(10, 3, 2, false);

  const cur = state.currentMine;
  if (cur < MINES.length - 1 && !state.solvedPuzzles.includes(cur)) {
    map[17][17] = 4;
  }

  player = { x: CENTER, y: CENTER };
  visX = CENTER; visY = CENTER; visElev = 0;
  hp = getStats().maxHp;
  digging = null; boss = null; stunUntil = 0; puzzleOpen = false;
  enemies.length = 0;
  view3d.clearBoss();
  view3d.syncMap(map, elev, MINES[state.currentMine]);
}

function launchUpkeep(targetMineIdx) {
  puzzleOpen = true;
  heldDir = null;
  resetJoy();
  panel.style.display = 'flex';
  openUpkeepActivity(
    targetMineIdx,
    panel,
    () => {
      const reward = completeUpkeep(targetMineIdx);
      puzzleOpen = false;
      generateFloor();
      switchTab('mine');
      addFloat(CENTER, CENTER, `${MINES[targetMineIdx].name} OPEN! +${reward}g`, '#00ff9d', 90, 1.5);
    },
    () => {
      puzzleOpen = false;
      switchTab('mines');
    }
  );
}

function handleFloorCleared(now) {
  const cur = state.currentMine;
  const fl = currentFloor(cur);
  const maxF = MINES[cur].floors;
  if (fl < maxF) {
    const res = advanceFloor(cur);
    sfx.shrine();
    shakeAmt = 8;
    generateFloor();
    addFloat(CENTER, CENTER, `FLOOR ${res.floor}/${res.maxFloors}! +${res.bonusGold}g`, '#38bdf8', 85, 1.5);
  } else {
    spawnBoss(now);
  }
}

function triggerShrinePuzzle(sx, sy, now) {
  puzzleOpen = true;
  heldDir = null;
  resetJoy();
  panel.style.display = 'flex';
  const cur = state.currentMine;

  openPuzzle(
    cur % PUZZLE_NAMES.length,
    panel,
    () => {
      map[sy][sx] = 0;
      view3d.removeTile(sx, sy);
      puzzleOpen = false;
      panel.style.display = 'none';
      const res = markPuzzleSolved(cur);
      sfx.shrine();
      shakeAmt = 8;
      view3d.spawnParticles(sx, sy, '#c084fc', 20, elev[sy][sx]);
      view3d.spawnParticles(sx, sy, '#fbbf24', 16, elev[sy][sx]);
      if (res.unlockedIdx != null) {
        launchUpkeep(res.unlockedIdx);
        return;
      }
      addFloat(sx, sy, `SHRINE SOLVED! Clear Floor ${MINES[cur].floors} Boss!`, '#c084fc', 85);
      if (!boss && countRocks() === 0) handleFloorCleared(now);
    },
    () => {
      puzzleOpen = false;
      panel.style.display = 'none';
    }
  );
}

function spawnEnemy(x, y, now) {
  const idx = state.currentMine;
  const roll = Math.random();
  let kind = 'goblin', maxHp = 35 + idx * 35, dmg = 9 + idx * 6, moveMs = 700, atkMs = 1150, preferGold = false;
  if (idx >= 2 && roll < 0.35) {
    kind = 'bandit'; maxHp = 50 + idx * 45; dmg = 12 + idx * 8; moveMs = 620; atkMs = 1100; preferGold = true;
  } else if (idx >= 1 && roll < 0.65) {
    kind = 'golem'; maxHp = 70 + idx * 60; dmg = 15 + idx * 9; moveMs = 980; atkMs = 1450;
  }
  enemies.push({ id: enemyId++, kind, x, y, hp: maxHp, maxHp, dmg, moveMs, atkMs, preferGold, nextMove: now + 500, nextAtk: now + 800, hitFlash: 0 });
  const label = kind === 'goblin' ? 'Cave Goblin' : kind === 'golem' ? 'Rock Golem' : 'Shadow Bandit';
  addFloat(x, y, `AMBUSH! ${label}!`, '#ef4444', 55);
}

function spawnBoss(now) {
  const mine = MINES[state.currentMine];
  if (player.x === CENTER && player.y === CENTER) { player.y = Math.min(GRID - 2, CENTER + 2); visY = player.y; }
  boss = {
    x: CENTER, y: CENTER, hp: mine.bossHp, maxHp: mine.bossHp,
    nextAttack: now + 2600, charging: false, chargeStart: 0, chargeMs: 1200,
    blastRadius: 2.35, hitFlash: 0, shieldStage: 0
  };
  sfx.bossSlam();
  shakeAmt = 10;
  view3d.spawnParticles(CENTER, CENTER, mine.vein, 24, 0);
  addFloat(CENTER, CENTER, 'FINAL FLOOR BOSS AWAKENED!', '#ef4444', 75, 1.5);
}

function dropShieldRocks(count) {
  const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
  let placed = 0;
  for (const [dx, dy] of dirs.sort(() => Math.random() - 0.5)) {
    const rx = boss.x + dx, ry = boss.y + dy;
    if (rx >= 1 && rx < GRID - 1 && ry >= 1 && ry < GRID - 1 && !(rx === player.x && ry === player.y) && map[ry][rx] === 0) {
      map[ry][rx] = 1;
      view3d.addTileMesh(rx, ry, 1, elev[ry][rx]);
      view3d.spawnParticles(rx, ry, '#94a3b8', 6, elev[ry][rx]);
      if (++placed >= count) break;
    }
  }
}

function damagePlayer(amount, label) {
  hp = Math.max(0, hp - amount);
  sfx.hurt();
  shakeAmt = 7;
  addFloat(player.x, player.y, label, '#ef4444', 60);
  if (hp <= 0) {
    const lost = applyKnockoutPenalty();
    generateFloor();
    addFloat(player.x, player.y, lost ? 'KNOCKED OUT! Lost 15% bag gems' : 'VIP REVIVE! 0% gems lost!', lost ? '#ef4444' : '#00ff88', 90);
  }
}

generateFloor();

function updateHud() {
  const maxHp = getStats().maxHp;
  const cur = state.currentMine;
  const fl = currentFloor(cur), maxF = MINES[cur].floors;
  hudMine.textContent = activeTab === 'island' ? '🌸 Anime Island' : `${MINES[cur].name} · F${fl}/${maxF}`;
  hudHp.textContent = `HP ${Math.ceil(hp)}/${maxHp}`;
  hudGold.textContent = `${state.gold.toLocaleString()}g`;

  let status;
  if (activeTab === 'island') {
    status = 'Build your 3D Anime Colony Island with Gold from the Mines & Casino!';
  } else if (boss) {
    status = `⚠️ BOSS HP: ${Math.ceil((boss.hp / boss.maxHp) * 100)}% (Return to Center & dodge red ring!)`;
  } else {
    const shrineHint = cur < MINES.length - 1
      ? (state.solvedPuzzles.includes(cur) ? 'Shrine ✓' : '🔮 Shrine')
      : 'Peak';
    const keyTag = `🔑${keysHeld}`;
    const floorTag = fl < maxF ? `F${fl}/${maxF}` : `FINAL F${fl}/${maxF}`;
    status = enemies.length > 0
      ? `⚔️${enemies.length} · ${floorTag} · Ore: ${countRocks()} · ${keyTag} · ${shrineHint}`
      : `${floorTag} · Ore left: ${countRocks()} · ${keyTag} · ${shrineHint}`;
  }
  boostBar.textContent = activeBoostText(status);
}

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');

function moveJoy(clientX, clientY) {
  if (puzzleOpen) return;
  const rect = joyBase.getBoundingClientRect();
  let dx = clientX - (rect.left + rect.width / 2), dy = clientY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy), maxR = 36;
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  if (dist < 10) { heldDir = null; }
  else {
    heldDir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    facing = heldDir;
  }
}
function resetJoy() { heldDir = null; joyKnob.style.transform = 'translate(0px, 0px)'; }

joyBase.addEventListener('touchstart', (e) => { e.preventDefault(); moveJoy(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
joyBase.addEventListener('touchmove',  (e) => { e.preventDefault(); moveJoy(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
joyBase.addEventListener('touchend', resetJoy);
joyBase.addEventListener('touchcancel', resetJoy);

document.getElementById('new-floor').addEventListener('click', generateFloor);

function switchTab(tabId) {
  puzzleOpen = false;
  disposeIsland();
  disposeCasino();
  activeTab = tabId;
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  panel.style.display = activeTab === 'mine' ? 'none' : 'flex';
  if (activeTab !== 'mine') renderPanel();
  updateHud();
}

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function addCard(title, sub, btnText, disabled, onClick) {
  const card = document.createElement('div');
  card.className = 'card';
  const info = document.createElement('div');
  info.innerHTML = `<div><strong>${title}</strong></div><div class="sub">${sub}</div>`;
  const btn = document.createElement('button');
  btn.className = 'act-btn';
  btn.textContent = btnText;
  btn.disabled = disabled;
  btn.addEventListener('click', onClick);
  card.append(info, btn);
  panel.appendChild(card);
}

function addSectionLabel(text) {
  const d = document.createElement('div');
  d.style.cssText = 'font-size:12px;font-weight:800;color:#fbbf24;text-transform:uppercase;letter-spacing:0.6px;margin-top:6px;';
  d.textContent = text;
  panel.appendChild(d);
}

function renderPanel() {
  disposeIsland();
  disposeCasino();
  panel.innerHTML = '';
  updateHud();

  if (activeTab === 'island') {
    renderIslandView(panel, updateHud);
  } else if (activeTab === 'bag') {
    const vipTag = state.perks.vip ? ' (2× VIP!)' : '';
    const totalGold = Object.keys(GEMS).reduce((s, q) => s + Math.floor(state.gems[q] / GEMS[q].rate), 0);
    addCard(`Sell All Gems${vipTag}`, 'Convert all eligible gems into Gold (includes Colony bonuses!)', 'Sell', totalGold === 0, () => {
      if (sellAllGems() > 0) sfx.coin();
      renderPanel();
    });
    Object.entries(GEMS).forEach(([q, info]) => {
      const count = state.gems[q], units = Math.floor(count / info.rate);
      addCard(`${info.name} Gems: ${count.toLocaleString()}`, `${info.rate.toLocaleString()} = 1 Base Gold`, 'Sell', units === 0, () => {
        if (sellGem(q) > 0) sfx.coin();
        renderPanel();
      });
    });
  } else if (activeTab === 'upgrades') {
    if (canClaimDaily()) {
      addCard(`🎁 Daily Bonus (Day ${Math.min(7, state.dailyStreak + 1)})`, 'Free Gold + Speed Boost on Day 3+', 'Claim!', false, () => {
        claimDaily(); sfx.jackpot(); renderPanel();
      });
    }
    addSectionLabel('Equipment Upgrades');
    [
      ['pick', 'Pickaxe', 'Faster mining, stronger combat & +10 Max HP'],
      ['boots', 'Boots', 'Faster movement, dodging & +10 Max HP'],
      ['helmet', 'Helmet', 'Wider 3D headlamp & +10 Max HP']
    ].forEach(([key, name, desc]) => {
      const lvl = state.upgrades[key], cost = upgradeCost(key);
      addCard(`${name} (Lv ${lvl})`, desc, `${cost.toLocaleString()}g`, state.gold < cost, () => {
        if (buyUpgrade(key)) { hp = Math.min(getStats().maxHp, hp + 10); sfx.coin(); }
        renderPanel();
      });
    });

    addSectionLabel('3D Miner Tiers (Starts at 850g)');
    MINERS.forEach((m, idx) => {
      const owned = state.unlockedMiners.includes(idx);
      const equipped = state.currentMiner === idx;
      const statsText = `${m.spd}× Spd · ${m.gems}× Gems · +${m.hp} HP${m.vis ? ` · +${m.vis} Light` : ''}`;
      const label = equipped ? 'Equipped' : owned ? 'Equip' : `${m.cost.toLocaleString()}g`;
      addCard(m.name, statsText, label, equipped || (!owned && state.gold < m.cost), () => {
        const res = buyOrSelectMiner(idx);
        if (res === 'bought' || res === 'selected') {
          hp = getStats().maxHp;
          if (res === 'bought') sfx.jackpot(); else sfx.coin();
        }
        renderPanel();
      });
    });

    addSectionLabel('Bounties');
    BOUNTIES.forEach((b) => {
      const done = state.claimedBounties.includes(b.id);
      const prog = Math.min(b.target, state.stats[b.stat]);
      addCard(`🏆 ${b.title} (${prog}/${b.target})`, `${b.desc} → +${b.reward}g`, done ? 'Claimed' : `Claim +${b.reward}g`, done || prog < b.target, () => {
        if (claimBounty(b.id) > 0) sfx.jackpot();
        renderPanel();
      });
    });
  } else if (activeTab === 'mines') {
    if (canPrestige()) {
      addCard(`✨ Prestige (Current: P${state.prestige})`, 'Reset mines for permanent +25% Gem, Gold & Colony boost', 'Prestige!', false, () => {
        if (confirm('Prestige resets mines & upgrades for a permanent +25% boost (your Colony Island stays!). Continue?')) {
          doPrestige(); sfx.jackpot(); generateFloor(); renderPanel();
        }
      });
    }
    const nextIdx = nextUnlockIndex();
    MINES.forEach((m, idx) => {
      const unlocked = state.unlockedMines.includes(idx);
      const upkeepReq = needsUpkeep(idx);
      const bossOk = state.clearedMines.includes(idx);
      const puzOk = state.solvedPuzzles.includes(idx);
      const isCurrent = state.currentMine === idx && !upkeepReq, isNext = idx === nextIdx;
      const puzName = PUZZLE_NAMES[idx % PUZZLE_NAMES.length];
      const fl = currentFloor(idx);
      const sub = upkeepReq
        ? `🛠️ Upkeep Required: ${UPKEEP_TITLES[idx]}`
        : idx === MINES.length - 1
          ? (bossOk ? `Peak Mine (${m.floors} Floors) Conquered ✓` : unlocked ? `Floor ${fl}/${m.floors} · Defeat Quantum Core Boss!` : isNext ? `Clear previous Boss + Shrine OR buy ${m.cost.toLocaleString()}g` : 'Unlock previous mine first')
          : unlocked
            ? `Floor ${fl}/${m.floors} · Boss: ${bossOk ? '✓' : '✗'} · Shrine (${puzName}): ${puzOk ? '✓' : 'Find 🔮'}`
            : isNext ? `${m.floors} Floors · Beat previous Boss + Shrine OR buy ${m.cost.toLocaleString()}g` : `${m.floors} Floors · Unlock previous mine first`;
      const label = upkeepReq ? '🛠️ Upkeep' : isCurrent ? 'Active' : unlocked ? 'Enter' : isNext ? `Buy (${m.cost.toLocaleString()}g)` : 'Locked';
      addCard(m.name, sub, label, isCurrent || (!unlocked && (!isNext || state.gold < m.cost)), () => {
        const res = buyOrSelectMine(idx);
        if (res === 'needs_upkeep' || res === 'bought_needs_upkeep') {
          sfx.coin();
          launchUpkeep(idx);
          return;
        }
        if (res === 'selected') { sfx.coin(); generateFloor(); switchTab('mine'); return; }
        renderPanel();
      });
    });
  } else if (activeTab === 'casino') {
    renderCasino(panel, updateHud);
  } else if (activeTab === 'shop') {
    SHOP_ITEMS.forEach((item) => {
      const owned = item.once && state.perks[item.type];
      addCard(item.name, item.desc, owned ? 'Owned ✓' : item.price, owned, async () => {
        if (await buyShopItem(item)) sfx.jackpot();
        renderPanel();
      });
    });
    addCard('Reset Progress', 'Start over from 0 Gold, bare Island & Coal Mine', 'Reset', false, () => {
      if (confirm('Erase all progress and start over?')) {
        localStorage.removeItem('gem_miner_save_v1');
        location.reload();
      }
    });
  }
}

switchTab('island');

function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  updateHud();

  if (activeTab !== 'mine') {
    requestAnimationFrame(loop);
    return;
  }

  const stats = getStats();
  const mine = MINES[state.currentMine];
  const stunned = now < stunUntil;
  const livePlay = !puzzleOpen;
  let digPct = 0;

  const targetElev = map[player.y]?.[player.x] === 6 || map[player.y]?.[player.x] === 7 ? 0.5 : (elev[player.y]?.[player.x] || 0);
  visX += (player.x - visX) * Math.min(1, dt * 15);
  visY += (player.y - visY) * Math.min(1, dt * 15);
  visElev += (targetElev - visElev) * Math.min(1, dt * 12);
  if (shakeAmt > 0.2) shakeAmt *= 0.85; else shakeAmt = 0;

  if (livePlay) {
    for (const e of enemies) {
      if (e.hitFlash > 0) e.hitFlash--;
      const dist = Math.abs(e.x - player.x) + Math.abs(e.y - player.y);
      if (dist === 1 && canStepElev(e.x, e.y, player.x, player.y)) {
        if (now >= e.nextAtk) {
          e.nextAtk = now + e.atkMs;
          const stolen = stealFromPlayer(state.currentMine, e.preferGold);
          damagePlayer(e.dmg, stolen ? `-${e.dmg} HP · Stole ${stolen}!` : `-${e.dmg} HP!`);
        }
      } else if (now >= e.nextMove) {
        e.nextMove = now + e.moveMs;
        const dx = Math.sign(player.x - e.x), dy = Math.sign(player.y - e.y);
        const tries = Math.abs(player.x - e.x) >= Math.abs(player.y - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
        for (const [mx, my] of tries) {
          if (mx === 0 && my === 0) continue;
          const nx = e.x + mx, ny = e.y + my;
          const t = map[ny]?.[nx];
          const walkable = t === 0 || t === 6 || t === 7;
          const blocked = !walkable || !canStepElev(e.x, e.y, nx, ny) || (boss && boss.x === nx && boss.y === ny) || enemies.some((o) => o !== e && o.x === nx && o.y === ny);
          if (!blocked) { e.x = nx; e.y = ny; break; }
        }
      }
    }
  }

  if (boss && livePlay) {
    if (boss.hitFlash > 0) boss.hitFlash--;
    if (!boss.charging && now >= boss.nextAttack) {
      boss.charging = true; boss.chargeStart = now;
    } else if (boss.charging && now - boss.chargeStart >= boss.chargeMs) {
      boss.charging = false; boss.nextAttack = now + 3200;
      sfx.bossSlam();
      shakeAmt = 10;
      view3d.spawnParticles(boss.x, boss.y, '#ef4444', 18, 0);
      if (Math.hypot(player.x - boss.x, player.y - boss.y) <= boss.blastRadius) {
        const kx = Math.sign(player.x - boss.x) || 0, ky = Math.sign(player.y - boss.y) || 1;
        const nx = Math.max(1, Math.min(GRID - 2, player.x + kx * 2));
        const ny = Math.max(1, Math.min(GRID - 2, player.y + ky * 2));
        if (map[ny][nx] !== 5 && map[ny][nx] !== 8) {
          player.x = nx; player.y = ny;
          if (map[ny][nx] >= 1 && map[ny][nx] <= 3) { map[ny][nx] = 0; view3d.removeTile(nx, ny); }
        }
        stunUntil = now + 1100;
        boss.hp = Math.min(boss.maxHp, boss.hp + boss.maxHp * 0.12);
        dropShieldRocks(2);
        const bossDmg = 20 + state.currentMine * 12;
        damagePlayer(bossDmg, `-${bossDmg} HP · STUNNED!`);
      }
    }
  }

  if (livePlay && heldDir && !stunned) {
    facing = heldDir;
    const [dx, dy] = DIRS[heldDir];
    const tx = player.x + dx, ty = player.y + dy;
    if (tx >= 0 && tx < GRID && ty >= 0 && ty < GRID) {
      const targetEnemy = enemies.find((e) => e.x === tx && e.y === ty);
      const tile = map[ty][tx];

      if (targetEnemy && canStepElev(player.x, player.y, tx, ty)) {
        digging = null;
        digPct = (now * 0.005) % 1;
        if (Math.random() < 0.15) sfx.hitEnemy();
        targetEnemy.hp -= stats.bossDps * dt;
        targetEnemy.hitFlash = 2;
        if (targetEnemy.hp <= 0) {
          enemies.splice(enemies.indexOf(targetEnemy), 1);
          state.stats.enemiesSlain++; saveState();
          sfx.veinBreak();
          view3d.spawnParticles(tx, ty, '#ef4444', 16, elev[ty][tx]);
          const drop = rollGemDrop(2);
          hp = Math.min(stats.maxHp, hp + 6);
          addFloat(tx, ty, `SLAIN! +${drop.qty} ${GEMS[drop.quality].name}`, '#00ff88', 55);
        }
      } else if (boss && tx === boss.x && ty === boss.y) {
        digging = null;
        digPct = (now * 0.004) % 1;
        if (Math.random() < 0.15) sfx.hitEnemy();
        boss.hp -= stats.bossDps * dt;
        boss.hitFlash = 2;
        if (boss.shieldStage === 0 && boss.hp <= boss.maxHp * 0.66) { boss.shieldStage = 1; dropShieldRocks(3); }
        if (boss.shieldStage === 1 && boss.hp <= boss.maxHp * 0.33) { boss.shieldStage = 2; dropShieldRocks(3); }
        if (boss.hp <= 0) {
          sfx.jackpot();
          shakeAmt = 14;
          view3d.spawnParticles(boss.x, boss.y, '#fbbf24', 28, 0);
          view3d.spawnParticles(boss.x, boss.y, mine.vein, 20, 0);
          const drop = rollGemDrop(3);
          const res = clearCurrentMine();
          hp = stats.maxHp;
          boss = null;
          if (res.unlockedIdx != null) {
            launchUpkeep(res.unlockedIdx);
          } else {
            const msg = res.needsPuzzle ? `BOSS CLEARED! Find & solve 🔮 Shrine!`
              : `QUANTUM CORE CLEARED! +${res.bonusGold}g`;
            addFloat(CENTER, CENTER, msg, '#00ff88', 95, 1.5);
            addFloat(CENTER, CENTER, `+${res.bonusGold}g & +${drop.qty} ${GEMS[drop.quality].name}`, '#fbbf24', 95, 1.1);
          }
        }
      } else if (tile === 5 || !canStepElev(player.x, player.y, tx, ty)) {
        digging = null;
      } else if (tile === 8) {
        digging = null;
        if (keysHeld > 0) {
          keysHeld--;
          map[ty][tx] = 0;
          view3d.removeTile(tx, ty);
          sfx.jackpot();
          shakeAmt = 7;
          view3d.spawnParticles(tx, ty, '#fde047', 22, elev[ty][tx]);
          addFloat(tx, ty, '🔓 VAULT UNLOCKED!', '#fde047', 65);
        } else if (now - lastMove >= 650) {
          lastMove = now;
          sfx.hurt();
          addFloat(tx, ty, '🔒 Need a 🔑 Mine Key!', '#fbbf24', 55);
        }
      } else if (tile === 4) {
        digging = null;
        triggerShrinePuzzle(tx, ty, now);
      } else if (tile === 0 || tile === 6 || tile === 7 || tile === 9) {
        digging = null;
        if (now - lastMove >= stats.moveDelayMs) {
          player.x = tx; player.y = ty; lastMove = now; stepPhase += 1.4;
          if (tile === 9) {
            map[ty][tx] = 0;
            view3d.removeTile(tx, ty);
            keysHeld++;
            sfx.jackpot();
            view3d.spawnParticles(tx, ty, '#fde047', 16, elev[ty][tx]);
            addFloat(tx, ty, `🔑 FOUND MINE KEY! (${keysHeld})`, '#fde047', 65);
          }
        }
      } else {
        if (!digging || digging.x !== tx || digging.y !== ty) {
          const mult = tile === 3 ? 2.5 : 1;
          digging = { x: tx, y: ty, start: now, duration: stats.mineTimeMs * mult };
        } else if (now - digging.start >= digging.duration) {
          map[ty][tx] = 0;
          view3d.removeTile(tx, ty);
          const drop = rollGemDrop(tile);
          if (tile === 3) { sfx.jackpot(); shakeAmt = 9; }
          else if (tile === 2) sfx.veinBreak();
          else sfx.rockBreak();
          view3d.spawnParticles(tx, ty, tile === 3 ? '#fbbf24' : tile === 2 ? mine.vein : '#7a8294', tile === 3 ? 20 : 10, elev[ty][tx]);
          addFloat(tx, ty, `${drop.jackpot ? 'JACKPOT! ' : ''}+${drop.qty} ${GEMS[drop.quality].name}`, drop.jackpot ? '#fbbf24' : GEMS[drop.quality].color, drop.jackpot ? 65 : 45);
          digging = null;
          if (!boss && enemies.length < 4 && Math.random() < 0.16) spawnEnemy(tx, ty, now);
          if (!boss && countRocks() === 0) handleFloorCleared(now);
        }
      }
    }
  } else {
    digging = null;
  }

  if (digging) digPct = Math.min(1, (now - digging.start) / digging.duration);

  view3d.render({
    visX, visY, visElev, facing, stepPhase, digPct, digging, boss, enemies,
    mine, miner: activeMiner(), upgrades: state.upgrades,
    hasDrone: state.perks.drone, stunned, visRadius: stats.visRadius,
    shakeAmt, floats, now
  });

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
