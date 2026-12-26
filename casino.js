import { state, saveState } from './economy.js?v=11';
import { sfx } from './sfx.js?v=1';

const BETS = [5, 10, 25, 50, 100];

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
  { name: '1. Coal Rush',        cols: 3, rows: 1, lines: [[0,0,0]], color: '#94a3b8', bg: '#141720', wildMult: 1, freeSpins: 0, syms: ['🪨','⛏️','🔥','🪙','💎'], tag: '3×1 · 1-Line Classic' },
  { name: '2. Vegas 777',        cols: 3, rows: 3, lines: LINES_5,   color: '#fbbf24', bg: '#221509', wildMult: 2, freeSpins: 0, syms: ['🍒','🍋','🔔','⭐','7️⃣'], tag: '3×3 · 5-Line · 2× Wilds' },
  { name: '3. Copper Fortune',   cols: 5, rows: 3, lines: LINES_9,   color: '#d97742', bg: '#21140d', wildMult: 1, freeSpins: 0, syms: ['🧱','⚙️','🔔','🪙','👑'], tag: '5×3 · 9-Line · Wilds' },
  { name: '4. Iron Forge',       cols: 5, rows: 3, lines: LINES_9,   color: '#cbd5e1', bg: '#161b24', wildMult: 2, freeSpins: 0, syms: ['🛡️','⚔️','🔨','🪙','💎'], tag: '5×3 · 9-Line · 2× Wilds' },
  { name: '5. Emerald Vault',    cols: 5, rows: 3, lines: LINES_9,   color: '#10b981', bg: '#0b221a', wildMult: 2, freeSpins: 5, syms: ['🍀','🌿','💚','🪙','💎'], tag: '5×3 · 9-Line · 5 Free Spins' },
  { name: '6. Ruby Riches',      cols: 5, rows: 3, lines: LINES_20,  color: '#f43f5e', bg: '#260d15', wildMult: 1, freeSpins: 0, syms: ['🍒','🌹','❤️','7️⃣','💎'], tag: '5×3 · 20-Line · Wilds' },
  { name: '7. Diamond Fever',    cols: 5, rows: 3, lines: LINES_20,  color: '#38bdf8', bg: '#0c1e2e', wildMult: 2, freeSpins: 0, syms: ['❄️','🔹','💠','7️⃣','💎'], tag: '5×3 · 20-Line · 2× Wilds' },
  { name: '8. Goblin Gold',      cols: 5, rows: 3, lines: LINES_20,  color: '#a3e635', bg: '#16210c', wildMult: 2, freeSpins: 5, syms: ['👺','🗝️','💰','🪙','👑'], tag: '5×3 · 20-Line · 5 Free Spins' },
  { name: '9. Boss Hoard',       cols: 5, rows: 3, lines: LINES_20,  color: '#f97316', bg: '#261409', wildMult: 3, freeSpins: 0, syms: ['🐉','🔥','🗡️','💰','👑'], tag: '5×3 · 20-Line · 3× Wilds' },
  { name: '10. Uranium Reactor', cols: 5, rows: 3, lines: LINES_20,  color: '#84cc16', bg: '#12210b', wildMult: 3, freeSpins: 7, syms: ['☢️','⚡','🟢','💥','💎'], tag: '5×3 · 20-Line · 3× Wild + 7 FS' }
];

const WILD = '🃏';
const SCATTER = '⭐';
const REDS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const WHEEL_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

let bet = 10;
let slotIdx = 5;
let freeSpins = 0;
let subView = 'lobby';
let activeRaf = null;

function stopAnim() {
  if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
}

