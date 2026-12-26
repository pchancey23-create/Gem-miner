import * as THREE from 'three';
import {
  COLONY_BUILDINGS, state, colonyBuildingCost, getColonySummary,
  pendingColonyGold, collectColonyGold, buyColonyBuilding, saveState
} from './economy.js?v=12';
import { sfx } from './sfx.js?v=1';

let islandRenderer = null;
let islandRaf = null;

export function disposeIsland() {
  if (islandRaf) { cancelAnimationFrame(islandRaf); islandRaf = null; }
  if (islandRenderer) { islandRenderer.dispose(); islandRenderer = null; }
}

// Procedural subtle noise texture for organic grass/sand/stone/water feel
function makeNoiseTex(baseHex, accentHex, speckles = 900) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < speckles; i++) {
    ctx.fillStyle = i % 2 === 0 ? accentHex : 'rgba(255,255,255,0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

// Organic height function so buildings & props sit cleanly on sculpted terrain
function islandHeight(x, z) {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(z, x);
  const coastR = 9.4 + Math.sin(ang * 3 + 0.5) * 0.85 + Math.cos(ang * 5 - 0.8) * 0.45;
  if (r > coastR + 1.8) return -1.3;
  const t = Math.max(0, Math.min(1, (coastR + 1.4 - r) / 3.4));
  let h = -1.2 + (t * t * (3 - 2 * t)) * 2.05;
  if (r < coastR - 1.2) {
    h += Math.sin(x * 0.35) * Math.cos(z * 0.35) * 0.16;
  }
  // North rocky mountain peak behind mine entrance (z < -6.5)
  const mDist = Math.hypot(x - 0.5, z + 7.8);
  if (mDist < 4.8) {
    const mt = 1 - mDist / 4.8;
    h += mt * mt * 3.1;
  }
  return h;
}

// Curved multi-frond 3D Palm Tree
function makePalmTree(scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72, side: THREE.DoubleSide });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });

  let cx = 0, cy = 0;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 - i * 0.008, 0.11 - i * 0.008, 0.34, 7), trunkMat);
    seg.position.set(cx, cy + 0.16, 0);
    seg.rotation.z = -0.07 * (i + 1);
    seg.castShadow = true;
    g.add(seg);
    cx += 0.045 * (i + 1);
    cy += 0.31;
  }

  const crown = new THREE.Group();
  crown.position.set(cx, cy, 0);
  crown.name = 'sway';
  for (let i = 0; i < 6; i++) {
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = (i * Math.PI * 2) / 6;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 4), leafMat);
    leaf.scale.set(1, 1, 0.25);
    leaf.position.set(0.42, -0.05, 0);
    leaf.rotation.z = -1.25;
    leaf.castShadow = true;
    frondPivot.add(leaf);
    crown.add(frondPivot);
  }
  for (let i = 0; i < 3; i++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 7), nutMat);
    nut.position.set(Math.cos(i * 2.1) * 0.1, -0.08, Math.sin(i * 2.1) * 0.1);
    crown.add(nut);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

