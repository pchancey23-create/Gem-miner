import * as THREE from 'three';
import { state, saveState, addGold, getCasinoLuck, recordCasinoSpin } from './economy.js?v=14';
import { sfx } from './sfx.js?v=1';

let casinoRenderer = null;
let casinoRaf = null;
let casinoTab = 'slots';
let selectedMachine = 0;
let betPerLine = 1;
let activeCharm = 0;
let freeSpinsLeft = 0;

const PAYLINES_20 = [
  [1,1,1,1,1], [0,0,0,0,0], [2,2,2,2,2], [0,1,2,1,0], [2,1,0,1,2],
  [0,0,1,0,0], [2,2,1,2,2], [1,0,0,0,1], [1,2,2,2,1], [0,1,1,1,0],
  [2,1,1,1,2], [1,0,1,2,1], [1,2,1,0,1], [0,1,0,1,0], [2,1,2,1,2],
  [0,2,0,2,0], [2,0,2,0,2], [1,1,0,1,1], [1,1,2,1,1], [0,2,2,2,0]
];

const MACHINES = [
  {
    id: 'cool_cats', name: '1. 🐱 Cool Cats Jazz (5×3 · 20-Line · Free Spins + 5-Cat Bonus!)',
    reels: 5, lines: 20, stage: 'jazz', accent: 0xf472b6, trim: 0xfde047, bg: 0x160a2e, mult: 1.5,
    syms: ['🐾', '🐟', '🎺', '🕶️', '🎷', '🎤', '🐱'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🎷 COOL CATS LIVE JAZZ BONUS!',
    bonusSub: 'Pick performing cats for Win Multipliers + Letters! Spell a cat\'s full name to win their Gold Jackpot!',
    bonusActors: [
      { name: 'JAZZ',  icon: '🐱🎷', stageCol: '#ec4899', goldMult: 500 },
      { name: 'BEPOP', icon: '😼🎺', stageCol: '#38bdf8', goldMult: 750 },
      { name: 'CLEO',  icon: '😻🎤', stageCol: '#a855f7', goldMult: 600 },
      { name: 'DUKE',  icon: '🦁🎹', stageCol: '#f59e0b', goldMult: 650 },
      { name: 'SATCH', icon: '🐯🥁', stageCol: '#10b981', goldMult: 1000 }
    ]
  },
  {
    id: 'vegas_vip', name: '2. 👑 Vegas Grand VIP (5×3 · 20-Line · Showgirl Bonus)',
    reels: 5, lines: 20, stage: 'vegas', accent: 0xfde047, trim: 0xff2e63, bg: 0x29071c, mult: 2.0,
    syms: ['🍒', '🔔', '🎲', '💎', '🍾', '👑', '7️⃣'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '💃 VEGAS SHOWGIRL VAULT BONUS!',
    bonusSub: 'Pick VIP performers for Multipliers & Letters! Spell a name to crack their Jackpot!',
    bonusActors: [
      { name: 'LOLA',  icon: '💃✨', stageCol: '#f43f5e', goldMult: 600 },
      { name: 'RUBY',  icon: '💃💎', stageCol: '#ef4444', goldMult: 700 },
      { name: 'GOLD',  icon: '💃👑', stageCol: '#eab308', goldMult: 850 },
      { name: 'DIVA',  icon: '💃🌟', stageCol: '#d946ef', goldMult: 750 },
      { name: 'VEGAS', icon: '💃🎰', stageCol: '#06b6d4', goldMult: 1200 }
    ]
  },
  {
    id: 'pharaoh', name: '3. 🏺 Pharaoh Tomb (5×3 · 15-Line · Pyramid Bonus)',
    reels: 5, lines: 15, stage: 'egypt', accent: 0xfbbf24, trim: 0x38bdf8, bg: 0x261704, mult: 1.8,
    syms: ['🪲', '🐍', '👁️', '🏺', '☀️', '⚱️', '👑'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🏺 PHARAOH TOMB TREASURE BONUS!',
    bonusSub: 'Open golden sarcophagi for Multipliers & Hieroglyph Letters!',
    bonusActors: [
      { name: 'RA',    icon: '☀️🏺', stageCol: '#f59e0b', goldMult: 450 },
      { name: 'ISIS',  icon: '👁️🏺', stageCol: '#38bdf8', goldMult: 650 },
      { name: 'TUT',   icon: '👑🏺', stageCol: '#eab308', goldMult: 550 },
      { name: 'NILE',  icon: '🐍🏺', stageCol: '#10b981', goldMult: 700 },
      { name: 'ANUBIS',icon: '🐺🏺', stageCol: '#a855f7', goldMult: 1300 }
    ]
  },
  {
    id: 'dragon', name: '4. 🐉 Dragon Emperor (5×3 · 20-Line · Pearl Bonus)',
    reels: 5, lines: 20, stage: 'dragon', accent: 0xef4444, trim: 0xfde047, bg: 0x300606, mult: 2.2,
    syms: ['🏮', '🪙', '🎋', '🔥', '🧧', '🔮', '🐉'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🐉 DRAGON PEARL SANCTUARY BONUS!',
    bonusSub: 'Tap imperial dragons for Multipliers & Letters to unlock Dragon Gold!',
    bonusActors: [
      { name: 'JADE',  icon: '🐉💚', stageCol: '#10b981', goldMult: 650 },
      { name: 'FIRE',  icon: '🐉🔥', stageCol: '#ef4444', goldMult: 700 },
      { name: 'GOLD',  icon: '🐉✨', stageCol: '#f59e0b', goldMult: 800 },
      { name: 'LUCK',  icon: '🐉🏮', stageCol: '#ec4899', goldMult: 750 },
      { name: 'EMPIRE',icon: '🐉👑', stageCol: '#8b5cf6', goldMult: 1400 }
    ]
  },
  {
    id: 'sakura', name: '5. 🌸 Sakura Fortune (5×3 · 10-Line · Lantern Bonus)',
    reels: 5, lines: 10, stage: 'sakura', accent: 0xff85c0, trim: 0xfef08a, bg: 0x2b0a22, mult: 1.6,
    syms: ['🌸', '🍵', '🎐', '🦊', '⛩️', '🏮', '👘'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🌸 SAKURA FESTIVAL LANTERN BONUS!',
    bonusSub: 'Light festival performers for Multipliers & Letters!',
    bonusActors: [
      { name: 'HANA',  icon: '🌸👘', stageCol: '#f472b6', goldMult: 550 },
      { name: 'KITS',  icon: '🦊🏮', stageCol: '#fb923c', goldMult: 600 },
      { name: 'YUKI',  icon: '❄️🌸', stageCol: '#38bdf8', goldMult: 650 },
      { name: 'KAZE',  icon: '🎐✨', stageCol: '#34d399', goldMult: 700 },
      { name: 'SHOGUN',icon: '⛩️👑', stageCol: '#fde047', goldMult: 1200 }
    ]
  },
  {
    id: 'cosmic', name: '6. 🪐 Cosmic Jackpot (5×3 · 20-Line · Galaxy Bonus)',
    reels: 5, lines: 20, stage: 'space', accent: 0x00ffd5, trim: 0x818cf8, bg: 0x080726, mult: 2.5,
    syms: ['⭐', '☄️', '🛸', '🚀', '🌌', '🪐', '👽'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🪐 COSMIC ALIEN CONCERT BONUS!',
    bonusSub: 'Pick galactic planets for Multipliers & Cosmic Letters!',
    bonusActors: [
      { name: 'MARS',  icon: '🔴🚀', stageCol: '#ef4444', goldMult: 650 },
      { name: 'NOVA',  icon: '🌟🛸', stageCol: '#38bdf8', goldMult: 750 },
      { name: 'ZAP',   icon: '👽⚡', stageCol: '#22c55e', goldMult: 550 },
      { name: 'MOON',  icon: '🌙✨', stageCol: '#a855f7', goldMult: 700 },
      { name: 'GALAXY',icon: '🌌👑', stageCol: '#fde047', goldMult: 1500 }
    ]
  },
  {
    id: 'clover', name: '7. 🍀 Emerald Clover (5×3 · 9-Line · Leprechaun Bonus)',
    reels: 5, lines: 9, stage: 'irish', accent: 0x00ff9d, trim: 0xfde047, bg: 0x042617, mult: 1.4,
    syms: ['🍀', '🍺', '🎻', '🌈', '🎩', '🪙', '💚'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🍀 POT O\' GOLD BONUS!',
    bonusSub: 'Pick lucky leprechauns for Multipliers & Letters!',
    bonusActors: [
      { name: 'LUCK',  icon: '🍀🎩', stageCol: '#10b981', goldMult: 550 },
      { name: 'GOLD',  icon: '🪙🌈', stageCol: '#eab308', goldMult: 650 },
      { name: 'PINT',  icon: '🍺🎻', stageCol: '#f59e0b', goldMult: 500 },
      { name: 'SHAM',  icon: '💚✨', stageCol: '#22c55e', goldMult: 600 },
      { name: 'IRISH', icon: '🌈👑', stageCol: '#38bdf8', goldMult: 950 }
    ]
  },
  {
    id: 'bell_forge', name: '8. 🔔 Golden Bell Forge (5×3 · 12-Line · Anvil Bonus)',
    reels: 5, lines: 12, stage: 'forge', accent: 0xff7b00, trim: 0xfde047, bg: 0x261004, mult: 1.7,
    syms: ['⚒️', '🔥', '🪙', '💎', '⚡', '🔔', '7️⃣'],
    fsSym: 4, bonusSym: 5, wildSym: 6,
    bonusTitle: '🔔 GOLDEN BELL FORGE BONUS!',
    bonusSub: 'Ring molten bells for Multipliers & Letters!',
    bonusActors: [
      { name: 'RING',  icon: '🔔🔥', stageCol: '#f97316', goldMult: 600 },
      { name: 'DING',  icon: '🔔⚡', stageCol: '#eab308', goldMult: 600 },
      { name: 'GOLD',  icon: '🔔🪙', stageCol: '#fde047', goldMult: 750 },
      { name: 'HEAT',  icon: '🔥⚒️', stageCol: '#ef4444', goldMult: 650 },
      { name: 'FORGE', icon: '👑🔔', stageCol: '#38bdf8', goldMult: 1100 }
    ]
  }
];

export function disposeCasino() {
  if (casinoRaf) { cancelAnimationFrame(casinoRaf); casinoRaf = null; }
  if (casinoRenderer) { casinoRenderer.dispose(); casinoRenderer = null; }
}

function makeReelTexture(syms, accentHex) {
  const N = syms.length, stopW = 160, W = stopW * N, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#e2e8f0'); bgGrad.addColorStop(0.15, '#ffffff'); bgGrad.addColorStop(0.5, '#fffbeb'); bgGrad.addColorStop(0.85, '#ffffff'); bgGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, W, H);
  const accCss = '#' + accentHex.toString(16).padStart(6, '0');

  for (let i = 0; i < N; i++) {
    const cx = i * stopW + stopW / 2, cy = H / 2;
    ctx.fillStyle = '#d97706'; ctx.fillRect(i * stopW, 0, 4, H);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 2);
    ctx.fillStyle = i === N - 1 ? '#3b0764' : i >= N - 3 ? '#082f49' : '#1e1b4b';
    ctx.strokeStyle = i >= N - 3 ? '#fde047' : accCss; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(-84, -62, 168, 124, 18); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 84px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
    ctx.fillText(syms[i], 0, 4); ctx.restore();
  }
  ctx.fillStyle = '#b45309'; ctx.fillRect(0, 0, W, 12); ctx.fillRect(0, H - 12, W, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.wrapS = THREE.RepeatWrapping; tex.needsUpdate = true;
  return tex;
}

function buildStageProps(stage, accent) {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.15 });
  const neon = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.9, roughness: 0.2 });

  [-3.45, 3.45].forEach((sideX, idx) => {
    const prop = new THREE.Group();
    prop.position.set(sideX, -0.35, 0.45);
    prop.rotation.y = idx === 0 ? 0.35 : -0.35;
    prop.name = 'dancer';

    if (stage === 'jazz') {
      const suit = new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x7e22ce : 0x0284c7, roughness: 0.3 });
      const fur = new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xf97316 : 0xfde047, roughness: 0.4 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 8, 12), suit); body.position.y = 0.72;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), fur); head.position.y = 1.32;
      [-0.14, 0.14].forEach((ex) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), fur); ear.position.set(ex, 1.56, 0); prop.add(ear); });
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0x090d16 })); shades.position.set(0, 1.34, 0.22);
      const sax = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14, Math.PI * 1.2), gold); sax.position.set(0.22, 0.95, 0.22); sax.rotation.z = -0.6;
      prop.add(body, head, shades, sax);
    } else if (stage === 'egypt') {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.15, 4), gold); pyr.position.y = 0.58; pyr.rotation.y = Math.PI / 4;
      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), neon); eye.position.y = 1.55; eye.name = 'spin';
      prop.add(pyr, eye);
    } else if (stage === 'dragon') {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.6, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 })); pil.position.y = 0.8;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), gold); pearl.position.y = 1.92;
      prop.add(pil, pearl);
    } else if (stage === 'space') {
      const pl = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), neon); pl.position.y = 1.15;
      const rg = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 28), gold); rg.position.y = 1.15; rg.rotation.x = 1.2; rg.name = 'spin';
      prop.add(pl, rg);
    } else {
      const dress = new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xff2e63 : 0x9333ea, metalness: 0.5, roughness: 0.2 });
      const skin = new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.35 });
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 14), dress); skirt.position.y = 0.72;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), skin); head.position.y = 1.38;
      for (let i = -2; i <= 2; i++) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), i % 2 === 0 ? neon : gold);
        f.position.set(i * 0.11, 1.72, -0.05); f.rotation.z = -i * 0.25; prop.add(f);
      }
      prop.add(skirt, head);
    }
    g.add(prop);
  });
  return g;
}

