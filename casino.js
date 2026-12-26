import * as THREE from 'three';
import { state, saveState } from './economy.js?v=12';
import { sfx, muted } from './sfx.js?v=1';

const BETS = [5, 10, 25, 50, 100, 250];
const CHARMS = [
  { icon: '🍀', name: 'Four-Leaf Clover' },
  { icon: '🧲', name: 'Lucky Horseshoe' },
  { icon: '🔔', name: 'Golden Bell' },
  { icon: '🐞', name: 'Lucky Ladybug' }
];

let cCtx = null;
function bellTone(freq, dur, vol = 0.12) {
  if (muted) return;
  try {
    if (!cCtx) cCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (cCtx.state === 'suspended') cCtx.resume();
    const now = cCtx.currentTime;
    [1, 2.02, 3.01].forEach((mult, i) => {
      const osc = cCtx.createOscillator();
      const g = cCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      g.gain.setValueAtTime(vol / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g); g.connect(cCtx.destination);
      osc.start(now); osc.stop(now + dur);
    });
  } catch {}
}
function ringVegasBells(big) {
  const count = big ? 7 : 3;
  for (let i = 0; i < count; i++) {
    setTimeout(() => bellTone(big ? 1320 + (i % 2) * 260 : 1180, 0.28, 0.13), i * 115);
  }
}

const LINES_5 = [[1,1,1], [0,0,0], [2,2,2], [0,1,2], [2,1,0]];
const LINES_9 = [
  [1,1,1,1,1], [0,0,0,0,0], [2,2,2,2,2],
  [0,1,2,1,0], [2,1,0,1,2], [0,0,1,2,2],
  [2,2,1,0,0], [1,0,1,2,1], [1,2,1,0,1]
];
const LINES_20 = [
  ...LINES_9,
  [0,1,1,1,0], [2,1,1,1,2], [1,0,0,0,1], [1,2,2,2,1],
  [0,1,0,1,0], [2,1,2,1,2], [1,1,0,1,1], [1,1,2,1,1],
  [0,2,0,2,0], [2,0,2,0,2], [0,2,2,2,0]
];
const LINE_COLORS = ['#00ff88','#fbbf24','#38bdf8','#f43f5e','#c084fc','#fb923c','#2dd4bf','#a3e635'];

const SLOTS = [
  { name: '1. Liberty Bells 3D',     cols: 3, rows: 1, lines: [[0,0,0]], color: '#fbbf24', wildMult: 1, freeSpins: 0, syms: ['🍒','🍀','🧲','🔔','7️⃣'], tag: '3×1 · 1-Line Classic' },
  { name: '2. Vegas Showgirl 777',   cols: 3, rows: 3, lines: LINES_5,   color: '#f43f5e', wildMult: 2, freeSpins: 0, syms: ['🍒','🍀','🔔','💎','7️⃣'], tag: '3×3 · 5-Line · 2× Wilds' },
  { name: '3. Lucky Charm 9',        cols: 5, rows: 3, lines: LINES_9,   color: '#10b981', wildMult: 1, freeSpins: 0, syms: ['🍀','🧲','🐞','🔔','👑'], tag: '5×3 · 9-Line · Lucky Charms' },
  { name: '4. Golden Bell Forge',    cols: 5, rows: 3, lines: LINES_9,   color: '#f59e0b', wildMult: 2, freeSpins: 0, syms: ['🍒','🧲','🔔','🪙','💎'], tag: '5×3 · 9-Line · 2× Wilds' },
  { name: '5. Emerald Clover',       cols: 5, rows: 3, lines: LINES_9,   color: '#34d399', wildMult: 2, freeSpins: 5, syms: ['🍀','🐞','💚','🔔','💎'], tag: '5×3 · 9-Line · 5 Free Spins' },
  { name: '6. Ruby Showtime',        cols: 5, rows: 3, lines: LINES_20,  color: '#fb7185', wildMult: 1, freeSpins: 0, syms: ['🍒','🌹','🔔','7️⃣','💎'], tag: '5×3 · 20-Line · Wilds' },
  { name: '7. Diamond Royale',       cols: 5, rows: 3, lines: LINES_20,  color: '#38bdf8', wildMult: 2, freeSpins: 0, syms: ['🍀','🧲','🔔','7️⃣','💎'], tag: '5×3 · 20-Line · 2× Wilds' },
  { name: '8. Leprechaun Gold',      cols: 5, rows: 3, lines: LINES_20,  color: '#a3e635', wildMult: 2, freeSpins: 5, syms: ['🍀','🧲','💰','🔔','👑'], tag: '5×3 · 20-Line · 5 Free Spins' },
  { name: '9. High-Roller Crown',    cols: 5, rows: 3, lines: LINES_20,  color: '#f97316', wildMult: 3, freeSpins: 0, syms: ['🔔','🧲','💎','7️⃣','👑'], tag: '5×3 · 20-Line · 3× Wilds' },
  { name: '10. Uranium Jackpot',     cols: 5, rows: 3, lines: LINES_20,  color: '#84cc16', wildMult: 3, freeSpins: 7, syms: ['☢️','🍀','🔔','💥','💎'], tag: '5×3 · 20-Line · 3× Wild + 7 FS' }
];