export function renderCasino(panel, updateHud) {
  stopAnim();
  panel.innerHTML = '';
  updateHud();

  const header = document.createElement('div');
  header.className = 'card';
  header.style.cssText = 'background:linear-gradient(135deg,#1e1b2e,#141824);border-color:#fbbf24;';
  header.innerHTML = `<div><strong style="color:#fbbf24">🎰 Underground Casino</strong><div class="sub">Gold: <b style="color:#ffd166">${state.gold.toLocaleString()}g</b></div></div>`;
  if (subView !== 'lobby') {
    const back = document.createElement('button');
    back.className = 'act-btn';
    back.style.cssText = 'background:#334155;color:#fff;';
    back.textContent = 'Lobby';
    back.addEventListener('click', () => { subView = 'lobby'; renderCasino(panel, updateHud); });
    header.appendChild(back);
  }
  panel.appendChild(header);

  if (subView === 'lobby') {
    const addGame = (title, sub, border, view) => {
      const c = document.createElement('div');
      c.className = 'card';
      c.style.cssText = `border-color:${border};background:linear-gradient(135deg,#1a1f2b,#111520);`;
      c.innerHTML = `<div><strong>${title}</strong><div class="sub">${sub}</div></div>`;
      const b = document.createElement('button');
      b.className = 'act-btn';
      b.textContent = 'Play';
      b.addEventListener('click', () => { subView = view; renderCasino(panel, updateHud); });
      c.appendChild(b);
      panel.appendChild(c);
    };
    addGame('🎰 10 Video Slot Machines', '1-Line, 5-Line, 9-Line & 20-Line · Neon Paylines, Wilds & Free Spins', '#f43f5e', 'slots');
    addGame('🃏 High-Roller Blackjack', 'Emerald felt table · Hit, Stand, Double · Blackjack pays 3:2', '#10b981', 'blackjack');
    addGame('🎡 European Roulette', 'Animated spinning 37-pocket wheel & ivory ball · Up to 36×', '#fbbf24', 'roulette');
    return;
  }

  const betCard = document.createElement('div');
  betCard.className = 'card';
  betCard.style.cssText = 'flex-wrap:wrap;justify-content:center;gap:6px;padding:8px;';
  BETS.forEach((v) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = v === bet ? 'padding:6px 11px;' : 'padding:6px 11px;background:#263042;color:#fff;';
    b.textContent = `${v}g`;
    b.addEventListener('click', () => { bet = v; renderCasino(panel, updateHud); });
    betCard.appendChild(b);
  });
  panel.appendChild(betCard);

  if (subView === 'slots') renderSlots(panel, updateHud);
  else if (subView === 'blackjack') renderBlackjack(panel, updateHud);
  else renderRoulette(panel, updateHud);
}

