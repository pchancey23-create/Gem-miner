import {
  GEMS, MINES, MINERS, SHOP_ITEMS, BOUNTIES, state, upgradeCost, nextUnlockIndex, getStats,
  activeMiner, buyOrSelectMiner, rollGemDrop, clearCurrentMine, markPuzzleSolved, sellGem, sellAllGems,
  buyUpgrade, buyOrSelectMine, buyShopItem, activeBoostText, stealFromPlayer, applyKnockoutPenalty,
  canClaimDaily, claimDaily, claimBounty, canPrestige, doPrestige, saveState
} from './economy.js?v=11';
import { drawTile, drawCracks, drawMiner, drawLighting, drawBoss, drawStunStars, drawEnemy, drawDrone } from './render.js?v=12';
import { PUZZLE_NAMES, openPuzzle } from './puzzles.js?v=1';
import { renderCasino } from './casino.js?v=1';
import { sfx, muted, toggleMute } from './sfx.js?v=1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudMine = document.getElementById('mine-label');
const hudHp = document.getElementById('hp-label');
const hudGold = document.getElementById('gold-label');
const muteBtn = document.getElementById('mute-btn');
const boostBar = document.getElementById('boost-bar');
const panel = document.getElementById('panel');

muteBtn.textContent = muted ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => { muteBtn.textContent = toggleMute() ? '🔇' : '🔊'; });

const GRID = 11, TILE = 62, CENTER = 5;
let map = [], player = { x: CENTER, y: CENTER };
let visX = CENTER, visY = CENTER, shakeAmt = 0;
let hp = getStats().maxHp;
let facing = 'down', stepPhase = 0;
let heldDir = null, lastMove = 0, stunUntil = 0;
let digging = null, boss = null, puzzleOpen = false;
const enemies = [], floats = [], particles = [], dust = [];
let enemyId = 1, activeTab = 'mine', lastFrame = performance.now();

for (let i = 0; i < 24; i++) {
  dust.push({ x: Math.random() * GRID * TILE, y: Math.random() * GRID * TILE, vx: (Math.random() - 0.5) * 0.25, vy: -0.15 - Math.random() * 0.35, r: 1 + Math.random() * 2 });
}

function countRocks() {
  let n = 0;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (map[y][x] >= 1 && map[y][x] <= 3) n++;
  return n;
}

function generateFloor() {
  map = Array.from({ length: GRID }, () =>
    Array.from({ length: GRID }, () => {
      const r = Math.random();
      return r < 0.04 ? 3 : r < 0.22 ? 2 : 1;
    })
  );
  player = { x: CENTER, y: CENTER };
  visX = CENTER; visY = CENTER;
  hp = getStats().maxHp;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) map[CENTER + dy][CENTER + dx] = 0;

  const cur = state.currentMine;
  if (cur < MINES.length - 1 && !state.solvedPuzzles.includes(cur)) {
    const spots = [];
    for (let y = 1; y < GRID - 1; y++) {
      for (let x = 1; x < GRID - 1; x++) {
        if (Math.hypot(x - CENTER, y - CENTER) >= 3) spots.push([x, y]);
      }
    }
    const [sx, sy] = spots[Math.floor(Math.random() * spots.length)];
    map[sy][sx] = 4;
  }

  digging = null; boss = null; stunUntil = 0; puzzleOpen = false;
  enemies.length = 0; particles.length = 0;
}

