export const PUZZLE_NAMES = [
  'Crystal Memory',
  'Miner\'s Riddle',
  'Gem Pair Match',
  'Cavern Torches',
  'Vault Codebreaker',
  'Reactor Escape Lock'
];

export function openPuzzle(mineIdx, panel, onSolved, onBack) {
  panel.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'card';
  head.innerHTML = `<div><strong>Gate Puzzle: ${PUZZLE_NAMES[mineIdx]}</strong><div class="sub">Complete to help unlock the next mine</div></div>`;
  const backBtn = document.createElement('button');
  backBtn.className = 'act-btn';
  backBtn.style.background = '#334155';
  backBtn.style.color = '#fff';
  backBtn.textContent = 'Back';
  backBtn.addEventListener('click', onBack);
  head.appendChild(backBtn);
  panel.appendChild(head);

  const box = document.createElement('div');
  box.className = 'card';
  box.style.flexDirection = 'column';
  box.style.alignItems = 'stretch';
  panel.appendChild(box);

  if (mineIdx === 0) renderMemorySeq(box, onSolved);
  else if (mineIdx === 1) renderRiddle(box, onSolved);
  else if (mineIdx === 2) renderPairMatch(box, onSolved);
  else if (mineIdx === 3) renderLightsOut(box, onSolved);
  else if (mineIdx === 4) renderCodebreaker(box, onSolved);
  else renderReactorEscape(box, onSolved);
}

// 0. Coal -> Copper: Crystal Memory Sequence
function renderMemorySeq(box, onSolved) {
  const colors = ['#38bdf8', '#f43f5e', '#10b981', '#fbbf24'];
  const seq = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
  let step = 0, playing = true;

  const msg = document.createElement('div');
  msg.style.textAlign = 'center';
  msg.style.fontWeight = '700';
  msg.textContent = 'Watch the crystal sequence...';
  box.appendChild(msg);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0;';
  const btns = colors.map((c, i) => {
    const b = document.createElement('button');
    b.style.cssText = `height:70px;border-radius:14px;border:2px solid ${c};background:#111;color:#fff;font-size:20px;font-weight:700;`;
    b.textContent = '◆';
    b.addEventListener('click', () => {
      if (playing) return;
      flash(i);
      if (i === seq[step]) {
        step++;
        if (step === seq.length) { msg.textContent = 'Unlocked!'; setTimeout(onSolved, 450); }
      } else {
        step = 0; msg.textContent = 'Wrong crystal! Watch again...';
        setTimeout(playSeq, 700);
      }
    });
    grid.appendChild(b);
    return b;
  });
  box.appendChild(grid);

  function flash(i) {
    btns[i].style.background = colors[i];
    setTimeout(() => { btns[i].style.background = '#111'; }, 320);
  }
  function playSeq() {
    playing = true; step = 0; msg.textContent = 'Watch the sequence...';
    seq.forEach((cIdx, k) => setTimeout(() => flash(cIdx), 500 + k * 550));
    setTimeout(() => { playing = false; msg.textContent = 'Tap the 4 crystals in order!'; }, 500 + seq.length * 550);
  }
  playSeq();
}

// 1. Copper -> Iron: Miner's Riddle
function renderRiddle(box, onSolved) {
  const msg = document.createElement('div');
  msg.style.cssText = 'font-size:15px;line-height:1.5;margin-bottom:10px;';
  msg.textContent = 'Riddle: "The more you take away from me, the bigger I become. What am I?"';
  box.appendChild(msg);

  const status = document.createElement('div');
  status.className = 'sub';
  status.style.marginBottom = '8px';
  box.appendChild(status);

  ['A Diamond', 'A Pit / Hole', 'A Pickaxe', 'A Lantern'].forEach((ans, idx) => {
    const b = document.createElement('button');
    b.className = 'act-btn';
    b.style.cssText = 'margin:4px 0;background:#263042;color:#fff;padding:12px;';
    b.textContent = ans;
    b.addEventListener('click', () => {
      if (idx === 1) { status.style.color = '#00ff88'; status.textContent = 'Correct!'; setTimeout(onSolved, 450); }
      else { status.style.color = '#ef4444'; status.textContent = 'Not quite—think about digging!'; }
    });
    box.appendChild(b);
  });
}

