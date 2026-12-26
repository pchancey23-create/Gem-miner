function hash(x, y) {
  return ((x * 73856093) ^ (y * 19349663)) >>> 0;
}

function pickColor(lvl) {
  if (lvl >= 4) return '#38bdf8';
  if (lvl === 3) return '#10b981';
  if (lvl === 2) return '#fbbf24';
  if (lvl === 1) return '#d97742';
  return '#cbd5e1';
}

function drawCrystal(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.72, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.72, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.78);
  ctx.lineTo(cx + r * 0.3, cy - r * 0.12);
  ctx.lineTo(cx - r * 0.22, cy - r * 0.12);
  ctx.closePath();
  ctx.fill();
}

export function drawTile(ctx, x, y, type, mine, TILE, now) {
  const px = x * TILE, py = y * TILE;
  const h = hash(x, y);

  if (type === 0) {
    const inShaft = x >= 4 && x <= 6 && y >= 4 && y <= 6;
    ctx.fillStyle = inShaft ? '#261d16' : '#141720';
    ctx.fillRect(px, py, TILE, TILE);
    if (inShaft) {
      ctx.fillStyle = '#3b2c20';
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 2, py + 4 + i * (TILE / 4), TILE - 4, TILE * 0.16);
      ctx.fillStyle = '#1f1711';
      ctx.fillRect(px + 6, py + 4, 3, TILE - 8);
      ctx.fillRect(px + TILE - 9, py + 4, 3, TILE - 8);
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      if (h % 3 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(px + 8 + (h % (TILE - 20)), py + 8 + ((h >> 3) % (TILE - 20)), 6, 4);
      }
    }
    return;
  }

  if (type === 4) {
    const pulse = 0.65 + 0.35 * Math.sin(now * 0.007);
    ctx.fillStyle = '#161124';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#2e2445';
    ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
    ctx.strokeStyle = `rgba(192, 132, 252, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.22 + pulse * 0.25})`;
    ctx.beginPath();
    ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.28, 0, Math.PI * 2);
    ctx.fill();
    drawCrystal(ctx, px + TILE / 2, py + TILE / 2, TILE * 0.22, '#c084fc');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('?', px + TILE / 2, py + TILE / 2 + 5);
    return;
  }

  ctx.fillStyle = type === 3 ? '#1e1b29' : mine.rock;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = type === 3 ? 'rgba(251,191,36,0.35)' : 'rgba(255,255,255,0.09)';
  ctx.fillRect(px, py, TILE, 4);
  ctx.fillRect(px, py, 4, TILE);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(px, py + TILE - 4, TILE, 4);
  ctx.fillRect(px + TILE - 4, py, 4, TILE);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(px + 8 + (h % 16), py + 10 + ((h >> 2) % 14), 16, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(px + 22 + (h % 12), py + 32 + ((h >> 4) % 10), 13, 8);

  if (type === 2) {
    const pulse = 0.78 + 0.22 * Math.sin(now * 0.005 + x + y);
    ctx.save();
    ctx.globalAlpha = pulse;
    drawCrystal(ctx, px + TILE * 0.34, py + TILE * 0.38, TILE * 0.18, mine.vein);
    drawCrystal(ctx, px + TILE * 0.68, py + TILE * 0.64, TILE * 0.16, mine.vein);
    drawCrystal(ctx, px + TILE * 0.68, py + TILE * 0.28, TILE * 0.11, mine.vein);
    ctx.restore();
  } else if (type === 3) {
    const pulse = 0.72 + 0.28 * Math.sin(now * 0.008 + x * 2 + y);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    drawCrystal(ctx, px + TILE * 0.5,  py + TILE * 0.5,  TILE * 0.28, '#fbbf24');
    drawCrystal(ctx, px + TILE * 0.28, py + TILE * 0.36, TILE * 0.17, mine.vein);
    drawCrystal(ctx, px + TILE * 0.74, py + TILE * 0.38, TILE * 0.16, mine.vein);
    drawCrystal(ctx, px + TILE * 0.32, py + TILE * 0.72, TILE * 0.15, '#fde68a');
    drawCrystal(ctx, px + TILE * 0.72, py + TILE * 0.72, TILE * 0.15, '#fde68a');
    ctx.fillStyle = `rgba(255,255,255,${pulse})`;
    ctx.fillRect(px + TILE * 0.5 - 1.5, py + TILE * 0.18, 3, 9);
    ctx.fillRect(px + TILE * 0.5 - 4.5, py + TILE * 0.18 + 3, 9, 3);
    ctx.restore();
  }
}

