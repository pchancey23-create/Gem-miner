import {
  GEMS, MINES, SHOP_ITEMS, state, upgradeCost, getStats,
  rollGemDrop, sellGem, sellAllGems, buyUpgrade,
  buyOrSelectMine, buyShopItem, activeBoostText
} from './economy.js?v=1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudMine = document.getElementById('mine-label');
const hudGold = document.getElementById('gold-label');
const boostBar = document.getElementById('boost-bar');
const panel = document.getElementById('panel');

const GRID = 25, TILE = 38;
let map = [], player = { x: 12, y: 12 };
let heldDir = null, lastMove = 0;
let digging = null; // { x, y, start, duration }
const floats = [];
let activeTab = 'mine';

function generateFloor() {
  map = Array.from({ length: GRID }, () =>
    Array.from({ length: GRID }, () => (Math.random() < 0.16 ? 2 : 1))
  );
  player = { x: 12, y: 12 };
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) map[player.y + dy][player.x + dx] = 0;
  }
  digging = null;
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

// D-pad input
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
document.querySelectorAll('.pad-btn').forEach((btn) => {
  const dir = btn.dataset.dir;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); heldDir = dir; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
    btn.addEventListener(ev, () => { if (heldDir === dir) heldDir = null; });
  });
});

document.getElementById('new-floor').addEventListener('click', generateFloor);

// Tabs & panels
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
    addCard('Sell All Gems', `Convert all eligible gems into Gold`, `Sell (+${totalGold}g)`, totalGold === 0, () => {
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
    const defs = [
      ['pick',   'Pickaxe', 'Faster mining speed'],
      ['boots',  'Boots',   'Faster movement speed'],
      ['helmet', 'Helmet',  'Wider underground visibility']
    ];
    defs.forEach(([key, name, desc]) => {
      const lvl = state.upgrades[key];
      const cost = upgradeCost(key);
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

// Game loop
function loop(now) {
  updateHud();
  const stats = getStats();

  if (activeTab === 'mine' && heldDir) {
    const [dx, dy] = DIRS[heldDir];
    const tx = player.x + dx, ty = player.y + dy;
    if (tx >= 0 && tx < GRID && ty >= 0 && ty < GRID) {
      if (map[ty][tx] === 0) {
        digging = null;
        if (now - lastMove >= stats.moveDelayMs) {
          player.x = tx; player.y = ty; lastMove = now;
        }
      } else {
        if (!digging || digging.x !== tx || digging.y !== ty) {
          digging = { x: tx, y: ty, start: now, duration: stats.mineTimeMs };
        } else if (now - digging.start >= digging.duration) {
          const isVein = map[ty][tx] === 2;
          map[ty][tx] = 0;
          const drop = rollGemDrop(isVein);
          floats.push({
            x: tx * TILE + TILE / 2, y: ty * TILE,
            text: `+${drop.qty} ${GEMS[drop.quality].name}`,
            color: GEMS[drop.quality].color, life: 45
          });
          digging = null;
        }
      }
    }
  } else {
    digging = null;
  }

  // Draw mine
  const mine = MINES[state.currentMine];
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const camX = player.x * TILE - canvas.width / 2 + TILE / 2;
  const camY = player.y * TILE - canvas.height / 2 + TILE / 2;

  ctx.save();
  ctx.translate(-camX, -camY);

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const t = map[y][x];
      const px = x * TILE, py = y * TILE;
      if (t === 0) {
        ctx.fillStyle = '#151821';
        ctx.fillRect(px, py, TILE - 1, TILE - 1);
      } else {
        ctx.fillStyle = mine.rock;
        ctx.fillRect(px, py, TILE - 1, TILE - 1);
        if (t === 2) {
          ctx.fillStyle = mine.vein;
          ctx.fillRect(px + 10, py + 10, 8, 8);
          ctx.fillRect(px + 22, py + 20, 7, 7);
        }
      }
    }
  }

  // Dig progress bar
  if (digging) {
    const pct = Math.min(1, (now - digging.start) / digging.duration);
    ctx.fillStyle = '#000';
    ctx.fillRect(digging.x * TILE + 4, digging.y * TILE + 15, TILE - 8, 7);
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(digging.x * TILE + 5, digging.y * TILE + 16, (TILE - 10) * pct, 5);
  }

  // Player
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(player.x * TILE + TILE / 2, player.y * TILE + TILE / 2, TILE * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // Floating gem text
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

  // Helmet visibility fog-of-war
  const cx = canvas.width / 2, cy = canvas.height / 2;
  const rad = stats.visRadius * TILE;
  const grad = ctx.createRadialGradient(cx, cy, rad * 0.4, cx, cy, rad);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
