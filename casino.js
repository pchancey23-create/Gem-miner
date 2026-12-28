import { state, addGold, saveState, getCasinoLuck, recordCasinoSpin } from './economy.js?v=15';
import { sfx } from './sfx.js?v=1';

let casinoRaf = null;
export function disposeCasino() {
  if (casinoRaf) { cancelAnimationFrame(casinoRaf); casinoRaf = null; }
}

const LINES_20 = [
  [1,1,1,1,1], [0,0,0,0,0], [2,2,2,2,2], [0,1,2,1,0], [2,1,0,1,2],
  [0,0,1,2,2], [2,2,1,0,0], [1,0,0,0,1], [1,2,2,2,1], [0,1,1,1,0],
  [2,1,1,1,2], [1,0,1,2,1], [1,2,1,0,1], [0,1,0,1,0], [2,1,2,1,2],
  [1,1,0,1,1], [1,1,2,1,1], [0,2,0,2,0], [2,0,2,0,2], [0,2,2,2,0]
];
const LINES_25 = [
  [0,0,0,0,0], [1,1,1,1,1], [2,2,2,2,2], [3,3,3,3,3], [0,1,2,1,0],
  [3,2,1,2,3], [1,2,3,2,1], [2,1,0,1,2], [0,0,1,2,3], [3,3,2,1,0],
  [0,1,1,1,0], [3,2,2,2,3], [1,0,0,0,1], [2,3,3,3,2], [0,2,0,2,0],
  [3,1,3,1,3], [1,3,1,3,1], [2,0,2,0,2], [0,1,2,3,2], [3,2,1,0,1],
  [1,1,2,1,1], [2,2,1,2,2], [0,2,3,2,0], [3,1,0,1,3], [1,0,2,0,1]
];
const LINES_15 = LINES_20.slice(0, 15);
const LINES_5_3X3 = [[1,1,1], [0,0,0], [2,2,2], [0,1,2], [2,1,0]];
const LINE_COLORS = [
  '#ff2e63', '#00ff9d', '#fde047', '#38bdf8', '#e879f9',
  '#fb923c', '#22d3ee', '#a3e635', '#f43f5e', '#facc15',
  '#c084fc', '#34d399', '#fb7185', '#60a5fa', '#fbbf24',
  '#f472b6', '#2dd4bf', '#f97316', '#818cf8', '#4ade80',
  '#e11d48', '#06b6d4', '#eab308', '#a855f7', '#10b981'
];

