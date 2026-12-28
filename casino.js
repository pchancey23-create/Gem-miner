import * as THREE from 'three';
import { state, saveState, addGold, getCasinoLuck, recordCasinoSpin } from './economy.js?v=13';
import { sfx } from './sfx.js?v=1';

let casinoRenderer = null;
let casinoRaf = null;
let casinoTab = 'slots';
let selectedMachine = 0;
let bet = 10;
let activeCharm = 0;

const CHARMS = [
  { icon: '🍀', name: '4-Leaf Clover' },
  { icon: '🧲', name: 'Gold Magnet' },
  { icon: '🔔', name: 'Liberty Bell' },
  { icon: '🐞', name: 'Lucky Ladybug' }
];

const MACHINES = [
  { name: '1. Cherry Classic (3×1 · 1-Line · 25×)',    reels: 3, lines: 1,  accent: 0xff2e63, trim: 0xfde047, bg: 0x260820, mult: 1.0, syms: ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'] },
  { name: '2. Emerald Clover (3×1 · 3-Line · 40×)',    reels: 3, lines: 3,  accent: 0x00ff9d, trim: 0xfde047, bg: 0x05281c, mult: 1.2, syms: ['🍀', '🪙', '🔔', '💚', '👑', '7️⃣'] },
  { name: '3. Royal Diamond (5×3 · 5-Line · 75×)',     reels: 5, lines: 5,  accent: 0x00e5ff, trim: 0xe0f2fe, bg: 0x08203e, mult: 1.4, syms: ['💎', '🔷', '🔔', '⭐', '👑', '7️⃣'] },
  { name: '4. Golden Bell Forge (5×3 · 9-Line · 2× Wilds)', reels: 5, lines: 9, accent: 0xff9f0a, trim: 0xfde047, bg: 0x2e1505, mult: 1.6, syms: ['🔔', '🔥', '🪙', '💎', '👑', '7️⃣'] },
  { name: '5. Sakura Fortune (5×3 · 10-Line · 120×)',  reels: 5, lines: 10, accent: 0xff66b2, trim: 0xffd1e6, bg: 0x2d0a24, mult: 1.8, syms: ['🌸', '🏮', '🐉', '🔔', '💎', '7️⃣'] },
  { name: '6. Pharaoh Gold (5×3 · 12-Line · 150×)',    reels: 5, lines: 12, accent: 0xfbbf24, trim: 0xfef08a, bg: 0x291c04, mult: 2.0, syms: ['🏺', '👁️', '🪲', '👑', '💎', '7️⃣'] },
  { name: '7. Neon Cyber 777 (5×3 · 15-Line · 200×)',  reels: 5, lines: 15, accent: 0xd946ef, trim: 0x38bdf8, bg: 0x1b0633, mult: 2.3, syms: ['⚡', '🤖', '💠', '🔔', '💎', '7️⃣'] },
  { name: '8. Dragon Emperor (5×3 · 18-Line · 300×)',  reels: 5, lines: 18, accent: 0xef4444, trim: 0xfde047, bg: 0x330808, mult: 2.6, syms: ['🐉', '🔥', '🏮', '👑', '💎', '7️⃣'] },
  { name: '9. Cosmic Jackpot (5×3 · 20-Line · 500×)',  reels: 5, lines: 20, accent: 0x6366f1, trim: 0x00ffd5, bg: 0x0c0a36, mult: 3.0, syms: ['🪐', '☄️', '🌟', '👑', '💎', '7️⃣'] },
  { name: '10. Vegas Grand VIP (5×3 · 20-Line · 1000×)', reels: 5, lines: 20, accent: 0xfde047, trim: 0xff2e63, bg: 0x240719, mult: 4.0, syms: ['👑', '💎', '🔔', '🍀', '💰', '7️⃣'] }
];

export function disposeCasino() {
  if (casinoRaf) { cancelAnimationFrame(casinoRaf); casinoRaf = null; }
  if (casinoRenderer) { casinoRenderer.dispose(); casinoRenderer = null; }
}

// Build a RAZOR-SHARP 3D Reel Texture where symbols are drawn along U (circumference)
// and rotated +90 deg so when CylinderGeometry is rotated z = PI/2, EVERY symbol is upright!
function makeReelTexture(syms, accentHex) {
  const N = syms.length;
  const stopW = 170;
  const W = stopW * N;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Cream-gold metallic Vegas reel drum background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#e2e8f0');
  bgGrad.addColorStop(0.14, '#ffffff');
  bgGrad.addColorStop(0.5, '#fffbeb');
  bgGrad.addColorStop(0.86, '#ffffff');
  bgGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const accCss = '#' + accentHex.toString(16).padStart(6, '0');

  for (let i = 0; i < N; i++) {
    const cx = i * stopW + stopW / 2;
    const cy = H / 2;

    // Divider gold pinstripe between stops
    ctx.fillStyle = '#d97706';
    ctx.fillRect(i * stopW, 0, 4, H);

    // Subtle rich card frame behind each symbol
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 2);

    // Glossy tile badge
    ctx.fillStyle = i === N - 1 ? '#3b0764' : i === N - 2 ? '#082f49' : '#1e1b4b';
    ctx.strokeStyle = i >= N - 2 ? '#fde047' : accCss;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-84, -66, 168, 132, 18);
    ctx.fill();
    ctx.stroke();

    // Inner specular highlight
    const hl = ctx.createLinearGradient(0, -64, 0, 10);
    hl.addColorStop(0, 'rgba(255,255,255,0.28)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.roundRect(-78, -60, 156, 60, 14);
    ctx.fill();

    // Big crisp upright symbol!
    ctx.font = 'bold 88px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(syms[i], 0, 4);
    ctx.restore();
  }

  // Gold side rims on top & bottom of canvas (left & right edges of each reel)
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// High-detail 3D Glamorous Vegas Showgirl on an illuminated pedestal
function make3DShowgirl(featherColor, dressColor) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.35 });
  const dressMat = new THREE.MeshStandardMaterial({ color: dressColor, emissive: dressColor, emissiveIntensity: 0.25, metalness: 0.5, roughness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.15 });
  const featherMat = new THREE.MeshStandardMaterial({ color: featherColor, emissive: featherColor, emissiveIntensity: 0.45, roughness: 0.3 });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.22, 16), goldMat);
  ped.position.y = 0.11;
  g.add(ped);

  [-0.1, 0.1].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.62, 8), skin);
    leg.position.set(x, 0.52, 0);
    g.add(leg);
  });

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 14), dressMat);
  skirt.position.y = 0.88;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.42, 12), dressMat);
  torso.position.y = 1.24;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 16), goldMat);
  belt.rotation.x = Math.PI / 2; belt.position.y = 1.1;
  g.add(skirt, torso, belt);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), skin);
  head.position.y = 1.62;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x3b1e08, roughness: 0.4 }));
  hair.position.set(0, 1.65, -0.02);
  g.add(head, hair);

  const armL = new THREE.Group(); armL.position.set(-0.2, 1.38, 0); armL.name = 'armL';
  const aMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.44, 8), skin);
  aMeshL.position.set(-0.14, 0.14, 0); aMeshL.rotation.z = 0.7;
  armL.add(aMeshL);

  const armR = new THREE.Group(); armR.position.set(0.2, 1.38, 0); armR.name = 'armR';
  const aMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.44, 8), skin);
  aMeshR.position.set(0.14, 0.14, 0); aMeshR.rotation.z = -0.7;
  armR.add(aMeshR);
  g.add(armL, armR);

  const crown = new THREE.Group();
  crown.position.set(0, 1.78, -0.04);
  for (let i = -3; i <= 3; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.56 - Math.abs(i) * 0.04, 6), i % 2 === 0 ? featherMat : goldMat);
    f.position.set(i * 0.1, 0.22 - Math.abs(i) * 0.03, 0);
    f.rotation.z = -i * 0.24;
    crown.add(f);
  }
  g.add(crown);
  return g;
}