function makeRouletteTexture(nums) {
  const S = 512, c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d'), cx = S / 2, cy = S / 2, R = S / 2 - 4;
  const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const step = (Math.PI * 2) / nums.length;
  for (let i = 0; i < nums.length; i++) {
    const a0 = i * step, a1 = a0 + step, n = nums[i];
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath();
    ctx.fillStyle = n === 0 ? '#10b981' : reds.has(n) ? '#dc2626' : '#0f172a';
    ctx.fill(); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + step / 2);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), R * 0.82, 0); ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

export function renderCasino(container, onHudUpdate) {
  disposeCasino();
  container.innerHTML = '';
  const luck = getCasinoLuck();

  const nav = document.createElement('div'); nav.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;';
  [['slots', '🎰 3D Slots'], ['wheel', '🎡 3D Wheel'], ['blackjack', '🃏 Blackjack']].forEach(([id, label]) => {
    const b = document.createElement('button'); b.className = 'act-btn'; b.textContent = label;
    b.style.cssText = casinoTab === id ? 'background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;padding:8px 4px;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;padding:8px 4px;';
    b.addEventListener('click', () => { casinoTab = id; renderCasino(container, onHudUpdate); });
    nav.appendChild(b);
  });
  container.appendChild(nav);

  const m = MACHINES[selectedMachine];
  const totalBet = casinoTab === 'slots' ? betPerLine * m.lines : betPerLine * 10;

  const topBar = document.createElement('div');
  topBar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;background:#131b2e;border:1px solid #24324d;border-radius:10px;padding:7px 10px;font-size:11px;';
  const luckBadge = document.createElement('div');
  luckBadge.innerHTML = luck.luckPct > 0 ? `<span style="color:#00ff9d;font-weight:900;">🏮 Luck: +${luck.luckPct}% (${luck.payoutMult.toFixed(2)}×)</span>` : `<span style="color:#94a3b8;">Build <strong>Tavern & Izakaya</strong> for +10% Luck/lv!</span>`;
  const betWrap = document.createElement('div'); betWrap.style.cssText = 'display:flex;align-items:center;gap:4px;flex-wrap:wrap;';
  betWrap.innerHTML = `<span style="color:#94a3b8;font-weight:700;">${casinoTab === 'slots' ? 'Bet/Line:' : 'Unit:'}</span>`;
  [1, 2, 5, 10, 25, 50].forEach((amt) => {
    const bb = document.createElement('button'); bb.textContent = `${amt}g`;
    bb.style.cssText = betPerLine === amt ? 'background:#fde047;color:#1c1003;border:none;border-radius:6px;padding:4px 7px;font-weight:900;font-size:11px;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:6px;padding:4px 7px;font-weight:700;font-size:11px;';
    bb.addEventListener('click', () => { betPerLine = amt; renderCasino(container, onHudUpdate); });
    betWrap.appendChild(bb);
  });
  topBar.append(luckBadge, betWrap); container.appendChild(topBar);

  if (casinoTab === 'slots') render3DSlots(container, onHudUpdate, luck);
  else if (casinoTab === 'wheel') render3DWheel(container, onHudUpdate, luck, totalBet);
  else renderBlackjack(container, onHudUpdate, luck, totalBet);
}