const SLOTS = [
  {
    id: 'coolcats', name: '🐱 Cool Cats Jazz', mechanic: '20-Line · Free Spins + 5-Cat Performing Bonus',
    cols: 5, rows: 3, lines: LINES_20, wild: '🦁', scatter: '🎷', bonus: '🐾',
    bgTop: '#2e1065', bgBot: '#09051a', frame: '#fde047', accent: '#ff4da6', cellBg: 'rgba(20,10,45,0.88)',
    syms: [
      { id: '🦁', pay: [0,0,15,45,140], glow: '#fde047', label: 'WILD' },
      { id: '😻', pay: [0,0,10,30,90],  glow: '#ff4da6' },
      { id: '😼', pay: [0,0,8,24,70],   glow: '#38bdf8' },
      { id: '😺', pay: [0,0,6,18,50],   glow: '#00ff9d' },
      { id: '🎺', pay: [0,0,5,14,35],   glow: '#f59e0b' },
      { id: '🍸', pay: [0,0,4,10,25],   glow: '#e879f9' },
      { id: '🎷', pay: [0,0,5,15,40],   glow: '#facc15', label: 'FREE' },
      { id: '🐾', pay: [0,0,4,12,30],   glow: '#ff85c0', label: 'BONUS' }
    ]
  },
  {
    id: 'dragon', name: '🐉 Dragon\'s Hoard', mechanic: '5×4 · 25-Line · Expanding Dragon Wilds + Pearl Bonus',
    cols: 5, rows: 4, lines: LINES_25, wild: '🐉', scatter: '🔮', expandingWild: true,
    bgTop: '#450a0a', bgBot: '#140404', frame: '#f59e0b', accent: '#ef4444', cellBg: 'rgba(40,8,8,0.88)',
    syms: [
      { id: '🐉', pay: [0,0,18,55,180], glow: '#ef4444', label: 'EXPAND' },
      { id: '👑', pay: [0,0,12,35,100], glow: '#fde047' },
      { id: '🏮', pay: [0,0,8,22,65],   glow: '#fb923c' },
      { id: '🧧', pay: [0,0,6,16,45],   glow: '#f43f5e' },
      { id: '🪙', pay: [0,0,5,12,32],   glow: '#facc15' },
      { id: '🎋', pay: [0,0,3,8,20],    glow: '#22c55e' },
      { id: '🔮', pay: [0,0,8,25,80],   glow: '#00e5ff', label: 'PEARL' }
    ]
  },
  {
    id: 'cyber', name: '💎 Neon Cyber Vault', mechanic: '5×3 · 20-Line · Cascading Avalanche (1×→5× Mult!)',
    cols: 5, rows: 3, lines: LINES_20, wild: '⚡', avalanche: true,
    bgTop: '#082f49', bgBot: '#040b18', frame: '#00e5ff', accent: '#e879f9', cellBg: 'rgba(6,24,46,0.9)',
    syms: [
      { id: '⚡', pay: [0,0,15,45,150], glow: '#00e5ff', label: 'WILD' },
      { id: '💎', pay: [0,0,12,36,110], glow: '#38bdf8' },
      { id: '🤖', pay: [0,0,8,24,70],   glow: '#e879f9' },
      { id: '🧬', pay: [0,0,6,16,48],   glow: '#00ff9d' },
      { id: '🛸', pay: [0,0,5,12,34],   glow: '#a855f7' },
      { id: '🔋', pay: [0,0,3,8,22],    glow: '#4ade80' }
    ]
  },
  {
    id: 'vegas777', name: '🍒 Vegas 777 Stepper', mechanic: '3×3 · 5-Line · Auto-Nudge 7s & Bonus Wheel!',
    cols: 3, rows: 3, lines: LINES_5_3X3, wild: '7️⃣', nudge: true,
    bgTop: '#064e3b', bgBot: '#031a14', frame: '#34d399', accent: '#fde047', cellBg: 'rgba(255,252,240,0.94)', lightCells: true,
    syms: [
      { id: '7️⃣', pay: [0,0,50], glow: '#ef4444', label: 'JACKPOT' },
      { id: '🎰', pay: [0,0,30], glow: '#fde047', label: 'WHEEL' },
      { id: '🔔', pay: [0,0,18], glow: '#f59e0b' },
      { id: '🍉', pay: [0,0,12], glow: '#10b981' },
      { id: '🍋', pay: [0,0,8],  glow: '#facc15' },
      { id: '🍒', pay: [0,0,6],  glow: '#f43f5e' }
    ]
  },
  {
    id: 'kraken', name: '🏴‍☠️ Kraken\'s Gold', mechanic: '5×3 · 15-Line · Mystery Chests & Walking Wilds',
    cols: 5, rows: 3, lines: LINES_15, wild: '🐙', mystery: '🧰', walkingWild: true,
    bgTop: '#0f172a', bgBot: '#042f2e', frame: '#2dd4bf', accent: '#fbbf24', cellBg: 'rgba(8,35,40,0.88)',
    syms: [
      { id: '🐙', pay: [0,0,16,50,160], glow: '#2dd4bf', label: 'WALK' },
      { id: '🏴‍☠️', pay: [0,0,10,32,95],  glow: '#f8fafc' },
      { id: '⚓', pay: [0,0,8,22,64],   glow: '#38bdf8' },
      { id: '🧭', pay: [0,0,6,15,44],   glow: '#fde047' },
      { id: '🗡️', pay: [0,0,4,10,28],   glow: '#94a3b8' },
      { id: '🧰', pay: [0,0,10,30,85],  glow: '#f59e0b', label: 'MYSTERY' }
    ]
  },
  {
    id: 'zeus', name: '⚡ Zeus Olympus 6×5', mechanic: '6×5 · Scatter-Pay Anywhere (8+ Match!) + Lightning Mults',
    cols: 6, rows: 5, lines: [], scatterPay: true,
    bgTop: '#1e3a8a', bgBot: '#0f172a', frame: '#fde047', accent: '#38bdf8', cellBg: 'rgba(18,32,74,0.88)',
    syms: [
      { id: '⚡', pay: [0,0,25], glow: '#fde047', label: 'MULT' },
      { id: '🏛️', pay: [0,0,18], glow: '#f8fafc' },
      { id: '🦅', pay: [0,0,14], glow: '#f59e0b' },
      { id: '🛡️', pay: [0,0,10], glow: '#38bdf8' },
      { id: '🏺', pay: [0,0,7],  glow: '#fb923c' },
      { id: '🍇', pay: [0,0,5],  glow: '#c084fc' }
    ]
  }
];

const COOL_CATS_CAST = [
  { name: 'JAZZ', emoji: '🎷🐱', jackpot: 400, color: '#fde047' },
  { name: 'DUKE', emoji: '🎺😼', jackpot: 650, color: '#38bdf8' },
  { name: 'CLEO', emoji: '🎤😻', jackpot: 900, color: '#ff4da6' },
  { name: 'MILO', emoji: '🥁😺', jackpot: 1200, color: '#00ff9d' },
  { name: 'LUNA', emoji: '🎹😸', jackpot: 2000, color: '#c084fc' }
];

let activeGame = 'slots';
let selectedSlotIdx = 0;
let betPerLine = 1;
let showLinePreview = false;
let freeSpinsLeft = 0;

