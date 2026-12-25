import {
  GEMS, MINES, SHOP_ITEMS, state, upgradeCost, nextUnlockIndex, getStats,
  rollGemDrop, clearCurrentMine, sellGem, sellAllGems, buyUpgrade,
  buyOrSelectMine, buyShopItem, activeBoostText
} from './economy.js?v=5';
import { drawTile, drawCracks, drawMiner, drawLighting, drawBoss, drawStunStars } from './render.js?v=5';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudMine = document.getElementById('mine-label');
const hudGold = document.getElementById('gold-label');
const boostBar = document.getElementById('boost-bar');
const panel = document.getElementById('panel');

const GRID = 11, TILE = 62;
const CENTER = 5;
let map = [], player = { x: CENTER, y: CENTER };
let facing = 'down', stepPhase = 0;
let heldDir = null, lastMove = 0, stunUntil = 0;
let digging = null, boss = null;
const floats = [], particles = [];
let activeTab = 'mine', lastFrame = performance.now();

function countRocks() {
  let n = 0;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (map[y][x] > 0) n++;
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
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) map[CENTER + dy][CENTER + dx] = 0;
  }
  digging = null;
  boss = null;
  stunUntil = 0;
  particles.length = 0;
}

function spawnBoss(now) {
  const mine = MINES[state.currentMine];
  if (player.x === CENTER && player.y === CENTER) player.y = Math.min(GRID - 1, CENTER + 2);
  boss = {
    x: CENTER, y: CENTER,
    hp: mine.bossHp, maxHp: mine.bossHp,
    nextAttack: now + 2600, charging: false, chargeStart: 0, chargeMs: 1200,
    blastRadius: 2.35, hitFlash: 0, shieldStage: 0
  };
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
  hudMine.textContent = MINES[state.currentMine].name;
  hudGold.textContent = `${state.gold.toLocaleString()} Gold`;
  const status = boss
    ? `⚠️ BOSS HP: ${Math.ceil((boss.hp / boss.maxHp) * 100)}% (Dodge red ring!)`
    : `Rocks left: ${countRocks()}`;
  boostBar.textContent = activeBoostText(status);
}

// Native touch joystick
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');