const WILD = '💃';
const SCATTER = '⭐';
const REDS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const WHEEL_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

let bet = 10;
let slotIdx = 5;
let freeSpins = 0;
let activeCharm = 0;
let subView = 'lobby';
let activeRaf = null;
let activeRenderer = null;

export function disposeCasino() {
  if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
  if (activeRenderer) { activeRenderer.dispose(); activeRenderer = null; }
}

function drawHostess(ctx, cx, cy, now, cheering, accent) {
  const bob = Math.sin(now * (cheering ? 0.016 : 0.004)) * (cheering ? 3 : 1.4);
  const wink = Math.floor(now / 1800) % 5 === 0 && (now % 1800) < 180;
  ctx.save();
  ctx.translate(cx, cy + bob);
  [-0.8, -0.4, 0, 0.4, 0.8].forEach((ang, i) => {
    ctx.save();
    ctx.translate(0, -16);
    ctx.rotate(ang + Math.sin(now * 0.005 + i) * 0.06);
    ctx.fillStyle = i % 2 === 0 ? accent : '#fde047';
    ctx.beginPath(); ctx.ellipse(0, -10, 3.5, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  ctx.fillStyle = '#451a03';
  ctx.beginPath(); ctx.arc(0, -9, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(8, 2); ctx.lineTo(12, 22); ctx.lineTo(-12, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f5cba7'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const armY = cheering ? -10 + Math.sin(now * 0.025) * 3 : 9;
  ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(-15, armY); ctx.moveTo(7, 5); ctx.lineTo(15, armY); ctx.stroke();
  ctx.fillStyle = '#f5cba7';
  ctx.beginPath(); ctx.arc(0, -7, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(-3, -8, 1.3, 0, Math.PI * 2); ctx.fill();
  if (wink) { ctx.fillRect(1.5, -8.5, 3.2, 1.2); } else { ctx.beginPath(); ctx.arc(3, -8, 1.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e11d48';
  ctx.beginPath(); ctx.arc(0, -4, 2.5, 0, Math.PI); ctx.fill();
  ctx.restore();
}

function makeReelTexture(symbols) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 1024;
  const ctx = c.getContext('2d');
  const slots = 8;
  const h = c.height / slots;
  for (let i = 0; i < slots; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fffbeb' : '#fef3c7';
    ctx.fillRect(0, i * h, c.width, h);
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3;
    ctx.strokeRect(2, i * h + 2, c.width - 4, h - 4);
    ctx.font = '68px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(symbols[i % symbols.length], c.width / 2, i * h + h / 2 + 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeRouletteTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256, cy = 256, r = 246;
  const step = (Math.PI * 2) / 37;
  for (let i = 0; i < 37; i++) {
    const num = WHEEL_ORDER[i];
    const a0 = i * step - step / 2, a1 = a0 + step;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
    ctx.fillStyle = num === 0 ? '#16a34a' : REDS.has(num) ? '#dc2626' : '#111827';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(i * step);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(String(num), r - 28, 6);
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.fillStyle = '#78350f'; ctx.fill();
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6; ctx.stroke();
  return new THREE.CanvasTexture(c);
}

export function renderCasino(panel, onGoldChange) {
  disposeCasino();
  panel.innerHTML = '';

  const nav = document.createElement('div');
  nav.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;';
  [
    ['lobby', '🏛️ Lobby'],
    ['slots', '🎰 3D Slots'],
    ['blackjack', '🃏 Blackjack'],
    ['roulette', '🎡 3D Wheel']
  ].forEach(([id, label]) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.textContent = label;
    b.style.cssText = subView === id
      ? 'padding:8px 4px;font-size:11px;background:linear-gradient(180deg,#fbbf24,#d97706);color:#1c1003;'
      : 'padding:8px 4px;font-size:11px;background:#1e293b;color:#cbd5e1;';
    b.addEventListener('click', () => { subView = id; renderCasino(panel, onGoldChange); });
    nav.appendChild(b);
  });
  panel.appendChild(nav);

  const betRow = document.createElement('div');
  betRow.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;background:#141927;border:1px solid #263046;border-radius:10px;padding:7px 9px;font-size:12px;';
  betRow.innerHTML = `<strong style="color:#fbbf24;">Bet:</strong>`;
  BETS.forEach((bAmt) => {
    const b = document.createElement('button');
    b.textContent = `${bAmt}g`;
    b.style.cssText = bet === bAmt
      ? 'background:#fbbf24;color:#111;border:none;border-radius:7px;padding:4px 8px;font-weight:800;font-size:11px;'
      : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:7px;padding:4px 8px;font-size:11px;';
    b.addEventListener('click', () => { bet = bAmt; renderCasino(panel, onGoldChange); });
    betRow.appendChild(b);
  });
  panel.appendChild(betRow);

  if (subView === 'lobby') renderLobby(panel, onGoldChange);
  else if (subView === 'slots') render3DSlots(panel, onGoldChange);
  else if (subView === 'blackjack') renderBlackjack(panel, onGoldChange);
  else render3DRoulette(panel, onGoldChange);
}

function renderLobby(panel, onGoldChange) {
  const hero = document.createElement('div');
  hero.className = 'card';
  hero.style.cssText = 'flex-direction:column;align-items:flex-start;background:linear-gradient(135deg,#2e1065,#581c87,#7c2d12);border-color:#fbbf24;';
  hero.innerHTML = `<div style="font-size:16px;font-weight:900;color:#fde047;">✨ Grand Vegas 3D Casino ✨</div><div class="sub" style="color:#fef3c7;">10 3D Slot Cabinets (1–20 Lines) · Live 3D Roulette Wheel · VIP Blackjack · Use your Mine & Colony Gold!</div>`;
  panel.appendChild(hero);

  SLOTS.forEach((m, idx) => {
    const c = document.createElement('div');
    c.className = 'card';
    c.innerHTML = `<div><strong style="color:${m.color}">${m.name}</strong><div class="sub">${m.tag}</div></div>`;
    const btn = document.createElement('button');
    btn.className = 'act-btn';
    btn.textContent = 'Play 3D';
    btn.addEventListener('click', () => { slotIdx = idx; freeSpins = 0; subView = 'slots'; renderCasino(panel, onGoldChange); });
    c.appendChild(btn);
    panel.appendChild(c);
  });
}

function render3DSlots(panel, onGoldChange) {
  const m = SLOTS[slotIdx];
  const pool = [...m.syms, WILD, ...(m.freeSpins > 0 ? [SCATTER] : [])];

  const picker = document.createElement('select');
  picker.style.cssText = 'background:#141927;color:#fde047;border:1px solid #fbbf24;border-radius:10px;padding:8px;font-weight:700;font-size:13px;';
  SLOTS.forEach((s, i) => {
    const o = document.createElement('option');
    o.value = i; o.textContent = `${s.name} (${s.tag})`;
    if (i === slotIdx) o.selected = true;
    picker.appendChild(o);
  });
  picker.addEventListener('change', () => { slotIdx = Number(picker.value); freeSpins = 0; renderCasino(panel, onGoldChange); });
  panel.appendChild(picker);

  const charmBar = document.createElement('div');
  charmBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:#141927;border:1px solid #263046;border-radius:10px;padding:6px 9px;font-size:12px;';
  charmBar.innerHTML = `<span style="color:#94a3b8;">Lucky Charm:</span>`;
  const cBtns = document.createElement('div');
  cBtns.style.cssText = 'display:flex;gap:6px;';
  CHARMS.forEach((ch, i) => {
    const b = document.createElement('button');
    b.textContent = ch.icon;
    b.style.cssText = i === activeCharm
      ? 'background:#fbbf24;border:none;border-radius:8px;padding:4px 8px;font-size:16px;'
      : 'background:#1e293b;border:1px solid #334155;border-radius:8px;padding:4px 8px;font-size:16px;';
    b.addEventListener('click', () => { activeCharm = i; sfx.coin(); renderCasino(panel, onGoldChange); });
    cBtns.appendChild(b);
  });
  charmBar.appendChild(cBtns);
  panel.appendChild(charmBar);

  const stage = document.createElement('div');
  stage.style.cssText = 'position:relative;width:100%;height:245px;border-radius:14px;overflow:hidden;border:2px solid #fbbf24;background:#120820;';
  const c3d = document.createElement('canvas');
  c3d.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  const c2d = document.createElement('canvas');
  c2d.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
  stage.append(c3d, c2d);
  panel.appendChild(stage);

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-size:13px;font-weight:800;color:#fde047;min-height:20px;';
  msg.textContent = freeSpins > 0 ? `⭐ ${freeSpins} FREE SPINS READY!` : `Rub your ${CHARMS[activeCharm].icon} & pull the 3D lever!`;
  panel.appendChild(msg);

  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'width:100%;padding:13px;font-size:16px;background:linear-gradient(180deg,#fbbf24,#d97706);color:#1c1003;';
  spinBtn.textContent = freeSpins > 0 ? `⭐ FREE SPIN (${freeSpins} left)` : `🎰 SPIN 3D REELS (${bet}g)`;
  panel.appendChild(spinBtn);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x140824);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
  camera.position.set(0, 0.35, 6.2);
  camera.lookAt(0, 0.15, 0);

  const renderer = new THREE.WebGLRenderer({ canvas: c3d, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  activeRenderer = renderer;

  const w = stage.clientWidth || 340, h = stage.clientHeight || 245;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  c2d.width = w; c2d.height = h;
  const oCtx = c2d.getContext('2d');

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);
  const neonLight = new THREE.PointLight(m.color, 2.5, 14);
  neonLight.position.set(0, 2.2, 3);
  scene.add(neonLight);

  const cabMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.35, metalness: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.85, emissive: 0x92400e, emissiveIntensity: 0.3 });
  const cabW = m.cols === 5 ? 4.4 : 3.2;

  const backBox = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.5, 2.7, 1.2), cabMat);
  backBox.position.set(0, 0.1, -0.7);
  scene.add(backBox);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.65, 0.25, 1.45), goldMat);
  topTrim.position.set(0, 1.48, -0.45);
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.65, 0.25, 1.45), goldMat);
  botTrim.position.set(0, -1.22, -0.45);
  scene.add(topTrim, botTrim);

  const bulbs = [];
  for (let i = -4; i <= 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    b.position.set(i * (cabW / 8.5), 1.48, 0.3);
    scene.add(b);
    bulbs.push(b);
  }

  const makeBell = (x) => {
    const bg = new THREE.Group();
    bg.position.set(x, 1.95, 0);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 14), goldMat);
    dome.position.y = -0.15;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
    clapper.position.y = -0.36;
    bg.add(dome, clapper);
    scene.add(bg);
    return bg;
  };
  const bellL = makeBell(-cabW * 0.36);
  const bellR = makeBell(cabW * 0.36);

  const leverPivot = new THREE.Group();
  leverPivot.position.set(cabW / 2 + 0.42, -0.2, 0);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 }));
  arm.position.y = 0.65;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2, metalness: 0.3 }));
  knob.position.y = 1.32;
  leverPivot.add(arm, knob);
  scene.add(leverPivot);

  const reelTex = makeReelTexture(pool);
  const reelCylGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.72, 24, 1, true);
  reelCylGeo.rotateZ(Math.PI / 2);
  const reels = [];
  const spacing = m.cols === 5 ? 0.82 : 0.95;
  for (let c = 0; c < m.cols; c++) {
    const mat = new THREE.MeshStandardMaterial({ map: reelTex, roughness: 0.3, metalness: 0.1 });
    const mesh = new THREE.Mesh(reelCylGeo, mat);
    mesh.position.set((c - (m.cols - 1) / 2) * spacing, 0.12, -0.1);
    scene.add(mesh);
    reels.push({ mesh, rot: c * 0.6, targetRot: c * 0.6, spinning: false, stopAt: 0 });
  }

  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12);
  coinGeo.rotateX(Math.PI / 2);
  const spawnCoins = (count) => {
    for (let i = 0; i < count; i++) {
      const cm = new THREE.Mesh(coinGeo, goldMat);
      cm.position.set((Math.random() - 0.5) * 2.5, -0.8, 0.9);
      scene.add(cm);
      coins.push({ mesh: cm, vx: (Math.random() - 0.5) * 0.09, vy: 0.12 + Math.random() * 0.12, vz: (Math.random() - 0.5) * 0.05, life: 65 });
    }
  };

  let grid = Array.from({ length: m.rows }, () => Array.from({ length: m.cols }, () => pool[Math.floor(Math.random() * pool.length)]));
  let winLines = [];
  let spinning = false;
  let winUntil = 0;
  let leverAnim = 0;

  function doSpin() {
    if (spinning) return;
    const isFree = freeSpins > 0;
    if (!isFree && state.gold < bet) { msg.textContent = 'Need more Gold from the Mine or Colony!'; return; }
    if (isFree) freeSpins--; else { state.gold -= bet; saveState(); onGoldChange(); }

    spinning = true;
    winLines = [];
    leverAnim = 1;
    sfx.coin();
    msg.textContent = isFree ? '⭐ FREE SPINNING 3D REELS...' : '🎰 SPINNING 3D REELS...';
    spinBtn.disabled = true;

    const now = performance.now();
    const newGrid = Array.from({ length: m.rows }, () =>
      Array.from({ length: m.cols }, () => pool[Math.floor(Math.random() * pool.length)])
    );
    grid = newGrid;

    reels.forEach((r, idx) => {
      r.spinning = true;
      r.stopAt = now + 700 + idx * 240;
      const midRow = m.rows === 1 ? 0 : 1;
      const symIdx = Math.max(0, pool.indexOf(newGrid[midRow][idx]));
      r.targetRot = (symIdx / 8) * Math.PI * 2;
    });

    setTimeout(() => {
      spinning = false;
      spinBtn.disabled = false;
      let totalWin = 0;
      const hitLines = [];

      m.lines.forEach((pattern, li) => {
        const lineSyms = pattern.map((row, col) => grid[row][col]);
        const base = lineSyms.find((s) => s !== WILD && s !== SCATTER) || m.syms[m.syms.length - 1];
        let match = 0, hasWild = false;
        for (const s of lineSyms) {
          if (s === base || s === WILD) { match++; if (s === WILD) hasWild = true; }
          else break;
        }
        if (match >= 3) {
          const rank = Math.max(1, m.syms.indexOf(base) + 1);
          const mult = (match === 5 ? 8 : match === 4 ? 3 : 1) * rank * (hasWild ? m.wildMult : 1);
          const linePay = Math.max(1, Math.round((bet / Math.max(1, m.lines.length / 2.2)) * mult));
          totalWin += linePay;
          hitLines.push(li);
        }
      });

      const scatters = grid.flat().filter((s) => s === SCATTER).length;
      if (m.freeSpins > 0 && scatters >= 3) {
        freeSpins += m.freeSpins;
      }

      winLines = hitLines;
      if (totalWin > 0) {
        state.gold += totalWin;
        saveState();
        onGoldChange();
        winUntil = performance.now() + 2600;
        const big = totalWin >= bet * 4;
        ringVegasBells(big);
        if (big) sfx.jackpot(); else sfx.coin();
        spawnCoins(big ? 28 : 14);
        msg.textContent = `${big ? '🎉 BIG 3D WIN! ' : '🔔 WIN! '}+${totalWin.toLocaleString()}g on ${hitLines.length} line${hitLines.length > 1 ? 's' : ''}!${scatters >= 3 && m.freeSpins ? ` +${m.freeSpins} FREE SPINS!` : ''}`;
      } else if (scatters >= 3 && m.freeSpins > 0) {
        sfx.jackpot();
        msg.textContent = `⭐ ${scatters} SCATTERS! +${m.freeSpins} FREE SPINS!`;
      } else {
        msg.textContent = 'No hit — spin again!';
      }
      spinBtn.textContent = freeSpins > 0 ? `⭐ FREE SPIN (${freeSpins} left)` : `🎰 SPIN 3D REELS (${bet}g)`;
    }, 750 + m.cols * 240);
  }
  spinBtn.addEventListener('click', doSpin);

  function animate(now) {
    activeRaf = requestAnimationFrame(animate);
    const cheering = now < winUntil;

    if (leverAnim > 0) {
      leverAnim = Math.max(0, leverAnim - 0.045);
      leverPivot.rotation.x = Math.sin(leverAnim * Math.PI) * 1.15;
    }

    bulbs.forEach((b, i) => {
      const lit = Math.floor(now / (cheering ? 90 : 240) + i) % 2 === 0;
      b.material.color.set(lit ? (cheering ? 0x00ff88 : 0xfef08a) : 0x475569);
    });

    const bellSwing = cheering ? Math.sin(now * 0.032) * 0.45 : Math.sin(now * 0.003) * 0.05;
    bellL.rotation.z = bellSwing;
    bellR.rotation.z = -bellSwing;

    reels.forEach((r) => {
      if (r.spinning) {
        if (now < r.stopAt) {
          r.rot += 0.34;
        } else {
          r.spinning = false;
          r.rot = r.targetRot;
          bellTone(660, 0.06, 0.05);
        }
      }
      r.mesh.rotation.x = r.rot;
    });

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.mesh.position.x += c.vx; c.mesh.position.y += c.vy; c.mesh.position.z += c.vz;
      c.vy -= 0.008;
      c.mesh.rotation.y += 0.2;
      if (--c.life <= 0) { scene.remove(c.mesh); coins.splice(i, 1); }
    }

    renderer.render(scene, camera);

    oCtx.clearRect(0, 0, c2d.width, c2d.height);
    drawHostess(oCtx, 28, c2d.height - 34, now, cheering, m.color);
    drawHostess(oCtx, c2d.width - 28, c2d.height - 34, now, cheering, m.color);

    if (winLines.length > 0 && !spinning) {
      const leftX = c2d.width * 0.2, rightX = c2d.width * 0.8;
      winLines.slice(0, 5).forEach((li, idx) => {
        const pat = m.lines[li];
        oCtx.strokeStyle = LINE_COLORS[idx % LINE_COLORS.length];
        oCtx.lineWidth = 3;
        oCtx.beginPath();
        pat.forEach((row, col) => {
          const x = leftX + (col / Math.max(1, m.cols - 1)) * (rightX - leftX);
          const y = m.rows === 1 ? c2d.height * 0.52 : c2d.height * (0.35 + row * 0.17);
          if (col === 0) oCtx.moveTo(x, y); else oCtx.lineTo(x, y);
        });
        oCtx.stroke();
      });
    }
  }
  activeRaf = requestAnimationFrame(animate);
}