export function drawCracks(ctx, tx, ty, pct, TILE) {
  const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
  const s = TILE / 38;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (pct > 0.1)  { ctx.moveTo(cx, cy); ctx.lineTo(cx - 8 * s, cy - 6 * s); ctx.lineTo(cx - 14 * s, cy - 2 * s); }
  if (pct > 0.35) { ctx.moveTo(cx, cy); ctx.lineTo(cx + 9 * s, cy - 7 * s); ctx.lineTo(cx + 15 * s, cy - 11 * s); }
  if (pct > 0.6)  { ctx.moveTo(cx, cy); ctx.lineTo(cx + 6 * s, cy + 9 * s); ctx.lineTo(cx + 13 * s, cy + 14 * s); }
  if (pct > 0.8)  { ctx.moveTo(cx, cy); ctx.lineTo(cx - 8 * s, cy + 11 * s); }
  ctx.stroke();

  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillRect(tx * TILE + 6, ty * TILE + TILE - 11, TILE - 12, 7);
  ctx.fillStyle = '#00ff88';
  ctx.fillRect(tx * TILE + 7, ty * TILE + TILE - 10, (TILE - 14) * pct, 5);
}

export function drawMiner(ctx, px, py, dir, stepPhase, digPct, upgrades, TILE, miner) {
  const cx = px + TILE / 2, cy = py + TILE / 2;
  const s = TILE / 60;
  const bob = Math.sin(stepPhase) * 2.8;
  const m = miner || { suit: '#1d4ed8', sleeve: '#b91c1c', hat: '#eab308', aura: null };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  if (m.aura) {
    ctx.fillStyle = m.aura;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 21, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const bootMain = upgrades.boots >= 3 ? '#f59e0b' : upgrades.boots >= 1 ? '#7c4a24' : '#4a3525';
  const drawBoot = (bx, by) => {
    ctx.fillStyle = bootMain;
    ctx.fillRect(bx, by, 9, 9);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(bx - 1, by + 7, 11, 3);
    if (upgrades.boots >= 2) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(bx + 1, by + 1, 7, 2);
    }
  };
  drawBoot(-11, 11 + bob);
  drawBoot(2, 11 - bob);

  ctx.fillStyle = m.sleeve;
  ctx.fillRect(-15, -3, 6, 11);
  ctx.fillRect(9, -3, 6, 11);
  ctx.fillStyle = '#52525b';
  ctx.fillRect(-15, 6, 6, 4);
  ctx.fillRect(9, 6, 6, 4);

  ctx.fillStyle = m.suit;
  ctx.fillRect(-10, -4, 20, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-10, -4, 5, 6);
  ctx.fillRect(5, -4, 5, 6);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-8, 0, 2, 2);
  ctx.fillRect(6, 0, 2, 2);

  ctx.fillStyle = '#451a03';
  ctx.fillRect(-11, 7, 22, 4);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-2, 7, 4, 4);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-10, 8, 5, 5);

  if (dir === 'up') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-9, -4, 18, 13);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-9, -4, 18, 13);
  }

  ctx.fillStyle = '#f3c69f';
  ctx.beginPath();
  ctx.arc(0, -11, 9.5, 0, Math.PI * 2);
  ctx.fill();

  if (dir !== 'up') {
    const ex = dir === 'left' ? -3.5 : dir === 'right' ? 3.5 : 0;
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.arc(ex * 0.4, -7, 7.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
    if (m.aura) {
      ctx.fillStyle = m.hat;
      ctx.fillRect(ex - 6, -13, 12, 4);
    } else {
      ctx.fillStyle = '#111';
      ctx.fillRect(ex - 4, -12, 2.5, 3);
      ctx.fillRect(ex + 1.5, -12, 2.5, 3);
      ctx.fillStyle = '#fff';
      ctx.fillRect(ex - 3.5, -12, 1, 1);
      ctx.fillRect(ex + 2, -12, 1, 1);
    }
  }

  ctx.fillStyle = m.hat;
  ctx.beginPath();
  ctx.arc(0, -14, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-13, -15, 26, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-2, -24, 4, 9);

  const lx = dir === 'left' ? -7 : dir === 'right' ? 7 : 0;
  const ly = dir === 'up' ? -21 : -18;
  ctx.fillStyle = '#334155';
  ctx.fillRect(lx - 4, ly - 3, 8, 6);
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
  ctx.fill();

  const swing = digPct > 0 ? Math.sin(digPct * Math.PI * 4) * 1.05 : 0;
  const side = dir === 'left' ? -1 : 1;
  ctx.save();
  ctx.translate(side * 13, 3);
  ctx.rotate(side * (-0.35 + swing));
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.lineTo(0, -16);
  ctx.stroke();
  ctx.strokeStyle = m.aura ? m.hat : pickColor(upgrades.pick);
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-10, -11);
  ctx.quadraticCurveTo(0, -20, 10, -11);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-2, -17, 4, 3);
  ctx.restore();

  ctx.restore();
}