// 3D Swinging Golden Liberty Bell
function make3DBell() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.15 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.42, 16), gold);
  body.position.y = -0.22;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), gold);
  dome.position.y = -0.02;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfffbeb, metalness: 0.9, roughness: 0.1 }));
  clapper.position.y = -0.44;
  g.add(body, dome, clapper);
  return g;
}

// Crisp Numbered European Roulette Wheel Texture
function makeRouletteTexture(nums) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2, cy = S / 2, R = S / 2 - 4;
  const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const step = (Math.PI * 2) / nums.length;

  for (let i = 0; i < nums.length; i++) {
    const a0 = i * step, a1 = a0 + step;
    const n = nums[i];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, a0, a1);
    ctx.closePath();
    ctx.fillStyle = n === 0 ? '#10b981' : reds.has(n) ? '#dc2626' : '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a0 + step / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), R * 0.82, 0);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 8;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function renderCasino(container, onHudUpdate) {
  disposeCasino();
  container.innerHTML = '';

  const luck = getCasinoLuck();

  const nav = document.createElement('div');
  nav.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;';
  [['slots', '🎰 3D Slots'], ['wheel', '🎡 3D Wheel'], ['blackjack', '🃏 Blackjack']].forEach(([id, label]) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.textContent = label;
    b.style.cssText = casinoTab === id
      ? 'background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;padding:8px 4px;'
      : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;padding:8px 4px;';
    b.addEventListener('click', () => { casinoTab = id; renderCasino(container, onHudUpdate); });
    nav.appendChild(b);
  });
  container.appendChild(nav);

  const topBar = document.createElement('div');
  topBar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;background:#131b2e;border:1px solid #24324d;border-radius:10px;padding:7px 10px;font-size:11px;';
  const luckBadge = document.createElement('div');
  luckBadge.innerHTML = luck.luckPct > 0
    ? `<span style="color:#00ff9d;font-weight:900;">🏮 Tavern/Spire Luck: +${luck.luckPct}% (${luck.payoutMult.toFixed(2)}× Payouts!)</span>`
    : `<span style="color:#94a3b8;">Tip: Build <strong>Tavern & Izakaya</strong> on Island for +10% Casino Luck/lv!</span>`;

  const betWrap = document.createElement('div');
  betWrap.style.cssText = 'display:flex;align-items:center;gap:4px;flex-wrap:wrap;';
  betWrap.innerHTML = '<span style="color:#94a3b8;font-weight:700;">Bet:</span>';
  [5, 10, 25, 50, 100, 250].forEach((amt) => {
    const bb = document.createElement('button');
    bb.textContent = `${amt}g`;
    bb.style.cssText = bet === amt
      ? 'background:#fde047;color:#1c1003;border:none;border-radius:6px;padding:4px 7px;font-weight:900;font-size:11px;'
      : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:6px;padding:4px 7px;font-weight:700;font-size:11px;';
    bb.addEventListener('click', () => { bet = amt; renderCasino(container, onHudUpdate); });
    betWrap.appendChild(bb);
  });
  topBar.append(luckBadge, betWrap);
  container.appendChild(topBar);

  if (casinoTab === 'slots') render3DSlots(container, onHudUpdate, luck);
  else if (casinoTab === 'wheel') render3DWheel(container, onHudUpdate, luck);
  else renderBlackjack(container, onHudUpdate, luck);
}