// ---------------- ANIMATED 5x3 CANVAS SLOT CABINET (9 & 20 LINES) ----------------
function renderSlots(panel, updateHud) {
  const m = SLOTS[slotIdx];

  const pickCard = document.createElement('div');
  pickCard.className = 'card';
  pickCard.style.cssText = 'padding:8px;';
  const sel = document.createElement('select');
  sel.style.cssText = `width:100%;padding:9px;border-radius:10px;background:#0f172a;color:#fff;border:1px solid ${m.color};font-size:13px;font-weight:700;`;
  SLOTS.forEach((s, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${s.name} — ${s.tag}`;
    if (i === slotIdx) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.addEventListener('change', () => { slotIdx = Number(sel.value); freeSpins = 0; renderCasino(panel, updateHud); });
  pickCard.appendChild(sel);
  panel.appendChild(pickCard);

  const cab = document.createElement('div');
  cab.className = 'card';
  cab.style.cssText = `flex-direction:column;align-items:stretch;gap:10px;border:2px solid ${m.color};background:${m.bg};box-shadow:0 0 24px ${m.color}33;`;

  const cvs = document.createElement('canvas');
  cvs.width = 340;
  cvs.height = m.rows === 1 ? 130 : 216;
  cvs.style.cssText = 'width:100%;border-radius:12px;display:block;background:#07090e;';
  const ctx = cvs.getContext('2d');

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:700;font-size:13px;min-height:20px;color:#ffd166;';
  msg.textContent = `${m.lines.length} Lines · ${WILD} Wild${m.wildMult > 1 ? ` (${m.wildMult}×)` : ''}${m.freeSpins ? ` · 3×${SCATTER} = ${m.freeSpins} FS` : ''}`;

  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'padding:12px;font-size:15px;';

  const refreshBtn = () => {
    if (freeSpins > 0) {
      spinBtn.textContent = `⭐ FREE SPIN (${freeSpins} left)`;
      spinBtn.style.background = 'linear-gradient(90deg,#fbbf24,#f59e0b)';
      spinBtn.disabled = false;
    } else {
      spinBtn.textContent = `SPIN ${m.lines.length} LINES (${bet}g)`;
      spinBtn.style.background = `linear-gradient(90deg,#00ff88,${m.color})`;
      spinBtn.disabled = state.gold < bet;
    }
  };
  refreshBtn();

  let grid = Array.from({ length: m.rows }, (_, r) => Array.from({ length: m.cols }, (_, c) => m.syms[(r + c) % m.syms.length]));
  let winLines = [];
  let winCells = new Set();
  let coins = [];
  let spinning = false;
  let spinStart = 0;
  let finalGrid = grid;
  let reelOffsets = Array(m.cols).fill(0);

  function pickSymbol() {
    const r = Math.random();
    if (m.cols === 5 && m.freeSpins > 0 && r < 0.065) return SCATTER;
    if (m.cols >= 3 && m.lines.length > 1 && r < 0.14) return WILD;
    const x = Math.random();
    return x < 0.30 ? m.syms[0] : x < 0.56 ? m.syms[1] : x < 0.77 ? m.syms[2] : x < 0.91 ? m.syms[3] : m.syms[4];
  }

  function burstCoins(n = 28) {
    for (let i = 0; i < n; i++) {
      coins.push({
        x: cvs.width / 2 + (Math.random() - 0.5) * 140,
        y: cvs.height * 0.45,
        vx: (Math.random() - 0.5) * 6,
        vy: -3 - Math.random() * 5,
        r: 4 + Math.random() * 4,
        life: 60 + Math.random() * 30
      });
    }
  }

  function evaluateSpin() {
    let totalWin = 0;
    winLines = [];
    winCells = new Set();

    m.lines.forEach((line, lIdx) => {
      const lineSyms = line.map((row, col) => finalGrid[row][col]);
      let target = lineSyms.find((s) => s !== WILD && s !== SCATTER);
      if (!target && lineSyms[0] === WILD) target = m.syms[4];
      if (!target) return;

      let count = 0, hasWild = false;
      for (const s of lineSyms) {
        if (s === target || s === WILD) { if (s === WILD) hasWild = true; count++; }
        else break;
      }

      const tier = Math.max(0, m.syms.indexOf(target));
      let lineMult = 0;
      if (m.cols === 3) {
        if (count === 3) lineMult = [4, 7, 12, 22, 45][tier] / (m.lines.length === 1 ? 1 : 2.5);
        else if (m.lines.length === 1 && count === 2) lineMult = 2;
      } else {
        const scale = m.lines.length === 20 ? 0.55 : 1;
        if (count === 3) lineMult = [0.4, 0.6, 0.9, 1.4, 2.2][tier] * scale;
        else if (count === 4) lineMult = [1.2, 2.0, 3.2, 5.0, 8.0][tier] * scale;
        else if (count === 5) lineMult = [4.0, 7.0, 12.0, 22.0, 45.0][tier] * scale;
      }

      if (lineMult > 0) {
        if (hasWild) lineMult *= m.wildMult;
        totalWin += Math.max(1, Math.round(bet * lineMult));
        winLines.push({ line, count, color: LINE_COLORS[lIdx % LINE_COLORS.length] });
        for (let c = 0; c < count; c++) winCells.add(`${line[c]},${c}`);
      }
    });

    let scatters = 0;
    if (m.freeSpins > 0) {
      for (let r = 0; r < m.rows; r++) {
        for (let c = 0; c < m.cols; c++) {
          if (finalGrid[r][c] === SCATTER) { scatters++; winCells.add(`${r},${c}`); }
        }
      }
      if (scatters >= 3) freeSpins += m.freeSpins;
    }

    if (totalWin > 0) {
      state.gold += totalWin;
      saveState();
      if (totalWin >= bet * 4 || scatters >= 3) { sfx.jackpot(); burstCoins(36); }
      else { sfx.coin(); burstCoins(14); }
      msg.style.color = '#00ff88';
      msg.textContent = `🎉 ${winLines.length} winning line${winLines.length > 1 ? 's' : ''}! Won ${totalWin.toLocaleString()}g!${scatters >= 3 ? ` +${m.freeSpins} FREE SPINS!` : ''}`;
    } else if (scatters >= 3) {
      sfx.jackpot(); burstCoins(28);
      msg.style.color = '#fbbf24';
      msg.textContent = `⭐ ${scatters} SCATTERS! +${m.freeSpins} FREE SPINS!`;
    } else {
      msg.style.color = '#9aa4b8';
      msg.textContent = 'No winning lines—spin again!';
    }
    updateHud();
    const gEl = panel.querySelector('.sub b');
    if (gEl) gEl.textContent = `${state.gold.toLocaleString()}g`;
    refreshBtn();
  }

  spinBtn.addEventListener('click', () => {
    if (spinning) return;
    const isFree = freeSpins > 0;
    if (!isFree && state.gold < bet) return;
    spinning = true;
    if (isFree) freeSpins--;
    else { state.gold -= bet; saveState(); }
    updateHud();
    const gEl = panel.querySelector('.sub b');
    if (gEl) gEl.textContent = `${state.gold.toLocaleString()}g`;
    spinBtn.disabled = true;
    winLines = [];
    winCells = new Set();
    msg.style.color = '#ffd166';
    msg.textContent = 'Spinning reels...';
    finalGrid = Array.from({ length: m.rows }, () => Array.from({ length: m.cols }, pickSymbol));
    spinStart = performance.now();
  });

  function drawFrame(now) {
    const W = cvs.width, H = cvs.height;
    ctx.clearRect(0, 0, W, H);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#121726');
    bgGrad.addColorStop(1, '#07090f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 16; i++) {
      const lit = Math.floor(now / 160 + i) % 2 === 0;
      ctx.fillStyle = lit ? m.color : 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.arc(14 + i * ((W - 28) / 15), 8, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(14 + i * ((W - 28) / 15), H - 8, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    const padX = 14, padY = 18;
    const cellW = (W - padX * 2) / m.cols;
    const cellH = (H - padY * 2) / m.rows;
    const elapsed = now - spinStart;
    let allStopped = true;

    for (let c = 0; c < m.cols; c++) {
      const stopAt = 480 + c * 210;
      const colSpinning = spinning && elapsed < stopAt;
      if (colSpinning) {
        allStopped = false;
        reelOffsets[c] = (reelOffsets[c] + 18) % cellH;
      } else {
        reelOffsets[c] = 0;
      }

      const rx = padX + c * cellW + 2;
      const rGrad = ctx.createLinearGradient(0, padY, 0, H - padY);
      rGrad.addColorStop(0, '#090c14');
      rGrad.addColorStop(0.2, '#1b2234');
      rGrad.addColorStop(0.5, '#252e45');
      rGrad.addColorStop(0.8, '#1b2234');
      rGrad.addColorStop(1, '#090c14');
      ctx.fillStyle = rGrad;
      ctx.fillRect(rx, padY, cellW - 4, H - padY * 2);

      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, padY, cellW - 4, H - padY * 2);
      ctx.clip();

      ctx.font = `${m.cols === 5 ? 28 : 38}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < m.rows; r++) {
        const sym = colSpinning
          ? m.syms[(Math.floor(now / 55) + r + c * 2) % m.syms.length]
          : (spinning ? finalGrid[r][c] : grid[r][c]);
        const cx = rx + (cellW - 4) / 2;
        const cy = padY + r * cellH + cellH / 2 + (colSpinning ? reelOffsets[c] - cellH / 2 : 0);

        if (!colSpinning && winCells.has(`${r},${c}`)) {
          const glow = 0.3 + 0.3 * Math.sin(now * 0.012);
          ctx.fillStyle = `rgba(0, 255, 136, ${glow})`;
          ctx.fillRect(rx + 2, padY + r * cellH + 2, cellW - 8, cellH - 4);
        }
        ctx.fillText(sym, cx, cy);
      }
      ctx.restore();
    }

    if (spinning && allStopped) {
      spinning = false;
      grid = finalGrid;
      evaluateSpin();
    }

    if (!spinning && winLines.length > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.012);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      winLines.forEach(({ line, count, color }) => {
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let c = 0; c < count; c++) {
          const x = padX + c * cellW + cellW / 2;
          const y = padY + line[c] * cellH + cellH / 2;
          if (c === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.restore();
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const p = coins[i];
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      p.x += p.vx; p.y += p.vy; p.vy += 0.22;
      if (--p.life <= 0) coins.splice(i, 1);
    }

    activeRaf = requestAnimationFrame(drawFrame);
  }

  cab.append(cvs, msg, spinBtn);
  panel.appendChild(cab);
  activeRaf = requestAnimationFrame(drawFrame);
}

// ---------------- HIGH-ROLLER BLACKJACK (EMERALD FELT) ----------------
function renderBlackjack(panel, updateHud) {
  const suits = ['♠', '♥', '♦', '♣'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let deck = [], pHand = [], dHand = [], inRound = false, curBet = bet;

  const box = document.createElement('div');
  box.className = 'card';
  box.style.cssText = 'flex-direction:column;align-items:stretch;gap:10px;background:radial-gradient(circle at 50% 25%,#14532d,#052e16);border:2px solid #fbbf24;box-shadow:inset 0 0 30px rgba(0,0,0,0.6);';
  panel.appendChild(box);

  const dLabel = document.createElement('div');
  const dCards = document.createElement('div');
  dCards.style.cssText = 'display:flex;gap:7px;flex-wrap:wrap;min-height:60px;';
  const pLabel = document.createElement('div');
  const pCards = document.createElement('div');
  pCards.style.cssText = 'display:flex;gap:7px;flex-wrap:wrap;min-height:60px;';
  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:800;min-height:22px;color:#fde047;text-shadow:0 1px 4px #000;';
  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;';
  box.append(dLabel, dCards, pLabel, pCards, msg, controls);

  function newDeck() {
    deck = [];
    for (const s of suits) for (const r of ranks) deck.push({ r, s });
    deck.sort(() => Math.random() - 0.5);
  }
  function handVal(h) {
    let total = 0, aces = 0;
    for (const c of h) {
      if (c.r === 'A') { total += 11; aces++; }
      else if (['K', 'Q', 'J'].includes(c.r)) total += 10;
      else total += Number(c.r);
    }
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total;
  }
  function cardEl(c, hidden) {
    const el = document.createElement('div');
    const red = !hidden && (c.s === '♥' || c.s === '♦');
    el.style.cssText = `width:48px;height:64px;border-radius:8px;background:${hidden ? 'linear-gradient(135deg,#1e3a8a,#172554)' : '#fff'};color:${red ? '#dc2626' : '#111'};display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:16px;border:2px solid ${hidden ? '#fbbf24' : '#cbd5e1'};box-shadow:0 4px 10px rgba(0,0,0,0.5);`;
    el.textContent = hidden ? '❖' : `${c.r}${c.s}`;
    return el;
  }
  function drawTable(reveal) {
    dCards.innerHTML = ''; pCards.innerHTML = '';
    dHand.forEach((c, i) => dCards.appendChild(cardEl(c, !reveal && i === 1)));
    pHand.forEach((c) => pCards.appendChild(cardEl(c, false)));
    dLabel.innerHTML = `<strong>Dealer</strong> (${reveal ? handVal(dHand) : '?'})`;
    pLabel.innerHTML = `<strong>You</strong> (${handVal(pHand)})`;
    updateHud();
    const gEl = panel.querySelector('.sub b');
    if (gEl) gEl.textContent = `${state.gold.toLocaleString()}g`;
  }
  function finish(text, payout, color) {
    inRound = false;
    if (payout > 0) { state.gold += payout; saveState(); sfx.coin(); }
    drawTable(true);
    msg.style.color = color;
    msg.textContent = text;
    renderControls();
  }
  function startHand() {
    if (state.gold < bet) return;
    curBet = bet; state.gold -= curBet; saveState();
    newDeck();
    pHand = [deck.pop(), deck.pop()];
    dHand = [deck.pop(), deck.pop()];
    inRound = true;
    msg.style.color = '#fde047';
    msg.textContent = `Bet: ${curBet}g`;
    drawTable(false);
    if (handVal(pHand) === 21) {
      const win = Math.round(curBet * 2.5);
      sfx.jackpot();
      finish(`BLACKJACK! Won ${win}g!`, win, '#00ff88');
    } else renderControls();
  }
  function stand() {
    while (handVal(dHand) < 17) dHand.push(deck.pop());
    const pv = handVal(pHand), dv = handVal(dHand);
    if (dv > 21 || pv > dv) finish(`You win ${curBet * 2}g!`, curBet * 2, '#00ff88');
    else if (pv === dv) finish(`Push — ${curBet}g returned`, curBet, '#fde047');
    else finish('Dealer wins!', 0, '#f87171');
  }
  function renderControls() {
    controls.innerHTML = '';
    const mk = (txt, fn, dis = false) => {
      const b = document.createElement('button');
      b.className = 'act-btn'; b.textContent = txt; b.disabled = dis;
      b.addEventListener('click', fn); controls.appendChild(b);
    };
    if (!inRound) mk(`Deal (${bet}g)`, startHand, state.gold < bet);
    else {
      mk('Hit', () => {
        pHand.push(deck.pop());
        if (handVal(pHand) > 21) finish('Bust! Dealer wins.', 0, '#f87171');
        else { drawTable(false); renderControls(); }
      });
      mk('Stand', stand);
      if (pHand.length === 2) {
        mk('Double', () => {
          state.gold -= curBet; curBet *= 2; saveState();
          pHand.push(deck.pop());
          if (handVal(pHand) > 21) finish('Bust! Dealer wins.', 0, '#f87171');
          else stand();
        }, state.gold < curBet);
      }
    }
  }
  dLabel.innerHTML = '<strong>Dealer</strong>';
  pLabel.innerHTML = '<strong>You</strong>';
  msg.textContent = 'Tap Deal to start a hand';
  renderControls();
}

// ---------------- ANIMATED CANVAS EUROPEAN ROULETTE WHEEL ----------------
function renderRoulette(panel, updateHud) {
  let betType = 'red', straightNum = 7;

  const box = document.createElement('div');
  box.className = 'card';
  box.style.cssText = 'flex-direction:column;align-items:stretch;gap:10px;background:radial-gradient(circle at 50% 25%,#14532d,#091e12);border:2px solid #fbbf24;';
  panel.appendChild(box);

  const cvs = document.createElement('canvas');
  cvs.width = 240; cvs.height = 240;
  cvs.style.cssText = 'width:210px;height:210px;margin:0 auto;display:block;';
  const ctx = cvs.getContext('2d');

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:800;min-height:20px;color:#fde047;';
  msg.textContent = 'Pick a bet & spin the wheel';

  const opts = [
    ['red', 'Red (2×)', '#dc2626'],
    ['black', 'Black (2×)', '#1e293b'],
    ['even', 'Even (2×)', '#263042'],
    ['odd', 'Odd (2×)', '#263042'],
    ['low', '1–18 (2×)', '#263042'],
    ['high', '19–36 (2×)', '#263042'],
    ['zero', 'Green 0 (36×)', '#15803d'],
    ['num', `Number #${straightNum} (36×)`, '#7c3aed']
  ];
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';
  const optBtns = opts.map(([key, label, bg]) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = `background:${bg};color:#fff;border:2px solid transparent;`;
    b.textContent = label;
    b.addEventListener('click', () => {
      if (key === 'num') {
        const picked = prompt('Pick a straight number (0–36):', String(straightNum));
        const n = Number(picked);
        if (picked !== null && Number.isInteger(n) && n >= 0 && n <= 36) {
          straightNum = n;
          b.textContent = `Number #${straightNum} (36×)`;
        }
      }
      betType = key;
      optBtns.forEach(([k, btn]) => { btn.style.borderColor = k === betType ? '#00ff88' : 'transparent'; });
    });
    grid.appendChild(b);
    return [key, b];
  });
  optBtns[0][1].style.borderColor = '#00ff88';

  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'padding:12px;font-size:15px;';
  spinBtn.textContent = `SPIN WHEEL (${bet}g)`;
  spinBtn.disabled = state.gold < bet;

  let wheelAngle = 0, ballAngle = 0, ballDist = 96;
  let spinning = false, spinStart = 0, targetPocketIdx = 0, spinResult = 0;

  spinBtn.addEventListener('click', () => {
    if (spinning || state.gold < bet) return;
    spinning = true;
    state.gold -= bet; saveState(); updateHud();
    const gEl = panel.querySelector('.sub b');
    if (gEl) gEl.textContent = `${state.gold.toLocaleString()}g`;
    spinBtn.disabled = true;
    msg.style.color = '#fde047';
    msg.textContent = 'Ball spinning...';
    targetPocketIdx = Math.floor(Math.random() * 37);
    spinResult = WHEEL_ORDER[targetPocketIdx];
    spinStart = performance.now();
  });

  function drawWheel(now) {
    const W = cvs.width, H = cvs.height, cx = W / 2, cy = H / 2;
    const slice = (Math.PI * 2) / 37;
    ctx.clearRect(0, 0, W, H);

    if (spinning) {
      const t = Math.min(1, (now - spinStart) / 2200);
      const ease = 1 - Math.pow(1 - t, 3);
      wheelAngle = ease * Math.PI * 6;
      const pocketAngle = wheelAngle + (targetPocketIdx + 0.5) * slice;
      ballAngle = pocketAngle - (1 - ease) * Math.PI * 10;
      ballDist = 98 - ease * 26;
      if (t >= 1) {
        spinning = false;
        let mult = 0;
        if (betType === 'red' && REDS.has(spinResult)) mult = 2;
        else if (betType === 'black' && spinResult !== 0 && !REDS.has(spinResult)) mult = 2;
        else if (betType === 'even' && spinResult !== 0 && spinResult % 2 === 0) mult = 2;
        else if (betType === 'odd' && spinResult % 2 === 1) mult = 2;
        else if (betType === 'low' && spinResult >= 1 && spinResult <= 18) mult = 2;
        else if (betType === 'high' && spinResult >= 19 && spinResult <= 36) mult = 2;
        else if (betType === 'zero' && spinResult === 0) mult = 36;
        else if (betType === 'num' && spinResult === straightNum) mult = 36;

        const win = bet * mult;
        if (win > 0) {
          state.gold += win; saveState();
          if (mult >= 36) sfx.jackpot(); else sfx.coin();
          msg.style.color = '#00ff88';
          msg.textContent = `🎉 ${spinResult} ${spinResult === 0 ? 'GREEN' : REDS.has(spinResult) ? 'RED' : 'BLACK'}! Won ${win.toLocaleString()}g (${mult}×)!`;
        } else {
          msg.style.color = '#cbd5e1';
          msg.textContent = `Landed on ${spinResult} ${spinResult === 0 ? 'GREEN' : REDS.has(spinResult) ? 'RED' : 'BLACK'}`;
        }
        updateHud();
        const gEl = panel.querySelector('.sub b');
        if (gEl) gEl.textContent = `${state.gold.toLocaleString()}g`;
        spinBtn.disabled = state.gold < bet;
      }
    }

    ctx.beginPath(); ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.fillStyle = '#451a03'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#fbbf24'; ctx.stroke();

    for (let i = 0; i < 37; i++) {
      const a0 = wheelAngle + i * slice, a1 = a0 + slice;
      const num = WHEEL_ORDER[i];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 102, a0, a1);
      ctx.closePath();
      ctx.fillStyle = num === 0 ? '#16a34a' : REDS.has(num) ? '#dc2626' : '#111827';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 0.8; ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + slice / 2);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(String(num), 89, 3);
      ctx.restore();
    }

    ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    const hub = ctx.createRadialGradient(cx - 10, cy - 10, 5, cx, cy, 56);
    hub.addColorStop(0, '#fde047'); hub.addColorStop(0.5, '#b45309'); hub.addColorStop(1, '#451a03');
    ctx.fillStyle = hub; ctx.fill();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();

    const bx = cx + Math.cos(ballAngle) * ballDist;
    const by = cy + Math.sin(ballAngle) * ballDist;
    ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.stroke();

    activeRaf = requestAnimationFrame(drawWheel);
  }

  box.append(cvs, msg, grid, spinBtn);
  activeRaf = requestAnimationFrame(drawWheel);
}
