function hash(x, y) {
  return ((x * 73856093) ^ (y * 19349663)) >>> 0;
}

function pickColor(lvl) {
  if (lvl >= 4) return '#38bdf8'; // diamond
  if (lvl === 3) return '#10b981'; // emerald
  if (lvl === 2) return '#fbbf24'; // gold
  if (lvl === 1) return '#d97742'; // copper
  return '#cbd5e1'; // iron
}

export function drawTile(ctx, x, y, type, mine, TILE, now) {
  const px = x * TILE, py = y * TILE;
  const h = hash(x, y);

  if (type === 0) {
    // Cavern floor + wooden mine-shaft planks in spawn room
    const inShaft = x >= 11 && x <= 13 && y >= 11 && y <= 13;
    ctx.fillStyle = inShaft ? '#261d16' : '#141720';
    ctx.fillRect(px, py, TILE, TILE);

    if (inShaft) {
      ctx.fillStyle = '#382a1f';
      ctx.fillRect(px + 2, py + 4, TILE - 4, 6);
      ctx.fillRect(px + 2, py + 16, TILE - 4, 6);
      ctx.fillRect(px + 2, py + 28, TILE - 4, 6);
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      if (h % 3 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(px + 6 + (h % 20), py + 8 + ((h >> 3) % 18), 4, 3);
      }
    }
    return;
  }

  // Textured beveled rock block
  ctx.fillStyle = mine.rock;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(px, py, TILE, 3);
  ctx.fillRect(px, py, 3, TILE);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(px, py + TILE - 3, TILE, 3);
  ctx.fillRect(px + TILE - 3, py, 3, TILE);

  // Stone grain facets
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(px + 6 + (h % 12), py + 7 + ((h >> 2) % 10), 10, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(px + 14 + (h % 8), py + 20 + ((h >> 4) % 6), 8, 5);

  // Pulsing faceted gem vein clusters
  if (type === 2) {
    const pulse = 0.78 + 0.22 * Math.sin(now * 0.005 + x + y);
    ctx.save();
    ctx.globalAlpha = pulse;
    const drawCrystal = (cx, cy, r) => {
      ctx.fillStyle = mine.vein;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.75, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r * 0.75, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.75);
      ctx.lineTo(cx + r * 0.28, cy - r * 0.15);
      ctx.lineTo(cx - r * 0.2, cy - r * 0.15);
      ctx.closePath();
      ctx.fill();
    };
    drawCrystal(px + 13, py + 15, 7);
    drawCrystal(px + 25, py + 24, 6);
    drawCrystal(px + 25, py + 11, 4);
    ctx.restore();
  }
}

export function drawCracks(ctx, tx, ty, pct, TILE) {
  const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (pct > 0.1) { ctx.moveTo(cx, cy); ctx.lineTo(cx - 8, cy - 6); ctx.lineTo(cx - 13, cy - 2); }
  if (pct > 0.35) { ctx.moveTo(cx, cy); ctx.lineTo(cx + 9, cy - 7); ctx.lineTo(cx + 14, cy - 11); }
  if (pct > 0.6) { ctx.moveTo(cx, cy); ctx.lineTo(cx + 6, cy + 9); ctx.lineTo(cx + 12, cy + 13); }
  if (pct > 0.8) { ctx.moveTo(cx, cy); ctx.lineTo(cx - 7, cy + 10); }
  ctx.stroke();

  // Slim progress bar
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(tx * TILE + 4, ty * TILE + TILE - 8, TILE - 8, 5);
  ctx.fillStyle = '#00ff88';
  ctx.fillRect(tx * TILE + 5, ty * TILE + TILE - 7, (TILE - 10) * pct, 3);
}

export function drawMiner(ctx, px, py, dir, stepPhase, digPct, upgrades, TILE) {
  const cx = px + TILE / 2, cy = py + TILE / 2;
  const bob = Math.sin(stepPhase) * 2;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boots (animated walk + gold trim at Lv 2+)
  ctx.fillStyle = upgrades.boots >= 2 ? '#d97706' : '#3f2e21';
  ctx.fillRect(-7, 7 + bob, 5, 6);
  ctx.fillRect(2, 7 - bob, 5, 6);

  // Overalls / body
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(-7, -2, 14, 10);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(-7, 4, 14, 4);

  // Head
  ctx.fillStyle = '#f3c69f';
  ctx.beginPath();
  ctx.arc(0, -6, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (when not facing up)
  if (dir !== 'up') {
    const ex = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;
    ctx.fillStyle = '#111';
    ctx.fillRect(ex - 2.5, -6, 2, 2);
    ctx.fillRect(ex + 1, -6, 2, 2);
  }

  // Hard hat helmet
  ctx.fillStyle = upgrades.helmet >= 3 ? '#38bdf8' : '#facc15';
  ctx.beginPath();
  ctx.arc(0, -8, 7.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-9, -9, 18, 3);

  // Glowing headlamp aimed in facing direction
  const lx = dir === 'left' ? -5 : dir === 'right' ? 5 : 0;
  const ly = dir === 'up' ? -13 : -11;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Animated Pickaxe
  const swing = digPct > 0 ? Math.sin(digPct * Math.PI * 4) * 0.95 : 0;
  const side = dir === 'left' ? -1 : 1;
  ctx.save();
  ctx.translate(side * 8, 1);
  ctx.rotate(side * (-0.4 + swing));
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -10);
  ctx.stroke();
  ctx.strokeStyle = pickColor(upgrades.pick);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.quadraticCurveTo(0, -13, 6, -8);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawLighting(ctx, width, height, dir, visRadius, TILE) {
  const shift = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [0, 0];
  const cx = width / 2 + shift[0] * TILE * 0.65;
  const cy = height / 2 + shift[1] * TILE * 0.65;
  const rad = visRadius * TILE;

  const grad = ctx.createRadialGradient(cx, cy, rad * 0.35, cx, cy, rad);
  grad.addColorStop(0, 'rgba(255, 245, 210, 0.06)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}