function render3DSlots(container, onHudUpdate, luck) {
  const m = MACHINES[selectedMachine];

  const sel = document.createElement('select');
  sel.style.cssText = 'width:100%;background:#131b2e;color:#fde047;border:1px solid #f59e0b;border-radius:10px;padding:8px 10px;font-weight:800;font-size:12px;';
  MACHINES.forEach((mc, i) => {
    const opt = document.createElement('option');
    opt.value = i; opt.textContent = mc.name;
    if (i === selectedMachine) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.addEventListener('change', () => { selectedMachine = Number(sel.value); renderCasino(container, onHudUpdate); });
  container.appendChild(sel);

  const cRow = document.createElement('div');
  cRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:#131b2e;border:1px solid #24324d;border-radius:10px;padding:5px 10px;font-size:11px;color:#cbd5e1;';
  cRow.innerHTML = '<span>Lucky Charm:</span>';
  const cBtns = document.createElement('div');
  cBtns.style.cssText = 'display:flex;gap:6px;';
  CHARMS.forEach((ch, idx) => {
    const b = document.createElement('button');
    b.textContent = ch.icon;
    b.style.cssText = activeCharm === idx
      ? 'background:#fde047;border:none;border-radius:8px;padding:4px 9px;font-size:16px;'
      : 'background:#1e293b;border:1px solid #334155;border-radius:8px;padding:4px 9px;font-size:16px;';
    b.addEventListener('click', () => { activeCharm = idx; sfx.coin(); renderCasino(container, onHudUpdate); });
    cBtns.appendChild(b);
  });
  cRow.appendChild(cBtns);
  container.appendChild(cRow);

  const stageWrap = document.createElement('div');
  stageWrap.style.cssText = 'position:relative;width:100%;height:260px;border-radius:14px;overflow:hidden;border:2px solid #fde047;box-shadow:0 0 24px rgba(251,191,36,0.35);background:#120520;flex-shrink:0;';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  stageWrap.appendChild(canvas);
  container.appendChild(stageWrap);

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:900;font-size:13px;color:#fde047;min-height:20px;';
  msg.textContent = `Rub your ${CHARMS[activeCharm].icon} & pull the 3D Vegas lever!`;
  container.appendChild(msg);

  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'width:100%;padding:13px;font-size:15px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;box-shadow:0 4px 16px rgba(245,158,11,0.45);';
  spinBtn.textContent = `🎰 SPIN 3D REELS (${bet}g)`;
  container.appendChild(spinBtn);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(m.bg);
  scene.fog = new THREE.FogExp2(m.bg, 0.045);

  const camera = new THREE.PerspectiveCamera(42, (stageWrap.clientWidth || 340) / 260, 0.1, 60);
  camera.position.set(0, 1.55, 6.9);
  camera.lookAt(0, 1.05, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageWrap.clientWidth || 340, 260, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  casinoRenderer = renderer;

  scene.add(new THREE.HemisphereLight(0xfffbeb, 0x3b0764, 1.0));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
  keyLight.position.set(3, 6, 7);
  scene.add(keyLight);

  const spotL = new THREE.PointLight(m.accent, 3.2, 14);
  spotL.position.set(-3.5, 3.5, 3.0);
  const spotR = new THREE.PointLight(0xfde047, 3.2, 14);
  spotR.position.set(3.5, 3.5, 3.0);
  scene.add(spotL, spotR);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b0724, metalness: 0.45, roughness: 0.25 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.4;
  scene.add(floor);

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.08, 12, 48, Math.PI),
    new THREE.MeshStandardMaterial({ color: m.accent, emissive: m.accent, emissiveIntensity: 1.6 })
  );
  arch.position.set(0, 0.0, -2.2);
  scene.add(arch);

  const cab = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: m.trim, metalness: 0.85, roughness: 0.18 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e0b36, metalness: 0.4, roughness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.92, roughness: 0.12 });

  const cabW = m.reels === 3 ? 3.5 : 4.8;
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.5, 2.55, 1.35), bodyMat);
  backBox.position.set(0, 1.12, -0.35);
  const baseTray = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.7, 0.34, 1.8), goldMat);
  baseTray.position.set(0, -0.22, 0.05);
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.7, 0.42, 1.55), goldMat);
  topHeader.position.set(0, 2.52, -0.2);

  [-cabW / 2 - 0.22, cabW / 2 + 0.22].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 12), chromeMat);
    p.position.set(px, 1.15, 0.35);
    cab.add(p);
  });

  const payline = new THREE.Mesh(
    new THREE.BoxGeometry(cabW + 0.1, 0.045, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xff2e63, transparent: true, opacity: 0.85 })
  );
  payline.position.set(0, 1.12, 0.88);
  cab.add(backBox, baseTray, topHeader, payline);

  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.085, 10, 10);
  for (let i = 0; i < 9; i++) {
    const bm = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.3 });
    const bMesh = new THREE.Mesh(bulbGeo, bm);
    bMesh.position.set(-cabW / 2 + (i * cabW) / 8, 2.52, 0.62);
    cab.add(bMesh);
    bulbs.push(bm);
  }

  const bellL = make3DBell(); bellL.position.set(-cabW * 0.32, 3.05, 0.15);
  const bellR = make3DBell(); bellR.position.set( cabW * 0.32, 3.05, 0.15);
  cab.add(bellL, bellR);

  const leverPivot = new THREE.Group();
  leverPivot.position.set(cabW / 2 + 0.4, 0.8, 0.1);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 10), chromeMat);
  rod.position.set(0.18, 0.55, 0); rod.rotation.z = -0.18;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), new THREE.MeshStandardMaterial({ color: 0xff2a3c, metalness: 0.3, roughness: 0.2, emissive: 0x991b1b, emissiveIntensity: 0.3 }));
  knob.position.set(0.28, 1.18, 0);
  leverPivot.add(rod, knob);
  cab.add(leverPivot);

  const reelTex = makeReelTexture(m.syms, m.accent);
  const reelMat = new THREE.MeshStandardMaterial({ map: reelTex, roughness: 0.22, metalness: 0.08 });
  const reels = [];
  const reelW = m.reels === 3 ? 0.96 : 0.82;
  const spacing = m.reels === 3 ? 1.12 : 0.92;
  const startX = -((m.reels - 1) * spacing) / 2;

  for (let i = 0; i < m.reels; i++) {
    const geo = new THREE.CylinderGeometry(0.84, 0.84, reelW, 36, 1, false);
    geo.rotateZ(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, reelMat);
    mesh.position.set(startX + i * spacing, 1.12, 0.02);
    const initIdx = i % m.syms.length;
    mesh.rotation.x = ((initIdx + 0.5) / m.syms.length) * Math.PI * 2;
    cab.add(mesh);
    reels.push({ mesh, speed: 0, spinning: false, targetAngle: mesh.rotation.x, stopAt: 0 });
  }
  scene.add(cab);

  const girlL = make3DShowgirl(m.accent, 0xff2e63);
  girlL.position.set(-cabW / 2 - 1.15, -0.4, 0.45);
  girlL.rotation.y = 0.38;
  const girlR = make3DShowgirl(0x00e5ff, 0x9333ea);
  girlR.position.set(cabW / 2 + 1.15, -0.4, 0.45);
  girlR.rotation.y = -0.38;
  scene.add(girlL, girlR);

  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.15 });
  const spawnWinBurst = (count) => {
    for (let i = 0; i < count; i++) {
      const c = new THREE.Mesh(coinGeo, coinMat);
      c.position.set((Math.random() - 0.5) * 1.4, 0.2, 0.8);
      scene.add(c);
      coins.push({ m: c, vx: (Math.random() - 0.5) * 0.16, vy: 0.16 + Math.random() * 0.16, vz: 0.05 + Math.random() * 0.1, life: 75 });
    }
  };

  let spinning = false, bellEnergy = 0, leverPull = 0;

  spinBtn.addEventListener('click', () => {
    if (spinning) return;
    if (state.gold < bet) { msg.textContent = 'Not enough Gold! Mine & sell gems first.'; sfx.hurt(); return; }
    state.gold -= bet;
    recordCasinoSpin();
    onHudUpdate();
    spinning = true;
    leverPull = 1.0;
    spinBtn.disabled = true;
    msg.textContent = `Spinning ${m.lines}-Line ${m.name.split('(')[0].trim()}...`;
    sfx.coin();

    const N = m.syms.length;
    const results = [];
    const baseSym = Math.floor(Math.random() * N);
    for (let i = 0; i < m.reels; i++) {
      if (i > 0 && Math.random() < Math.min(0.42, 0.14 + luck.winBoost)) {
        results.push(baseSym);
      } else {
        results.push(Math.floor(Math.random() * N));
      }
    }

    const now = performance.now();
    reels.forEach((r, i) => {
      r.spinning = true;
      r.speed = 0.42 + i * 0.04;
      r.stopAt = now + 750 + i * 260;
      r.targetAngle = ((results[i] + 0.5) / N) * Math.PI * 2;
    });

    setTimeout(() => {
      const counts = {};
      results.forEach((idx) => { counts[idx] = (counts[idx] || 0) + 1; });
      let bestSym = 0, bestCount = 0;
      Object.entries(counts).forEach(([k, v]) => { if (v > bestCount) { bestCount = v; bestSym = Number(k); } });

      let payout = 0;
      const isJackpotSym = bestSym >= N - 2;
      if (bestCount >= m.reels) {
        payout = Math.round(bet * (isJackpotSym ? 18 : 9) * m.mult * luck.payoutMult);
      } else if (bestCount >= 3) {
        payout = Math.round(bet * (isJackpotSym ? 5 : 2.5) * m.mult * luck.payoutMult);
      } else if (bestCount === 2 && m.reels === 3 && Math.random() < 0.45 + luck.winBoost) {
        payout = Math.round(bet * 1.4 * luck.payoutMult);
      }

      if (payout > 0) {
        addGold(payout);
        saveState();
        onHudUpdate();
        bellEnergy = 1.6;
        spawnWinBurst(bestCount >= m.reels ? 42 : 18);
        sfx.jackpot();
        const lineTxt = results.map((i) => m.syms[i]).join(' ');
        msg.style.color = '#00ff9d';
        msg.textContent = `${lineTxt} — ${bestCount >= m.reels ? '🔥 MEGA JACKPOT!' : '✨ WINNER!'} +${payout.toLocaleString()}g!`;
      } else {
        msg.style.color = '#fbbf24';
        msg.textContent = `${results.map((i) => m.syms[i]).join(' ')} — Close! Spin again!`;
      }
      spinning = false;
      spinBtn.disabled = false;
    }, 850 + m.reels * 260);
  });

  function animate(now) {
    casinoRaf = requestAnimationFrame(animate);
    const t = now * 0.001;

    const activeBulb = Math.floor(t * (bellEnergy > 0.1 ? 16 : 6)) % bulbs.length;
    bulbs.forEach((bm, i) => {
      bm.emissiveIntensity = (i === activeBulb || i === (activeBulb + 4) % bulbs.length) ? 2.2 : 0.25;
    });

    spotL.position.x = -3.2 + Math.sin(t * 1.5) * 1.2;
    spotR.position.x =  3.2 + Math.cos(t * 1.5) * 1.2;

    if (leverPull > 0.01) {
      leverPull *= 0.88;
      leverPivot.rotation.x = Math.sin(leverPull * Math.PI) * 1.1;
    } else leverPivot.rotation.x = 0;

    if (bellEnergy > 0.02) {
      bellEnergy *= 0.975;
      bellL.rotation.z = Math.sin(t * 24) * 0.55 * bellEnergy;
      bellR.rotation.z = -Math.sin(t * 24) * 0.55 * bellEnergy;
    } else {
      bellL.rotation.z = Math.sin(t * 2) * 0.06;
      bellR.rotation.z = -Math.sin(t * 2) * 0.06;
    }

    [girlL, girlR].forEach((g, idx) => {
      const dir = idx === 0 ? 1 : -1;
      g.position.y = -0.4 + Math.abs(Math.sin(t * (bellEnergy > 0.1 ? 9 : 3.5) + idx)) * 0.08;
      const aL = g.getObjectByName('armL'), aR = g.getObjectByName('armR');
      if (aL) aL.rotation.z = Math.sin(t * 4.5 + idx) * 0.35;
      if (aR) aR.rotation.z = -Math.sin(t * 4.5 + idx) * 0.35 * dir;
    });

    reels.forEach((r) => {
      if (r.spinning) {
        if (now < r.stopAt) {
          r.mesh.rotation.x += r.speed;
        } else {
          r.spinning = false;
          r.mesh.rotation.x = r.targetAngle;
          sfx.rockBreak();
        }
      }
    });

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.m.position.x += c.vx; c.m.position.y += c.vy; c.m.position.z += c.vz;
      c.vy -= 0.009;
      c.m.rotation.x += 0.25; c.m.rotation.z += 0.18;
      if (--c.life <= 0) { scene.remove(c.m); coins.splice(i, 1); }
    }

    renderer.render(scene, camera);
  }
  casinoRaf = requestAnimationFrame(animate);
}