export function renderCasino(container, onHudUpdate) {
  disposeCasino();
  container.innerHTML = '';
  const luck = getCasinoLuck();

  const nav = document.createElement('div');
  nav.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;';
  [['slots', '🎰 6 HD Slots'], ['blackjack', '🃏 VIP Blackjack'], ['roulette', '🎡 3D Roulette']].forEach(([id, lbl]) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = activeGame === id
      ? 'padding:9px 4px;font-size:12px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;'
      : 'padding:9px 4px;font-size:12px;background:#131b2e;color:#cbd5e1;border:1px solid #24324d;';
    b.textContent = lbl;
    b.addEventListener('click', () => { activeGame = id; sfx.coin(); renderCasino(container, onHudUpdate); });
    nav.appendChild(b);
  });
  container.appendChild(nav);

  const luckBar = document.createElement('div');
  luckBar.style.cssText = 'font-size:11px;font-weight:800;color:#00ff9d;text-align:center;background:#131b2e;border:1px solid #24324d;border-radius:9px;padding:5px 8px;';
  luckBar.textContent = `🍀 Casino Luck: +${luck.luckPct}% · Payout Mult: ${luck.payoutMult.toFixed(2)}× (Tavern + Spire + Sasha Bra)`;
  container.appendChild(luckBar);

  if (activeGame === 'slots') renderSlotsView(container, onHudUpdate, luck);
  else if (activeGame === 'blackjack') renderBlackjackView(container, onHudUpdate, luck);
  else renderRouletteView(container, onHudUpdate, luck);
}