function render3DRoulette(panel, onGoldChange) {
  let betType = 'red';
  let luckyNum = 7;

  const stage = document.createElement('div');
  stage.style.cssText = 'position:relative;width:100%;height:240px;border-radius:14px;overflow:hidden;border:2px solid #fbbf24;background:#0a1f14;';
  const c3d = document.createElement('canvas');
  c3d.style.cssText = 'width:100%;height:100%;display:block;';
  stage.appendChild(c3d);
  panel.appendChild(stage);

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-size:13px;font-weight:800;color:#fde047;';
  msg.textContent = 'Pick a bet & spin the 3D European Wheel!';
  panel.appendChild(msg);

  const opts = document.createElement('div');
  opts.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;';
  const betChoices = [
    ['red', '🔴 Red (2×)'], ['black', '⚫ Black (2×)'], ['green', '🟢 0 (36×)'],
    ['even', 'Even (2×)'], ['odd', 'Odd (2×)'], ['num', `#${luckyNum} (36×)`]
  ];
  const btns = [];
  betChoices.forEach(([id, label]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'padding:8px 4px;border-radius:9px;font-weight:700;font-size:12px;border:1px solid #334155;';
    b.addEventListener('click', () => {
      betType = id;
      updateOptStyles();
    });
    opts.appendChild(b);
    btns.push([id, b]);
  });
  const updateOptStyles = () => {
    btns.forEach(([id, b]) => {
      b.style.background = betType === id ? '#fbbf24' : '#141927';
      b.style.color = betType === id ? '#111' : '#e2e8f0';
    });
  };
  updateOptStyles();
  panel.appendChild(opts);

  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'width:100%;padding:12px;font-size:15px;background:linear-gradient(180deg,#10b981,#059669);color:#03150e;';
  spinBtn.textContent = `🎡 SPIN 3D WHEEL (${bet}g)`;
  panel.appendChild(spinBtn);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x072617);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  camera.position.set(0, 4.4, 3.8);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas: c3d, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  activeRenderer = renderer;
  const w = stage.clientWidth || 340, h = stage.clientHeight || 240;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dl = new THREE.DirectionalLight(0xfffbeb, 1.2);
  dl.position.set(4, 10, 5);
  scene.add(dl);

  const bowl = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.34, 14, 42),
    new THREE.MeshStandardMaterial({ color: 0x5c260a, roughness: 0.35, metalness: 0.2 })
  );
  bowl.rotation.x = Math.PI / 2;
  scene.add(bowl);

  const rotorGroup = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.02, 2.02, 0.16, 42),
    new THREE.MeshStandardMaterial({ map: makeRouletteTexture(), roughness: 0.35, metalness: 0.15 })
  );
  const turret = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.72, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.85 })
  );
  turret.position.y = 0.4;
  rotorGroup.add(disc, turret);
  scene.add(rotorGroup);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.1 })
  );
  ball.position.set(1.9, 0.24, 0);
  scene.add(ball);

  let wheelRot = 0, ballAng = 0, ballR = 1.92;
  let spinning = false, spinStart = 0, targetIdx = 0;

  spinBtn.addEventListener('click', () => {
    if (spinning) return;
    if (state.gold < bet) { msg.textContent = 'Need more Gold!'; return; }
    state.gold -= bet; saveState(); onGoldChange();
    spinning = true;
    spinBtn.disabled = true;
    spinStart = performance.now();
    targetIdx = Math.floor(Math.random() * 37);
    sfx.coin();
    msg.textContent = '🎡 Ball is rolling...';

    setTimeout(() => {
      spinning = false;
      spinBtn.disabled = false;
      const num = WHEEL_ORDER[targetIdx];
      const isRed = REDS.has(num);
      let won = 0;
      if (betType === 'red' && isRed) won = bet * 2;
      else if (betType === 'black' && num !== 0 && !isRed) won = bet * 2;
      else if (betType === 'green' && num === 0) won = bet * 36;
      else if (betType === 'even' && num !== 0 && num % 2 === 0) won = bet * 2;
      else if (betType === 'odd' && num % 2 === 1) won = bet * 2;
      else if (betType === 'num' && num === luckyNum) won = bet * 36;

      if (won > 0) {
        state.gold += won; saveState(); onGoldChange();
        ringVegasBells(won >= bet * 4);
        sfx.jackpot();
        msg.textContent = `🎉 Landed on ${num} (${num === 0 ? 'GREEN' : isRed ? 'RED' : 'BLACK'})! +${won.toLocaleString()}g!`;
      } else {
        msg.textContent = `Landed on ${num} (${num === 0 ? 'GREEN' : isRed ? 'RED' : 'BLACK'}) — try again!`;
      }
    }, 2600);
  });

  function animate(now) {
    activeRaf = requestAnimationFrame(animate);
    if (spinning) {
      const p = Math.min(1, (now - spinStart) / 2600);
      const ease = 1 - Math.pow(1 - p, 3);
      wheelRot += 0.045 * (1 - p * 0.75);
      ballAng -= 0.19 * (1 - ease * 0.88);
      ballR = 2.02 - ease * 0.45;
    } else {
      wheelRot += 0.008;
      ballAng = -wheelRot - (targetIdx / 37) * Math.PI * 2;
      ballR = 1.56;
    }
    rotorGroup.rotation.y = wheelRot;
    ball.position.set(Math.cos(ballAng) * ballR, 0.18 + (ballR > 1.7 ? 0.12 : 0), Math.sin(ballAng) * ballR);
    renderer.render(scene, camera);
  }
  activeRaf = requestAnimationFrame(animate);
}