function openBonusModal(parent, machine, picksCount, baseWin, luck, onHudUpdate, onDone) {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(9,6,24,0.96);display:flex;flex-direction:column;gap:10px;padding:14px;overflow-y:auto;';
  let picksLeft = picksCount, totalMult = 1;
  const spelled = {}, wonCats = new Set(), actors = machine.bonusActors;
  actors.forEach((a) => { spelled[a.name] = new Set(); });

  const header = document.createElement('div'); header.style.cssText = 'text-align:center;';
  header.innerHTML = `<div style="font-size:18px;font-weight:900;color:#fde047;">${machine.bonusTitle}</div><div style="font-size:12px;color:#cbd5e1;margin-top:3px;">${machine.bonusSub}</div>`;
  const hud = document.createElement('div'); hud.style.cssText = 'display:flex;justify-content:space-around;background:#1e1b4b;border:1px solid #fde047;border-radius:10px;padding:8px;font-size:13px;font-weight:900;';
  const log = document.createElement('div'); log.style.cssText = 'text-align:center;font-size:13px;font-weight:800;color:#00ff9d;min-height:22px;';
  log.textContent = `Tap any performing star below! You have ${picksLeft} picks!`;
  const stageGrid = document.createElement('div'); stageGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:8px;margin-top:4px;';
  const doneBtn = document.createElement('button'); doneBtn.className = 'act-btn';
  doneBtn.style.cssText = 'display:none;width:100%;padding:13px;font-size:15px;background:linear-gradient(180deg,#00ff9d,#10b981);color:#03150e;';

  const allLettersPool = Array.from(new Set(actors.map((a) => a.name).join('').split('')));
  const pickedSet = new Set();

  const renderStage = () => {
    const bonusBase = Math.max(20, baseWin || betPerLine * machine.lines);
    let catJackpotGold = 0;
    actors.forEach((a) => { if (wonCats.has(a.name)) catJackpotGold += Math.round(a.goldMult * betPerLine * luck.payoutMult); });
    const estTotal = Math.round(bonusBase * totalMult * luck.payoutMult) + catJackpotGold;

    hud.innerHTML = `<span style="color:#38bdf8;">🎯 Picks Left: ${picksLeft}</span><span style="color:#fde047;">⚡ Mult: ${totalMult}×</span><span style="color:#00ff9d;">💰 Bonus: ${estTotal.toLocaleString()}g</span>`;
    stageGrid.innerHTML = '';

    actors.forEach((a, idx) => {
      const card = document.createElement('button');
      const isPicked = pickedSet.has(idx), isComplete = wonCats.has(a.name);
      const prizeGold = Math.round(a.goldMult * betPerLine * luck.payoutMult);
      const lettersHtml = a.name.split('').map((ch) => {
        const lit = spelled[a.name].has(ch);
        return `<span style="display:inline-block;padding:2px 4px;margin:0 1px;border-radius:4px;font-size:11px;font-weight:900;background:${lit ? '#fde047' : '#0f172a'};color:${lit ? '#1c1003' : '#64748b'};border:1px solid ${lit ? '#fff' : '#334155'};">${ch}</span>`;
      }).join('');

      card.style.cssText = `background:${isComplete ? 'linear-gradient(180deg,#065f46,#022c22)' : isPicked ? '#1e293b' : 'linear-gradient(180deg,#2e1065,#170a33)'};border:2px solid ${isComplete ? '#00ff9d' : isPicked ? '#64748b' : a.stageCol};border-radius:12px;padding:10px 6px;color:#fff;display:flex;flex-direction:column;align-items:center;gap:5px;`;
      card.disabled = isPicked || picksLeft <= 0;
      card.innerHTML = `<div>${lettersHtml}</div><div style="font-size:11px;font-weight:900;color:#fde047;">${isComplete ? '🎉 WON ' : ''}${prizeGold.toLocaleString()}g</div><div style="font-size:34px;line-height:1.1;margin:4px 0;">${a.icon}</div><div style="font-size:10px;font-weight:800;color:${isPicked ? '#94a3b8' : '#38bdf8'};">${isPicked ? 'PERFORMED ✓' : 'TAP TO PICK!'}</div>`;

      card.addEventListener('click', () => {
        if (pickedSet.has(idx) || picksLeft <= 0) return;
        pickedSet.add(idx); picksLeft--; sfx.jackpot();
        const addMult = 2 + Math.floor(Math.random() * 5);
        totalMult += addMult;
        const awarded = [];
        const missingOwn = a.name.split('').filter((ch) => !spelled[a.name].has(ch));
        for (let k = 0; k < 2 && missingOwn.length > 0; k++) awarded.push(missingOwn.splice(Math.floor(Math.random() * missingOwn.length), 1)[0]);
        awarded.push(allLettersPool[Math.floor(Math.random() * allLettersPool.length)]);

        const newlyWon = [];
        awarded.forEach((ch) => {
          actors.forEach((act) => {
            if (act.name.includes(ch)) spelled[act.name].add(ch);
            if (act.name.split('').every((c) => spelled[act.name].has(c)) && !wonCats.has(act.name)) { wonCats.add(act.name); newlyWon.push(act.name); }
          });
        });
        log.textContent = `${a.name} performed! +${addMult}× Mult · Letters: [${awarded.join(', ')}]` + (newlyWon.length ? ` 🎉 SPELLED ${newlyWon.join(' & ')} JACKPOT!!` : '');
        renderStage();

        if (picksLeft <= 0) {
          let finalJackpot = 0;
          actors.forEach((act) => { if (wonCats.has(act.name)) finalJackpot += Math.round(act.goldMult * betPerLine * luck.payoutMult); });
          const finalTotal = Math.round(bonusBase * totalMult * luck.payoutMult) + finalJackpot;
          doneBtn.style.display = 'block';
          doneBtn.textContent = `💰 COLLECT ${finalTotal.toLocaleString()}g BONUS!`;
          doneBtn.onclick = () => { addGold(finalTotal); saveState(); onHudUpdate(); overlay.remove(); onDone(finalTotal); };
        }
      });
      stageGrid.appendChild(card);
    });
  };
  overlay.append(header, hud, log, stageGrid, doneBtn);
  document.body.appendChild(overlay);
  renderStage();
}

