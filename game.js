import {
  GEMS, MINES, SHOP_ITEMS, state, upgradeCost, getStats,
  rollGemDrop, sellGem, sellAllGems, buyUpgrade,
  buyOrSelectMine, buyShopItem, activeBoostText
} from './economy.js?v=4';
import { drawTile, drawCracks, drawMiner, drawLighting } from './render.js?v=3';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudMine = document.getElementById('mine-label');
const hudGold = document.getElementById('gold-label');
const boostBar = document.getElementById('boost-bar');
const panel = document.getElementById('panel');

const GRID = 25, TILE = 62;
let map = [], player = { x: 12, y: 12 };
let facing = 'down', stepPhase = 0;
let heldDir = null, lastMove = 0;
let digging = null;
const floats = [], particles = [];
let activeTab = 'mine';

function generateFloor() {
  map = Array.from({ length: GRID }, () =>
    Array.from({ length: GRID }, () => {
      const r = Math.random();
      return r < 0.035 ? 3 : r < 0.20 ? 2 : 1;
    })
  );
    Array.from({ length: GRID }, () => (Math.random() < 0.17 ? 2 : 1))
  );
  player = { x: 12, y: 12 };
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) map[player.y + dy][player.x + dx] = 0;
  }
  digging = null;
  particles.length = 0;
}

function spawnParticles(tx, ty, color) {
  const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 0.8 + Math.random() * 2.4;
    particles.push({
      x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8,
      color, size: 2 + Math.random() * 3, life: 22 + Math.random() * 12
    });
  }
}

function resize() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
}
window.addEventListener('resize', resize);
resize();
generateFloor();

function updateHud() {
  hudMine.textContent = MINES[state.currentMine].name;
  hudGold.textContent = `${state.gold.toLocaleString()} Gold`;
  boostBar.textContent = activeBoostText();
}

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');

function moveJoy(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  let dx = clientX - (rect.left + rect.width / 2);
  let dy = clientY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  const maxR = 36;
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;

  if (dist < 10) {
    heldDir = null;
  } else {
    heldDir = Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'right' : 'left')
      : (dy > 0 ? 'down' : 'up');
    facing = heldDir;
  }
}

function resetJoy() {
  heldDir = null;
  joyKnob.style.transform = 'translate(0px, 0px)';
}

joyBase.addEventListener('touchstart', (e) => {
  e.preventDefault();
  moveJoy(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

joyBase.addEventListener('touchmove', (e) => {
  e.preventDefault();
  moveJoy(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

joyBase.addEventListener('touchend', resetJoy);
joyBase.addEventListener('touchcancel', resetJoy);



document.getElementById('new-floor').addEventListener('click', generateFloor);

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    if (activeTab === 'mine') {
      panel.style.display = 'none';
    } else {
      panel.style.display = 'flex';
      renderPanel();
    }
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
    addCard('Sell All Gems', 'Convert all eligible gems into Gold', `Sell (+${totalGold}g)`, totalGold === 0, () => {
      sellAllGems(); renderPanel();
    });
    Object.entries(GEMS).forEach(([q, info]) => {
      const count = state.gems[q];
      const earned = Math.floor(count / info.rate);
      addCard(
        `${info.name} Gems: ${count.toLocaleString()}`,
        `${info.rate.toLocaleString()} = 1 Gold`,
        `Sell (+${earned}g)`,
        earned === 0,
        () => { sellGem(q); renderPanel(); }
      );
    });
  } else if (activeTab === 'upgrades') {
    [
      ['pick', 'Pickaxe', 'Faster mining speed & better pick'],
      ['boots', 'Boots', 'Faster movement speed'],
      ['helmet', 'Helmet', 'Brighter headlamp & visibility']
    ].forEach(([key, name, desc]) => {
      const lvl = state.upgrades[key], cost = upgradeCost(key);
      addCard(`${name} (Lv ${lvl})`, desc, `${cost.toLocaleString()}g`, state.gold < cost, () => {
        buyUpgrade(key); renderPanel();
      });
    });
  } else if (activeTab === 'mines') {
    MINES.forEach((m, idx) => {
      const unlocked = state.unlockedMines.includes(idx);
      const isCurrent = state.currentMine === idx;
      const label = isCurrent ? 'Active' : unlocked ? 'Enter' : `Buy (${m.cost}g)`;
      addCard(
        m.name,
        unlocked ? 'Unlocked' : 'Higher quality gem drops',
        label,
        isCurrent || (!unlocked && state.gold < m.cost),
        () => {
          const res = buyOrSelectMine(idx);
          if (res === 'selected' || res === 'bought') generateFloor();
          renderPanel();
        }
      );
    });
  } else if (activeTab === 'shop') {
    SHOP_ITEMS.forEach((item) => {
      addCard(item.name, item.desc, item.price, false, async () => {
        await buyShopItem(item); renderPanel();
      });
    });
  }
}

function loop(now) {
  updateHud();
  const stats = getStats();
  const mine = MINES[state.currentMine];

  if (activeTab === 'mine' && heldDir) {
    facing = heldDir;
    const [dx, dy] = DIRS[heldDir];
    const tx = player.x + dx, ty = player.y + dy;
    if (tx >= 0 && tx < GRID && ty >= 0 && ty < GRID) {
      if (map[ty][tx] === 0) {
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
        }
      }
    }
  } else {
    digging = null;
  }

  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const camX = player.x * TILE - canvas.width / 2 + TILE / 2;
  const camY = player.y * TILE - canvas.height / 2 + TILE / 2;

  ctx.save();
  ctx.translate(-camX, -camY);

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      drawTile(ctx, x, y, map[y][x], mine, TILE, now);
    }
  }

  let digPct = 0;
  if (digging) {
    digPct = Math.min(1, (now - digging.start) / digging.duration);
    drawCracks(ctx, digging.x, digging.y, digPct, TILE);
  }

  drawMiner(ctx, player.x * TILE, player.y * TILE, facing, stepPhase, digPct, state.upgrades, TILE);

  // Shatter particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
    p.x += p.vx; p.y += p.vy; p.vy += 0.1;
    if (--p.life <= 0) particles.splice(i, 1);
  }

  // Floating gem drops
  ctx.font = 'bold 12px system-ui';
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