function triggerShrinePuzzle(sx, sy, now) {
  puzzleOpen = true;
  heldDir = null;
  resetJoy();
  panel.style.display = 'flex';
  const cur = state.currentMine;

  openPuzzle(
    cur,
    panel,
    () => {
      map[sy][sx] = 0;
      puzzleOpen = false;
      panel.style.display = 'none';
      const res = markPuzzleSolved(cur);
      sfx.shrine();
      shakeAmt = 8;
      spawnParticles(sx, sy, '#c084fc', 24);
      spawnParticles(sx, sy, '#fbbf24', 18);
      const msg = res.unlockedName
        ? `SHRINE SOLVED! ${res.unlockedName} Unlocked!`
        : `SHRINE SOLVED! +30g (Now beat the Boss!)`;
      floats.push({ x: sx * TILE + TILE / 2, y: sy * TILE, text: msg, color: '#c084fc', life: 90 });
      if (!boss && countRocks() === 0) spawnBoss(now);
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
  let kind = 'goblin', maxHp = 35 + idx * 28, dmg = 9 + idx * 6, moveMs = 700, atkMs = 1150, preferGold = false;
  if (idx >= 2 && roll < 0.35) {
    kind = 'bandit'; maxHp = 50 + idx * 36; dmg = 12 + idx * 8; moveMs = 620; atkMs = 1100; preferGold = true;
  } else if (idx >= 1 && roll < 0.65) {
    kind = 'golem'; maxHp = 70 + idx * 48; dmg = 15 + idx * 9; moveMs = 980; atkMs = 1450;
  }
  enemies.push({ id: enemyId++, kind, x, y, hp: maxHp, maxHp, dmg, moveMs, atkMs, preferGold, nextMove: now + 500, nextAtk: now + 800, hitFlash: 0 });
  const label = kind === 'goblin' ? 'Cave Goblin' : kind === 'golem' ? 'Rock Golem' : 'Shadow Bandit';
  floats.push({ x: x * TILE + TILE / 2, y: y * TILE - 6, text: `AMBUSH! ${label}!`, color: '#ef4444', life: 55 });
}

function spawnBoss(now) {
  const mine = MINES[state.currentMine];
  if (player.x === CENTER && player.y === CENTER) { player.y = Math.min(GRID - 1, CENTER + 2); visY = player.y; }
  boss = {
    x: CENTER, y: CENTER, hp: mine.bossHp, maxHp: mine.bossHp,
    nextAttack: now + 2600, charging: false, chargeStart: 0, chargeMs: 1200,
    blastRadius: 2.35, hitFlash: 0, shieldStage: 0
  };
  sfx.bossSlam();
  shakeAmt = 10;
  spawnParticles(CENTER, CENTER, mine.vein, 24);
  floats.push({ x: CENTER * TILE + TILE / 2, y: CENTER * TILE - 10, text: 'BOSS AWAKENED!', color: '#ef4444', life: 70 });
}

function dropShieldRocks(count) {
  const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
  let placed = 0;
  for (const [dx, dy] of dirs.sort(() => Math.random() - 0.5)) {
    const rx = boss.x + dx, ry = boss.y + dy;
    if (rx >= 0 && rx < GRID && ry >= 0 && ry < GRID && !(rx === player.x && ry === player.y) && map[ry][rx] === 0) {
      map[ry][rx] = 1;
      spawnParticles(rx, ry, '#94a3b8', 6);
      if (++placed >= count) break;
    }
  }
}

function damagePlayer(amount, label) {
  hp = Math.max(0, hp - amount);
  sfx.hurt();
  shakeAmt = 7;
  floats.push({ x: player.x * TILE + TILE / 2, y: player.y * TILE, text: label, color: '#ef4444', life: 60 });
  if (hp <= 0) {
    const lost = applyKnockoutPenalty();
    generateFloor();
    floats.push({ x: player.x * TILE + TILE / 2, y: player.y * TILE - 12, text: lost ? 'KNOCKED OUT! Lost 15% bag gems' : 'VIP REVIVE! 0% gems lost!', color: lost ? '#ef4444' : '#00ff88', life: 90 });
  }
}

function spawnParticles(tx, ty, color, count = 10) {
  const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 3;
    particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, color, size: 2.5 + Math.random() * 3.5, life: 22 + Math.random() * 14 });
  }
}

function resize() { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }
window.addEventListener('resize', resize);
resize();
generateFloor();