function render3DSlots(container, onHudUpdate, luck) {
  const m = MACHINES[selectedMachine], spinCost = betPerLine * m.lines;

  const sel = document.createElement('select');
  sel.style.cssText = 'width:100%;background:#131b2e;color:#fde047;border:1px solid #f59e0b;border-radius:10px;padding:8px 10px;font-weight:800;font-size:12px;';
  MACHINES.forEach((mc, i) => { const opt = document.createElement('option'); opt.value = i; opt.textContent = mc.name; if (i === selectedMachine) opt.selected = true; sel.appendChild(opt); });
  sel.addEventListener('change', () => { selectedMachine = Number(sel.value); freeSpinsLeft = 0; renderCasino(container, onHudUpdate); });
  container.appendChild(sel);

  const infoBar = document.createElement('div');
  infoBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:#131b2e;border:1px solid #24324d;border-radius:10px;padding:5px 10px;font-size:11px;color:#cbd5e1;';
  infoBar.innerHTML = `<span>${m.syms[m.wildSym]}=Wild · ${m.syms[m.fsSym]}=Free Spins · ${m.syms[m.bonusSym]}=Bonus</span><span style="color:#fde047;font-weight:900;">${betPerLine}g × ${m.lines} Lines = ${spinCost}g</span>`;
  container.appendChild(infoBar);

  const stageWrap = document.createElement('div');
  stageWrap.style.cssText = 'position:relative;width:100%;height:245px;border-radius:14px;overflow:hidden;border:2px solid #fde047;box-shadow:0 0 24px rgba(251,191,36,0.35);background:#120520;flex-shrink:0;';
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'width:100%;height:100%;display:block;';
  stageWrap.appendChild(canvas); container.appendChild(stageWrap);

  const msg = document.createElement('div'); msg.style.cssText = 'text-align:center;font-weight:900;font-size:12px;color:#fde047;min-height:20px;';
  msg.textContent = freeSpinsLeft > 0 ? `🎉 ${freeSpinsLeft} FREE SPINS ACTIVE (2× Wins!)` : `Active: ${m.lines} Paylines (${spinCost}g/spin)`;
  container.appendChild(msg);

  const spinBtn = document.createElement('button'); spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'width:100%;padding:13px;font-size:15px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;';
  const updateSpinBtn = () => { spinBtn.textContent = freeSpinsLeft > 0 ? `🎉 FREE SPIN (${freeSpinsLeft} Left · 2×!)` : `🎰 SPIN ${m.lines} LINES (${spinCost.toLocaleString()}g)`; };
  updateSpinBtn(); container.appendChild(spinBtn);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(m.bg); scene.fog = new THREE.FogExp2(m.bg, 0.045);
  const camera = new THREE.PerspectiveCamera(42, (stageWrap.clientWidth || 340) / 245, 0.1, 60);
  camera.position.set(0, 1.55, 7.2); camera.lookAt(0, 1.05, 0);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(stageWrap.clientWidth || 340, 245, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.28;
  casinoRenderer = renderer;

  scene.add(new THREE.HemisphereLight(0xfffbeb, 0x3b0764, 1.05));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6); keyLight.position.set(3, 6, 7); scene.add(keyLight);
  const spotL = new THREE.PointLight(m.accent, 3.2, 14); spotL.position.set(-3.5, 3.5, 3.0);
  const spotR = new THREE.PointLight(0xfde047, 3.2, 14); spotR.position.set( 3.5, 3.5, 3.0);
  scene.add(spotL, spotR);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), new THREE.MeshStandardMaterial({ color: m.bg, metalness: 0.5, roughness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.4; scene.add(floor);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.09, 12, 48, Math.PI), new THREE.MeshStandardMaterial({ color: m.accent, emissive: m.accent, emissiveIntensity: 1.6 }));
  arch.position.set(0, 0, -2.2); scene.add(arch);

  const cab = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: m.trim, metalness: 0.85, roughness: 0.18 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e0b36, metalness: 0.4, roughness: 0.35 });
  const cabW = 4.9;
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.5, 2.65, 1.35), bodyMat); backBox.position.set(0, 1.12, -0.35);
  const baseTray = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.7, 0.34, 1.8), goldMat); baseTray.position.set(0, -0.22, 0.05);
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.7, 0.42, 1.55), goldMat); topHeader.position.set(0, 2.55, -0.2);
  cab.add(backBox, baseTray, topHeader);

  const bulbs = [], bulbGeo = new THREE.SphereGeometry(0.085, 10, 10);
  for (let i = 0; i < 9; i++) {
    const bm = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: m.accent, emissiveIntensity: 0.4 });
    const bMesh = new THREE.Mesh(bulbGeo, bm); bMesh.position.set(-cabW / 2 + (i * cabW) / 8, 2.55, 0.62);
    cab.add(bMesh); bulbs.push(bm);
  }

  const reelTex = makeReelTexture(m.syms, m.accent);
  const reelMat = new THREE.MeshStandardMaterial({ map: reelTex, roughness: 0.22, metalness: 0.08 });
  const reels = [], spacing = 0.94, startX = -((m.reels - 1) * spacing) / 2;
  for (let i = 0; i < m.reels; i++) {
    const geo = new THREE.CylinderGeometry(0.86, 0.86, 0.84, 36, 1, false); geo.rotateZ(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, reelMat); mesh.position.set(startX + i * spacing, 1.12, 0.02);
    mesh.rotation.x = ((i % m.syms.length + 0.5) / m.syms.length) * Math.PI * 2;
    cab.add(mesh); reels.push({ mesh, speed: 0, spinning: false, targetAngle: mesh.rotation.x, stopAt: 0 });
  }
  scene.add(cab);

  const props = buildStageProps(m.stage, m.accent); scene.add(props);

  const coins = [], coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.4, metalness: 0.9 });
  const spawnWinBurst = (count) => {
    for (let i = 0; i < count; i++) {
      const c = new THREE.Mesh(coinGeo, coinMat); c.position.set((Math.random() - 0.5) * 1.6, 0.2, 0.8); scene.add(c);
      coins.push({ m: c, vx: (Math.random() - 0.5) * 0.16, vy: 0.16 + Math.random() * 0.16, vz: 0.05 + Math.random() * 0.1, life: 70 });
    }
  };

  let spinning = false, hype = 0;
  spinBtn.addEventListener('click', () => {
    if (spinning) return;
    const isFree = freeSpinsLeft > 0;
    if (!isFree) {
      if (state.gold < spinCost) { msg.textContent = `Need ${spinCost}g (${betPerLine}g × ${m.lines} lines)!`; sfx.hurt(); return; }
      state.gold -= spinCost;
    } else freeSpinsLeft--;
    recordCasinoSpin(); onHudUpdate(); updateSpinBtn();
    spinning = true; spinBtn.disabled = true; msg.style.color = '#fde047';
    msg.textContent = isFree ? '🎉 Spinning FREE SPIN (2× Multiplier)...' : `Spinning ${m.lines} Paylines (${spinCost}g)...`;
    sfx.coin();

    const N = m.syms.length, midStops = [], baseSym = Math.floor(Math.random() * N);
    for (let r = 0; r < m.reels; r++) {
      if (r > 0 && Math.random() < Math.min(0.45, 0.14 + luck.winBoost)) midStops.push(baseSym);
      else midStops.push(Math.floor(Math.random() * N));
    }
    const grid = midStops.map((mid) => [(mid + 1) % N, mid, (mid - 1 + N) % N]);

    const now = performance.now();
    reels.forEach((r, i) => {
      r.spinning = true; r.speed = 0.44 + i * 0.04; r.stopAt = now + 700 + i * 240;
      r.targetAngle = ((midStops[i] + 0.5) / N) * Math.PI * 2;
    });

    setTimeout(() => {
      let totalWin = 0, linesWon = 0;
      const activeLines = PAYLINES_20.slice(0, m.lines);
      for (const pat of activeLines) {
        const symsOnLine = pat.map((row, col) => grid[col][row]);
        let target = symsOnLine.find((s) => s !== m.wildSym);
        if (target === undefined) target = m.wildSym;
        let streak = 0;
        for (const s of symsOnLine) { if (s === target || s === m.wildSym) streak++; else break; }
        if (streak >= 3) {
          linesWon++;
          const basePay = streak === 5 ? 25 : streak === 4 ? 8 : 2.5;
          const symBoost = target === m.wildSym ? 2.5 : target >= N - 3 ? 1.5 : 1;
          totalWin += Math.round(betPerLine * basePay * symBoost * m.mult * (isFree ? 2 : 1) * luck.payoutMult);
        }
      }
      const flat = grid.flat();
      const fsCount = flat.filter((s) => s === m.fsSym).length;
      const bonusCount = flat.filter((s) => s === m.bonusSym).length;

      if (totalWin > 0) { addGold(totalWin); saveState(); onHudUpdate(); hype = 1.6; spawnWinBurst(linesWon >= 4 ? 38 : 16); sfx.jackpot(); }
      const bonusTriggered = bonusCount >= 3 || Math.random() < (0.07 + luck.winBoost * 0.08);
      const fsTriggered = !bonusTriggered && (fsCount >= 3 || Math.random() < (0.08 + luck.winBoost * 0.08));

      if (fsTriggered) {
        const wonFs = 8 + Math.floor(Math.random() * 5);
        freeSpinsLeft += wonFs; sfx.jackpot(); msg.style.color = '#38bdf8';
        msg.textContent = `🎷 FREE SPINS TRIGGERED! +${wonFs} Free Spins! ${totalWin > 0 ? `(+${totalWin.toLocaleString()}g on ${linesWon} lines)` : ''}`;
      } else if (bonusTriggered) {
        const picks = Math.min(5, Math.max(3, bonusCount >= 3 ? bonusCount : 3 + Math.floor(Math.random() * 3)));
        sfx.jackpot(); msg.style.color = '#e879f9'; msg.textContent = `🎤 BONUS ROUND! ${picks} Picks!`;
        openBonusModal(container, m, picks, totalWin, luck, onHudUpdate, (bonusGold) => {
          msg.style.color = '#00ff9d'; msg.textContent = `🎉 Bonus Complete! Collected +${bonusGold.toLocaleString()}g!`;
          spinning = false; spinBtn.disabled = false; updateSpinBtn();
        });
        return;
      } else if (totalWin > 0) {
        msg.style.color = '#00ff9d'; msg.textContent = `✨ WON +${totalWin.toLocaleString()}g across ${linesWon}/${m.lines} Paylines!`;
      } else { msg.style.color = '#fbbf24'; msg.textContent = `0/${m.lines} lines hit — Spin again!`; }
      spinning = false; spinBtn.disabled = false; updateSpinBtn();
    }, 800 + m.reels * 240);
  });

  function animate(now) {
    casinoRaf = requestAnimationFrame(animate);
    const t = now * 0.001;
    const activeBulb = Math.floor(t * (hype > 0.1 ? 16 : 6)) % bulbs.length;
    bulbs.forEach((bm, i) => { bm.emissiveIntensity = (i === activeBulb || i === (activeBulb + 4) % bulbs.length) ? 2.2 : 0.3; });
    if (hype > 0.02) hype *= 0.975;
    props.traverse((o) => {
      if (o.name === 'dancer') o.position.y = -0.35 + Math.abs(Math.sin(t * (hype > 0.1 ? 8 : 3.2))) * 0.1;
      if (o.name === 'spin') o.rotation.y = t * 2.2;
    });
    reels.forEach((r) => {
      if (r.spinning) { if (now < r.stopAt) r.mesh.rotation.x += r.speed; else { r.spinning = false; r.mesh.rotation.x = r.targetAngle; sfx.rockBreak(); } }
    });
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i]; c.m.position.x += c.vx; c.m.position.y += c.vy; c.m.position.z += c.vz; c.vy -= 0.009; c.m.rotation.x += 0.25;
      if (--c.life <= 0) { scene.remove(c.m); coins.splice(i, 1); }
    }
    renderer.render(scene, camera);
  }
  casinoRaf = requestAnimationFrame(animate);
}