// Detailed architectural 3D Colony Building builder (with glowing night windows!)
function buildDetailedStructure(id, lvl, windowMats) {
  const g = new THREE.Group();
  const s = 0.96 + (lvl - 1) * 0.11;
  const std = (c, r = 0.72, m = 0.15, em = 0x000000, ei = 0.55) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: em, emissiveIntensity: em ? ei : 0 });

  const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.25, roughness: 0.2 });
  windowMats.push(winMat);

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, shadow = true) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    g.add(mesh);
    return mesh;
  };

  // Stone foundation slab under every building so it sits flush on slopes
  add(new THREE.CylinderGeometry(0.85, 0.96, 0.28, 12), std(0x64748b, 0.9), 0, 0.04, 0);

  if (id === 'camp') {
    add(new THREE.ConeGeometry(0.54, 0.72, 4), std(0xf59e0b), -0.36, 0.54, 0.18, 0, Math.PI / 4);
    add(new THREE.ConeGeometry(0.46, 0.62, 4), std(0x38bdf8),  0.38, 0.49, -0.22, 0, Math.PI / 4);
    for (let i = 0; i < 6; i++) {
      add(new THREE.DodecahedronGeometry(0.08, 0), std(0x475569), Math.cos(i) * 0.22, 0.22, 0.34 + Math.sin(i) * 0.22);
    }
    const fire = add(new THREE.ConeGeometry(0.16, 0.38, 6), std(0xf97316, 0.2, 0, 0xf97316, 0.9), 0, 0.38, 0.34);
    fire.name = 'pulse';
  } else if (id === 'lumber') {
    add(new THREE.BoxGeometry(1.15, 0.65, 0.85), std(0x92400e), 0, 0.5, 0);
    add(new THREE.ConeGeometry(0.9, 0.46, 4), std(0x451a03), 0, 1.05, 0, 0, Math.PI / 4);
    add(new THREE.BoxGeometry(0.24, 0.24, 0.05), winMat, -0.25, 0.55, 0.43);
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8), std(0x78350f), -0.45, 0.26 + i * 0.09, 0.58, 0, 0, Math.PI / 2);
    const saw = add(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 14), std(0xe2e8f0, 0.2, 0.85), 0.62, 0.48, 0, 0, 0, Math.PI / 2);
    saw.name = 'spinX';
  } else if (id === 'water') {
    [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => {
      add(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 6), std(0x78350f), x, 0.62, z);
    });
    add(new THREE.CylinderGeometry(0.48, 0.48, 0.68, 16), std(0x0284c7, 0.3, 0.4), 0, 1.35, 0);
    add(new THREE.TorusGeometry(0.49, 0.03, 6, 18), std(0x334155, 0.4, 0.7), 0, 1.2, 0, Math.PI / 2);
    add(new THREE.ConeGeometry(0.56, 0.36, 16), std(0x1e3a8a), 0, 1.86, 0);
  } else if (id === 'cottages') {
    [[-0.4, 0.16, 0xe11d48], [0.4, -0.18, 0x2563eb], [0.02, 0.46, 0x059669]].forEach(([x, z, rc]) => {
      add(new THREE.BoxGeometry(0.56, 0.48, 0.5), std(0xfef3c7), x, 0.42, z);
      add(new THREE.ConeGeometry(0.45, 0.36, 4), std(rc), x, 0.84, z, 0, Math.PI / 4);
      add(new THREE.BoxGeometry(0.14, 0.16, 0.04), winMat, x, 0.44, z + 0.26);
    });
  } else if (id === 'store') {
    add(new THREE.BoxGeometry(1.25, 0.78, 0.92), std(0xfde68a), 0, 0.56, 0);
    add(new THREE.BoxGeometry(1.32, 0.15, 0.36), std(0xe11d48), 0, 0.76, 0.56, 0.32);
    add(new THREE.BoxGeometry(0.32, 0.28, 0.05), winMat, -0.32, 0.52, 0.47);
    add(new THREE.BoxGeometry(0.32, 0.28, 0.05), winMat,  0.32, 0.52, 0.47);
    add(new THREE.BoxGeometry(0.9, 0.22, 0.08), std(0xfbbf24, 0.25, 0.7, 0xd97706, 0.45), 0, 1.06, 0.44);
  } else if (id === 'forge') {
    add(new THREE.BoxGeometry(1.18, 0.74, 0.94), std(0x475569, 0.85), 0, 0.54, 0);
    add(new THREE.CylinderGeometry(0.17, 0.24, 0.95, 8), std(0x334155), 0.36, 1.22, -0.2);
    const glow = add(new THREE.BoxGeometry(0.44, 0.34, 0.1), std(0xf97316, 0.2, 0, 0xf97316, 0.95), -0.18, 0.4, 0.47);
    glow.name = 'pulse';
  } else if (id === 'farm') {
    add(new THREE.BoxGeometry(1.42, 0.22, 0.98), std(0x57534e), 0, 0.28, 0);
    const glass = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.58, roughness: 0.12, metalness: 0.25 });
    add(new THREE.CylinderGeometry(0.48, 0.48, 1.32, 14, 1, false, 0, Math.PI), glass, 0, 0.38, 0, 0, 0, Math.PI / 2, false);
    add(new THREE.BoxGeometry(1.1, 0.22, 0.58), std(0x22c55e), 0, 0.45, 0);
  } else if (id === 'wind') {
    add(new THREE.CylinderGeometry(0.08, 0.14, 1.95, 10), std(0xf8fafc, 0.25, 0.35), 0, 1.12, 0);
    const hub = new THREE.Group();
    hub.position.set(0, 2.02, 0.12);
    hub.name = 'spinZ';
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.03), std(0xe2e8f0));
      blade.position.y = 0.4;
      const pivot = new THREE.Group();
      pivot.rotation.z = (i * Math.PI * 2) / 3;
      pivot.add(blade);
      hub.add(pivot);
    }
    g.add(hub);
  } else if (id === 'lighthouse') {
    add(new THREE.CylinderGeometry(0.28, 0.44, 1.8, 16), std(0xf8fafc), 0, 1.05, 0);
    add(new THREE.CylinderGeometry(0.34, 0.38, 0.38, 16), std(0xdc2626), 0, 1.15, 0);
    add(new THREE.CylinderGeometry(0.39, 0.42, 0.32, 16), std(0xdc2626), 0, 0.5, 0);
    add(new THREE.ConeGeometry(0.36, 0.36, 16), std(0x991b1b), 0, 2.25, 0);
    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, 1.98, 0);
    beamPivot.name = 'spinY';
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), std(0xfef08a, 0.1, 0, 0xfde047, 1.0));
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 2.6, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    cone.rotation.z = -Math.PI / 2;
    cone.position.x = 1.3;
    beamPivot.add(bulb, cone);
    g.add(beamPivot);
  } else if (id === 'clinic') {
    add(new THREE.BoxGeometry(1.32, 0.88, 0.96), std(0xf8fafc), 0, 0.6, 0);
    add(new THREE.BoxGeometry(0.46, 0.14, 0.07), std(0xef4444, 0.25, 0, 0xef4444, 0.5), 0, 0.72, 0.49);
    add(new THREE.BoxGeometry(0.14, 0.46, 0.07), std(0xef4444, 0.25, 0, 0xef4444, 0.5), 0, 0.72, 0.49);
    add(new THREE.BoxGeometry(0.22, 0.22, 0.05), winMat, -0.42, 0.55, 0.49);
    add(new THREE.BoxGeometry(0.22, 0.22, 0.05), winMat,  0.42, 0.55, 0.49);
  } else if (id === 'saloon') {
    add(new THREE.BoxGeometry(1.3, 0.95, 0.9), std(0x92400e), 0, 0.65, 0);
    add(new THREE.BoxGeometry(1.36, 0.34, 0.12), std(0x78350f), 0, 1.25, 0.42);
    add(new THREE.BoxGeometry(0.95, 0.16, 0.08), std(0xf43f5e, 0.2, 0, 0xf43f5e, 0.85), 0, 1.25, 0.49);
    add(new THREE.BoxGeometry(0.3, 0.26, 0.05), winMat, -0.35, 0.6, 0.46);
    add(new THREE.BoxGeometry(0.3, 0.26, 0.05), winMat,  0.35, 0.6, 0.46);
  } else if (id === 'refinery') {
    add(new THREE.BoxGeometry(1.35, 0.88, 1.0), std(0x1e293b, 0.45, 0.6), 0, 0.6, 0);
    add(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 10), std(0x475569, 0.3, 0.7), -0.45, 1.2, -0.2);
    const gem = add(new THREE.OctahedronGeometry(0.38, 0), std(0x38bdf8, 0.15, 0.5, 0x0ea5e9, 0.8), 0.1, 1.48, 0);
    gem.name = 'spinY';
  } else if (id === 'fort') {
    add(new THREE.BoxGeometry(1.18, 1.22, 1.18), std(0x64748b, 0.85), 0, 0.78, 0);
    [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([x, z]) => {
      add(new THREE.BoxGeometry(0.28, 0.3, 0.28), std(0x475569), x, 1.52, z);
    });
    add(new THREE.BoxGeometry(0.24, 0.32, 0.06), winMat, 0, 0.86, 0.6);
  } else if (id === 'solar') {
    for (let i = -1; i <= 1; i++) {
      add(new THREE.BoxGeometry(0.46, 0.06, 0.98), std(0x1d4ed8, 0.18, 0.8, 0x1e40af, 0.4), i * 0.54, 0.54, 0, 0.42);
    }
  } else if (id === 'bank') {
    add(new THREE.BoxGeometry(1.48, 0.96, 1.12), std(0xe2e8f0, 0.35, 0.2), 0, 0.64, 0);
    [-0.5, -0.17, 0.17, 0.5].forEach((x) => add(new THREE.CylinderGeometry(0.06, 0.07, 0.92, 8), std(0xf8fafc), x, 0.64, 0.58));
    add(new THREE.SphereGeometry(0.56, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xfbbf24, 0.2, 0.85, 0xb45309, 0.35), 0, 1.12, 0);
  } else if (id === 'resort') {
    add(new THREE.BoxGeometry(1.42, 1.18, 0.76), std(0xfef9c3), 0, 0.76, -0.26);
    [-0.42, 0, 0.42].forEach((x) => add(new THREE.BoxGeometry(0.22, 0.24, 0.05), winMat, x, 0.95, 0.13));
    add(new THREE.BoxGeometry(1.22, 0.08, 0.62), std(0x06b6d4, 0.08, 0.35, 0x0891b2, 0.45), 0, 0.22, 0.52);
    add(new THREE.ConeGeometry(0.26, 0.14, 8), std(0xf43f5e), 0.45, 0.58, 0.55);
  } else if (id === 'academy') {
    add(new THREE.CylinderGeometry(0.72, 0.78, 0.88, 18), std(0xcbd5e1), 0, 0.6, 0);
    add(new THREE.SphereGeometry(0.7, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x6366f1, 0.22, 0.55, 0x4338ca, 0.4), 0, 1.04, 0);
  } else if (id === 'palace') {
    add(new THREE.BoxGeometry(1.62, 1.14, 1.16), std(0x581c87, 0.35, 0.45), 0, 0.74, 0);
    add(new THREE.BoxGeometry(1.7, 0.18, 1.24), std(0xfbbf24, 0.18, 0.85, 0xd97706, 0.5), 0, 1.36, 0);
    [-0.48, 0, 0.48].forEach((x) => add(new THREE.BoxGeometry(0.26, 0.32, 0.05), winMat, x, 0.76, 0.59));
    const sign = add(new THREE.OctahedronGeometry(0.35, 0), std(0xf43f5e, 0.15, 0.5, 0xf43f5e, 0.9), 0, 1.82, 0);
    sign.name = 'spinY';
  } else if (id === 'spaceport') {
    add(new THREE.CylinderGeometry(0.88, 0.98, 0.18, 16), std(0x334155), 0, 0.26, 0);
    add(new THREE.CylinderGeometry(0.24, 0.3, 1.5, 14), std(0xf8fafc, 0.25, 0.45), 0, 1.08, 0);
    add(new THREE.ConeGeometry(0.24, 0.56, 14), std(0xef4444), 0, 2.1, 0);
    const thr = add(new THREE.SphereGeometry(0.22, 10, 10), std(0x38bdf8, 0.1, 0, 0x38bdf8, 0.95), 0, 0.4, 0);
    thr.name = 'pulse';
  } else {
    add(new THREE.CylinderGeometry(1.06, 1.26, 0.98, 8), std(0xf8fafc, 0.3, 0.3), 0, 0.66, 0);
    add(new THREE.CylinderGeometry(0.66, 0.84, 1.15, 8), std(0xfde68a, 0.22, 0.65), 0, 1.66, 0);
    add(new THREE.ConeGeometry(0.7, 1.15, 8), std(0xfbbf24, 0.18, 0.88, 0xd97706, 0.45), 0, 2.78, 0);
    const crown = add(new THREE.OctahedronGeometry(0.36, 0), std(0x38bdf8, 0.1, 0.6, 0x38bdf8, 0.95), 0, 3.6, 0);
    crown.name = 'spinY';
  }

  if (lvl >= 3) {
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.04, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: lvl >= 5 ? 0x38bdf8 : 0xfbbf24, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    halo.position.y = 0.2;
    g.add(halo);
  }

  g.scale.setScalar(s);
  return g;
}

