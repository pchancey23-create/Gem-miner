import * as THREE from 'three';
import {
  COLONY_BUILDINGS, state, colonyBuildingCost, getColonySummary,
  pendingColonyGold, collectColonyGold, buyColonyBuilding, diamondCost, saveState
} from './economy.js?v=12';
import { sfx } from './sfx.js?v=1';

let islandRenderer = null;
let islandRaf = null;

export function disposeIsland() {
  if (islandRaf) { cancelAnimationFrame(islandRaf); islandRaf = null; }
  if (islandRenderer) { islandRenderer.dispose(); islandRenderer = null; }
}

// 4-band crisp Anime Cel-Shading Gradient Map for THREE.MeshToonMaterial
function makeToonGradient() {
  const data = new Uint8Array([
    95, 95, 115, 255,
    155, 155, 172, 255,
    218, 218, 228, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const INK_MAT = new THREE.MeshBasicMaterial({ color: 0x172038, side: THREE.BackSide });

function islandHeight(x, z) {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(z, x);
  const coastR = 9.4 + Math.sin(ang * 3 + 0.5) * 0.85 + Math.cos(ang * 5 - 0.8) * 0.45;
  if (r > coastR + 1.8) return -1.3;
  const t = Math.max(0, Math.min(1, (coastR + 1.4 - r) / 3.4));
  let h = -1.2 + (t * t * (3 - 2 * t)) * 2.05;
  if (r < coastR - 1.2) h += Math.sin(x * 0.35) * Math.cos(z * 0.35) * 0.16;
  const mDist = Math.hypot(x - 0.5, z + 7.8);
  if (mDist < 4.8) {
    const mt = 1 - mDist / 4.8;
    h += mt * mt * 3.1;
  }
  return h;
}

// Anime Cherry Blossom (Sakura) Tree with cel-shaded pink canopies
function makeSakuraTree(toonGrad, scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshToonMaterial({ color: 0x6b3a2c, gradientMap: toonGrad });
  const pink1 = new THREE.MeshToonMaterial({ color: 0xff85c0, gradientMap: toonGrad });
  const pink2 = new THREE.MeshToonMaterial({ color: 0xffb3d9, gradientMap: toonGrad });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.15, 7), trunkMat);
  trunk.position.y = 0.58;
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(0.06, 1.25, 0);
  crown.name = 'sway';
  [[0, 0.25, 0, 0.56, pink1], [-0.36, 0.04, 0.2, 0.42, pink2], [0.38, 0.08, -0.18, 0.44, pink2], [0.1, 0.12, 0.36, 0.38, pink1]].forEach(([x, y, z, r, m]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    crown.add(puff);
  });
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

// Anime Vermilion Japanese Torii Gate
function makeToriiGate(toonGrad) {
  const g = new THREE.Group();
  const red = new THREE.MeshToonMaterial({ color: 0xff2a3c, gradientMap: toonGrad });
  const dark = new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad });
  [-0.55, 0.55].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.65, 8), red);
    p.position.set(x, 0.82, 0); p.castShadow = true; g.add(p);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.22, 8), dark);
    foot.position.set(x, 0.11, 0); g.add(foot);
  });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), red);
  lower.position.y = 1.32; g.add(lower);
  const topRed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.18), red);
  topRed.position.y = 1.64; g.add(topRed);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.09, 0.24), dark);
  topCap.position.y = 1.74; g.add(topCap);
  return g;
}

// Stone Japanese Paper Lantern (Toro)
function makeStoneLantern(toonGrad, windowMats) {
  const g = new THREE.Group();
  const stone = new THREE.MeshToonMaterial({ color: 0xcbd5e1, gradientMap: toonGrad });
  const glow = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xffb703, emissiveIntensity: 0.7 });
  windowMats.push(glow);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 6), stone);
  post.position.y = 0.22;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), glow);
  box.position.y = 0.52;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 4), stone);
  roof.position.y = 0.66; roof.rotation.y = Math.PI / 4;
  g.add(post, box, roof);
  return g;
}