function render3DWheel(container, onHudUpdate, luck, bet) {
  const nums = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const stageWrap = document.createElement('div'); stageWrap.style.cssText = 'position:relative;width:100%;height:240px;border-radius:14px;overflow:hidden;border:2px solid #fde047;background:#0a2618;flex-shrink:0;';
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'width:100%;height:100%;display:block;';
  stageWrap.appendChild(canvas); container.appendChild(stageWrap);
  const msg = document.createElement('div'); msg.style.cssText = 'text-align:center;font-weight:900;font-size:13px;color:#fde047;'; msg.textContent = `Bet: ${bet}g · Pick Red, Black, or Green 0!`; container.appendChild(msg);
  const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;'; container.appendChild(btnRow);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x062014);
  const camera = new THREE.PerspectiveCamera(42, (stageWrap.clientWidth || 340) / 240, 0.1, 40); camera.position.set(0, 4.4, 3.6); camera.lookAt(0, 0, 0);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(stageWrap.clientWidth || 340, 240, false); casinoRenderer = renderer;

  scene.add(new THREE.HemisphereLight(0xfffbeb, 0x052e16, 1.1));
  const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(3, 7, 4); scene.add(dl);
  const bowl = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.26, 14, 48), new THREE.MeshStandardMaterial({ color: 0x7c2d12, metalness: 0.35, roughness: 0.25 })); bowl.rotation.x = Math.PI / 2; scene.add(bowl);
  const wheelGroup = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.16, 48), new THREE.MeshStandardMaterial({ map: makeRouletteTexture(nums), roughness: 0.25 }));
  const turret = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.65, 16), new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.9, roughness: 0.15 })); turret.position.y = 0.38;
  wheelGroup.add(disc, turret); scene.add(wheelGroup);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.3 })); ball.position.set(1.5, 0.18, 0); scene.add(ball);

  let wSpeed = 0.015, bAngle = 0, bSpeed = 0, bRad = 1.65, spinning = false;
  const spinWheel = (choice) => {
    if (spinning) return;
    if (state.gold < bet) { msg.textContent = 'Not enough Gold!'; sfx.hurt(); return; }
    state.gold -= bet; recordCasinoSpin(); onHudUpdate(); spinning = true; wSpeed = 0.16; bSpeed = -0.28; bRad = 1.82; sfx.coin();
    msg.textContent = `Spinning for ${choice.toUpperCase()}...`;
    setTimeout(() => {
      let winNum = nums[Math.floor(Math.random() * nums.length)];
      const isMatch = (n) => choice === 'green' ? n === 0 : choice === 'red' ? reds.has(n) : (n !== 0 && !reds.has(n));
      if (!isMatch(winNum) && Math.random() < luck.winBoost) winNum = choice === 'green' ? 0 : choice === 'red' ? 7 : 8;
      const color = winNum === 0 ? 'GREEN' : reds.has(winNum) ? 'RED' : 'BLACK';
      if (isMatch(winNum)) {
        const win = Math.round(bet * (choice === 'green' ? 18 : 2) * luck.payoutMult);
        addGold(win); saveState(); onHudUpdate(); sfx.jackpot();
        msg.style.color = '#00ff9d'; msg.textContent = `🎯 ${winNum} ${color}! WON +${win.toLocaleString()}g!`;
      } else { msg.style.color = '#f87171'; msg.textContent = `Landed on ${winNum} ${color}. Try again!`; }
      spinning = false;
    }, 1700);
  };
  [['red', '🔴 Red (2×)', '#dc2626'], ['black', '⚫ Black (2×)', '#1e293b'], ['green', '🟢 0 (18×)', '#059669']].forEach(([c, label, bg]) => {
    const b = document.createElement('button'); b.className = 'act-btn'; b.style.cssText = `background:${bg};color:#fff;padding:12px 6px;border:1px solid #fde047;`;
    b.textContent = label; b.addEventListener('click', () => spinWheel(c)); btnRow.appendChild(b);
  });
  function animate() {
    casinoRaf = requestAnimationFrame(animate); wheelGroup.rotation.y += wSpeed;
    if (spinning) { wSpeed = Math.max(0.02, wSpeed * 0.985); bSpeed *= 0.978; bAngle += bSpeed; bRad = Math.max(1.38, bRad - 0.004); } else bAngle += wSpeed;
    ball.position.set(Math.cos(bAngle) * bRad, 0.18, Math.sin(bAngle) * bRad); renderer.render(scene, camera);
  }
  casinoRaf = requestAnimationFrame(animate);
}