function renderBlackjack(panel, onGoldChange) {
  const suits = ['♠', '♥', '♦', '♣'];
  const vals = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const draw = () => ({ s: suits[Math.floor(Math.random() * 4)], v: vals[Math.floor(Math.random() * 13)] });
  const score = (hand) => {
    let t = 0, aces = 0;
    for (const c of hand) {
      if (c.v === 'A') { t += 11; aces++; }
      else if (['K','Q','J'].includes(c.v)) t += 10;
      else t += Number(c.v);
    }
    while (t > 21 && aces > 0) { t -= 10; aces--; }
    return t;
  };

  let pHand = [], dHand = [], inRound = false;
  const table = document.createElement('div');
  table.style.cssText = 'background:radial-gradient(circle,#065f46,#022c22);border:2px solid #fbbf24;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:12px;text-align:center;';
  const dEl = document.createElement('div');
  const pEl = document.createElement('div');
  const mEl = document.createElement('div');
  mEl.style.cssText = 'font-weight:800;color:#fde047;font-size:14px;';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:center;';
  table.append(dEl, pEl, mEl, row);
  panel.appendChild(table);

  const fmt = (h, hide) => h.map((c, i) => (hide && i === 1 ? '🂠' : `${c.v}${c.s}`)).join('  ');

  const refresh = (reveal = false) => {
    dEl.innerHTML = `<div class="sub" style="color:#a7f3d0;">VIP Dealer ${reveal ? `(${score(dHand)})` : ''}</div><div style="font-size:24px;font-weight:800;">${dHand.length ? fmt(dHand, !reveal) : '—'}</div>`;
    pEl.innerHTML = `<div class="sub" style="color:#a7f3d0;">Your Hand ${pHand.length ? `(${score(pHand)})` : ''}</div><div style="font-size:24px;font-weight:800;">${pHand.length ? fmt(pHand, false) : '—'}</div>`;
    row.innerHTML = '';
    if (!inRound) {
      const deal = document.createElement('button');
      deal.className = 'act-btn';
      deal.textContent = `🃏 Deal (${bet}g)`;
      deal.addEventListener('click', () => {
        if (state.gold < bet) { mEl.textContent = 'Need more Gold!'; return; }
        state.gold -= bet; saveState(); onGoldChange();
        pHand = [draw(), draw()]; dHand = [draw(), draw()];
        inRound = true; mEl.textContent = 'Hit or Stand?';
        if (score(pHand) === 21) finish(); else refresh(false);
      });
      row.appendChild(deal);
    } else {
      const hit = document.createElement('button');
      hit.className = 'act-btn'; hit.textContent = 'Hit';
      hit.addEventListener('click', () => {
        pHand.push(draw());
        if (score(pHand) >= 21) finish(); else refresh(false);
      });
      const stand = document.createElement('button');
      stand.className = 'act-btn'; stand.textContent = 'Stand';
      stand.addEventListener('click', finish);
      row.append(hit, stand);
    }
  };

  function finish() {
    inRound = false;
    while (score(dHand) < 17) dHand.push(draw());
    const ps = score(pHand), ds = score(dHand);
    if (ps > 21) mEl.textContent = 'Bust! Dealer wins.';
    else if (ds > 21 || ps > ds) {
      const win = ps === 21 && pHand.length === 2 ? Math.round(bet * 2.5) : bet * 2;
      state.gold += win; saveState(); onGoldChange();
      sfx.jackpot();
      mEl.textContent = `🎉 You win +${win.toLocaleString()}g!`;
    } else if (ps === ds) {
      state.gold += bet; saveState(); onGoldChange();
      mEl.textContent = 'Push! Bet returned.';
    } else {
      mEl.textContent = 'Dealer wins.';
    }
    refresh(true);
  }

  mEl.textContent = 'Beat the Dealer to 21!';
  refresh(true);
}