function updateHud() {
  const maxHp = getStats().maxHp;
  const cur = state.currentMine;
  hudMine.textContent = MINES[cur].name;
  hudHp.textContent = `HP ${Math.ceil(hp)}/${maxHp}`;
  hudGold.textContent = `${state.gold.toLocaleString()}g`;

  let status;
  if (state.stats.rocksMined < 3 && state.gold === 0) {
    status = 'Tip: Drag green thumbstick into rocks to mine!';
  } else if (boss) {
    status = `⚠️ BOSS HP: ${Math.ceil((boss.hp / boss.maxHp) * 100)}% (Dodge red ring!)`;
  } else {
    const shrineHint = cur < MINES.length - 1
      ? (state.solvedPuzzles.includes(cur) ? 'Shrine ✓' : '🔮 Find Shrine')
      : 'Peak Mine';
    status = enemies.length > 0
      ? `⚔️ ${enemies.length} enemy · Rocks: ${countRocks()} · ${shrineHint}`
      : `Rocks: ${countRocks()} · ${shrineHint}`;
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

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    puzzleOpen = false;
    activeTab = btn.dataset.tab;
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    panel.style.display = activeTab === 'mine' ? 'none' : 'flex';
    if (activeTab !== 'mine') renderPanel();
  });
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
  panel.innerHTML = '';
  updateHud();

  if (activeTab === 'bag') {
    const vipTag = state.perks.vip ? ' (2× VIP!)' : '';
    const totalGold = Object.keys(GEMS).reduce((s, q) => s + Math.floor(state.gems[q] / GEMS[q].rate), 0);
    addCard(`Sell All Gems${vipTag}`, 'Convert all eligible gems into Gold', 'Sell', totalGold === 0, () => {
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
      ['helmet', 'Helmet', 'Wider visibility & +10 Max HP']
    ].forEach(([key, name, desc]) => {
      const lvl = state.upgrades[key], cost = upgradeCost(key);
      addCard(`${name} (Lv ${lvl})`, desc, `${cost.toLocaleString()}g`, state.gold < cost, () => {
        if (buyUpgrade(key)) { hp = Math.min(getStats().maxHp, hp + 10); sfx.coin(); }
        renderPanel();
      });
    });

    addSectionLabel('Miner Tiers (Starts at 850g)');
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
      addCard(`✨ Prestige (Current: P${state.prestige})`, 'Reset mines for permanent +25% Gem & Gold boost', 'Prestige!', false, () => {
        if (confirm('Prestige resets mines & upgrades for a permanent +25% boost. Continue?')) {
          doPrestige(); sfx.jackpot(); generateFloor(); renderPanel();
        }
      });
    }
    const nextIdx = nextUnlockIndex();
    MINES.forEach((m, idx) => {
      const unlocked = state.unlockedMines.includes(idx);
      const bossOk = state.clearedMines.includes(idx);
      const puzOk = state.solvedPuzzles.includes(idx);
      const isCurrent = state.currentMine === idx, isNext = idx === nextIdx;
      const sub = idx === MINES.length - 1
        ? (bossOk ? 'Peak Mine Conquered ✓' : unlocked ? 'Defeat the Uranium Boss!' : isNext ? 'Clear Diamond Boss + Shrine OR buy 500g' : 'Unlock previous mine first')
        : unlocked
          ? `Boss: ${bossOk ? '✓' : '✗'} · Shrine (${PUZZLE_NAMES[idx]}): ${puzOk ? '✓' : 'Find 🔮'}`
          : isNext ? 'Beat previous Boss + Shrine OR buy 500g' : 'Unlock previous mine first';
      const label = isCurrent ? 'Active' : unlocked ? 'Enter' : isNext ? `Buy (${m.cost}g)` : 'Locked';
      addCard(m.name, sub, label, isCurrent || (!unlocked && (!isNext || state.gold < m.cost)), () => {
        const res = buyOrSelectMine(idx);
        if (res === 'selected' || res === 'bought') { sfx.coin(); generateFloor(); }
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
    addCard('Reset Progress', 'Start over from 0 Gold & Coal Mine', 'Reset', false, () => {
      if (confirm('Erase all Gem Miner progress and start over?')) {
        localStorage.removeItem('gem_miner_save_v1');
        location.reload();
      }
    });
  }
}

function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  updateHud();
  const stats = getStats();
  const mine = MINES[state.currentMine];
  const stunned = now < stunUntil;
  const livePlay = activeTab === 'mine' && !puzzleOpen;
  let digPct = 0;

  visX += (player.x - visX) * Math.min(1, dt * 16);
  visY += (player.y - visY) * Math.min(1, dt * 16);
  if (shakeAmt > 0.2) shakeAmt *= 0.85; else shakeAmt = 0;

  if (livePlay) {
    for (const e of enemies) {
      if (e.hitFlash > 0) e.hitFlash--;
      const dist = Math.abs(e.x - player.x) + Math.abs(e.y - player.y);
      if (dist === 1) {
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
          const blocked = map[ny]?.[nx] !== 0 || (boss && boss.x === nx && boss.y === ny) || enemies.some((o) => o !== e && o.x === nx && o.y === ny);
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
      spawnParticles(boss.x, boss.y, '#ef4444', 20);
      if (Math.hypot(player.x - boss.x, player.y - boss.y) <= boss.blastRadius) {
        const kx = Math.sign(player.x - boss.x) || 0, ky = Math.sign(player.y - boss.y) || 1;
        player.x = Math.max(0, Math.min(GRID - 1, player.x + kx * 2));
        player.y = Math.max(0, Math.min(GRID - 1, player.y + ky * 2));
        map[player.y][player.x] = 0;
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
      if (targetEnemy) {
        digging = null;
        digPct = (now * 0.005) % 1;
        if (Math.random() < 0.15) sfx.hitEnemy();
        targetEnemy.hp -= stats.bossDps * dt;
        targetEnemy.hitFlash = 2;
        if (targetEnemy.hp <= 0) {
          enemies.splice(enemies.indexOf(targetEnemy), 1);
          state.stats.enemiesSlain++; saveState();
          sfx.veinBreak();
          spawnParticles(tx, ty, '#ef4444', 18);
          const drop = rollGemDrop(2);
          hp = Math.min(stats.maxHp, hp + 6);
          floats.push({ x: tx * TILE + TILE / 2, y: ty * TILE, text: `SLAIN! +${drop.qty} ${GEMS[drop.quality].name}`, color: '#00ff88', life: 55 });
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
          spawnParticles(boss.x, boss.y, '#fbbf24', 35);
          spawnParticles(boss.x, boss.y, mine.vein, 25);
          const drop = rollGemDrop(3);
          const res = clearCurrentMine();
          hp = stats.maxHp;
          const msg = res.unlockedName
            ? `MINE CLEARED! ${res.unlockedName} Unlocked!`
            : res.needsPuzzle
              ? `BOSS CLEARED! Find & solve the 🔮 Shrine!`
              : `URANIUM BOSS CLEARED! +${res.bonusGold}g`;
          floats.push({ x: boss.x * TILE + TILE / 2, y: boss.y * TILE, text: msg, color: '#00ff88', life: 95 });
          floats.push({ x: boss.x * TILE + TILE / 2, y: boss.y * TILE + 18, text: `+${res.bonusGold}g & +${drop.qty} ${GEMS[drop.quality].name}`, color: '#fbbf24', life: 95 });
          boss = null;
        }
      } else if (map[ty][tx] === 4) {
        digging = null;
        triggerShrinePuzzle(tx, ty, now);
      } else if (map[ty][tx] === 0) {
        digging = null;
        if (now - lastMove >= stats.moveDelayMs) {
          player.x = tx; player.y = ty; lastMove = now; stepPhase += 1.4;
        }
      } else {
        if (!digging || digging.x !== tx || digging.y !== ty) {
          const mult = map[ty][tx] === 3 ? 2.5 : 1;
          digging = { x: tx, y: ty, start: now, duration: stats.mineTimeMs * mult };
        } else if (now - digging.start >= digging.duration) {
          const tileType = map[ty][tx];
          map[ty][tx] = 0;
          const drop = rollGemDrop(tileType);
          if (tileType === 3) { sfx.jackpot(); shakeAmt = 9; }
          else if (tileType === 2) sfx.veinBreak();
          else sfx.rockBreak();
          spawnParticles(tx, ty, tileType === 3 ? '#fbbf24' : tileType === 2 ? mine.vein : '#7a8294');
          if (tileType === 3) spawnParticles(tx, ty, mine.vein);
          floats.push({
            x: tx * TILE + TILE / 2, y: ty * TILE,
            text: `${drop.jackpot ? 'JACKPOT! ' : ''}+${drop.qty} ${GEMS[drop.quality].name}`,
            color: drop.jackpot ? '#fbbf24' : GEMS[drop.quality].color, life: drop.jackpot ? 65 : 45
          });
          digging = null;
          if (!boss && enemies.length < 3 && Math.random() < 0.12) spawnEnemy(tx, ty, now);
          if (!boss && countRocks() === 0) spawnBoss(now);
        }
      }
    }
  } else {
    digging = null;
  }

  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
  const sy = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
  const camX = visX * TILE - canvas.width / 2 + TILE / 2 + sx;
  const camY = visY * TILE - canvas.height / 2 + TILE / 2 + sy;
  ctx.save();
  ctx.translate(-camX, -camY);

  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) drawTile(ctx, x, y, map[y][x], mine, TILE, now);

  if (digging) {
    digPct = Math.min(1, (now - digging.start) / digging.duration);
    drawCracks(ctx, digging.x, digging.y, digPct, TILE);
  }
  if (boss) drawBoss(ctx, boss, mine, TILE, now);
  for (const e of enemies) drawEnemy(ctx, e, TILE, now);

  const curMiner = activeMiner();
  const skinUpgrades = state.perks.starter ? { ...state.upgrades, helmet: Math.max(3, state.upgrades.helmet), boots: Math.max(3, state.upgrades.boots) } : state.upgrades;
  drawMiner(ctx, visX * TILE, visY * TILE, facing, stepPhase, digPct, skinUpgrades, TILE, curMiner);
  if (state.perks.drone) drawDrone(ctx, visX * TILE, visY * TILE, TILE, now);
  if (stunned) drawStunStars(ctx, visX * TILE, visY * TILE, TILE, now);

  ctx.fillStyle = mine.vein;
  ctx.globalAlpha = 0.28;
  for (const d of dust) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    d.x += d.vx; d.y += d.vy;
    if (d.y < 0) { d.y = GRID * TILE; d.x = Math.random() * GRID * TILE; }
  }
  ctx.globalAlpha = 1;

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
    p.x += p.vx; p.y += p.vy; p.vy += 0.1;
    if (--p.life <= 0) particles.splice(i, 1);
  }

  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'center';
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    f.y -= 0.7;
    if (--f.life <= 0) floats.splice(i, 1);
  }
  ctx.restore();

  drawLighting(ctx, canvas.width, canvas.height, facing, stats.visRadius, TILE);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