function render3DWheel(container, onHudUpdate, luck) {
  const nums = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

  const stageWrap = document.createElement('div');
  stageWrap.style.cssText = 'position:relative;width:100%;height:240px;border-radius:14px;overflow:hidden;border:2px solid #fde047;background:#0a2618;flex-shrink:0;';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  stageWrap.appendChild(canvas);
  container.appendChild(stageWrap);

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:900;font-size:13px;color:#fde047;';
  msg.textContent = 'Pick Red, Black, or Green 0 and spin the 3D Wheel!';
  container.appendChild(msg);

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;';
  container.appendChild(btnRow);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x062014);
  const camera = new THREE.PerspectiveCamera(42, (stageWrap.clientWidth || 340) / 240, 0.1, 40);
  camera.position.set(0, 4.4, 3.6);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageWrap.clientWidth || 340, 240, false);
  casinoRenderer = renderer;

  scene.add(new THREE.HemisphereLight(0xfffbeb, 0x052e16, 1.1));
  const dl = new THREE.DirectionalLight(0xffffff, 1.5);
  dl.position.set(3, 7, 4);
  scene.add(dl);

  const bowl = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.26, 14, 48),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, metalness: 0.35, roughness: 0.25 })
  );
  bowl.rotation.x = Math.PI / 2;
  scene.add(bowl);

  const wheelGroup = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.88, 1.88, 0.16, 48),
    new THREE.MeshStandardMaterial({ map: makeRouletteTexture(nums), roughness: 0.25, metalness: 0.15 })
  );
  const turret = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.65, 16),
    new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.9, roughness: 0.15 })
  );
  turret.position.y = 0.38;
  wheelGroup.add(disc, turret);
  scene.add(wheelGroup);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.3, roughness: 0.1 })
  );
  ball.position.set(1.5, 0.18, 0);
  scene.add(ball);

  let wSpeed = 0.015, bAngle = 0, bSpeed = 0, bRad = 1.65, spinning = false;

  const spinWheel = (choice) => {
    if (spinning) return;
    if (state.gold < bet) { msg.textContent = 'Not enough Gold!'; sfx.hurt(); return; }
    state.gold -= bet;
    recordCasinoSpin();
    onHudUpdate();
    spinning = true;
    wSpeed = 0.16; bSpeed = -0.28; bRad = 1.82;
    sfx.coin();
    msg.textContent = `Spinning for ${choice.toUpperCase()}...`;

    setTimeout(() => {
      let winNum = nums[Math.floor(Math.random() * nums.length)];
      const isMatch = (n) => choice === 'green' ? n === 0 : choice === 'red' ? reds.has(n) : (n !== 0 && !reds.has(n));
      if (!isMatch(winNum) && Math.random() < luck.winBoost) {
        winNum = choice === 'green' ? 0 : choice === 'red' ? 7 : 8;
      }
      const color = winNum === 0 ? 'GREEN' : reds.has(winNum) ? 'RED' : 'BLACK';
      if (isMatch(winNum)) {
        const mult = choice === 'green' ? 18 : 2;
        const win = Math.round(bet * mult * luck.payoutMult);
        addGold(win);
        saveState();
        onHudUpdate();
        sfx.jackpot();
        msg.style.color = '#00ff9d';
        msg.textContent = `🎯 Landed on ${winNum} ${color}! WON +${win.toLocaleString()}g!`;
      } else {
        msg.style.color = '#f87171';
        msg.textContent = `Landed on ${winNum} ${color}. Try again!`;
      }
      spinning = false;
    }, 1800);
  };

  [['red', '🔴 Red (2×)', '#dc2626'], ['black', '⚫ Black (2×)', '#1e293b'], ['green', '🟢 0 (18×)', '#059669']].forEach(([c, label, bg]) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = `background:${bg};color:#fff;padding:12px 6px;border:1px solid #fde047;`;
    b.textContent = label;
    b.addEventListener('click', () => spinWheel(c));
    btnRow.appendChild(b);
  });

  function animate() {
    casinoRaf = requestAnimationFrame(animate);
    wheelGroup.rotation.y += wSpeed;
    if (spinning) {
      wSpeed = Math.max(0.02, wSpeed * 0.985);
      bSpeed *= 0.978;
      bAngle += bSpeed;
      bRad = Math.max(1.38, bRad - 0.004);
    } else {
      bAngle += wSpeed;
    }
    ball.position.set(Math.cos(bAngle) * bRad, 0.18, Math.sin(bAngle) * bRad);
    renderer.render(scene, camera);
  }
  casinoRaf = requestAnimationFrame(animate);
}

