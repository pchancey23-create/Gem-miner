import { state, saveState } from './economy.js?v=11';

const BETS = [5, 10, 25, 50, 100];

const SLOTS = [
  { name: '1. Coal Rush',       color: '#94a3b8', syms: ['🪨', '⛏️', '🔥', '🪙', '💎'], maxMult: 15 },
  { name: '2. Copper Fortune',  color: '#d97742', syms: ['🧱', '⚙️', '🔔', '🪙', '👑'], maxMult: 20 },
  { name: '3. Iron Forge',      color: '#cbd5e1', syms: ['🛡️', '⚔️', '🔨', '🪙', '💎'], maxMult: 25 },
  { name: '4. Emerald Vault',   color: '#10b981', syms: ['🍀', '🌿', '💚', '🪙', '💎'], maxMult: 30 },
  { name: '5. Ruby Riches',     color: '#f43f5e', syms: ['🍒', '🌹', '❤️', '7️⃣', '💎'], maxMult: 40 },
  { name: '6. Diamond Fever',   color: '#38bdf8', syms: ['❄️', '🔹', '💠', '7️⃣', '💎'], maxMult: 50 },
  { name: '7. Uranium Reactor', color: '#84cc16', syms: ['☢️', '⚡', '🟢', '💥', '💎'], maxMult: 75 },
  { name: '8. Goblin Gold',     color: '#a3e635', syms: ['👺', '🗝️', '💰', '🪙', '👑'], maxMult: 45 },
  { name: '9. Boss Hoard',      color: '#f97316', syms: ['🐉', '🔥', '🗡️', '💰', '👑'], maxMult: 60 },
  { name: '10. Vegas 777',      color: '#fbbf24', syms: ['🍒', '🍋', '🔔', '⭐', '7️⃣'], maxMult: 100 }
];

const REDS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
let bet = 10;
let slotIdx = 0;
let subView = 'lobby';

export function renderCasino(panel, updateHud) {
  panel.innerHTML = '';
  updateHud();

  const header = document.createElement('div');
  header.className = 'card';
  header.innerHTML = `<div><strong>🎰 Underground Casino</strong><div class="sub">Wager your Gold: <b style="color:#ffd166">${state.gold.toLocaleString()}g</b></div></div>`;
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
    const addGame = (title, sub, btnText, view) => {
      const c = document.createElement('div');
      c.className = 'card';
      c.innerHTML = `<div><strong>${title}</strong><div class="sub">${sub}</div></div>`;
      const b = document.createElement('button');
      b.className = 'act-btn';
      b.textContent = btnText;
      b.addEventListener('click', () => { subView = view; renderCasino(panel, updateHud); });
      c.appendChild(b);
      panel.appendChild(c);
    };
    addGame('🎰 10 Slot Machines', 'Coal Rush up to Uranium Reactor & Vegas 777 (up to 100×)', 'Play', 'slots');
    addGame('🃏 Blackjack', 'Beat the dealer to 21 · Blackjack pays 3:2', 'Play', 'blackjack');
    addGame('🎡 Roulette', 'Red/Black, Odd/Even, High/Low, or Straight 0–36 (36×)', 'Play', 'roulette');
    return;
  }

  const betCard = document.createElement('div');
  betCard.className = 'card';
  betCard.style.cssText = 'flex-wrap:wrap;justify-content:center;gap:6px;';
  BETS.forEach((v) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = v === bet ? '' : 'background:#263042;color:#fff;';
    b.textContent = `${v}g`;
    b.addEventListener('click', () => { bet = v; renderCasino(panel, updateHud); });
    betCard.appendChild(b);
  });
  panel.appendChild(betCard);

  if (subView === 'slots') renderSlots(panel, updateHud);
  else if (subView === 'blackjack') renderBlackjack(panel, updateHud);
  else renderRoulette(panel, updateHud);
}