export function drawLighting(ctx, width, height, dir, visRadius, TILE) {
  const shift = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [0, 0];
  const cx = width / 2 + shift[0] * TILE * 0.55;
  const cy = height / 2 + shift[1] * TILE * 0.55;
  const rad = visRadius * TILE;

  const grad = ctx.createRadialGradient(cx, cy, rad * 0.38, cx, cy, rad);
  grad.addColorStop(0, 'rgba(255, 245, 210, 0.07)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

export function drawBoss(ctx, boss, mine, TILE, now) {
  const cx = boss.x * TILE + TILE / 2;
  const cy = boss.y * TILE + TILE / 2;
  const pulse = 0.8 + 0.2 * Math.sin(now * 0.01);

  if (boss.charging) {
    const pct = Math.min(1, (now - boss.chargeStart) / boss.chargeMs);
    const maxR = boss.blastRadius * TILE;
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${0.12 + pct * 0.22})`;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * pct, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx, cy);
  const shake = boss.hitFlash > 0 ? (Math.random() - 0.5) * 6 : 0;
  ctx.translate(shake, 0);

  ctx.fillStyle = boss.hitFlash > 0 ? '#fff' : '#181424';
  ctx.strokeStyle = boss.charging ? '#ef4444' : mine.vein;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = (i % 2 === 0 ? TILE * 0.48 : TILE * 0.38) * (boss.charging ? 1.06 : 1);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = boss.charging ? '#ef4444' : `rgba(255, 220, 80, ${pulse})`;
  ctx.beginPath();
  ctx.moveTo(-12, -8); ctx.lineTo(-4, -3); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -8); ctx.lineTo(4, -3); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill();

  const hpPct = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(-TILE * 0.55, -TILE * 0.72, TILE * 1.1, 9);
  ctx.fillStyle = boss.charging ? '#ef4444' : '#00ff88';
  ctx.fillRect(-TILE * 0.55 + 1, -TILE * 0.72 + 1, (TILE * 1.1 - 2) * hpPct, 7);
  ctx.restore();
}

export function drawStunStars(ctx, px, py, TILE, now) {
  const cx = px + TILE / 2, cy = py + TILE * 0.12;
  ctx.fillStyle = '#fde047';
  for (let i = 0; i < 3; i++) {
    const a = now * 0.012 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawEnemy(ctx, e, TILE, now) {
  const cx = e.x * TILE + TILE / 2;
  const cy = e.y * TILE + TILE / 2;
  const s = TILE / 60;
  const bob = Math.sin(now * 0.01 + e.id) * 2;

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(s, s);

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 20, 14, 5, 0, 0, Math.PI * 2); ctx.fill();

  const flash = e.hitFlash > 0;
  if (e.kind === 'goblin') {
    ctx.fillStyle = flash ? '#fff' : '#4d7c0f';
    ctx.fillRect(-8, -2, 16, 15);
    ctx.fillStyle = flash ? '#fff' : '#65a30d';
    ctx.beginPath(); ctx.arc(0, -10, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(-17, -15); ctx.lineTo(-8, -6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -11); ctx.lineTo(17, -15); ctx.lineTo(8, -6); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-4, -12, 3, 2.5); ctx.fillRect(1.5, -12, 3, 2.5);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(18, -6); ctx.stroke();
  } else if (e.kind === 'golem') {
    ctx.fillStyle = flash ? '#fff' : '#475569';
    ctx.fillRect(-15, -14, 30, 28);
    ctx.fillStyle = flash ? '#fff' : '#334155';
    ctx.fillRect(-20, -8, 6, 18); ctx.fillRect(14, -8, 6, 18);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-8, -8, 5, 4); ctx.fillRect(3, -8, 5, 4);
  } else {
    ctx.fillStyle = flash ? '#fff' : '#1e1b4b';
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(14, 15); ctx.lineTo(-14, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(0, -9, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-4, -10, 3, 2.5); ctx.fillRect(1.5, -10, 3, 2.5);
    ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(11, 4); ctx.lineTo(20, -9); ctx.stroke();
  }

  const pct = Math.max(0, e.hp / e.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(-18, -28, 36, 5);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-17, -27, 34 * pct, 3);
  ctx.restore();
}

export function drawDrone(ctx, px, py, TILE, now) {
  const dx = px + TILE / 2 + Math.cos(now * 0.004) * 26;
  const dy = py + TILE * 0.25 + Math.sin(now * 0.007) * 8;
  ctx.save();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.beginPath(); ctx.arc(dx, dy, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