function renderBlackjack(container, onHudUpdate, luck) {
  const table = document.createElement('div');
  table.style.cssText = 'background:radial-gradient(circle at 50% 20%,#065f46,#022c22);border:3px solid #fde047;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;box-shadow:inset 0 0 30px rgba(0,0,0,0.6);';
  const dArea = document.createElement('div');
  const pArea = document.createElement('div');
  const status = document.createElement('div');
  status.style.cssText = 'text-align:center;font-weight:900;font-size:14px;color:#fde047;';
  const acts = document.createElement('div');
  acts.style.cssText = 'display:flex;gap:8px;justify-content:center;';
  table.append(dArea, pArea, status, acts);
  container.appendChild(table);

  const suits = ['♠', '♥', '♦', '♣'], vals = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const draw = () => ({ s: suits[Math.floor(Math.random() * 4)], v: vals[Math.floor(Math.random() * 13)] });
  const score = (hand) => {
    let t = 0, a = 0;
    for (const c of hand) { if (c.v === 'A') { t += 11; a++; } else if ('JQK'.includes(c.v)) t += 10; else t += Number(c.v); }
    while (t > 21 && a > 0) { t -= 10; a--; }
    return t;
  };
  const renderHand = (el, title, hand, hideFirst = false) => {
    el.innerHTML = `<div style="font-size:11px;font-weight:800;color:#a7f3d0;margin-bottom:5px;">${title}${hideFirst ? '' : ` (${score(hand)})`}</div>`;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
    hand.forEach((c, i) => {
      const card = document.createElement('div');
      const red = c.s === '♥' || c.s === '♦';
      card.style.cssText = hideFirst && i === 0
        ? 'width:48px;height:68px;border-radius:8px;background:linear-gradient(135deg,#1d4ed8,#1e1b4b);border:2px solid #fde047;display:flex;align-items:center;justify-content:center;font-size:20px;'
        : `width:48px;height:68px;border-radius:8px;background:#fff;color:${red ? '#dc2626' : '#0f172a'};border:2px solid #cbd5e1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:16px;box-shadow:0 3px 8px rgba(0,0,0,0.4);`;
      card.textContent = hideFirst && i === 0 ? '🂠' : `${c.v}${c.s}`;
      row.appendChild(card);
    });
    el.appendChild(row);
  };

  let dealer = [], player = [], inRound = false;

  const showDeal = () => {
    acts.innerHTML = '';
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = 'flex:1;padding:12px;font-size:14px;';
    b.textContent = `🃏 Deal Hand (${bet}g)`;
    b.addEventListener('click', () => {
      if (state.gold < bet) { status.textContent = 'Not enough Gold!'; sfx.hurt(); return; }
      state.gold -= bet;
      recordCasinoSpin();
      onHudUpdate();
      inRound = true;
      dealer = [draw(), draw()];
      player = [draw(), draw()];
      sfx.coin();
      updateTable();
    });
    acts.appendChild(b);
  };

  const finish = () => {
    inRound = false;
    while (score(dealer) < 17) dealer.push(draw());
    const ps = score(player), ds = score(dealer);
    renderHand(dArea, 'Dealer', dealer, false);
    renderHand(pArea, 'Your Hand', player, false);
    if (ps > 21) {
      status.style.color = '#f87171'; status.textContent = 'BUST! Dealer wins.';
    } else if (ds > 21 || ps > ds) {
      const win = Math.round(bet * (ps === 21 && player.length === 2 ? 2.5 : 2) * luck.payoutMult);
      addGold(win); saveState(); onHudUpdate(); sfx.jackpot();
      status.style.color = '#00ff9d'; status.textContent = `🎉 YOU WIN +${win.toLocaleString()}g!`;
    } else if (ps === ds) {
      addGold(bet); saveState(); onHudUpdate();
      status.style.color = '#fde047'; status.textContent = 'PUSH — Bet returned.';
    } else {
      status.style.color = '#f87171'; status.textContent = 'Dealer wins.';
    }
    showDeal();
  };

  const updateTable = () => {
    renderHand(dArea, 'Dealer', dealer, true);
    renderHand(pArea, 'Your Hand', player, false);
    if (score(player) >= 21) { finish(); return; }
    status.style.color = '#fde047';
    status.textContent = 'Hit or Stand?';
    acts.innerHTML = '';
    const hit = document.createElement('button');
    hit.className = 'act-btn'; hit.style.flex = '1'; hit.textContent = '➕ Hit';
    hit.addEventListener('click', () => { player.push(draw()); sfx.coin(); updateTable(); });
    const stand = document.createElement('button');
    stand.className = 'act-btn'; stand.style.cssText = 'flex:1;background:#38bdf8;color:#031520;'; stand.textContent = '✋ Stand';
    stand.addEventListener('click', finish);
    acts.append(hit, stand);
  };

  status.textContent = 'VIP Blackjack · Pays 2.5× on Natural 21 + Tavern Luck!';
  showDeal();
}