// ---------------- 10 SLOT MACHINES ----------------
function renderSlots(panel, updateHud) {
  const m = SLOTS[slotIdx];

  const pickCard = document.createElement('div');
  pickCard.className = 'card';
  pickCard.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;';
  const sel = document.createElement('select');
  sel.style.cssText = 'width:100%;padding:10px;border-radius:10px;background:#0f172a;color:#fff;border:1px solid #394256;font-size:14px;font-weight:700;';
  SLOTS.forEach((s, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${s.name} (Max ${s.maxMult}×)`;
    if (i === slotIdx) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.addEventListener('change', () => { slotIdx = Number(sel.value); renderCasino(panel, updateHud); });
  pickCard.appendChild(sel);
  panel.appendChild(pickCard);

  const cab = document.createElement('div');
  cab.className = 'card';
  cab.style.cssText = `flex-direction:column;align-items:stretch;gap:12px;border-color:${m.color};`;

  const reelsRow = document.createElement('div');
  reelsRow.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px;';
  const reels = [0, 1, 2].map(() => {
    const r = document.createElement('div');
    r.style.cssText = `height:76px;border-radius:12px;background:#090b0f;border:2px solid ${m.color};display:flex;align-items:center;justify-content:center;font-size:36px;`;
    r.textContent = m.syms[4];
    reelsRow.appendChild(r);
    return r;
  });

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:700;font-size:14px;min-height:20px;color:#ffd166;';
  msg.textContent = `3× ${m.syms[4]} = ${m.maxMult}× · Any 3× = 5–${Math.round(m.maxMult * 0.4)}× · Any 2× = 2×`;

  let spinning = false;
  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'padding:12px;font-size:16px;';
  spinBtn.textContent = `SPIN (${bet}g)`;
  spinBtn.disabled = state.gold < bet;

  spinBtn.addEventListener('click', () => {
    if (spinning || state.gold < bet) return;
    spinning = true;
    state.gold -= bet;
    saveState();
    updateHud();
    spinBtn.disabled = true;
    msg.textContent = 'Spinning...';

    const finalIdx = [0, 1, 2].map(() => {
      const r = Math.random();
      return r < 0.32 ? 0 : r < 0.58 ? 1 : r < 0.78 ? 2 : r < 0.92 ? 3 : 4;
    });

    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      for (let i = 0; i < 3; i++) {
        if (ticks < 8 + i * 4) reels[i].textContent = m.syms[Math.floor(Math.random() * 5)];
        else reels[i].textContent = m.syms[finalIdx[i]];
      }
      if (ticks >= 18) {
        clearInterval(timer);
        const [a, b, c] = finalIdx;
        let mult = 0;
        if (a === b && b === c) {
          mult = a === 4 ? m.maxMult : a === 3 ? Math.round(m.maxMult * 0.4) : a === 2 ? 12 : a === 1 ? 8 : 5;
        } else if (a === b || b === c || a === c) {
          mult = 2;
        }
        const win = bet * mult;
        if (win > 0) {
          state.gold += win;
          saveState();
          msg.style.color = '#00ff88';
          msg.textContent = mult >= 12 ? `🎉 JACKPOT! Won ${win.toLocaleString()}g (${mult}×)!` : `Won ${win.toLocaleString()}g (${mult}×)!`;
        } else {
          msg.style.color = '#9aa4b8';
          msg.textContent = 'No match—spin again!';
        }
        updateHud();
        spinning = false;
        spinBtn.disabled = state.gold < bet;
        panel.querySelector('.sub b').textContent = `${state.gold.toLocaleString()}g`;
      }
    }, 65);
  });

  cab.append(reelsRow, msg, spinBtn);
  panel.appendChild(cab);
}