// 2. Iron -> Emerald: 6-Pair Gem Memory Match
function renderPairMatch(box, onSolved) {
  const icons = ['💎', '🔥', '⛏️', '🪨', '🌟', '⚡'];
  const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
  let open = [], matched = 0, lock = false;

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:700;margin-bottom:8px;';
  msg.textContent = 'Match all 6 underground pairs';
  box.appendChild(msg);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;';
  const cards = deck.map((sym, idx) => {
    const b = document.createElement('button');
    b.style.cssText = 'height:58px;border-radius:10px;border:1px solid #394256;background:#111827;font-size:22px;';
    b.textContent = '?';
    b.addEventListener('click', () => {
      if (lock || b.dataset.done || open.includes(idx)) return;
      b.textContent = sym;
      b.style.background = '#1e293b';
      open.push(idx);
      if (open.length === 2) {
        lock = true;
        const [a, c] = open;
        if (deck[a] === deck[c]) {
          cards[a].dataset.done = cards[c].dataset.done = '1';
          cards[a].style.borderColor = cards[c].style.borderColor = '#00ff88';
          matched++; open = []; lock = false;
          if (matched === icons.length) { msg.textContent = 'All pairs matched!'; setTimeout(onSolved, 450); }
        } else {
          setTimeout(() => {
            cards[a].textContent = cards[c].textContent = '?';
            cards[a].style.background = cards[c].style.background = '#111827';
            open = []; lock = false;
          }, 600);
        }
      }
    });
    grid.appendChild(b);
    return b;
  });
  box.appendChild(grid);
}

// 3. Emerald -> Ruby: 3x3 Cavern Torches (Lights-Out)
function renderLightsOut(box, onSolved) {
  const lit = Array(9).fill(true);
  const toggle = (i) => {
    const r = Math.floor(i / 3), c = i % 3;
    [[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([nr, nc]) => {
      if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) lit[nr * 3 + nc] = !lit[nr * 3 + nc];
    });
  };
  for (let k = 0; k < 4; k++) toggle(Math.floor(Math.random() * 9));
  if (lit.every(Boolean)) toggle(4);

  const msg = document.createElement('div');
  msg.style.cssText = 'text-align:center;font-weight:700;margin-bottom:8px;';
  msg.textContent = 'Light ALL 9 torches (tapping flips neighbors)';
  box.appendChild(msg);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:240px;margin:0 auto;';
  const btns = lit.map((_, i) => {
    const b = document.createElement('button');
    b.style.cssText = 'height:66px;border-radius:12px;border:2px solid #334155;font-size:24px;';
    b.addEventListener('click', () => {
      toggle(i);
      paint();
      if (lit.every(Boolean)) { msg.textContent = 'Vault illuminated!'; setTimeout(onSolved, 450); }
    });
    grid.appendChild(b);
    return b;
  });
  box.appendChild(grid);

  function paint() {
    btns.forEach((b, i) => {
      b.textContent = lit[i] ? '🔥' : '⬛';
      b.style.background = lit[i] ? '#78350f' : '#0f172a';
      b.style.borderColor = lit[i] ? '#fbbf24' : '#334155';
    });
  }
  paint();
}