// Modular ADDITIVE 3D Anime Buildings: Lv 2..5 ADD real wings, upper stories, lanterns, flags & sakura courtyards!
function buildAnimeStructure(id, lvl, toonGrad, windowMats) {
  const g = new THREE.Group();
  const toon = (c, em = 0x000000, ei = 0.55) =>
    new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad, emissive: em, emissiveIntensity: em ? ei : 0 });

  const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xffbe0b, emissiveIntensity: 0.35, roughness: 0.2 });
  windowMats.push(winMat);

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, outline = false) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (outline) {
      const ink = new THREE.Mesh(geo, INK_MAT);
      ink.scale.setScalar(1.045);
      mesh.add(ink);
    }
    g.add(mesh);
    return mesh;
  };

  // Stone foundation patio
  add(new THREE.CylinderGeometry(0.95, 1.08, 0.26, 12), toon(0x94a3b8), 0, 0.04, 0);

  // --- LEVEL 1: Core Base Architecture ---
  if (id === 'camp') {
    add(new THREE.ConeGeometry(0.48, 0.68, 4), toon(0xff9f0a), -0.32, 0.5, 0.12, 0, Math.PI / 4, 0, true);
    const fire = add(new THREE.ConeGeometry(0.15, 0.36, 6), toon(0xff5500, 0xff5500, 1.0), 0.22, 0.34, 0.22);
    fire.name = 'pulse';
  } else if (id === 'lumber') {
    add(new THREE.BoxGeometry(1.0, 0.62, 0.78), toon(0xb45309), 0, 0.48, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.82, 0.44, 4), toon(0x7c2d12), 0, 1.0, 0, 0, Math.PI / 4, 0, true);
    const saw = add(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 14), toon(0xf1f5f9), 0.55, 0.46, 0, 0, 0, Math.PI / 2);
    saw.name = 'spinX';
  } else if (id === 'water') {
    [[-0.24,-0.24],[0.24,-0.24],[-0.24,0.24],[0.24,0.24]].forEach(([x,z]) => add(new THREE.CylinderGeometry(0.05,0.06,0.9,6), toon(0x92400e), x, 0.6, z));
    add(new THREE.CylinderGeometry(0.44, 0.44, 0.62, 14), toon(0x00b4ff), 0, 1.28, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.52, 0.34, 14), toon(0x1d4ed8), 0, 1.76, 0, 0, 0, 0, true);
  } else if (id === 'cottages') {
    add(new THREE.BoxGeometry(0.62, 0.52, 0.54), toon(0xfffbeb), -0.25, 0.42, 0.1, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.52, 0.38, 4), toon(0xff2e63), -0.25, 0.86, 0.1, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.16, 0.18, 0.04), winMat, -0.25, 0.44, 0.38);
  } else if (id === 'store') {
    add(new THREE.BoxGeometry(1.12, 0.72, 0.84), toon(0xfef08a), 0, 0.52, 0, 0, 0, 0, true);
    add(new THREE.BoxGeometry(1.2, 0.14, 0.32), toon(0xff2e63), 0, 0.72, 0.52, 0.32);
    add(new THREE.BoxGeometry(0.28, 0.24, 0.05), winMat, -0.28, 0.48, 0.43);
    add(new THREE.BoxGeometry(0.28, 0.24, 0.05), winMat,  0.28, 0.48, 0.43);
  } else if (id === 'forge') {
    add(new THREE.BoxGeometry(1.06, 0.7, 0.86), toon(0x64748b), 0, 0.5, 0, 0, 0, 0, true);
    add(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 8), toon(0x475569), 0.34, 1.15, -0.18);
    const glow = add(new THREE.BoxGeometry(0.4, 0.32, 0.1), toon(0xff5500, 0xff5500, 1.1), -0.16, 0.38, 0.43);
    glow.name = 'pulse';
  } else if (id === 'farm') {
    add(new THREE.BoxGeometry(1.25, 0.2, 0.88), toon(0x78716c), 0, 0.26, 0);
    const glass = new THREE.MeshToonMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.6, gradientMap: toonGrad });
    add(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 12, 1, false, 0, Math.PI), glass, 0, 0.36, 0, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.95, 0.2, 0.5), toon(0x00ff7f), 0, 0.42, 0);
  } else if (id === 'wind') {
    add(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 10), toon(0xffffff), 0, 1.05, 0, 0, 0, 0, true);
    const hub = new THREE.Group(); hub.position.set(0, 1.9, 0.12); hub.name = 'spinZ';
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.03), toon(0xe0f2fe));
      bl.position.y = 0.38;
      const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3; pv.add(bl); hub.add(pv);
    }
    g.add(hub);
  } else if (id === 'lighthouse') {
    add(new THREE.CylinderGeometry(0.28, 0.42, 1.7, 14), toon(0xffffff), 0, 1.0, 0, 0, 0, 0, true);
    add(new THREE.CylinderGeometry(0.34, 0.38, 0.36, 14), toon(0xff2a3c), 0, 1.1, 0);
    add(new THREE.ConeGeometry(0.36, 0.36, 14), toon(0xdc2626), 0, 2.1, 0, 0, 0, 0, true);
    const bp = new THREE.Group(); bp.position.set(0, 1.88, 0); bp.name = 'spinY';
    bp.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), toon(0xfef08a, 0xfde047, 1.2)));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.5, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.26, side: THREE.DoubleSide }));
    cone.rotation.z = -Math.PI / 2; cone.position.x = 1.25; bp.add(cone); g.add(bp);
  } else if (id === 'clinic') {
    add(new THREE.BoxGeometry(1.18, 0.8, 0.88), toon(0xffffff), 0, 0.56, 0, 0, 0, 0, true);
    add(new THREE.BoxGeometry(0.42, 0.13, 0.07), toon(0xff2a3c, 0xff2a3c, 0.5), 0, 0.68, 0.45);
    add(new THREE.BoxGeometry(0.13, 0.42, 0.07), toon(0xff2a3c, 0xff2a3c, 0.5), 0, 0.68, 0.45);
  } else if (id === 'saloon') {
    add(new THREE.BoxGeometry(1.18, 0.84, 0.84), toon(0x92400e), 0, 0.58, 0, 0, 0, 0, true);
    add(new THREE.BoxGeometry(1.38, 0.14, 1.04), toon(0x1e293b), 0, 1.06, 0, 0, 0, 0, true);
    add(new THREE.BoxGeometry(0.88, 0.16, 0.08), toon(0xff2e63, 0xff2e63, 1.1), 0, 1.24, 0.44);
    add(new THREE.BoxGeometry(0.28, 0.24, 0.05), winMat, -0.32, 0.54, 0.43);
    add(new THREE.BoxGeometry(0.28, 0.24, 0.05), winMat,  0.32, 0.54, 0.43);
  } else if (id === 'refinery') {
    add(new THREE.BoxGeometry(1.2, 0.8, 0.9), toon(0x334155), 0, 0.56, 0, 0, 0, 0, true);
    const gem = add(new THREE.OctahedronGeometry(0.34, 0), toon(0x00e5ff, 0x00e5ff, 1.0), 0, 1.35, 0);
    gem.name = 'spinY';
  } else if (id === 'fort') {
    add(new THREE.BoxGeometry(1.06, 1.05, 1.06), toon(0xf1f5f9), 0, 0.68, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.96, 0.44, 4), toon(0x1e3a8a), 0, 1.42, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.24, 0.28, 0.05), winMat, 0, 0.72, 0.54);
  } else if (id === 'solar') {
    for (let i = -1; i <= 1; i++) add(new THREE.BoxGeometry(0.42, 0.06, 0.88), toon(0x0088ff, 0x0066ff, 0.5), i * 0.48, 0.5, 0, 0.42);
  } else if (id === 'bank') {
    add(new THREE.BoxGeometry(1.32, 0.86, 1.0), toon(0xffffff), 0, 0.58, 0, 0, 0, 0, true);
    add(new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xfde047, 0xf59e0b, 0.4), 0, 1.02, 0, 0, 0, 0, true);
  } else if (id === 'resort') {
    add(new THREE.BoxGeometry(1.28, 0.96, 0.7), toon(0xfffbeb), 0, 0.64, -0.24, 0, 0, 0, true);
    add(new THREE.BoxGeometry(1.12, 0.08, 0.58), toon(0x00e5ff, 0x00b4ff, 0.6), 0, 0.22, 0.46);
    add(new THREE.ConeGeometry(0.24, 0.14, 8), toon(0xff2e63), 0.42, 0.54, 0.5);
  } else if (id === 'academy') {
    add(new THREE.CylinderGeometry(0.64, 0.7, 0.8, 16), toon(0xf8fafc), 0, 0.56, 0, 0, 0, 0, true);
    add(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x7c3aed, 0x6366f1, 0.45), 0, 0.96, 0, 0, 0, 0, true);
  } else if (id === 'palace') {
    add(new THREE.BoxGeometry(1.44, 1.0, 1.02), toon(0x7e22ce), 0, 0.66, 0, 0, 0, 0, true);
    add(new THREE.BoxGeometry(1.52, 0.16, 1.1), toon(0xfde047, 0xf59e0b, 0.55), 0, 1.22, 0);
    const sign = add(new THREE.OctahedronGeometry(0.3, 0), toon(0xff2e63, 0xff2e63, 1.1), 0, 1.64, 0);
    sign.name = 'spinY';
  } else if (id === 'spaceport') {
    add(new THREE.CylinderGeometry(0.84, 0.94, 0.16, 14), toon(0x475569), 0, 0.24, 0);
    add(new THREE.CylinderGeometry(0.22, 0.28, 1.35, 12), toon(0xffffff), 0, 1.0, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.22, 0.52, 12), toon(0xff2a3c), 0, 1.92, 0, 0, 0, 0, true);
  } else {
    // Pagoda Citadel base
    add(new THREE.BoxGeometry(1.36, 0.82, 1.36), toon(0xffffff), 0, 0.56, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(1.22, 0.45, 4), toon(0x00b4ff), 0, 1.2, 0, 0, Math.PI / 4, 0, true);
  }

  // --- LEVEL 2 ADDITION: Side Wing / Second Structure / Annex ---
  if (lvl >= 2) {
    if (id === 'camp') {
      add(new THREE.ConeGeometry(0.42, 0.58, 4), toon(0x00d4ff), 0.48, 0.44, -0.32, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.26, 0.22, 0.26), toon(0xb45309), -0.58, 0.28, -0.35);
    } else if (id === 'cottages') {
      add(new THREE.BoxGeometry(0.56, 0.48, 0.5), toon(0xfffbeb), 0.44, 0.4, -0.22, 0, 0, 0, true);
      add(new THREE.ConeGeometry(0.46, 0.34, 4), toon(0x00b4ff), 0.44, 0.82, -0.22, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.14, 0.16, 0.04), winMat, 0.44, 0.42, 0.04);
    } else if (id === 'wind') {
      add(new THREE.CylinderGeometry(0.06, 0.1, 1.45, 8), toon(0xffffff), 0.62, 0.88, -0.25);
      const hub2 = new THREE.Group(); hub2.position.set(0.62, 1.56, -0.15); hub2.name = 'spinZ';
      for (let i = 0; i < 3; i++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.03), toon(0x00e5ff));
        bl.position.y = 0.28;
        const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3; pv.add(bl); hub2.add(pv);
      }
      g.add(hub2);
    } else {
      // Cozy anime side wing annex with glowing window & pitched roof
      add(new THREE.BoxGeometry(0.58, 0.52, 0.62), toon(0xfef3c7), 0.82, 0.42, 0.15, 0, 0, 0, true);
      add(new THREE.ConeGeometry(0.5, 0.32, 4), toon(0xff2e63), 0.82, 0.84, 0.15, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.16, 0.18, 0.04), winMat, 0.82, 0.44, 0.47);
    }
  }

  // --- LEVEL 3 ADDITION: Upper Pagoda Story / Balcony + Glowing Stone Lanterns ---
  if (lvl >= 3) {
    add(new THREE.BoxGeometry(0.76, 0.54, 0.76), toon(0xfffbeb), 0, 1.24, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.76, 0.38, 4), toon(0xf59e0b), 0, 1.7, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.22, 0.2, 0.05), winMat, 0, 1.24, 0.39);
    const l1 = makeStoneLantern(toonGrad, windowMats); l1.position.set(-0.72, 0.16, 0.68);
    const l2 = makeStoneLantern(toonGrad, windowMats); l2.position.set( 0.72, 0.16, 0.68);
    g.add(l1, l2);
  }

  // --- LEVEL 4 ADDITION: Courtyard Pillars, Fluttering Anime Banners & Second Side Wing ---
  if (lvl >= 4) {
    add(new THREE.BoxGeometry(0.56, 0.56, 0.58), toon(0xe0f2fe), -0.82, 0.44, -0.18, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.48, 0.32, 4), toon(0x00b4ff), -0.82, 0.88, -0.18, 0, Math.PI / 4, 0, true);
    // Twin red-and-gold anime festival banners
    [-0.9, 0.9].forEach((bx) => {
      add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), toon(0x78350f), bx, 0.76, 0.56);
      add(new THREE.BoxGeometry(0.24, 0.44, 0.04), toon(0xff2e63, 0xff2e63, 0.4), bx + 0.12, 1.12, 0.56);
    });
  }

  // --- LEVEL 5 MAX ADDITION: Golden Roof Crown, Floating Energy Crystal, Mini Sakura & Radiant Aura ---
  if (lvl >= 5) {
    add(new THREE.ConeGeometry(0.46, 0.66, 6), toon(0xfde047, 0xf59e0b, 0.65), 0, 2.22, 0, 0, 0, 0, true);
    const crystal = add(new THREE.OctahedronGeometry(0.26, 0), toon(0x00e5ff, 0x00e5ff, 1.25), 0, 2.86, 0);
    crystal.name = 'spinY';
    const miniSakura = makeSakuraTree(toonGrad, 0.48);
    miniSakura.position.set(-0.92, 0.16, 0.58);
    g.add(miniSakura);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.06, 1.2, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
    );
    halo.position.y = 0.2;
    g.add(halo);
  }

  return g;
}