function renderBlackjack(container, onHudUpdate, luck, bet) {
  const table = document.createElement('div');
  table.style.cssText = 'background:radial-gradient(circle at 50% 20%,#065f46,#022c22);border:3px solid #fde047;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;';
  const dArea = document.createElement('div'), pArea = document.createElement('div');
  const status = document.createElement('div'); status.style.cssText = 'text-align:center;font-weight:900;font-size:14px;color:#fde047;';
  const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:8px;justify-content:center;';
  table.append(dArea, pArea, status, acts); container.appendChild(table);
  const suits = ['♠','♥','♦','♣'], vals = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const draw = () => ({ s: suits[Math.floor(Math.random() * 4)], v: vals[Math.floor(Math.random() * 13)] });
  const score = (hand) => { let t = 0, a = 0; for (const c of hand) { if (c.v === 'A') { t += 11; a++; } else if ('JQK'.includes(c.v)) t += 10; else t += Number(c.v); } while (t > 21 && a > 0) { t -= 10; a--; } return t; };
  const renderHand = (el, title, hand, hideFirst = false) => {
    el.innerHTML = `<div style="font-size:11px;font-weight:800;color:#a7f3d0;margin-bottom:5px;">${title}${hideFirst ? '' : ` (${score(hand)})`}</div>`;
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
    hand.forEach((c, i) => {
      const card = document.createElement('div'), red = c.s === '♥' || c.s === '♦';
      card.style.cssText = hideFirst && i === 0 ? 'width:48px;height:68px;border-radius:8px;background:linear-gradient(135deg,#1d4ed8,#1e1b4b);border:2px solid #fde047;display:flex;align-items:center;justify-content:center;font-size:20px;' : `width:48px;height:68px;border-radius:8px;background:#fff;color:${red ? '#dc2626' : '#0f172a'};border:2px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;`;
      card.textContent = hideFirst && i === 0 ? '🂠' : `${c.v}${c.s}`; row.appendChild(card);
    });
    el.appendChild(row);
  };
  let dealer = [], player = [];
  const showDeal = () => {
    acts.innerHTML = '';
    const b = document.createElement('button'); b.className = 'act-btn'; b.style.cssText = 'flex:1;padding:12px;font-size:14px;'; b.textContent = `🃏 Deal Hand (${bet}g)`;
    b.addEventListener('click', () => { if (state.gold < bet) { status.textContent = 'Not enough Gold!'; sfx.hurt(); return; } state.gold -= bet; recordCasinoSpin(); onHudUpdate(); dealer = [draw(), draw()]; player = [draw(), draw()]; sfx.coin(); updateTable(); });
    acts.appendChild(b);
  };
  const finish = () => {
    while (score(dealer) < 17) dealer.push(draw());
    const ps = score(player), ds = score(dealer); renderHand(dArea, 'Dealer', dealer, false); renderHand(pArea, 'Your Hand', player, false);
    if (ps > 21) { status.style.color = '#f87171'; status.textContent = 'BUST! Dealer wins.'; }
    else if (ds > 21 || ps > ds) { const win = Math.round(bet * (ps === 21 && player.length === 2 ? 2.5 : 2) * luck.payoutMult); addGold(win); saveState(); onHudUpdate(); sfx.jackpot(); status.style.color = '#00ff9d'; status.textContent = `🎉 YOU WIN +${win.toLocaleString()}g!`; }
    else if (ps === ds) { addGold(bet); saveState(); onHudUpdate(); status.style.color = '#fde047'; status.textContent = 'PUSH — Bet returned.'; }
    else { status.style.color = '#f87171'; status.textContent = 'Dealer wins.'; }
    showDeal();
  };
  const updateTable = () => {
    renderHand(dArea, 'Dealer', dealer, true); renderHand(pArea, 'Your Hand', player, false);
    if (score(player) >= 21) { finish(); return; }
    status.style.color = '#fde047'; status.textContent = 'Hit or Stand?'; acts.innerHTML = '';
    const hit = document.createElement('button'); hit.className = 'act-btn'; hit.style.flex = '1'; hit.textContent = '➕ Hit'; hit.addEventListener('click', () => { player.push(draw()); sfx.coin(); updateTable(); });
    const stand = document.createElement('button'); stand.className = 'act-btn'; stand.style.cssText = 'flex:1;background:#38bdf8;color:#031520;'; stand.textContent = '✋ Stand'; stand.addEventListener('click', finish);
    acts.append(hit, stand);
  };
  status.textContent = 'VIP Blackjack · Pays 2.5× on Natural 21 + Tavern Luck!'; showDeal();
}