// 4. Ruby -> Diamond: 3-Digit Vault Codebreaker (Mastermind)
function renderCodebreaker(box, onSolved) {
  const pool = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
  const secret = pool.slice(0, 3);
  let guess = [1, 2, 3], tries = 6;

  const msg = document.createElement('div');
  msg.style.cssText = 'font-size:13px;line-height:1.4;margin-bottom:8px;';
  msg.textContent = 'Crack the 3-digit vault code (1–6, no repeats). 🟢 = exact spot, 🟡 = wrong spot.';
  box.appendChild(msg);

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;justify-content:center;gap:10px;margin:8px 0;';
  guess.forEach((val, i) => {
    const b = document.createElement('button');
    b.style.cssText = 'width:56px;height:56px;border-radius:12px;background:#0f172a;color:#00ff88;border:2px solid #00ff88;font-size:22px;font-weight:800;';
    b.textContent = val;
    b.addEventListener('click', () => { guess[i] = (guess[i] % 6) + 1; b.textContent = guess[i]; });
    row.appendChild(b);
  });
  box.appendChild(row);

  const log = document.createElement('div');
  log.style.cssText = 'font-size:13px;color:#cbd5e1;margin:8px 0;min-height:48px;';
  box.appendChild(log);

  const submit = document.createElement('button');
  submit.className = 'act-btn';
  submit.textContent = `Test Code (${tries} left)`;
  submit.addEventListener('click', () => {
    let exact = 0, near = 0;
    guess.forEach((v, i) => {
      if (v === secret[i]) exact++;
      else if (secret.includes(v)) near++;
    });
    const line = document.createElement('div');
    line.textContent = `${guess.join('-')}  →  ${'🟢'.repeat(exact)}${'🟡'.repeat(near) || (exact ? '' : '✖')}`;
    log.prepend(line);
    if (exact === 3) { submit.textContent = 'VAULT CRACKED!'; setTimeout(onSolved, 450); return; }
    tries--;
    if (tries <= 0) {
      log.prepend(Object.assign(document.createElement('div'), { textContent: `Resetting lock! Code was ${secret.join('-')}` }));
      tries = 6;
    }
    submit.textContent = `Test Code (${tries} left)`;
  });
  box.appendChild(submit);
}

// 5. Diamond -> Uranium: Escape-Room Reactor Control Panel
function renderReactorEscape(box, onSolved) {
  const clues = document.createElement('div');
  clues.style.cssText = 'font-size:13px;line-height:1.5;color:#cbd5e1;background:#0f172a;padding:10px;border-radius:10px;margin-bottom:10px;';
  clues.innerHTML =
    '<strong>Wall Notes (Uranium Airlock):</strong><br>' +
    '1. Exactly <b>2</b> switches must be ON.<br>' +
    '2. <b>Core</b> and <b>Coolant</b> must be opposite.<br>' +
    '3. <b>Blast Door</b> is ON, and <b>Vent</b> is OFF.<br>' +
    '4. If <b>Blast Door</b> is ON, <b>Coolant</b> must be ON.';
  box.appendChild(clues);

  const names = ['Core', 'Coolant', 'Blast Door', 'Vent'];
  const sw = [false, false, false, false];
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;';
  names.forEach((n, i) => {
    const b = document.createElement('button');
    b.style.cssText = 'padding:12px;border-radius:10px;border:2px solid #334155;background:#111827;color:#fff;font-weight:700;';
    const draw = () => {
      b.textContent = `${n}: ${sw[i] ? 'ON' : 'OFF'}`;
      b.style.borderColor = sw[i] ? '#84cc16' : '#334155';
      b.style.background = sw[i] ? '#1f2b1b' : '#111827';
    };
    b.addEventListener('click', () => { sw[i] = !sw[i]; draw(); });
    draw();
    grid.appendChild(b);
  });
  box.appendChild(grid);

  const msg = document.createElement('div');
  msg.className = 'sub';
  msg.style.marginBottom = '8px';
  box.appendChild(msg);

  const pull = document.createElement('button');
  pull.className = 'act-btn';
  pull.textContent = 'Engage Uranium Airlock';
  pull.addEventListener('click', () => {
    if (!sw[0] && sw[1] && sw[2] && !sw[3]) {
      msg.style.color = '#84cc16'; msg.textContent = 'AIRLOCK OPENED!';
      setTimeout(onSolved, 450);
    } else {
      msg.style.color = '#ef4444'; msg.textContent = 'Alarm tripped! Re-read all 4 wall notes.';
    }
  });
  box.appendChild(pull);
}