// ---------------- BLACKJACK ----------------
function renderBlackjack(panel, updateHud) {
  const suits = ['♠', '♥', '♦', '♣'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let deck = [], pHand = [], dHand = [], inRound = false, curBet = bet;

  const box = document.createElement('div');
  box.className = 'card';
  box.style.cssText = 'flex-direction:column;align-items:stretch;gap:10px;';
  panel.appendChild(box);

  const dLabel = document.createElement('div');
  const dCards = document.createElement('div');
  dCards.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;min-height:52px;';
  const pLabel = document.createElement('div');
  const pCards = document.createElement('div');
  pCards.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;min-height:52px;';
  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:700;min-height:22px;color:#ffd166;';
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
    el.style.cssText = `width:44px;height:56px;border-radius:8px;background:${hidden ? '#1e293b' : '#fff'};color:${red ? '#dc2626' : '#111'};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;border:1px solid #475569;`;
    el.textContent = hidden ? '🂠' : `${c.r}${c.s}`;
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
    if (payout > 0) { state.gold += payout; saveState(); }
    drawTable(true);
    msg.style.color = color;
    msg.textContent = text;
    renderControls();
  }
  function startHand() {
    if (state.gold < bet) return;
    curBet = bet;
    state.gold -= curBet;
    saveState();
    newDeck();
    pHand = [deck.pop(), deck.pop()];
    dHand = [deck.pop(), deck.pop()];
    inRound = true;
    msg.style.color = '#ffd166';
    msg.textContent = `Bet: ${curBet}g`;
    drawTable(false);
    if (handVal(pHand) === 21) {
      const win = Math.round(curBet * 2.5);
      finish(`BLACKJACK! Won ${win}g!`, win, '#00ff88');
    } else {
      renderControls();
    }
  }
  function stand() {
    while (handVal(dHand) < 17) dHand.push(deck.pop());
    const pv = handVal(pHand), dv = handVal(dHand);
    if (dv > 21 || pv > dv) finish(`You win ${curBet * 2}g!`, curBet * 2, '#00ff88');
    else if (pv === dv) finish(`Push — ${curBet}g returned`, curBet, '#ffd166');
    else finish('Dealer wins!', 0, '#ef4444');
  }
  function renderControls() {
    controls.innerHTML = '';
    const mk = (txt, fn, dis = false) => {
      const b = document.createElement('button');
      b.className = 'act-btn'; b.textContent = txt; b.disabled = dis;
      b.addEventListener('click', fn); controls.appendChild(b);
    };
    if (!inRound) {
      mk(`Deal (${bet}g)`, startHand, state.gold < bet);
    } else {
      mk('Hit', () => {
        pHand.push(deck.pop());
        if (handVal(pHand) > 21) finish('Bust! Dealer wins.', 0, '#ef4444');
        else { drawTable(false); renderControls(); }
      });
      mk('Stand', stand);
      if (pHand.length === 2) {
        mk('Double', () => {
          state.gold -= curBet; curBet *= 2; saveState();
          pHand.push(deck.pop());
          if (handVal(pHand) > 21) finish('Bust! Dealer wins.', 0, '#ef4444');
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

// ---------------- ROULETTE ----------------
function renderRoulette(panel, updateHud) {
  let betType = 'red', straightNum = 7;

  const box = document.createElement('div');
  box.className = 'card';
  box.style.cssText = 'flex-direction:column;align-items:stretch;gap:10px;';
  panel.appendChild(box);

  const wheel = document.createElement('div');
  wheel.style.cssText = 'height:72px;border-radius:14px;background:#090b0f;border:2px solid #fbbf24;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:800;';
  wheel.textContent = '🎡 Ready';

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:700;min-height:20px;color:#ffd166;';
  msg.textContent = 'Pick a bet & spin';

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
      highlight();
    });
    grid.appendChild(b);
    return [key, b];
  });
  function highlight() {
    optBtns.forEach(([k, b]) => { b.style.borderColor = k === betType ? '#00ff88' : 'transparent'; });
  }
  highlight();

  let spinning = false;
  const spinBtn = document.createElement('button');
  spinBtn.className = 'act-btn';
  spinBtn.style.cssText = 'padding:12px;font-size:16px;';
  spinBtn.textContent = `SPIN WHEEL (${bet}g)`;
  spinBtn.disabled = state.gold < bet;

  spinBtn.addEventListener('click', () => {
    if (spinning || state.gold < bet) return;
    spinning = true;
    state.gold -= bet;
    saveState();
    updateHud();
    spinBtn.disabled = true;
    msg.textContent = 'Ball spinning...';

    const result = Math.floor(Math.random() * 37);
    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      const n = ticks < 16 ? Math.floor(Math.random() * 37) : result;
      const col = n === 0 ? '#16a34a' : REDS.has(n) ? '#dc2626' : '#334155';
      wheel.style.background = col;
      wheel.textContent = n === 0 ? '0 GREEN' : `${n} ${REDS.has(n) ? 'RED' : 'BLACK'}`;
      if (ticks >= 16) {
        clearInterval(timer);
        let mult = 0;
        if (betType === 'red' && REDS.has(result)) mult = 2;
        else if (betType === 'black' && result !== 0 && !REDS.has(result)) mult = 2;
        else if (betType === 'even' && result !== 0 && result % 2 === 0) mult = 2;
        else if (betType === 'odd' && result % 2 === 1) mult = 2;
        else if (betType === 'low' && result >= 1 && result <= 18) mult = 2;
        else if (betType === 'high' && result >= 19 && result <= 36) mult = 2;
        else if (betType === 'zero' && result === 0) mult = 36;
        else if (betType === 'num' && result === straightNum) mult = 36;

        const win = bet * mult;
        if (win > 0) {
          state.gold += win;
          saveState();
          msg.style.color = '#00ff88';
          msg.textContent = `🎉 Landed on ${result}! Won ${win.toLocaleString()}g (${mult}×)!`;
        } else {
          msg.style.color = '#9aa4b8';
          msg.textContent = `Landed on ${result} — better luck next spin!`;
        }
        updateHud();
        spinning = false;
        spinBtn.disabled = state.gold < bet;
        panel.querySelector('.sub b').textContent = `${state.gold.toLocaleString()}g`;
      }
    }, 70);
  });

  box.append(wheel, msg, grid, spinBtn);
}