function renderSlotsView(container, onHudUpdate, luck) {
  const slot = SLOTS[selectedSlotIdx];
  const lineCount = slot.scatterPay ? 10 : slot.lines.length;
  const totalBet = betPerLine * lineCount;

  const picker = document.createElement('div');
  picker.style.cssText = 'display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;';
  SLOTS.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = i === selectedSlotIdx
      ? `padding:7px 10px;font-size:11px;background:linear-gradient(180deg,${s.frame},${s.accent});color:#090d16;flex-shrink:0;`
      : 'padding:7px 10px;font-size:11px;background:#131b2e;color:#cbd5e1;border:1px solid #24324d;flex-shrink:0;';
    b.textContent = s.name;
    b.addEventListener('click', () => { selectedSlotIdx = i; freeSpinsLeft = 0; showLinePreview = false; sfx.coin(); renderCasino(container, onHudUpdate); });
    picker.appendChild(b);
  });
  container.appendChild(picker);

  const info = document.createElement('div');
  info.style.cssText = `background:linear-gradient(135deg,${slot.bgTop},${slot.bgBot});border:1px solid ${slot.frame};border-radius:10px;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;gap:6px;`;
  info.innerHTML = `<div><div style="font-size:13px;font-weight:900;color:${slot.frame};">${slot.name}</div><div style="font-size:10.5px;color:#e2e8f0;">${slot.mechanic}</div></div>`;
  if (!slot.scatterPay) {
    const pvBtn = document.createElement('button');
    pvBtn.className = 'act-btn';
    pvBtn.style.cssText = 'padding:5px 8px;font-size:10px;background:rgba(15,23,42,0.85);color:#fde047;border:1px solid #fde047;';
    pvBtn.textContent = showLinePreview ? 'Hide Lines' : `👁️ ${lineCount} Lines`;
    pvBtn.addEventListener('click', () => { showLinePreview = !showLinePreview; pvBtn.textContent = showLinePreview ? 'Hide Lines' : `👁️ ${lineCount} Lines`; });
    info.appendChild(pvBtn);
  }
  container.appendChild(info);

  const betRow = document.createElement('div');
  betRow.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;background:#131b2e;border:1px solid #24324d;border-radius:10px;padding:6px 8px;';
  const lbl = document.createElement('span'); lbl.style.cssText = 'font-size:11px;font-weight:800;color:#94a3b8;'; lbl.textContent = 'Per Line:';
  betRow.appendChild(lbl);
  [1, 2, 5, 10, 25, 50].forEach((v) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = betPerLine === v ? 'padding:4px 8px;font-size:11px;' : 'padding:4px 8px;font-size:11px;background:#1e293b;color:#cbd5e1;';
    b.textContent = `${v}g`;
    b.addEventListener('click', () => { betPerLine = v; sfx.coin(); renderCasino(container, onHudUpdate); });
    betRow.appendChild(b);
  });
  const totSpan = document.createElement('span');
  totSpan.style.cssText = 'margin-left:auto;font-size:11px;font-weight:900;color:#fde047;';
  totSpan.textContent = `${betPerLine}g × ${lineCount} = ${totalBet}g`;
  betRow.appendChild(totSpan);
  container.appendChild(betRow);

  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = slot.rows >= 4 ? 420 : 350;
  canvas.style.cssText = `width:100%;height:auto;border-radius:14px;border:2px solid ${slot.frame};box-shadow:0 10px 28px rgba(0,0,0,0.8);display:block;`;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const msgEl = document.createElement('div');
  msgEl.style.cssText = 'text-align:center;font-size:13px;font-weight:900;color:#fde047;min-height:20px;';
  msgEl.textContent = freeSpinsLeft > 0 ? `🎷 FREE SPINS LEFT: ${freeSpinsLeft} (2× PAYOUTS!)` : `Ready · ${lineCount} Active ${slot.scatterPay ? 'Scatter Ways' : 'Paylines'}!`;
  container.appendChild(msgEl);

  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = `width:100%;padding:13px;font-size:15px;background:linear-gradient(180deg,${slot.frame},${slot.accent});color:#090d16;`;
  const refreshSpinLabel = () => {
    spinBtn.textContent = freeSpinsLeft > 0 ? `🎷 FREE SPIN (${freeSpinsLeft} Left!)` : `🎰 SPIN ${slot.name.split(' ')[1]} (${totalBet.toLocaleString()}g)`;
    spinBtn.disabled = spinning || (freeSpinsLeft <= 0 && state.gold < totalBet);
  };
  container.appendChild(spinBtn);

  const randSym = () => slot.syms[Math.floor(Math.random() * slot.syms.length)];
  let grid = Array.from({ length: slot.cols }, () => Array.from({ length: slot.rows }, () => randSym()));
  let spinning = false, spinStart = 0, colStopTimes = [];
  let winningLines = [], winCells = new Set(), particles = [], bannerText = '', bannerLife = 0;
  let walkingWildCol = -1, avalancheStep = 0;

  function spawnWinParticles(cx, cy, color) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4.5;
      particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, color, life: 36 });
    }
  }

  function openCoolCatsBonus(picksCount) {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:130;background:radial-gradient(circle at 50% 20%,rgba(88,28,135,0.96),rgba(7,5,18,0.98));display:flex;flex-direction:column;justify-content:center;gap:12px;padding:14px;';
    const catState = COOL_CATS_CAST.map((c) => ({ ...c, found: new Set() }));
    let picksLeft = picksCount, totalMult = 1, jackpotGold = 0, lastLog = `Pick ${picksCount} performing Jazz Cats for Multipliers + Name Letters!`;

    const card = document.createElement('div');
    card.style.cssText = 'background:#131b2e;border:2px solid #fde047;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;';

    const drawBonus = () => {
      card.innerHTML = `
        <div style="text-align:center;font-size:16px;font-weight:900;color:#fde047;">🐾 COOL CATS PERFORMING STAGE 🎷</div>
        <div style="text-align:center;font-size:12px;color:#00ff9d;font-weight:800;">Picks Left: ${picksLeft} · Win Mult: ${totalMult}× · Jackpot Bonus: +${jackpotGold}g</div>
        <div style="text-align:center;font-size:11.5px;color:#f8fafc;min-height:30px;">${lastLog}</div>
      `;
      const stageRow = document.createElement('div');
      stageRow.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:5px;';
      catState.forEach((cat) => {
        const lettersHtml = cat.name.split('').map((ch) =>
          `<span style="display:inline-block;padding:1px 3px;margin:0 1px;border-radius:4px;font-size:10px;font-weight:900;background:${cat.found.has(ch) ? cat.color : '#1e293b'};color:${cat.found.has(ch) ? '#090d16' : '#64748b'};">${ch}</span>`
        ).join('');
        const btn = document.createElement('button');
        btn.style.cssText = `background:linear-gradient(180deg,#2e1065,#0f172a);border:2px solid ${cat.color};border-radius:12px;padding:8px 2px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;`;
        btn.disabled = picksLeft <= 0;
        btn.innerHTML = `
          <div style="font-size:9px;font-weight:900;color:#fde047;">${(cat.jackpot * betPerLine).toLocaleString()}g</div>
          <div>${lettersHtml}</div>
          <div style="font-size:26px;margin:4px 0;">${cat.emoji}</div>
          <div style="font-size:9px;font-weight:800;color:${cat.color};">PICK!</div>
        `;
        btn.addEventListener('click', () => {
          if (picksLeft <= 0) return;
          sfx.jackpot();
          picksLeft--;
          const addM = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
          totalMult += addM;
          const gotLetters = [];
          for (let k = 0; k < 2; k++) {
            const targetCat = k === 0 ? cat : catState[Math.floor(Math.random() * catState.length)];
            const missing = targetCat.name.split('').filter((ch) => !targetCat.found.has(ch));
            if (missing.length) {
              const ch = missing[Math.floor(Math.random() * missing.length)];
              targetCat.found.add(ch);
              gotLetters.push(`${targetCat.name}: "${ch}"`);
              if (targetCat.found.size === targetCat.name.length) {
                const jp = targetCat.jackpot * betPerLine;
                jackpotGold += jp;
                gotLetters.push(`🎉 SPELLED ${targetCat.name} (+${jp}g)!`);
              }
            }
          }
          lastLog = `${cat.name} wowed the crowd! +${addM}× Mult & Letters: ${gotLetters.join(', ')}`;
          drawBonus();
        });
        stageRow.appendChild(btn);
      });
      card.appendChild(stageRow);

      if (picksLeft <= 0) {
        const finalWin = Math.round((totalBet * totalMult + jackpotGold) * luck.payoutMult);
        const doneBtn = document.createElement('button');
        doneBtn.className = 'act-btn';
        doneBtn.style.cssText = 'width:100%;padding:12px;font-size:14px;background:linear-gradient(180deg,#00ff9d,#10b981);color:#03150e;';
        doneBtn.textContent = `💰 COLLECT BONUS WIN: +${finalWin.toLocaleString()}g!`;
        doneBtn.addEventListener('click', () => {
          addGold(finalWin); saveState(); sfx.jackpot(); ov.remove();
          msgEl.textContent = `🐾 COOL CATS BONUS WON +${finalWin.toLocaleString()}g!`;
          onHudUpdate(); refreshSpinLabel();
        });
        card.appendChild(doneBtn);
      }
    };
    ov.appendChild(card);
    document.body.appendChild(ov);
    drawBonus();
  }

  function evaluateBoard(multOverride = 1) {
    winningLines = [];
    winCells = new Set();
    let baseWin = 0;

    if (slot.expandingWild) {
      for (let c = 0; c < slot.cols; c++) {
        if (grid[c].some((s) => s.id === slot.wild)) {
          const wSym = slot.syms.find((s) => s.id === slot.wild);
          for (let r = 0; r < slot.rows; r++) grid[c][r] = wSym;
        }
      }
    }
    if (slot.mystery) {
      const pick = slot.syms[1 + Math.floor(Math.random() * 3)];
      for (let c = 0; c < slot.cols; c++) for (let r = 0; r < slot.rows; r++) if (grid[c][r].id === slot.mystery) grid[c][r] = pick;
    }

    if (slot.scatterPay) {
      const counts = {};
      for (let c = 0; c < slot.cols; c++) for (let r = 0; r < slot.rows; r++) {
        const id = grid[c][r].id;
        counts[id] = (counts[id] || 0) + 1;
      }
      let zeusMult = 1;
      if (counts['⚡']) zeusMult = 1 + counts['⚡'] * (2 + Math.floor(Math.random() * 4));
      Object.entries(counts).forEach(([id, cnt]) => {
        if (cnt >= 8 && id !== '⚡') {
          const symObj = slot.syms.find((s) => s.id === id);
          baseWin += betPerLine * (symObj.pay[2] || 6) * (cnt - 6) * zeusMult;
          for (let c = 0; c < slot.cols; c++) for (let r = 0; r < slot.rows; r++) if (grid[c][r].id === id || grid[c][r].id === '⚡') winCells.add(`${c},${r}`);
        }
      });
      if (zeusMult > 1 && baseWin > 0) bannerText = `⚡ ZEUS LIGHTNING ${zeusMult}×!`;
    } else {
      slot.lines.forEach((line, lineIdx) => {
        let target = null, run = 0;
        for (let c = 0; c < slot.cols; c++) {
          const s = grid[c][line[c]];
          if (s.id === slot.wild) { run++; continue; }
          if (!target) { target = s; run++; }
          else if (s.id === target.id) run++;
          else break;
        }
        const paySym = target || slot.syms[0];
        if (run >= 3) {
          const linePay = (paySym.pay[run - 1] || 0) * betPerLine;
          if (linePay > 0) {
            baseWin += linePay;
            winningLines.push({ lineIdx, line, run, color: LINE_COLORS[lineIdx % LINE_COLORS.length], pay: linePay });
            for (let c = 0; c < run; c++) winCells.add(`${c},${line[c]}`);
          }
        }
      });
    }

    if (slot.nudge && baseWin === 0) {
      const s7 = slot.syms[0];
      if (Math.random() < 0.28 + luck.winBoost) {
        grid[0][1] = s7; grid[1][1] = s7; grid[2][1] = s7;
        baseWin = s7.pay[2] * betPerLine;
        winningLines.push({ lineIdx: 0, line: [1,1,1], run: 3, color: '#fde047', pay: baseWin });
        winCells.add('0,1'); winCells.add('1,1'); winCells.add('2,1');
        bannerText = '🍒 LUCKY AUTO-NUDGE 777!'; bannerLife = 90;
      }
    }

    let triggerBonusPicks = 0;
    if (slot.id === 'coolcats') {
      let scatters = 0, paws = 0;
      for (let c = 0; c < slot.cols; c++) for (let r = 0; r < slot.rows; r++) {
        if (grid[c][r].id === '🎷') scatters++;
        if (grid[c][r].id === '🐾') paws++;
      }
      if (scatters >= 3) { freeSpinsLeft += 10; bannerText = '🎷 +10 FREE SPINS (2×)!'; bannerLife = 100; sfx.jackpot(); }
      if (paws >= 3) triggerBonusPicks = Math.min(5, paws);
    }

    if (slot.id === 'dragon') {
      let pearls = 0;
      for (let c = 0; c < slot.cols; c++) for (let r = 0; r < slot.rows; r++) if (grid[c][r].id === '🔮') pearls++;
      if (pearls >= 3) {
        const pearlBonus = pearls * totalBet * 2;
        baseWin += pearlBonus;
        bannerText = `🔮 ${pearls} DRAGON PEARLS! +${pearlBonus}g`; bannerLife = 95;
      }
    }

    if (slot.walkingWild) {
      let foundCol = -1;
      for (let c = 1; c < slot.cols; c++) if (grid[c].some((s) => s.id === '🐙')) foundCol = c;
      if (foundCol > 0) walkingWildCol = foundCol - 1; else walkingWildCol = -1;
    }

    const fsMult = freeSpinsLeft > 0 ? 2 : 1;
    const finalWin = Math.round(baseWin * luck.payoutMult * fsMult * multOverride);

    if (finalWin > 0) {
      addGold(finalWin); saveState();
      if (finalWin >= totalBet * 5) sfx.jackpot(); else sfx.coin();
      const padX = 28, padY = 44, cellW = (canvas.width - padX * 2) / slot.cols, cellH = (canvas.height - padY - 22) / slot.rows;
      winCells.forEach((k) => { const [c, r] = k.split(',').map(Number); spawnWinParticles(padX + c * cellW + cellW / 2, padY + r * cellH + cellH / 2, slot.frame); });
      msgEl.textContent = `🎉 WON +${finalWin.toLocaleString()}g across ${slot.scatterPay ? 'Scatter Cluster' : `${winningLines.length} Line${winningLines.length === 1 ? '' : 's'}`}!${multOverride > 1 ? ` (${multOverride}× Avalanche!)` : ''}`;
      if (!bannerText) { bannerText = `WIN +${finalWin.toLocaleString()}g!`; bannerLife = 75; }
      onHudUpdate();

      if (slot.avalanche && avalancheStep < 3) {
        avalancheStep++;
        const nextMult = [1, 2, 3, 5][avalancheStep];
        setTimeout(() => {
          winCells.forEach((k) => { const [c, r] = k.split(',').map(Number); grid[c][r] = randSym(); });
          evaluateBoard(nextMult);
        }, 700);
        return;
      }
    } else {
      msgEl.textContent = freeSpinsLeft > 0 ? `🎷 Free Spins left: ${freeSpinsLeft}` : 'No line hit — spin again!';
    }

    if (triggerBonusPicks > 0) {
      setTimeout(() => openCoolCatsBonus(triggerBonusPicks), 650);
    } else if (walkingWildCol >= 0) {
      msgEl.textContent += ' · 🐙 Walking Kraken Free Respin!';
      setTimeout(() => startSpin(true), 800);
    } else {
      spinning = false; refreshSpinLabel();
    }
  }

  function startSpin(isWalkingRespin = false) {
    if (spinning && !isWalkingRespin) return;
    if (!isWalkingRespin) {
      if (freeSpinsLeft > 0) freeSpinsLeft--;
      else {
        if (state.gold < totalBet) return;
        state.gold -= totalBet; saveState(); onHudUpdate();
      }
      recordCasinoSpin();
    }
    spinning = true; avalancheStep = 0; winningLines = []; winCells = new Set(); bannerText = ''; bannerLife = 0;
    spinStart = performance.now();
    colStopTimes = Array.from({ length: slot.cols }, (_, c) => spinStart + 520 + c * 170);
    sfx.coin(); refreshSpinLabel();

    const luckyHit = Math.random() < (0.16 + luck.winBoost);
    const luckySym = slot.syms[Math.floor(Math.random() * Math.min(4, slot.syms.length))];
    const nextGrid = Array.from({ length: slot.cols }, () => Array.from({ length: slot.rows }, () => randSym()));
    if (luckyHit && !slot.scatterPay) {
      const ln = slot.lines[Math.floor(Math.random() * slot.lines.length)];
      const runLen = Math.random() < 0.25 ? slot.cols : 3;
      for (let c = 0; c < runLen; c++) nextGrid[c][ln[c]] = luckySym;
    }
    if (isWalkingRespin && walkingWildCol >= 0) {
      nextGrid[walkingWildCol][1] = slot.syms.find((s) => s.id === '🐙') || slot.syms[0];
    }

    const totalMs = colStopTimes[slot.cols - 1] - spinStart + 80;
    setTimeout(() => { grid = nextGrid; evaluateBoard(1); }, totalMs);
  }

  spinBtn.addEventListener('click', () => startSpin(false));
  refreshSpinLabel();

  function drawFrame(now) {
    casinoRaf = requestAnimationFrame(drawFrame);
    const t = now * 0.001, W = canvas.width, H = canvas.height;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, slot.bgTop); bg.addColorStop(1, slot.bgBot);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, 38);
    for (let i = 0; i < 16; i++) {
      const bx = 22 + i * ((W - 44) / 15);
      const lit = Math.floor(t * 6 + i) % 2 === 0;
      ctx.fillStyle = lit ? slot.frame : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(bx, 19, lit ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(slot.name.toUpperCase(), W / 2, 24);

    const padX = 28, padY = 44, gridW = W - padX * 2, gridH = H - padY - 20;
    const cellW = gridW / slot.cols, cellH = gridH / slot.rows;

    for (let c = 0; c < slot.cols; c++) {
      const colSpinning = spinning && now < colStopTimes[c];
      for (let r = 0; r < slot.rows; r++) {
        const x = padX + c * cellW + 4, y = padY + r * cellH + 4, w = cellW - 8, h = cellH - 8;
        const isWin = winCells.has(`${c},${r}`);

        ctx.fillStyle = slot.cellBg;
        ctx.strokeStyle = isWin ? '#fde047' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = isWin ? 3.5 : 1.5;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();

        const gloss = ctx.createLinearGradient(x, y, x, y + h * 0.5);
        gloss.addColorStop(0, 'rgba(255,255,255,0.18)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gloss; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h * 0.45, 8); ctx.fill();

        const sym = colSpinning ? slot.syms[Math.floor(t * 24 + c * 3 + r) % slot.syms.length] : grid[c][r];
        const pulse = isWin ? 1 + Math.sin(t * 14) * 0.14 : 1;
        ctx.save();
        ctx.translate(x + w / 2, y + h / 2 + (colSpinning ? Math.sin(t * 40 + c) * 7 : 0));
        ctx.scale(pulse, pulse);
        if (isWin) { ctx.shadowColor = sym.glow || '#fde047'; ctx.shadowBlur = 18; }
        ctx.font = `${Math.round(Math.min(w, h) * 0.56)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sym.id, 0, sym.label ? -6 : 2);
        if (sym.label) {
          ctx.shadowBlur = 0; ctx.fillStyle = sym.glow || '#fde047';
          ctx.font = '900 10px system-ui, sans-serif'; ctx.fillText(sym.label, 0, h * 0.34);
        }
        ctx.restore();
      }
    }

    const linesToDraw = showLinePreview
      ? slot.lines.map((line, i) => ({ line, color: LINE_COLORS[i % LINE_COLORS.length], alpha: 0.55 }))
      : winningLines.map((w) => ({ line: w.line, color: w.color, alpha: 0.95 }));

    linesToDraw.forEach(({ line, color, alpha }) => {
      ctx.save();
      ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = showLinePreview ? 2.5 : 5;
      ctx.shadowColor = color; ctx.shadowBlur = showLinePreview ? 4 : 14;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      line.forEach((rowIdx, colIdx) => {
        const px = padX + colIdx * cellW + cellW / 2, py = padY + rowIdx * cellH + cellH / 2;
        if (colIdx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    });

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.life--;
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life / 36);
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      if (p.life <= 0) particles.splice(i, 1);
    }
    ctx.globalAlpha = 1;
    if (bannerLife > 0) {
      bannerLife--;
      ctx.save();
      ctx.fillStyle = 'rgba(9,13,22,0.82)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(W / 2 - 190, H / 2 - 28, 380, 56, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047'; ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(bannerText, W / 2, H / 2);
      ctx.restore();
    }
  }
  casinoRaf = requestAnimationFrame(drawFrame);
}

function renderBlackjackView(container, onHudUpdate, luck) {
  let bet = 25, deck = [], pHand = [], dHand = [], playing = false, status = 'Place your bet & deal!';
  const wrap = document.createElement('div');
  wrap.style.cssText = 'background:radial-gradient(circle at 50% 25%,#065f46,#022c22);border:2px solid #fde047;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px;';
  container.appendChild(wrap);

  const val = (h) => { let s = 0, a = 0; for (const c of h) { if (c.r === 'A') { s += 11; a++; } else if (['K','Q','J'].includes(c.r)) s += 10; else s += Number(c.r); } while (s > 21 && a--) s -= 10; return s; };
  const mkDeck = () => { const d = []; for (const s of ['♠','♥','♦','♣']) for (const r of ['A','2','3','4','5','6','7','8','9','10','J','Q','K']) d.push({ r, s, red: s === '♥' || s === '♦' }); return d.sort(() => Math.random() - 0.5); };
  const cardHtml = (c, hide = false) => hide
    ? '<div style="width:44px;height:62px;border-radius:7px;background:linear-gradient(135deg,#1e3a8a,#3b82f6);border:2px solid #fde047;display:flex;align-items:center;justify-content:center;font-size:18px;">🂠</div>'
    : `<div style="width:44px;height:62px;border-radius:7px;background:#fff;border:1px solid #cbd5e1;color:${c.red ? '#dc2626' : '#0f172a'};display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:14px;box-shadow:0 3px 8px rgba(0,0,0,0.4);"><div>${c.r}</div><div>${c.s}</div></div>`;

  const draw = () => {
    wrap.innerHTML = `
      <div style="text-align:center;font-size:13px;font-weight:900;color:#fde047;">🃏 VIP VEGAS BLACKJACK</div>
      <div style="font-size:11px;color:#a7f3d0;font-weight:800;">Dealer (${playing ? '?' : val(dHand)}):</div>
      <div style="display:flex;gap:6px;min-height:64px;">${dHand.map((c, i) => cardHtml(c, playing && i === 1)).join('')}</div>
      <div style="font-size:11px;color:#fde047;font-weight:800;">Your Hand (${val(pHand)}):</div>
      <div style="display:flex;gap:6px;min-height:64px;">${pHand.map((c) => cardHtml(c)).join('')}</div>
      <div style="text-align:center;font-size:13px;font-weight:900;color:#fff;">${status}</div>
    `;
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;';
    if (!playing) {
      [10, 25, 100, 250].forEach((b) => {
        const btn = document.createElement('button'); btn.className = 'act-btn';
        btn.style.cssText = bet === b ? 'flex:1;padding:7px;font-size:11px;' : 'flex:1;padding:7px;font-size:11px;background:#0f172a;color:#cbd5e1;';
        btn.textContent = `${b}g`; btn.addEventListener('click', () => { bet = b; draw(); }); row.appendChild(btn);
      });
      const deal = document.createElement('button'); deal.className = 'act-btn'; deal.style.cssText = 'width:100%;padding:11px;font-size:14px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;';
      deal.textContent = `🃏 DEAL (${bet}g)`; deal.disabled = state.gold < bet;
      deal.addEventListener('click', () => {
        state.gold -= bet; saveState(); recordCasinoSpin(); onHudUpdate();
        deck = mkDeck(); pHand = [deck.pop(), deck.pop()]; dHand = [deck.pop(), deck.pop()]; playing = true; sfx.coin();
        if (val(pHand) === 21) finish(true); else { status = 'Hit or Stand?'; draw(); }
      });
      wrap.append(row, deal);
    } else {
      const hit = document.createElement('button'); hit.className = 'act-btn'; hit.style.cssText = 'flex:1;padding:11px;background:#38bdf8;color:#031520;'; hit.textContent = 'HIT';
      hit.addEventListener('click', () => { pHand.push(deck.pop()); sfx.coin(); if (val(pHand) > 21) finish(false); else draw(); });
      const stand = document.createElement('button'); stand.className = 'act-btn'; stand.style.cssText = 'flex:1;padding:11px;background:#00ff9d;color:#03150e;'; stand.textContent = 'STAND';
      stand.addEventListener('click', () => finish(false));
      row.append(hit, stand); wrap.appendChild(row);
    }
  };
  const finish = (bj) => {
    playing = false;
    while (val(dHand) < 17) dHand.push(deck.pop());
    const pv = val(pHand), dv = val(dHand);
    if (pv > 21) { status = '💥 BUST! Dealer wins.'; sfx.hurt(); }
    else if (bj || dv > 21 || pv > dv) { const w = Math.round(bet * (bj ? 2.5 : 2) * luck.payoutMult); addGold(w); saveState(); sfx.jackpot(); status = `🎉 ${bj ? 'BLACKJACK!' : 'YOU WIN!'} +${w}g`; }
    else if (pv === dv) { addGold(bet); saveState(); status = '🤝 PUSH! Bet returned.'; }
    else { status = 'Dealer wins.'; sfx.hurt(); }
    onHudUpdate(); draw();
  };
  draw();
}

function renderRouletteView(container, onHudUpdate, luck) {
  let bet = 25, pick = 'red', spinning = false, wheelAng = 0, ballAng = 0, resultTxt = 'Pick Red (2×), Black (2×), or Green 0 (14×)!';
  const wrap = document.createElement('div');
  wrap.style.cssText = 'background:#131b2e;border:2px solid #fde047;border-radius:14px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px;';
  const cvs = document.createElement('canvas'); cvs.width = 300; cvs.height = 300; cvs.style.cssText = 'width:240px;height:240px;';
  const msg = document.createElement('div'); msg.style.cssText = 'font-size:13px;font-weight:900;color:#fde047;text-align:center;'; msg.textContent = resultTxt;
  const pickRow = document.createElement('div'); pickRow.style.cssText = 'display:flex;gap:6px;width:100%;';
  const spinBtn = document.createElement('button'); spinBtn.className = 'act-btn'; spinBtn.style.cssText = 'width:100%;padding:12px;font-size:14px;';
  wrap.append(cvs, msg, pickRow, spinBtn); container.appendChild(wrap);

  const rebuildBtns = () => {
    pickRow.innerHTML = '';
    [['red', '🔴 RED (2×)', '#dc2626'], ['black', '⚫ BLACK (2×)', '#1e293b'], ['green', '🟢 ZERO (14×)', '#059669']].forEach(([id, lbl, bg]) => {
      const b = document.createElement('button'); b.className = 'act-btn';
      b.style.cssText = `flex:1;padding:9px 4px;font-size:11px;background:${bg};color:#fff;border:2px solid ${pick === id ? '#fde047' : 'transparent'};`;
      b.textContent = lbl; b.addEventListener('click', () => { pick = id; rebuildBtns(); }); pickRow.appendChild(b);
    });
    spinBtn.textContent = `🎡 SPIN ROULETTE (${bet}g)`; spinBtn.disabled = spinning || state.gold < bet;
  };
  rebuildBtns();

  spinBtn.addEventListener('click', () => {
    if (spinning || state.gold < bet) return;
    state.gold -= bet; saveState(); recordCasinoSpin(); onHudUpdate();
    spinning = true; sfx.coin(); rebuildBtns();
    const roll = Math.random();
    const outcome = roll < 0.07 ? 'green' : roll < 0.535 ? 'red' : 'black';
    const start = performance.now(), dur = 1800;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur), ease = 1 - Math.pow(1 - p, 3);
      wheelAng = ease * Math.PI * 6; ballAng = -ease * Math.PI * 10;
      if (p < 1) requestAnimationFrame(step);
      else {
        spinning = false;
        if (outcome === pick) {
          const w = Math.round(bet * (pick === 'green' ? 14 : 2) * luck.payoutMult);
          addGold(w); saveState(); sfx.jackpot(); msg.textContent = `🎉 LANDED ${outcome.toUpperCase()}! WON +${w}g!`;
        } else { sfx.hurt(); msg.textContent = `Landed ${outcome.toUpperCase()} — try again!`; }
        onHudUpdate(); rebuildBtns();
      }
    };
    requestAnimationFrame(step);
  });

  const ctx = cvs.getContext('2d');
  const drawWheel = () => {
    casinoRaf = requestAnimationFrame(drawWheel);
    ctx.clearRect(0, 0, 300, 300);
    ctx.save(); ctx.translate(150, 150); ctx.rotate(wheelAng);
    const slices = 18;
    for (let i = 0; i < slices; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 134, (i * Math.PI * 2) / slices, ((i + 1) * Math.PI * 2) / slices); ctx.closePath();
      ctx.fillStyle = i === 0 ? '#059669' : i % 2 === 0 ? '#dc2626' : '#0f172a'; ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill();
    ctx.restore();
    const bx = 150 + Math.cos(ballAng) * 102, by = 150 + Math.sin(ballAng) * 102;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
  };
  casinoRaf = requestAnimationFrame(drawWheel);
}