export function renderIslandView(container, onHudUpdate) {
  disposeIsland();
  container.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;border-radius:10px;background:#00a8ff;';

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
  wrap.appendChild(canvas);

  const badge = document.createElement('div');
  badge.style.cssText = 'position:absolute;top:8px;left:8px;z-index:4;background:rgba(15,23,42,0.84);backdrop-filter:blur(6px);border:1px solid #38bdf8;border-radius:10px;padding:6px 9px;font-size:11px;font-weight:700;color:#f8fafc;pointer-events:none;line-height:1.35;';
  wrap.appendChild(badge);

  const ctrlBox = document.createElement('div');
  ctrlBox.style.cssText = 'position:absolute;top:8px;right:8px;z-index:4;display:flex;gap:5px;';
  const mkBtn = (txt) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.style.cssText = 'min-width:32px;height:32px;padding:0 7px;border-radius:9px;border:1px solid #38bdf8;background:rgba(15,23,42,0.86);color:#fff;font-weight:800;font-size:14px;';
    return b;
  };
  const skyBtn = mkBtn('☀️');
  const zIn = mkBtn('+');
  const zOut = mkBtn('−');
  ctrlBox.append(skyBtn, zIn, zOut);
  wrap.appendChild(ctrlBox);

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

  const bottomBar = document.createElement('div');
  bottomBar.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;gap:6px;align-items:center;';
  const collectBtn = document.createElement('button');
  collectBtn.className = 'act-btn';
  collectBtn.style.cssText = 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;box-shadow:0 4px 12px rgba(0,0,0,0.45);';
  const menuBtn = document.createElement('button');
  menuBtn.className = 'act-btn';
  menuBtn.style.cssText = 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#00ff9d,#10b981);color:#03150e;box-shadow:0 4px 12px rgba(0,0,0,0.45);';
  menuBtn.textContent = '🏗️ Build / Upgrade (20)';
  bottomBar.append(collectBtn, menuBtn);
  wrap.appendChild(bottomBar);

  const popCard = document.createElement('div');
  popCard.style.cssText = 'position:absolute;left:10px;right:10px;bottom:58px;z-index:7;display:none;background:rgba(15,23,42,0.95);border:2px solid #fbbf24;border-radius:14px;padding:11px 12px;box-shadow:0 8px 24px rgba(0,0,0,0.65);';
  wrap.appendChild(popCard);

  const drawer = document.createElement('div');
  drawer.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:68%;z-index:8;display:none;flex-direction:column;background:rgba(11,14,23,0.96);border-top:2px solid #38bdf8;border-radius:16px 16px 0 0;padding:10px;';
  const dHead = document.createElement('div');
  dHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;';
  dHead.innerHTML = '<strong style="color:#fde047;font-size:14px;">🌸 Anime Colony Buildings (Starts 2,000g)</strong>';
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

  // --- Japanese Anime Cel-Shaded 3D Scene ---
  const toonGrad = makeToonGradient();
  const scene = new THREE.Scene();
  const skyModes = [
    { icon: '☀️', bg: 0x00b4ff, fog: 0x7dd3fc, sunCol: 0xffffff, sunInt: 1.9,  hemiSky: 0xe0f2fe, hemiGnd: 0xfef08a, hemiInt: 1.15, winEm: 0.35 },
    { icon: '🌅', bg: 0xff5e7e, fog: 0xffb3c6, sunCol: 0xffe4b5, sunInt: 1.65, hemiSky: 0xff8fa3, hemiGnd: 0x92400e, hemiInt: 0.9,  winEm: 0.95 },
    { icon: '🌙', bg: 0x1e1b4b, fog: 0x312e81, sunCol: 0xbae6fd, sunInt: 0.9,  hemiSky: 0x6366f1, hemiGnd: 0x1e293b, hemiInt: 0.78, winEm: 1.55 }
  ];
  let skyIdx = 0;

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 140);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  islandRenderer = renderer;

  const resize = () => {
    const w = wrap.clientWidth || window.innerWidth;
    const h = wrap.clientHeight || 460;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();

  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xfef08a, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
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
    scene.fog = new THREE.FogExp2(s.fog, 0.01);
    sun.color.setHex(s.sunCol); sun.intensity = s.sunInt;
    hemi.color.setHex(s.hemiSky); hemi.groundColor.setHex(s.hemiGnd); hemi.intensity = s.hemiInt;
    windowMats.forEach((m) => { m.emissiveIntensity = s.winEm; });
  };
  skyBtn.addEventListener('click', () => { skyIdx = (skyIdx + 1) % skyModes.length; applySky(); });

  // Cel-Shaded Sparkling Anime Ocean
  const oceanGeo = new THREE.PlaneGeometry(110, 110, 36, 36);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const oceanBaseY = new Float32Array(oceanPos.count);
  for (let i = 0; i < oceanPos.count; i++) oceanBaseY[i] = oceanPos.getY(i);
  const ocean = new THREE.Mesh(
    oceanGeo,
    new THREE.MeshToonMaterial({ color: 0x00b4ff, emissive: 0x0077cc, emissiveIntensity: 0.22, gradientMap: toonGrad })
  );
  ocean.position.y = -0.18;
  ocean.receiveShadow = true;
  scene.add(ocean);

  // Sculpted Anime Cel-Shaded Island Terrain
  const terrGeo = new THREE.PlaneGeometry(24, 24, 58, 58);
  terrGeo.rotateX(-Math.PI / 2);
  const tPos = terrGeo.attributes.position;
  const colors = [];
  const cDeep = new THREE.Color(0x00f5ff);
  const cSand = new THREE.Color(0xffeb7a);
  const cGrass = new THREE.Color(0x38ef5a);
  const cHill = new THREE.Color(0x16c75e);
  const cRock = new THREE.Color(0x94a3b8);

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
    new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad })
  );
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  scene.add(terrain);

  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(9.2, 9.75, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  foamRing.position.y = -0.12;
  scene.add(foamRing);

  const waterfall = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 2.6),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9 })
  );
  waterfall.position.set(1.6, 1.5, -5.85);
  waterfall.rotation.x = -0.35;
  scene.add(waterfall);

  // Iconic Vermilion Torii Gate welcoming visitors from the Harbor Pier
  const torii = makeToriiGate(toonGrad);
  torii.position.set(6.4, islandHeight(6.4, 2.8) - 0.04, 2.8);
  torii.rotation.y = Math.PI / 2;
  scene.add(torii);

  // Anime Mine Tunnel Entrance
  const mineGroup = new THREE.Group();
  mineGroup.position.set(0, islandHeight(0, 2.2), 2.2);
  const rockArch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap: toonGrad }));
  rockArch.scale.set(1.3, 0.9, 1.0); rockArch.position.y = 0.52; rockArch.castShadow = true;
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.64, 0.2), new THREE.MeshBasicMaterial({ color: 0x030712 }));
  hole.position.set(0, 0.36, 0.72);
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.14), new THREE.MeshToonMaterial({ color: 0xff2a3c, gradientMap: toonGrad }));
  beamTop.position.set(0, 0.72, 0.76);
  mineGroup.add(rockArch, hole, beamTop);
  scene.add(mineGroup);

  // Wooden Harbor Dock + Anime Sailboat
  const dock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.9), new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: toonGrad }));
  dock.position.set(9.4, 0.16, 2.2); dock.castShadow = true;
  scene.add(dock);

  const boat = new THREE.Group();
  boat.position.set(11.3, -0.05, 2.8);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.52), new THREE.MeshToonMaterial({ color: 0xf59e0b, gradientMap: toonGrad }));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), new THREE.MeshToonMaterial({ color: 0x78350f, gradientMap: toonGrad }));
  mast.position.y = 0.65;
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 3), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGrad, side: THREE.DoubleSide }));
  sail.position.set(0.18, 0.72, 0); sail.rotation.z = -0.15;
  boat.add(hull, mast, sail);
  scene.add(boat);

  // Blooming Sakura Cherry Blossom Trees around the island!
  const swayObjects = [];
  [[-7.8, 2.2, 1.15], [-6.8, -5.6, 1.05], [7.5, -2.5, 1.2], [5.8, 6.2, 1.0], [-1.5, 7.6, 1.1], [8.2, 0.4, 0.95], [-8.0, -0.5, 1.1], [-2.5, -6.8, 1.0]].forEach(([px, pz, sc]) => {
    const tree = makeSakuraTree(toonGrad, sc);
    tree.position.set(px, islandHeight(px, pz) - 0.05, pz);
    tree.rotation.y = Math.random() * Math.PI * 2;
    scene.add(tree);
    const cr = tree.getObjectByName('sway');
    if (cr) swayObjects.push(cr);
  });

  // Drifting Pink Sakura Petals floating across the whole 3D island!
  const petals = [];
  const petalGeo = new THREE.PlaneGeometry(0.14, 0.1);
  const petalMat = new THREE.MeshBasicMaterial({ color: 0xffb3d9, side: THREE.DoubleSide });
  for (let i = 0; i < 42; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set((Math.random() - 0.5) * 18, 1 + Math.random() * 6, (Math.random() - 0.5) * 18);
    scene.add(p);
    petals.push({ m: p, sp: 0.015 + Math.random() * 0.015, off: Math.random() * 10 });
  }

  // Fluffy Anime Cumulus Clouds
  const clouds = [];
  const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGrad });
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.85 + (j === 1 ? 0.35 : 0), 10, 8), cloudMat);
      puff.position.set((j - 1) * 0.78, j === 1 ? 0.25 : 0, (Math.random() - 0.5) * 0.3);
      puff.scale.y = 0.65;
      cg.add(puff);
    }
    cg.position.set(-22 + i * 9, 8.8 + (i % 3) * 1.4, -14 + (i % 4) * 8);
    scene.add(cg);
    clouds.push(cg);
  }

  // Circling Seagulls
  const birds = [];
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), wMat); wL.position.x = -0.2;
    const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), wMat); wR.position.x = 0.2;
    bg.add(wL, wR);
    scene.add(bg);
    birds.push({ g: bg, wL, wR, r: 5 + i * 1.8, h: 4.8 + i * 0.6, sp: 0.0007 + i * 0.00018, off: i * 1.6 });
  }

  // Interactive Beach Treasure Chest
  const chestGroup = new THREE.Group();
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.44), new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: toonGrad }));
  chestBox.position.y = 0.22;
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.47), new THREE.MeshToonMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.8, gradientMap: toonGrad }));
  chestTrim.position.y = 0.35;
  chestGroup.add(chestBox, chestTrim);
  chestGroup.userData = { type: 'chest' };
  const placeChest = () => {
    const ang = Math.random() * Math.PI * 2, r = 8.4;
    const cx = Math.cos(ang) * r, cz = Math.sin(ang) * r;
    chestGroup.position.set(cx, islandHeight(cx, cz), cz);
    chestGroup.visible = true;
  };
  placeChest();
  scene.add(chestGroup);

  const fxParts = [];
  const pGeo = new THREE.OctahedronGeometry(0.13, 0);
  const burst3D = (x, y, z, hex = 0xfde047, count = 18) => {
    const pMat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      m.position.set(x, y + 0.5, z);
      scene.add(m);
      fxParts.push({ m, vx: (Math.random() - 0.5) * 0.14, vy: 0.12 + Math.random() * 0.12, vz: (Math.random() - 0.5) * 0.14, life: 42 });
    }
  };

  // Walking Anime Chibi Colonists
  const colonists = [];
  const syncColonists = () => {
    colonists.forEach((c) => scene.remove(c.g));
    colonists.length = 0;
    const count = Math.min(12, 2 + Math.floor(getColonySummary().pop / 25));
    const shirtCols = [0xff2e63, 0x00b4ff, 0x00ff9d, 0xff9f0a, 0xd946ef, 0xfde047];
    for (let i = 0; i < count; i++) {
      const cg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.15), new THREE.MeshToonMaterial({ color: shirtCols[i % shirtCols.length], gradientMap: toonGrad }));
      body.position.y = 0.2;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshToonMaterial({ color: 0xffe0bd, gradientMap: toonGrad }));
      head.position.y = 0.44;
      cg.add(body, head);
      const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 4.5;
      cg.position.set(Math.cos(a) * r, islandHeight(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r);
      scene.add(cg);
      colonists.push({ g: cg, tx: (Math.random() - 0.5) * 10, tz: (Math.random() - 0.5) * 10, spd: 0.018 + Math.random() * 0.012 });
    }
  };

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
        const mesh = buildAnimeStructure(b.id, lvl, toonGrad, windowMats);
        mesh.position.set(bx, by, bz);
        mesh.userData = { type: 'building', id: b.id };
        buildingsGroup.add(mesh);
        clickTargets.push(mesh);
      } else {
        const pad = new THREE.Group();
        pad.position.set(bx, by + 0.05, bz);
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.1, 16), new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad }));
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.46, 0.58, 20).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: state.gold >= colonyBuildingCost(b) ? 0x00ff9d : 0xfde047, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
        );
        ring.position.y = 0.07;
        const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshToonMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.9, gradientMap: toonGrad }));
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
    const nextAdd = lvl === 0 ? 'Builds core structure' : lvl === 1 ? 'Adds side wing annex' : lvl === 2 ? 'Adds upper pagoda floor & lanterns' : lvl === 3 ? 'Adds 2nd wing & festival banners' : 'Adds golden crown, crystal & sakura!';
    popCard.innerHTML = '';
    popCard.style.display = 'block';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-size:14px;font-weight:900;color:#fde047;">${b.name} <span style="font-size:11px;color:#34d399;">${lvl === 0 ? 'Empty Plot' : `Lv ${lvl}/5`}</span></div><div class="sub" style="color:#cbd5e1;">${b.desc} · +${b.gpm}g/min</div><div class="sub" style="color:#ff85c0;">${maxed ? 'All architectural wings built!' : `Next: ${nextAdd}`}</div>`;
    const closeX = mkBtn('✕');
    closeX.addEventListener('click', () => { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; });
    row.append(info, closeX);

    const dCost = diamondCost(cost);
    const perkLine = document.createElement('div');
    perkLine.className = 'sub';
    perkLine.style.color = '#38bdf8';
    perkLine.textContent = `✨ Perk: ${b.perk || b.desc}`;

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:6px;margin-top:9px;';
    const doBuy = (useDia) => {
      const res = buyColonyBuilding(b.id, useDia);
      if (res === 'built' || res === 'upgraded') {
        sfx.jackpot();
        burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1]), b.pos[1], useDia ? 0x00e5ff : 0xff85c0, 24);
        syncBuildings();
        refreshUI();
        onHudUpdate();
        openBuildingPopup(b.id);
        showToast(res === 'built' ? `🌸 Built ${b.name}!` : `⬆️ Expanded ${b.name} to Lv ${state.colony[b.id]}!`);
      }
    };
    const gBtn = document.createElement('button');
    gBtn.className = 'act-btn';
    gBtn.style.cssText = 'flex:1;padding:10px 6px;font-size:12px;';
    gBtn.textContent = maxed ? 'MAX LEVEL ✓' : `${lvl === 0 ? 'Build' : `Lv ${lvl + 1}`} · ${cost.toLocaleString()}g`;
    gBtn.disabled = maxed || state.gold < cost;
    gBtn.addEventListener('click', () => doBuy(false));
    btnRow.appendChild(gBtn);

    if (!maxed) {
      const dBtn = document.createElement('button');
      dBtn.className = 'act-btn';
      dBtn.style.cssText = 'padding:10px 10px;font-size:12px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;';
      dBtn.textContent = `💎 ${dCost}`;
      dBtn.disabled = state.diamonds < dCost;
      dBtn.addEventListener('click', () => doBuy(true));
      btnRow.appendChild(dBtn);
    }
    popCard.append(row, perkLine, btnRow);
  };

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
      const gotDia = Math.random() < 0.2 ? 1 : 0;
      state.gold += bonus;
      if (gotDia) state.diamonds += gotDia;
      saveState();
      sfx.jackpot();
      burst3D(chestGroup.position.x, chestGroup.position.y, chestGroup.position.z, gotDia ? 0x00e5ff : 0xfde047, 22);
      chestGroup.visible = false;
      showToast(gotDia ? `🎁 Beach Treasure! +${bonus}g & +1 💎!` : `🎁 Beach Treasure Found! +${bonus}g!`);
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
    badge.innerHTML = `🌸 ${sum.built}/${COLONY_BUILDINGS.length} Built · 👥 ${sum.pop} Pop<br><span style="color:#fbbf24;">+${sum.gpm}g/m</span> · <span style="color:#34d399;">+${Math.round(sum.spd * 100)}% Spd · +${Math.round(sum.sell * 100)}% Sell</span>`;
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
      const dCost = diamondCost(cost);
      info.innerHTML = `<div><strong>${b.name}</strong> ${tag}</div><div class="sub" style="color:#38bdf8;">${b.perk || b.desc}</div><div class="sub">+${b.gpm}g/m · +${b.pop} Pop</div>`;
      const bWrap = document.createElement('div');
      bWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex-shrink:0;';
      const runBuy = (useDia) => {
        const res = buyColonyBuilding(b.id, useDia);
        if (res === 'built' || res === 'upgraded') {
          sfx.jackpot();
          burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1]), b.pos[1], useDia ? 0x00e5ff : 0xff85c0, 24);
          syncBuildings();
          refreshUI();
          onHudUpdate();
          drawer.style.display = 'none';
          desiredTargetX = b.pos[0] * 0.45;
          desiredTargetZ = b.pos[1] * 0.45;
          showToast(res === 'built' ? `🌸 Built ${b.name}!` : `⬆️ Expanded ${b.name} to Lv ${state.colony[b.id]}!`);
        }
      };
      const gBtn = document.createElement('button');
      gBtn.className = 'act-btn';
      gBtn.textContent = maxed ? 'MAX ✓' : `${cost.toLocaleString()}g`;
      gBtn.disabled = maxed || state.gold < cost;
      gBtn.addEventListener('click', () => runBuy(false));
      bWrap.appendChild(gBtn);
      if (!maxed) {
        const dBtn = document.createElement('button');
        dBtn.className = 'act-btn';
        dBtn.style.cssText = 'background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;padding:5px 8px;font-size:11px;';
        dBtn.textContent = `💎 ${dCost}`;
        dBtn.disabled = state.diamonds < dCost;
        dBtn.addEventListener('click', () => runBuy(true));
        bWrap.appendChild(dBtn);
      }
      card.append(info, bWrap);
      dList.appendChild(card);
    }
  };

  collectBtn.addEventListener('click', () => {
    const got = collectColonyGold();
    if (got > 0) {
      sfx.coin();
      burst3D(0, 1.5, 0, 0xfde047, 18);
      showToast(`💰 Collected +${got.toLocaleString()}g from your Colony!`);
      refreshUI();
      onHudUpdate();
    }
  });

  syncBuildings();
  refreshUI();
  showToast('Tap any glowing plot or beach chest on your Anime Island!');

  let lastSec = 0;
  function animate(now) {
    islandRaf = requestAnimationFrame(animate);
    const t = now * 0.001;
    if (!dragging && popCard.style.display === 'none') yaw += 0.0018;

    for (let i = 0; i < oceanPos.count; i++) {
      const ox = oceanPos.getX(i), oz = oceanPos.getZ(i);
      oceanPos.setY(i, oceanBaseY[i] + Math.sin(ox * 0.28 + t * 1.8) * 0.09 + Math.cos(oz * 0.25 + t * 1.4) * 0.08);
    }
    oceanPos.needsUpdate = true;
    foamRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.018);

    boat.position.y = -0.05 + Math.sin(t * 2.4) * 0.08;
    boat.rotation.z = Math.sin(t * 1.9) * 0.06;
    swayObjects.forEach((cr, i) => { cr.rotation.z = Math.sin(t * 1.6 + i) * 0.07; });

    // Drifting Pink Sakura Petals
    petals.forEach((p) => {
      p.m.position.x += p.sp;
      p.m.position.y -= p.sp * 0.55;
      p.m.position.z += Math.sin(t + p.off) * 0.01;
      p.m.rotation.x += 0.04; p.m.rotation.y += 0.05;
      if (p.m.position.y < 0.2 || p.m.position.x > 11) {
        p.m.position.set(-10 + Math.random() * 14, 5.5 + Math.random() * 2.5, (Math.random() - 0.5) * 16);
      }
    });

    clouds.forEach((c) => { c.position.x += 0.012; if (c.position.x > 28) c.position.x = -28; });
    birds.forEach((b) => {
      const a = now * b.sp + b.off;
      b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(a * 2) * 0.25, Math.sin(a) * b.r);
      b.g.rotation.y = -a;
      const flap = Math.sin(now * 0.014 + b.off) * 0.55;
      b.wL.rotation.z = flap; b.wR.rotation.z = -flap;
    });

    if (chestGroup.visible) chestGroup.rotation.y = t * 1.4;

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

    buildingsGroup.traverse((obj) => {
      if (obj.name === 'spinY') obj.rotation.y = t * 1.8;
      if (obj.name === 'spinZ') obj.rotation.z = -t * 3.5;
      if (obj.name === 'spinX') obj.rotation.x = t * 8;
      if (obj.name === 'pulse') obj.scale.setScalar(0.9 + Math.sin(t * 7) * 0.16);
    });

    for (let i = fxParts.length - 1; i >= 0; i--) {
      const p = fxParts[i];
      p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz;
      p.vy -= 0.008;
      p.m.rotation.y += 0.2;
      if (--p.life <= 0) { scene.remove(p.m); fxParts.splice(i, 1); }
    }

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