function moveJoy(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  let dx = clientX - (rect.left + rect.width / 2);
  let dy = clientY - (rect.top + rect.height / 2);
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

function renderPanel() {
  panel.innerHTML = '';
  updateHud();
  if (activeTab === 'bag') {
    const totalGold = Object.keys(GEMS).reduce((s, q) => s + Math.floor(state.gems[q] / GEMS[q].rate), 0);
    addCard('Sell All Gems', 'Convert all eligible gems into Gold', `Sell (+${totalGold}g)`, totalGold === 0, () => { sellAllGems(); renderPanel(); });
    Object.entries(GEMS).forEach(([q, info]) => {
      const count = state.gems[q], earned = Math.floor(count / info.rate);
      addCard(`${info.name} Gems: ${count.toLocaleString()}`, `${info.rate.toLocaleString()} = 1 Gold`, `Sell (+${earned}g)`, earned === 0, () => { sellGem(q); renderPanel(); });
    });
  } else if (activeTab === 'upgrades') {
    [
      ['pick', 'Pickaxe', 'Faster mining & stronger Boss damage'],
      ['boots', 'Boots', 'Faster movement & Boss dodging'],
      ['helmet', 'Helmet', 'Brighter headlamp & visibility']
    ].forEach(([key, name, desc]) => {
      const lvl = state.upgrades[key], cost = upgradeCost(key);
      addCard(`${name} (Lv ${lvl})`, desc, `${cost.toLocaleString()}g`, state.gold < cost, () => { buyUpgrade(key); renderPanel(); });
    });
  } else if (activeTab === 'mines') {
    const nextIdx = nextUnlockIndex();
    MINES.forEach((m, idx) => {
      const unlocked = state.unlockedMines.includes(idx);
      const cleared = state.clearedMines.includes(idx);
      const isCurrent = state.currentMine === idx;
      const isNext = idx === nextIdx;
      const sub = cleared ? 'Boss Cleared ✓' : unlocked ? 'Clear floor & beat Boss to unlock next' : isNext ? 'Beat previous Boss OR buy for 500g' : 'Unlock previous mine first';
      const label = isCurrent ? 'Active' : unlocked ? 'Enter' : isNext ? `Buy (${m.cost}g)` : 'Locked';
      addCard(m.name, sub, label, isCurrent || (!unlocked && (!isNext || state.gold < m.cost)), () => {
        const res = buyOrSelectMine(idx);
        if (res === 'selected' || res === 'bought') generateFloor();
        renderPanel();
      });
    });
  } else if (activeTab === 'shop') {
    SHOP_ITEMS.forEach((item) => {
      addCard(item.name, item.desc, item.price, false, async () => { await buyShopItem(item); renderPanel(); });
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
  let digPct = 0;

  // Boss AI (shockwave telegraph, knockback, heal + shield rocks)
  if (boss && activeTab === 'mine') {
    if (boss.hitFlash > 0) boss.hitFlash--;
    if (!boss.charging && now >= boss.nextAttack) {
      boss.charging = true;
      boss.chargeStart = now;
    } else if (boss.charging && now - boss.chargeStart >= boss.chargeMs) {
      boss.charging = false;
      boss.nextAttack = now + 3200;
      spawnParticles(boss.x, boss.y, '#ef4444', 20);
      const dist = Math.hypot(player.x - boss.x, player.y - boss.y);
      if (dist <= boss.blastRadius) {
        const kx = Math.sign(player.x - boss.x) || 0;
        const ky = Math.sign(player.y - boss.y) || 1;
        player.x = Math.max(0, Math.min(GRID - 1, player.x + kx * 2));
        player.y = Math.max(0, Math.min(GRID - 1, player.y + ky * 2));
        map[player.y][player.x] = 0;
        stunUntil = now + 1200;
        boss.hp = Math.min(boss.maxHp, boss.hp + boss.maxHp * 0.12);
        dropShieldRocks(2);
        floats.push({ x: player.x * TILE + TILE / 2, y: player.y * TILE, text: 'STUNNED! Boss healed!', color: '#ef4444', life: 55 });
      }
    }
  }

  // Player movement, mining & hitting Boss
  if (activeTab === 'mine' && heldDir && !stunned) {
    facing = heldDir;
    const [dx, dy] = DIRS[heldDir];
    const tx = player.x + dx, ty = player.y + dy;
    if (tx >= 0 && tx < GRID && ty >= 0 && ty < GRID) {
      if (boss && tx === boss.x && ty === boss.y) {
        digging = null;
        digPct = ((now * 0.004) % 1);
        boss.hp -= stats.bossDps * dt;
        boss.hitFlash = 2;
        if (boss.shieldStage === 0 && boss.hp <= boss.maxHp * 0.66) { boss.shieldStage = 1; dropShieldRocks(3); }
        if (boss.shieldStage === 1 && boss.hp <= boss.maxHp * 0.33) { boss.shieldStage = 2; dropShieldRocks(3); }
        if (boss.hp <= 0) {
          spawnParticles(boss.x, boss.y, '#fbbf24', 35);
          spawnParticles(boss.x, boss.y, mine.vein, 25);
          const drop = rollGemDrop(3);
          const res = clearCurrentMine();
          const msg = res.unlockedName ? `BOSS CLEARED! ${res.unlockedName} Unlocked!` : `URANIUM BOSS CLEARED! +${res.bonusGold}g`;
          floats.push({ x: boss.x * TILE + TILE / 2, y: boss.y * TILE, text: msg, color: '#00ff88', life: 95 });
          floats.push({ x: boss.x * TILE + TILE / 2, y: boss.y * TILE + 18, text: `+${res.bonusGold}g & +${drop.qty} ${GEMS[drop.quality].name}`, color: '#fbbf24', life: 95 });
          boss = null;
        }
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
          spawnParticles(tx, ty, tileType === 3 ? '#fbbf24' : tileType === 2 ? mine.vein : '#7a8294');
          if (tileType === 3) spawnParticles(tx, ty, mine.vein);
          floats.push({
            x: tx * TILE + TILE / 2, y: ty * TILE,
            text: `${drop.jackpot ? 'JACKPOT! ' : ''}+${drop.qty} ${GEMS[drop.quality].name}`,
            color: drop.jackpot ? '#fbbf24' : GEMS[drop.quality].color, life: drop.jackpot ? 65 : 45
          });
          digging = null;
          if (!boss && countRocks() === 0) spawnBoss(now);
        }
      }
    }
  } else {
    digging = null;
  }

  // Render scene
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const camX = player.x * TILE - canvas.width / 2 + TILE / 2;
  const camY = player.y * TILE - canvas.height / 2 + TILE / 2;
  ctx.save();
  ctx.translate(-camX, -camY);

  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) drawTile(ctx, x, y, map[y][x], mine, TILE, now);

  if (digging) {
    digPct = Math.min(1, (now - digging.start) / digging.duration);
    drawCracks(ctx, digging.x, digging.y, digPct, TILE);
  }
  if (boss) drawBoss(ctx, boss, mine, TILE, now);

  drawMiner(ctx, player.x * TILE, player.y * TILE, facing, stepPhase, digPct, state.upgrades, TILE);
  if (stunned) drawStunStars(ctx, player.x * TILE, player.y * TILE, TILE, now);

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