export function renderIslandView(container, onHudUpdate) {
  disposeIsland();
  container.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;border-radius:10px;background:#07192f;';

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
  wrap.appendChild(canvas);

  // Floating Top-Left Colony Stats Pill
  const badge = document.createElement('div');
  badge.style.cssText = 'position:absolute;top:8px;left:8px;z-index:4;background:rgba(7,15,28,0.82);backdrop-filter:blur(6px);border:1px solid #334155;border-radius:10px;padding:6px 9px;font-size:11px;font-weight:700;color:#f1f5f9;pointer-events:none;line-height:1.35;';
  wrap.appendChild(badge);

  // Floating Top-Right Controls (Day/Sunset/Night + Zoom)
  const ctrlBox = document.createElement('div');
  ctrlBox.style.cssText = 'position:absolute;top:8px;right:8px;z-index:4;display:flex;gap:5px;';
  const mkBtn = (txt) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.style.cssText = 'min-width:32px;height:32px;padding:0 7px;border-radius:9px;border:1px solid #334155;background:rgba(15,23,42,0.86);color:#fff;font-weight:800;font-size:14px;';
    return b;
  };
  const skyBtn = mkBtn('☀️');
  const zIn = mkBtn('+');
  const zOut = mkBtn('−');
  ctrlBox.append(skyBtn, zIn, zOut);
  wrap.appendChild(ctrlBox);

  // Floating Toast Message
  const toast = document.createElement('div');
  toast.style.cssText = 'position:absolute;top:54px;left:50%;transform:translateX(-50%);z-index:6;background:rgba(15,23,42,0.92);border:1px solid #fbbf24;color:#fde047;font-size:12px;font-weight:800;padding:6px 12px;border-radius:999px;display:none;white-space:nowrap;';
  wrap.appendChild(toast);
  let toastTimer = null;
  const showToast = (txt) => {
    toast.textContent = txt;
    toast.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 2400);
  };

  // Bottom Floating Action Bar (Collect Gold + Build Menu Toggle)
  const bottomBar = document.createElement('div');
  bottomBar.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;gap:6px;align-items:center;';
  const collectBtn = document.createElement('button');
  collectBtn.className = 'act-btn';
  collectBtn.style.cssText = 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#fbbf24,#d97706);color:#1c1003;box-shadow:0 4px 12px rgba(0,0,0,0.45);';
  const menuBtn = document.createElement('button');
  menuBtn.className = 'act-btn';
  menuBtn.style.cssText = 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#10b981,#059669);color:#03150e;box-shadow:0 4px 12px rgba(0,0,0,0.45);';
  menuBtn.textContent = '🏗️ Build / Upgrade (20)';
  bottomBar.append(collectBtn, menuBtn);
  wrap.appendChild(bottomBar);

  // Tap-to-Select Floating Popup Card (when tapping a 3D plot/building!)
  const popCard = document.createElement('div');
  popCard.style.cssText = 'position:absolute;left:10px;right:10px;bottom:58px;z-index:7;display:none;background:rgba(15,23,42,0.95);border:2px solid #fbbf24;border-radius:14px;padding:11px 12px;box-shadow:0 8px 24px rgba(0,0,0,0.65);';
  wrap.appendChild(popCard);

  // Slide-Up Build Drawer
  const drawer = document.createElement('div');
  drawer.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:68%;z-index:8;display:none;flex-direction:column;background:rgba(11,14,23,0.96);border-top:2px solid #334155;border-radius:16px 16px 0 0;padding:10px;';
  const dHead = document.createElement('div');
  dHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;';
  dHead.innerHTML = '<strong style="color:#fde047;font-size:14px;">🏗️ Colony Buildings & Amenities</strong>';
  const dClose = mkBtn('✕');
  dClose.addEventListener('click', () => { drawer.style.display = 'none'; });
  dHead.appendChild(dClose);
  const dList = document.createElement('div');
  dList.style.cssText = 'display:flex;flex-direction:column;gap:8px;overflow-y:auto;flex:1;padding-bottom:8px;';
  drawer.append(dHead, dList);
  wrap.appendChild(drawer);

  menuBtn.addEventListener('click', () => {
    popCard.style.display = 'none';
    drawer.style.display = drawer.style.display === 'flex' ? 'none' : 'flex';
  });

  container.appendChild(wrap);

  // --- Three.js High-Craft 3D Scene ---
  const scene = new THREE.Scene();
  const skyModes = [
    { icon: '☀️', bg: 0x38bdf8, fog: 0x7dd3fc, sunCol: 0xfffbeb, sunInt: 1.35, hemiSky: 0xbae6fd, hemiGnd: 0x854d0e, hemiInt: 0.75, winEm: 0.15 },
    { icon: '🌅', bg: 0xf97316, fog: 0xfdba74, sunCol: 0xfed7aa, sunInt: 1.15, hemiSky: 0xfb923c, hemiGnd: 0x451a03, hemiInt: 0.6,  winEm: 0.65 },
    { icon: '🌙', bg: 0x0b1120, fog: 0x1e293b, sunCol: 0x93c5fd, sunInt: 0.45, hemiSky: 0x1e3a8a, hemiGnd: 0x0f172a, hemiInt: 0.45, winEm: 1.15 }
  ];
  let skyIdx = 0;

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 140);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  islandRenderer = renderer;

  const resize = () => {
    const w = wrap.clientWidth || window.innerWidth;
    const h = wrap.clientHeight || 460;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();

  const hemi = new THREE.HemisphereLight(0xbae6fd, 0x854d0e, 0.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sun.position.set(16, 24, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
  scene.add(sun);

  const windowMats = [];
  const applySky = () => {
    const s = skyModes[skyIdx];
    skyBtn.textContent = s.icon;
    scene.background = new THREE.Color(s.bg);
    scene.fog = new THREE.FogExp2(s.fog, 0.013);
    sun.color.setHex(s.sunCol); sun.intensity = s.sunInt;
    hemi.color.setHex(s.hemiSky); hemi.groundColor.setHex(s.hemiGnd); hemi.intensity = s.hemiInt;
    windowMats.forEach((m) => { m.emissiveIntensity = s.winEm; });
  };
  skyBtn.addEventListener('click', () => { skyIdx = (skyIdx + 1) % skyModes.length; applySky(); });

  // Vertex-Animated 3D Ocean
  const oceanGeo = new THREE.PlaneGeometry(110, 110, 36, 36);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const oceanBaseY = new Float32Array(oceanPos.count);
  for (let i = 0; i < oceanPos.count; i++) oceanBaseY[i] = oceanPos.getY(i);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7, roughness: 0.18, metalness: 0.35, flatShading: true
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = -0.18;
  ocean.receiveShadow = true;
  scene.add(ocean);

  // Sculpted Vertex-Colored Organic Island Terrain
  const terrGeo = new THREE.PlaneGeometry(24, 24, 58, 58);
  terrGeo.rotateX(-Math.PI / 2);
  const tPos = terrGeo.attributes.position;
  const colors = [];
  const cDeep = new THREE.Color(0x0ea5e9);
  const cSand = new THREE.Color(0xfde68a);
  const cGrass = new THREE.Color(0x22c55e);
  const cHill = new THREE.Color(0x15803d);
  const cRock = new THREE.Color(0x64748b);

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i), z = tPos.getZ(i);
    const h = islandHeight(x, z);
    tPos.setY(i, h);
    let col;
    if (h < -0.15) col = cDeep;
    else if (h < 0.42) col = cSand;
    else if (h < 1.25) col = cGrass.clone().lerp(cHill, Math.max(0, (h - 0.8) * 1.4));
    else col = cRock;
    colors.push(col.r, col.g, col.b);
  }
  terrGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05, map: makeNoiseTex('#ffffff', 'rgba(0,0,0,0.06)', 700) })
  );
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  scene.add(terrain);

  // Animated White Foam Ring lapping the shoreline
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(9.2, 9.75, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  foamRing.position.y = -0.12;
  scene.add(foamRing);

  // Sparkling Waterfall flowing down the northern rocky cliff
  const waterfall = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, transparent: true, opacity: 0.82, roughness: 0.1 })
  );
  waterfall.position.set(1.6, 1.5, -5.85);
  waterfall.rotation.x = -0.35;
  scene.add(waterfall);

  // Detailed Mine Shaft Entrance with timber frame & glowing lantern
  const mineGroup = new THREE.Group();
  const mh = islandHeight(0, 2.2);
  mineGroup.position.set(0, mh, 2.2);
  const rockArch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
  rockArch.scale.set(1.3, 0.9, 1.0);
  rockArch.position.y = 0.52;
  rockArch.castShadow = true;
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.64, 0.2), new THREE.MeshBasicMaterial({ color: 0x030712 }));
  hole.position.set(0, 0.36, 0.72);
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: 0x78350f }));
  beamTop.position.set(0, 0.72, 0.76);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.0 }));
  lantern.position.set(0.36, 0.62, 0.84);
  mineGroup.add(rockArch, hole, beamTop, lantern);
  scene.add(mineGroup);

  // Wooden Harbor Dock + Bobbing 3D Sailboat on East Cove
  const dock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.9), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
  dock.position.set(9.4, 0.16, 2.2);
  dock.castShadow = true;
  scene.add(dock);

  const boat = new THREE.Group();
  boat.position.set(11.3, -0.05, 2.8);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.52), new THREE.MeshStandardMaterial({ color: 0x92400e }));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
  mast.position.y = 0.65;
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 3), new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide }));
  sail.position.set(0.18, 0.72, 0);
  sail.rotation.z = -0.15;
  boat.add(hull, mast, sail);
  scene.add(boat);

  // Swaying Palm Trees around the coast
  const swayObjects = [];
  [[-7.8, 2.2, 1.15], [-6.8, -5.6, 1.0], [7.5, -2.5, 1.2], [5.8, 6.2, 0.95], [-1.5, 7.6, 1.1], [8.2, 0.4, 0.9], [-8.0, -0.5, 1.05]].forEach(([px, pz, sc]) => {
    const palm = makePalmTree(sc);
    palm.position.set(px, islandHeight(px, pz) - 0.05, pz);
    palm.rotation.y = Math.random() * Math.PI * 2;
    scene.add(palm);
    const cr = palm.getObjectByName('sway');
    if (cr) swayObjects.push(cr);
  });

  // Fluffy 3D Drifting Clouds
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.75 + (j === 1 ? 0.3 : 0), 10, 8), cloudMat);
      puff.position.set((j - 1) * 0.72, j === 1 ? 0.2 : 0, (Math.random() - 0.5) * 0.3);
      puff.scale.y = 0.6;
      cg.add(puff);
    }
    cg.position.set(-22 + i * 9, 8.5 + (i % 3) * 1.4, -14 + (i % 4) * 8);
    scene.add(cg);
    clouds.push(cg);
  }

  // Circling 3D Seagulls
  const birds = [];
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.14), wMat); wL.position.x = -0.2;
    const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.14), wMat); wR.position.x = 0.2;
    bg.add(wL, wR);
    scene.add(bg);
    birds.push({ g: bg, wL, wR, r: 5 + i * 1.8, h: 4.5 + i * 0.6, sp: 0.0007 + i * 0.00018, off: i * 1.6 });
  }

  // Interactive Beach Treasure Chest (tap on the island for free bonus Gold!)
  const chestGroup = new THREE.Group();
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.44), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }));
  chestBox.position.y = 0.22;
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.47), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2, emissive: 0xd97706, emissiveIntensity: 0.6 }));
  chestTrim.position.y = 0.35;
  chestGroup.add(chestBox, chestTrim);
  chestGroup.userData = { type: 'chest' };
  const placeChest = () => {
    const ang = Math.random() * Math.PI * 2;
    const r = 8.4;
    const cx = Math.cos(ang) * r, cz = Math.sin(ang) * r;
    chestGroup.position.set(cx, islandHeight(cx, cz), cz);
    chestGroup.visible = true;
  };
  placeChest();
  scene.add(chestGroup);

  // 3D Sparkle Confetti Particles on build/upgrade/chest tap
  const fxParts = [];
  const pGeo = new THREE.OctahedronGeometry(0.12, 0);
  const burst3D = (x, y, z, hex = 0xfbbf24, count = 18) => {
    const pMat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      m.position.set(x, y + 0.5, z);
      scene.add(m);
      fxParts.push({ m, vx: (Math.random() - 0.5) * 0.14, vy: 0.12 + Math.random() * 0.12, vz: (Math.random() - 0.5) * 0.14, life: 42 });
    }
  };

  // Walking 3D Colonists
  const colonists = [];
  const syncColonists = () => {
    colonists.forEach((c) => scene.remove(c.g));
    colonists.length = 0;
    const count = Math.min(12, 2 + Math.floor(getColonySummary().pop / 25));
    const shirtCols = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899];
    for (let i = 0; i < count; i++) {
      const cg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.14), new THREE.MeshStandardMaterial({ color: shirtCols[i % shirtCols.length] }));
      body.position.y = 0.22;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf5cba7 }));
      head.position.y = 0.44;
      cg.add(body, head);
      const a = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * 4.5;
      cg.position.set(Math.cos(a) * r, islandHeight(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r);
      scene.add(cg);
      colonists.push({ g: cg, tx: (Math.random() - 0.5) * 10, tz: (Math.random() - 0.5) * 10, spd: 0.018 + Math.random() * 0.012 });
    }
  };

  // Dynamic Colony Buildings + Interactive Click Targets
  const buildingsGroup = new THREE.Group();
  scene.add(buildingsGroup);
  let clickTargets = [];

  const syncBuildings = () => {
    while (buildingsGroup.children.length) buildingsGroup.remove(buildingsGroup.children[0]);
    windowMats.length = 0;
    clickTargets = [chestGroup];

    for (const b of COLONY_BUILDINGS) {
      const [bx, bz] = b.pos;
      const by = islandHeight(bx, bz);
      const lvl = state.colony[b.id] || 0;
      if (lvl > 0) {
        const mesh = buildDetailedStructure(b.id, lvl, windowMats);
        mesh.position.set(bx, by, bz);
        mesh.userData = { type: 'building', id: b.id };
        buildingsGroup.add(mesh);
        clickTargets.push(mesh);
      } else {
        const pad = new THREE.Group();
        pad.position.set(bx, by + 0.05, bz);
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.62, 0.1, 16),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
        );
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.46, 0.58, 20).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: state.gold >= colonyBuildingCost(b) ? 0x00ff88 : 0xfbbf24, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        ring.position.y = 0.07;
        const marker = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.16, 0),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.7 })
        );
        marker.position.y = 0.45;
        marker.name = 'spinY';
        pad.add(disc, ring, marker);
        pad.userData = { type: 'building', id: b.id };
        buildingsGroup.add(pad);
        clickTargets.push(pad);
      }
    }
    applySky();
    syncColonists();
  };

  // Focus & Popup Card when user taps a 3D building or plot directly on the island
  let camTargetX = 0, camTargetZ = 0;
  let desiredTargetX = 0, desiredTargetZ = 0;

  const openBuildingPopup = (id) => {
    const b = COLONY_BUILDINGS.find((x) => x.id === id);
    if (!b) return;
    drawer.style.display = 'none';
    desiredTargetX = b.pos[0] * 0.45;
    desiredTargetZ = b.pos[1] * 0.45;

    const lvl = state.colony[b.id] || 0;
    const maxed = lvl >= 5;
    const cost = colonyBuildingCost(b);
    popCard.innerHTML = '';
    popCard.style.display = 'block';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-size:14px;font-weight:900;color:#fde047;">${b.name} <span style="font-size:11px;color:#34d399;">${lvl === 0 ? 'Empty Plot' : `Lv ${lvl}/5`}</span></div><div class="sub" style="color:#cbd5e1;">${b.desc} · +${b.gpm}g/min</div>`;
    const closeX = mkBtn('✕');
    closeX.addEventListener('click', () => { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; });
    row.append(info, closeX);

    const actBtn = document.createElement('button');
    actBtn.className = 'act-btn';
    actBtn.style.cssText = 'width:100%;margin-top:9px;padding:10px;font-size:13px;';
    actBtn.textContent = maxed ? 'MAX LEVEL ✓' : lvl === 0 ? `🏗️ Build ${b.name} (${cost.toLocaleString()}g)` : `⬆️ Upgrade to Lv ${lvl + 1} (${cost.toLocaleString()}g)`;
    actBtn.disabled = maxed || state.gold < cost;
    actBtn.addEventListener('click', () => {
      const res = buyColonyBuilding(b.id);
      if (res === 'built' || res === 'upgraded') {
        sfx.jackpot();
        burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1]), b.pos[1], 0xfbbf24, 24);
        syncBuildings();
        refreshUI();
        onHudUpdate();
        openBuildingPopup(b.id);
        showToast(res === 'built' ? `🏗️ Built ${b.name}!` : `⬆️ ${b.name} upgraded to Lv ${state.colony[b.id]}!`);
      }
    });
    popCard.append(row, actBtn);
  };

  // Orbit + Pinch Zoom + Direct 3D Tap Raycasting
  let yaw = 0.55, pitch = 0.54, dist = 18.5;
  let dragging = false, downX = 0, downY = 0, lastX = 0, lastY = 0, movedPx = 0, pinchDist = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  zIn.addEventListener('click', () => { dist = Math.max(9.5, dist - 2.5); });
  zOut.addEventListener('click', () => { dist = Math.min(29, dist + 2.5); });

  const handleTap = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickTargets, true);
    if (!hits.length) {
      popCard.style.display = 'none';
      desiredTargetX = 0; desiredTargetZ = 0;
      return;
    }
    let obj = hits[0].object;
    while (obj && !obj.userData?.type) obj = obj.parent;
    if (obj?.userData?.type === 'chest' && chestGroup.visible) {
      const bonus = 50 + getColonySummary().built * 25;
      state.gold += bonus;
      saveState();
      sfx.jackpot();
      burst3D(chestGroup.position.x, chestGroup.position.y, chestGroup.position.z, 0xfde047, 22);
      chestGroup.visible = false;
      showToast(`🎁 Beach Treasure Found! +${bonus}g!`);
      refreshUI();
      onHudUpdate();
      setTimeout(() => { if (islandRenderer) placeChest(); }, 25000);
    } else if (obj?.userData?.type === 'building') {
      sfx.coin();
      openBuildingPopup(obj.userData.id);
    }
  };

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      dragging = false;
    } else if (e.touches[0]) {
      dragging = true; movedPx = 0;
      downX = lastX = e.touches[0].clientX;
      downY = lastY = e.touches[0].clientY;
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinchDist > 0) dist = Math.max(9.5, Math.min(29, dist - (d - pinchDist) * 0.04));
      pinchDist = d;
    } else if (dragging && e.touches[0]) {
      const x = e.touches[0].clientX, y = e.touches[0].clientY;
      movedPx += Math.hypot(x - lastX, y - lastY);
      yaw -= (x - lastX) * 0.009;
      pitch = Math.max(0.24, Math.min(1.12, pitch + (y - lastY) * 0.007));
      lastX = x; lastY = y;
    }
  }, { passive: true });

  canvas.addEventListener('touchend', () => {
    if (dragging && movedPx < 10) handleTap(downX, downY);
    dragging = false; pinchDist = 0;
  });

  canvas.addEventListener('mousedown', (e) => { dragging = true; movedPx = 0; downX = lastX = e.clientX; downY = lastY = e.clientY; });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    movedPx += Math.hypot(e.clientX - lastX, e.clientY - lastY);
    yaw -= (e.clientX - lastX) * 0.009;
    pitch = Math.max(0.24, Math.min(1.12, pitch + (e.clientY - lastY) * 0.007));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => {
    if (dragging && movedPx < 8) handleTap(downX, downY);
    dragging = false;
  });

  const refreshUI = () => {
    const sum = getColonySummary();
    const pending = pendingColonyGold();
    badge.innerHTML = `🏝️ ${sum.built}/${COLONY_BUILDINGS.length} Built · 👥 ${sum.pop} Pop<br><span style="color:#fbbf24;">+${sum.gpm}g/m</span> · <span style="color:#34d399;">+${Math.round(sum.spd * 100)}% Spd · +${Math.round(sum.sell * 100)}% Sell</span>`;
    collectBtn.textContent = pending > 0 ? `💰 Collect +${pending.toLocaleString()}g` : '💰 Colony Accruing...';
    collectBtn.disabled = pending <= 0;

    dList.innerHTML = '';
    for (const b of COLONY_BUILDINGS) {
      const lvl = state.colony[b.id] || 0;
      const maxed = lvl >= 5;
      const cost = colonyBuildingCost(b);
      const card = document.createElement('div');
      card.className = 'card';
      const info = document.createElement('div');
      const tag = lvl === 0 ? `<span style="color:#94a3b8">[${b.cat}]</span>` : `<span style="color:#34d399">Lv ${lvl}/5</span>`;
      info.innerHTML = `<div><strong>${b.name}</strong> ${tag}</div><div class="sub">${b.desc} · +${b.gpm}g/m</div>`;
      const btn = document.createElement('button');
      btn.className = 'act-btn';
      btn.textContent = maxed ? 'MAX ✓' : lvl === 0 ? `Build ${cost.toLocaleString()}g` : `Up ${cost.toLocaleString()}g`;
      btn.disabled = maxed || state.gold < cost;
      btn.addEventListener('click', () => {
        const res = buyColonyBuilding(b.id);
        if (res === 'built' || res === 'upgraded') {
          sfx.jackpot();
          burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1]), b.pos[1], 0xfbbf24, 24);
          syncBuildings();
          refreshUI();
          onHudUpdate();
          drawer.style.display = 'none';
          desiredTargetX = b.pos[0] * 0.45;
          desiredTargetZ = b.pos[1] * 0.45;
          showToast(res === 'built' ? `🏗️ Built ${b.name}!` : `⬆️ ${b.name} Lv ${state.colony[b.id]}!`);
        }
      });
      card.append(info, btn);
      dList.appendChild(card);
    }
  };

  collectBtn.addEventListener('click', () => {
    const got = collectColonyGold();
    if (got > 0) {
      sfx.coin();
      burst3D(0, 1.5, 0, 0xfbbf24, 18);
      showToast(`💰 Collected +${got.toLocaleString()}g from your Colony!`);
      refreshUI();
      onHudUpdate();
    }
  });

  syncBuildings();
  refreshUI();
  showToast('Tap any glowing plot or beach chest on the 3D Island!');

  let lastSec = 0;
  function animate(now) {
    islandRaf = requestAnimationFrame(animate);
    const t = now * 0.001;
    if (!dragging && popCard.style.display === 'none') yaw += 0.0018;

    // Animated Ocean Waves
    for (let i = 0; i < oceanPos.count; i++) {
      const ox = oceanPos.getX(i), oz = oceanPos.getZ(i);
      oceanPos.setY(i, oceanBaseY[i] + Math.sin(ox * 0.28 + t * 1.8) * 0.09 + Math.cos(oz * 0.25 + t * 1.4) * 0.08);
    }
    oceanPos.needsUpdate = true;
    foamRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.018);

    // Bobbing Sailboat & Swaying Palms
    boat.position.y = -0.05 + Math.sin(t * 2.4) * 0.08;
    boat.rotation.z = Math.sin(t * 1.9) * 0.06;
    swayObjects.forEach((cr, i) => { cr.rotation.z = Math.sin(t * 1.6 + i) * 0.07; });

    // Drifting Clouds & Circling Seagulls
    clouds.forEach((c) => { c.position.x += 0.012; if (c.position.x > 28) c.position.x = -28; });
    birds.forEach((b) => {
      const a = now * b.sp + b.off;
      b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(a * 2) * 0.25, Math.sin(a) * b.r);
      b.g.rotation.y = -a;
      const flap = Math.sin(now * 0.014 + b.off) * 0.55;
      b.wL.rotation.z = flap; b.wR.rotation.z = -flap;
    });

    // Floating Beach Chest spin
    if (chestGroup.visible) {
      chestGroup.rotation.y = t * 1.4;
    }

    // Walking 3D Colonists
    colonists.forEach((c) => {
      const dx = c.tx - c.g.position.x, dz = c.tz - c.g.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.4) {
        const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 5.2;
        c.tx = Math.cos(a) * r; c.tz = Math.sin(a) * r;
      } else {
        c.g.position.x += (dx / d) * c.spd;
        c.g.position.z += (dz / d) * c.spd;
        c.g.position.y = islandHeight(c.g.position.x, c.g.position.z) + Math.abs(Math.sin(t * 9)) * 0.05;
        c.g.rotation.y = Math.atan2(dx, dz);
      }
    });

    // Animated Building parts
    buildingsGroup.traverse((obj) => {
      if (obj.name === 'spinY') obj.rotation.y = t * 1.8;
      if (obj.name === 'spinZ') obj.rotation.z = -t * 3.5;
      if (obj.name === 'spinX') obj.rotation.x = t * 8;
      if (obj.name === 'pulse') obj.scale.setScalar(0.9 + Math.sin(t * 7) * 0.16);
    });

    // 3D Celebration Particles
    for (let i = fxParts.length - 1; i >= 0; i--) {
      const p = fxParts[i];
      p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz;
      p.vy -= 0.008;
      p.m.rotation.y += 0.2;
      if (--p.life <= 0) { scene.remove(p.m); fxParts.splice(i, 1); }
    }

    // Smooth camera target pan & orbit
    camTargetX += (desiredTargetX - camTargetX) * 0.08;
    camTargetZ += (desiredTargetZ - camTargetZ) * 0.08;
    camera.position.set(
      camTargetX + Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      camTargetZ + Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(camTargetX, 0.9, camTargetZ);
    renderer.render(scene, camera);

    if (now - lastSec > 1000) {
      lastSec = now;
      const pending = pendingColonyGold();
      collectBtn.textContent = pending > 0 ? `💰 Collect +${pending.toLocaleString()}g` : '💰 Colony Accruing...';
      collectBtn.disabled = pending <= 0;
    }
  }
  islandRaf = requestAnimationFrame(animate);
}
