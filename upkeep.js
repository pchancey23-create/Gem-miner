import { MINES } from './economy.js?v=12';
import { sfx } from './sfx.js?v=1';

export const UPKEEP_TITLES = [
  'Entry Ready',
  'Timber Beam Shoring',
  'Floodwater Sump Pumping',
  'Methane Gas Venting',
  '440V Hoist Fuse Routing',
  'Minecart Rail Welding',
  'Thermal Core Coolant Balance',
  'Seismic Support Shoring',
  'Deep Cavern Dewatering',
  'Magma Vent Alignment',
  'Mythril Grid Rewiring',
  'Quantum Containment Stabilizer'
];

export function openUpkeepActivity(mineIdx, panel, onDone, onCancel) {
  panel.innerHTML = '';
  const mine = MINES[mineIdx];
  const taskName = UPKEEP_TITLES[mineIdx] || 'Mine Shaft Commissioning';
  const kind = (mineIdx - 1) % 6;

  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:12px;background:#111827;border:2px solid #fbbf24;border-radius:16px;padding:14px;';

  const head = document.createElement('div');
  head.innerHTML = `<div style="font-size:12px;font-weight:800;color:#38bdf8;text-transform:uppercase;">🛠️ Mine Upkeep & Commissioning</div><div style="font-size:17px;font-weight:900;color:#fde047;margin-top:2px;">${mine.name}: ${taskName}</div>`;
  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:10px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'Back (Do Later)';
  cancelBtn.style.cssText = 'background:#1e293b;color:#94a3b8;border:1px solid #334155;border-radius:10px;padding:9px;font-weight:700;';

  let cleanup = () => {};
  const finish = () => { cleanup(); sfx.jackpot(); onDone(); };
  cancelBtn.addEventListener('click', () => { cleanup(); onCancel(); });

  wrap.append(head, body, cancelBtn);
  panel.appendChild(wrap);

  if (kind === 0) {
    body.innerHTML = `<div class="sub" style="color:#e2e8f0;">The ceiling of ${mine.name} is unstable! Tap each glowing cracked brace to bolt steel-banded timber beams (0/6).</div>`;
    const status = body.querySelector('.sub');
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;';
    let doneCount = 0;
    const order = [0,1,2,3,4,5].sort(() => Math.random() - 0.5);
    const btns = [];
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('button');
      b.style.cssText = 'padding:18px 6px;border-radius:12px;font-size:15px;font-weight:800;border:2px solid #334155;background:#1e293b;color:#cbd5e1;';
      b.addEventListener('click', () => {
        if (order[doneCount] !== i) { sfx.hurt(); return; }
        sfx.rockBreak();
        doneCount++;
        status.textContent = `Timber braces bolted: ${doneCount}/6`;
        paint();
        if (doneCount >= 6) finish();
      });
      grid.appendChild(b);
      btns.push(b);
    }
    const paint = () => {
      btns.forEach((b, i) => {
        const pos = order.indexOf(i);
        if (pos < doneCount) { b.textContent = '🪵 Bolted ✓'; b.style.background = '#065f46'; b.style.borderColor = '#10b981'; b.style.color = '#a7f3d0'; }
        else if (pos === doneCount) { b.textContent = '⚠️ HAMMER!'; b.style.background = '#b45309'; b.style.borderColor = '#fde047'; b.style.color = '#fffbeb'; }
        else { b.textContent = '🪨 Cracked'; b.style.background = '#1e293b'; b.style.borderColor = '#334155'; b.style.color = '#94a3b8'; }
      });
    };
    paint();
    body.appendChild(grid);
  } else if (kind === 1) {
    let water = 100, heat = 10;
    const info = document.createElement('div');
    info.className = 'sub'; info.style.color = '#e2e8f0';
    info.textContent = `Drain the flooded shaft of ${mine.name}! Tap PUMP rapidly, but pause if motor heat hits 90%!`;
    const mkBar = (label, col) => {
      const box = document.createElement('div');
      box.innerHTML = `<div style="font-size:12px;font-weight:700;margin-bottom:4px;">${label}</div><div style="height:16px;background:#1e293b;border-radius:8px;overflow:hidden;"><div style="height:100%;width:100%;background:${col};transition:width 0.1s;"></div></div>`;
      return { box, fill: box.querySelector('div div div'), txt: box.querySelector('div') };
    };
    const wBar = mkBar('Floodwater: 100%', '#00b4ff');
    const hBar = mkBar('Pump Motor Heat: 10%', '#f97316');
    const pumpBtn = document.createElement('button');
    pumpBtn.className = 'act-btn';
    pumpBtn.style.cssText = 'padding:15px;font-size:16px;background:linear-gradient(180deg,#00b4ff,#0284c7);color:#fff;';
    pumpBtn.textContent = '💦 PUMP FLOODWATER!';
    pumpBtn.addEventListener('click', () => {
      if (heat >= 92) { sfx.hurt(); return; }
      sfx.coin();
      water = Math.max(0, water - 8);
      heat = Math.min(100, heat + 13);
      update();
      if (water <= 0) finish();
    });
    const update = () => {
      wBar.fill.style.width = `${water}%`;
      wBar.txt.textContent = `Floodwater Remaining: ${Math.ceil(water)}%`;
      hBar.fill.style.width = `${heat}%`;
      hBar.fill.style.background = heat >= 80 ? '#ef4444' : '#f97316';
      hBar.txt.textContent = heat >= 92 ? '🔥 OVERHEATED! Let cool...' : `Pump Motor Heat: ${Math.ceil(heat)}%`;
    };
    const iv = setInterval(() => {
      heat = Math.max(0, heat - 5.5);
      water = Math.min(100, water + 0.8);
      update();
    }, 180);
    cleanup = () => clearInterval(iv);
    update();
    body.append(info, wBar.box, hBar.box, pumpBtn);
  } else if (kind === 2) {
    const dirs = ['⬆️', '➡️', '⬇️', '⬅️'];
    const valves = [0, 2, 3, 2];
    const info = document.createElement('div');
    info.className = 'sub'; info.style.color = '#e2e8f0';
    info.textContent = 'Toxic pockets detected! Tap each duct valve to align all 4 vents ➡️ toward the Exhaust Fan!';
    const row = document.createElement('div');
    row.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;align-items:center;';
    const btns = [];
    valves.forEach((_, i) => {
      const b = document.createElement('button');
      b.style.cssText = 'padding:18px 0;font-size:24px;border-radius:12px;border:2px solid #38bdf8;background:#1e293b;';
      b.addEventListener('click', () => {
        valves[i] = (valves[i] + 1) % 4;
        sfx.coin();
        paint();
        if (valves.every((v) => v === 1)) finish();
      });
      row.appendChild(b);
      btns.push(b);
    });
    const paint = () => {
      btns.forEach((b, i) => {
        b.textContent = dirs[valves[i]];
        b.style.background = valves[i] === 1 ? '#065f46' : '#1e293b';
        b.style.borderColor = valves[i] === 1 ? '#00ff9d' : '#38bdf8';
      });
    };
    paint();
    body.append(info, row);
  } else if (kind === 3) {
    const volts = [110, 220, 330, 440, 550];
    const shuffled = [...volts].sort(() => Math.random() - 0.5);
    let step = 0;
    const info = document.createElement('div');
    info.className = 'sub'; info.style.color = '#e2e8f0';
    info.textContent = 'Power up the elevator hoist! Flip breakers from LOWEST (110V) to HIGHEST (550V) without tripping!';
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px;';
    const btns = [];
    shuffled.forEach((v) => {
      const b = document.createElement('button');
      b.textContent = `${v}V`;
      b.style.cssText = 'padding:16px 2px;border-radius:10px;font-weight:800;font-size:12px;border:2px solid #475569;background:#1e293b;color:#f8fafc;';
      b.addEventListener('click', () => {
        if (v === volts[step]) {
          sfx.coin();
          step++;
          b.style.background = '#059669'; b.style.borderColor = '#00ff9d'; b.disabled = true;
          if (step >= volts.length) finish();
        } else {
          sfx.hurt();
          step = 0;
          btns.forEach((x) => { x.disabled = false; x.style.background = '#7f1d1d'; x.style.borderColor = '#ef4444'; });
          setTimeout(() => btns.forEach((x) => { x.style.background = '#1e293b'; x.style.borderColor = '#475569'; }), 350);
        }
      });
      grid.appendChild(b);
      btns.push(b);
    });
    body.append(info, grid);
  } else if (kind === 4) {
    let pos = 0, dir = 1, welds = 0;
    const info = document.createElement('div');
    info.className = 'sub'; info.style.color = '#e2e8f0';
    info.textContent = 'Weld 4 broken elevator rail joints! Tap WELD when the spark hits the green zone (0/4).';
    const track = document.createElement('div');
    track.style.cssText = 'position:relative;height:36px;background:#1e293b;border-radius:10px;border:2px solid #475569;overflow:hidden;';
    const zone = document.createElement('div');
    zone.style.cssText = 'position:absolute;left:38%;width:24%;top:0;bottom:0;background:rgba(0,255,157,0.35);border-left:2px solid #00ff9d;border-right:2px solid #00ff9d;';
    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:absolute;top:2px;bottom:2px;width:12px;border-radius:6px;background:#fde047;box-shadow:0 0 10px #fde047;';
    track.append(zone, cursor);

    const weldBtn = document.createElement('button');
    weldBtn.className = 'act-btn';
    weldBtn.style.cssText = 'padding:14px;font-size:15px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;';
    weldBtn.textContent = '⚡ WELD JOINT!';
    weldBtn.addEventListener('click', () => {
      if (pos >= 36 && pos <= 64) {
        sfx.coin();
        welds++;
        info.textContent = `Nice weld! Rail joints sealed: ${welds}/4`;
        if (welds >= 4) finish();
      } else {
        sfx.hurt();
        info.textContent = `Missed the joint! Wait for the green zone (${welds}/4).`;
      }
    });
    const iv = setInterval(() => {
      pos += dir * 3.6;
      if (pos >= 94) { pos = 94; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
      cursor.style.left = `${pos}%`;
    }, 30);
    cleanup = () => clearInterval(iv);
    body.append(info, track, weldBtn);
  } else {
    let temp = 82, safeMs = 0;
    const info = document.createElement('div');
    info.className = 'sub'; info.style.color = '#e2e8f0';
    info.textContent = `Stabilize ${mine.name}'s thermal core! Keep temp between 35% and 65% for 4 seconds.`;
    const meter = document.createElement('div');
    meter.style.cssText = 'position:relative;height:28px;background:#1e293b;border-radius:10px;overflow:hidden;border:2px solid #475569;';
    const safeZone = document.createElement('div');
    safeZone.style.cssText = 'position:absolute;left:35%;width:30%;top:0;bottom:0;background:rgba(0,255,157,0.3);border-left:2px solid #00ff9d;border-right:2px solid #00ff9d;';
    const fill = document.createElement('div');
    fill.style.cssText = 'height:100%;width:82%;background:#f97316;transition:width 0.1s;';
    meter.append(fill, safeZone);
    const timerTxt = document.createElement('div');
    timerTxt.style.cssText = 'text-align:center;font-weight:800;color:#00ff9d;font-size:13px;';
    const coolBtn = document.createElement('button');
    coolBtn.className = 'act-btn';
    coolBtn.style.cssText = 'padding:14px;font-size:15px;background:linear-gradient(180deg,#00e5ff,#0284c7);color:#031520;';
    coolBtn.textContent = '❄️ INJECT COOLANT';
    coolBtn.addEventListener('click', () => { sfx.coin(); temp = Math.max(5, temp - 16); });
    const iv = setInterval(() => {
      temp = Math.min(100, temp + 2.4);
      fill.style.width = `${temp}%`;
      const ok = temp >= 35 && temp <= 65;
      fill.style.background = ok ? '#00ff9d' : '#ef4444';
      if (ok) safeMs += 100; else safeMs = Math.max(0, safeMs - 60);
      timerTxt.textContent = ok ? `✅ Stabilizing... ${(safeMs / 1000).toFixed(1)}s / 4.0s` : `⚠️ Core Temp ${Math.round(temp)}% — Inject Coolant!`;
      if (safeMs >= 4000) finish();
    }, 100);
    cleanup = () => clearInterval(iv);
    body.append(info, meter, timerTxt, coolBtn);
  }
}
