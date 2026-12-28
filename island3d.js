import * as THREE from 'three';
import {
  COLONY_BUILDINGS, MYTHIC_BUILDINGS, state, colonyBuildingCost, getColonySummary,
  pendingColonyGold, collectColonyGold, buyColonyBuilding, diamondCost, saveState, addGold,
  isMythicUnlocked, mythicBuildingCost, buyMythicBuilding, getMythicSummary,
  pendingMythicDiamonds, collectMythicDiamonds
} from './economy.js?v=13';
import { sfx } from './sfx.js?v=1';

let islandRenderer = null;
let islandRaf = null;
let currentIsland = 'sakura'; // 'sakura' | 'celestial'

export function disposeIsland() {
  if (islandRaf) { cancelAnimationFrame(islandRaf); islandRaf = null; }
  if (islandRenderer) { islandRenderer.dispose(); islandRenderer = null; }
}

// --- PROCEDURAL HIGH-RES CANVAS TEXTURES ---
function makeToonGradient() {
  const data = new Uint8Array([
    105, 108, 128, 255,
    162, 166, 184, 255,
    220, 224, 236, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeGrassTexture(celestial = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = celestial ? '#312e81' : '#2fd65b';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.fillStyle = celestial
      ? (Math.random() < 0.5 ? 'rgba(56,189,248,0.35)' : 'rgba(217,70,239,0.3)')
      : (Math.random() < 0.65 ? 'rgba(22,163,74,0.45)' : 'rgba(134,239,172,0.45)');
    ctx.fillRect(x, y, 3, 7);
  }
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = celestial ? '#fde047' : (Math.random() < 0.5 ? '#ff99cc' : '#fef08a');
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoofTileTexture(hexStr) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hexStr;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 128; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
    for (let x = (y % 32 === 0 ? 0 : 8); x < 128; x += 16) {
      ctx.beginPath(); ctx.arc(x, y + 8, 8, 0, Math.PI); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShojiTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 60, 60);
  for (let i = 16; i < 64; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyDome(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Curved Japanese Pagoda Roof using LatheGeometry
function makeCurvedRoofGeo(radius = 0.85, height = 0.5) {
  const pts = [
    new THREE.Vector2(0.01, height),
    new THREE.Vector2(radius * 0.25, height * 0.72),
    new THREE.Vector2(radius * 0.58, height * 0.34),
    new THREE.Vector2(radius * 0.9, height * 0.08),
    new THREE.Vector2(radius * 1.08, height * 0.14),
    new THREE.Vector2(radius * 0.95, 0)
  ];
  return new THREE.LatheGeometry(pts, 4);
}

const INK_MAT = new THREE.MeshBasicMaterial({ color: 0x161c33, side: THREE.BackSide });

function islandHeight(x, z, celestial = false) {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(z, x);
  if (celestial) {
    const coastR = 8.8 + Math.sin(ang * 4) * 0.7;
    if (r > coastR + 1.2) return -2.2;
    const t = Math.max(0, Math.min(1, (coastR + 0.9 - r) / 2.6));
    return -1.8 + (t * t * (3 - 2 * t)) * 2.55 + Math.cos(x * 0.4) * Math.sin(z * 0.4) * 0.14;
  }
  const coastR = 9.6 + Math.sin(ang * 3 + 0.5) * 0.85 + Math.cos(ang * 5 - 0.8) * 0.45;
  if (r > coastR + 1.8) return -1.3;
  const t = Math.max(0, Math.min(1, (coastR + 1.4 - r) / 3.4));
  let h = -1.2 + (t * t * (3 - 2 * t)) * 2.05;
  if (r < coastR - 1.2) h += Math.sin(x * 0.35) * Math.cos(z * 0.35) * 0.15;
  const mDist = Math.hypot(x - 0.5, z + 7.8);
  if (mDist < 4.8) {
    const mt = 1 - mDist / 4.8;
    h += mt * mt * 3.3;
  }
  return h;
}

function makeSakuraTree(toonGrad, scale = 1, crystal = false) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshToonMaterial({ color: crystal ? 0x312e81 : 0x5c3324, gradientMap: toonGrad });
  const c1 = new THREE.MeshToonMaterial({ color: crystal ? 0x38bdf8 : 0xff7eb9, emissive: crystal ? 0x0284c7 : 0x000000, emissiveIntensity: crystal ? 0.55 : 0, gradientMap: toonGrad });
  const c2 = new THREE.MeshToonMaterial({ color: crystal ? 0xe879f9 : 0xffb8dc, emissive: crystal ? 0xa21caf : 0x000000, emissiveIntensity: crystal ? 0.45 : 0, gradientMap: toonGrad });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.17, 1.25, 8), trunkMat);
  trunk.position.y = 0.62; trunk.rotation.z = 0.08; trunk.castShadow = true;
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.65, 6), trunkMat);
  branch.position.set(-0.22, 0.95, 0.08); branch.rotation.z = 0.65;
  g.add(trunk, branch);

  const crown = new THREE.Group();
  crown.position.set(0.06, 1.32, 0);
  crown.name = 'sway';
  [[0, 0.25, 0, 0.58, c1], [-0.4, 0.04, 0.22, 0.44, c2], [0.42, 0.08, -0.18, 0.46, c2], [0.1, 0.14, 0.38, 0.4, c1], [-0.15, 0.35, -0.25, 0.38, c2]].forEach(([x, y, z, r, m]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
    puff.position.set(x, y, z); puff.castShadow = true;
    crown.add(puff);
  });
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

function makeToriiGate(toonGrad) {
  const g = new THREE.Group();
  const red = new THREE.MeshToonMaterial({ color: 0xff2a3c, gradientMap: toonGrad });
  const dark = new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad });
  [-0.58, 0.58].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 10), red);
    p.position.set(x, 0.88, 0); p.castShadow = true; g.add(p);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 10), dark);
    foot.position.set(x, 0.12, 0); g.add(foot);
  });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), red); lower.position.y = 1.38;
  const topRed = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.15, 0.2), red); topRed.position.y = 1.72;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.1, 0.26), dark); topCap.position.y = 1.83;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.08), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.6 }));
  plaque.position.set(0, 1.54, 0.06);
  g.add(lower, topRed, topCap, plaque);
  return g;
}

function makeStoneLantern(toonGrad, windowMats) {
  const g = new THREE.Group();
  const stone = new THREE.MeshToonMaterial({ color: 0xcbd5e1, gradientMap: toonGrad });
  const glow = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xffb703, emissiveIntensity: 0.85 });
  windowMats.push(glow);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.48, 8), stone); post.position.y = 0.24;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), glow); box.position.y = 0.55;
  const roof = new THREE.Mesh(makeCurvedRoofGeo(0.24, 0.16), stone); roof.position.y = 0.63; roof.rotation.y = Math.PI / 4;
  g.add(post, box, roof);
  return g;
}

function buildAnimeStructure(id, lvl, toonGrad, shojiTex, roofRedTex, roofBlueTex, roofGoldTex, windowMats) {
  const g = new THREE.Group();
  const toon = (c, em = 0x000000, ei = 0.55, map = null) =>
    new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad, map, emissive: em, emissiveIntensity: em ? ei : 0 });

  const winMat = new THREE.MeshStandardMaterial({ map: shojiTex, emissive: 0xffbe0b, emissiveIntensity: 0.45, roughness: 0.25 });
  windowMats.push(winMat);
  const redRoof = toon(0xffffff, 0x000000, 0, roofRedTex);
  const blueRoof = toon(0xffffff, 0x000000, 0, roofBlueTex);
  const goldRoof = toon(0xffffff, 0xf59e0b, 0.35, roofGoldTex);

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, outline = false) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    if (outline) {
      const ink = new THREE.Mesh(geo, INK_MAT);
      ink.scale.setScalar(1.038);
      mesh.add(ink);
    }
    g.add(mesh);
    return mesh;
  };

  add(new THREE.CylinderGeometry(1.02, 1.18, 0.28, 16), toon(0x94a3b8), 0, 0.04, 0);
  add(new THREE.CylinderGeometry(0.96, 1.0, 0.06, 16), toon(0x78350f), 0, 0.2, 0);

  if (id === 'camp') {
    add(new THREE.ConeGeometry(0.5, 0.72, 6), toon(0xff9f0a), -0.32, 0.56, 0.12, 0, 0, 0, true);
    const fire = add(new THREE.ConeGeometry(0.16, 0.38, 7), toon(0xff5500, 0xff5500, 1.1), 0.25, 0.38, 0.22);
    fire.name = 'pulse';
  } else if (id === 'lumber') {
    add(new THREE.BoxGeometry(1.05, 0.65, 0.82), toon(0xb45309), 0, 0.52, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.92, 0.48), redRoof, 0, 0.84, 0, 0, Math.PI / 4, 0, true);
    const saw = add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), toon(0xf1f5f9), 0.58, 0.48, 0, 0, 0, Math.PI / 2);
    saw.name = 'spinX';
  } else if (id === 'water') {
    [[-0.25,-0.25],[0.25,-0.25],[-0.25,0.25],[0.25,0.25]].forEach(([x,z]) => add(new THREE.CylinderGeometry(0.055,0.065,0.95,8), toon(0x78350f), x, 0.64, z));
    add(new THREE.CylinderGeometry(0.46, 0.46, 0.64, 16), toon(0x00b4ff), 0, 1.32, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.6, 0.38), blueRoof, 0, 1.62, 0, 0, Math.PI / 4, 0, true);
  } else if (id === 'cottages') {
    add(new THREE.BoxGeometry(0.68, 0.56, 0.6), toon(0xfffbeb), -0.22, 0.48, 0.1, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.62, 0.4), redRoof, -0.22, 0.74, 0.1, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.24, 0.22, 0.04), winMat, -0.22, 0.48, 0.41);
  } else if (id === 'store') {
    add(new THREE.BoxGeometry(1.16, 0.74, 0.86), toon(0xfffbeb), 0, 0.58, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(1.02, 0.46), redRoof, 0, 0.94, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.32, 0.26, 0.05), winMat, -0.3, 0.52, 0.44);
    add(new THREE.BoxGeometry(0.32, 0.26, 0.05), winMat,  0.3, 0.52, 0.44);
  } else if (id === 'forge') {
    add(new THREE.BoxGeometry(1.1, 0.72, 0.88), toon(0x475569), 0, 0.56, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.95, 0.42), blueRoof, 0, 0.9, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.CylinderGeometry(0.16, 0.22, 1.0, 10), toon(0x334155), 0.36, 1.25, -0.18);
    const glow = add(new THREE.BoxGeometry(0.42, 0.34, 0.1), toon(0xff5500, 0xff5500, 1.25), -0.16, 0.42, 0.45);
    glow.name = 'pulse';
  } else if (id === 'farm') {
    add(new THREE.BoxGeometry(1.28, 0.22, 0.9), toon(0x78716c), 0, 0.3, 0);
    const glass = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.1 });
    add(new THREE.CylinderGeometry(0.44, 0.44, 1.18, 16, 1, false, 0, Math.PI), glass, 0, 0.42, 0, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.98, 0.22, 0.52), toon(0x00ff7f), 0, 0.46, 0);
  } else if (id === 'wind') {
    add(new THREE.CylinderGeometry(0.08, 0.15, 1.9, 12), toon(0xffffff), 0, 1.14, 0, 0, 0, 0, true);
    const hub = new THREE.Group(); hub.position.set(0, 2.02, 0.12); hub.name = 'spinZ';
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.03), toon(0xe0f2fe));
      bl.position.y = 0.4;
      const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3; pv.add(bl); hub.add(pv);
    }
    g.add(hub);
  } else if (id === 'lighthouse') {
    add(new THREE.CylinderGeometry(0.28, 0.44, 1.8, 16), toon(0xffffff), 0, 1.08, 0, 0, 0, 0, true);
    add(new THREE.CylinderGeometry(0.35, 0.39, 0.38, 16), toon(0xff2a3c), 0, 1.16, 0);
    add(makeCurvedRoofGeo(0.44, 0.38), redRoof, 0, 1.98, 0, 0, Math.PI / 4, 0, true);
    const bp = new THREE.Group(); bp.position.set(0, 1.95, 0); bp.name = 'spinY';
    bp.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), toon(0xfef08a, 0xfde047, 1.4)));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
    cone.rotation.z = -Math.PI / 2; cone.position.x = 1.4; bp.add(cone); g.add(bp);
  } else if (id === 'academy') {
    add(new THREE.CylinderGeometry(0.68, 0.74, 0.85, 18), toon(0xf8fafc), 0, 0.62, 0, 0, 0, 0, true);
    add(new THREE.SphereGeometry(0.66, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x7c3aed, 0x6366f1, 0.55), 0, 1.04, 0, 0, 0, 0, true);
    const orb = add(new THREE.OctahedronGeometry(0.24, 0), toon(0x00e5ff, 0x00e5ff, 1.3), 0, 1.92, 0);
    orb.name = 'spinY';
  } else if (id === 'palace') {
    add(new THREE.BoxGeometry(1.48, 1.02, 1.04), toon(0x7e22ce), 0, 0.7, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(1.24, 0.5), goldRoof, 0, 1.18, 0, 0, Math.PI / 4, 0, true);
    const sign = add(new THREE.OctahedronGeometry(0.32, 0), toon(0xff2e63, 0xff2e63, 1.25), 0, 1.92, 0);
    sign.name = 'spinY';
  } else if (id === 'spaceport') {
    add(new THREE.CylinderGeometry(0.88, 0.98, 0.18, 16), toon(0x475569), 0, 0.28, 0);
    add(new THREE.CylinderGeometry(0.23, 0.3, 1.42, 14), toon(0xffffff), 0, 1.06, 0, 0, 0, 0, true);
    add(new THREE.ConeGeometry(0.23, 0.56, 14), toon(0xff2a3c), 0, 2.02, 0, 0, 0, 0, true);
  } else if (id === 'citadel') {
    add(new THREE.BoxGeometry(1.4, 0.88, 1.4), toon(0xffffff), 0, 0.64, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(1.28, 0.54), goldRoof, 0, 1.06, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.4, 0.32, 0.05), winMat, 0, 0.64, 0.71);
  } else {
    const wallCol = id === 'clinic' ? 0xffffff : id === 'saloon' ? 0x92400e : id === 'refinery' ? 0x334155 : id === 'bank' ? 0xfef3c7 : 0xfffbeb;
    const roofM = (id === 'bank' || id === 'saloon') ? goldRoof : (id === 'fort' || id === 'solar' || id === 'refinery') ? blueRoof : redRoof;
    add(new THREE.BoxGeometry(1.18, 0.82, 0.92), toon(wallCol), 0, 0.6, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(1.06, 0.48), roofM, 0, 1.0, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.32, 0.28, 0.05), winMat, -0.28, 0.58, 0.47);
    add(new THREE.BoxGeometry(0.32, 0.28, 0.05), winMat,  0.28, 0.58, 0.47);
    if (id === 'refinery') {
      const gem = add(new THREE.OctahedronGeometry(0.34, 0), toon(0x00e5ff, 0x00e5ff, 1.2), 0, 1.78, 0);
      gem.name = 'spinY';
    }
    if (id === 'resort') {
      add(new THREE.BoxGeometry(1.1, 0.1, 0.58), toon(0x00e5ff, 0x00b4ff, 0.75), 0, 0.24, 0.72);
    }
  }

  if (lvl >= 2) {
    add(new THREE.BoxGeometry(0.6, 0.54, 0.62), toon(0xfffbeb), 0.86, 0.48, 0.16, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.58, 0.34), redRoof, 0.86, 0.74, 0.16, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.22, 0.2, 0.04), winMat, 0.86, 0.48, 0.48);
  }
  if (lvl >= 3) {
    add(new THREE.BoxGeometry(0.78, 0.56, 0.78), toon(0xfffbeb), 0, 1.38, 0, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.84, 0.44), goldRoof, 0, 1.64, 0, 0, Math.PI / 4, 0, true);
    add(new THREE.BoxGeometry(0.26, 0.22, 0.05), winMat, 0, 1.38, 0.4);
    const l1 = makeStoneLantern(toonGrad, windowMats); l1.position.set(-0.78, 0.2, 0.72);
    const l2 = makeStoneLantern(toonGrad, windowMats); l2.position.set( 0.78, 0.2, 0.72);
    g.add(l1, l2);
  }
  if (lvl >= 4) {
    add(new THREE.BoxGeometry(0.58, 0.56, 0.6), toon(0xe0f2fe), -0.86, 0.48, -0.16, 0, 0, 0, true);
    add(makeCurvedRoofGeo(0.56, 0.34), blueRoof, -0.86, 0.74, -0.16, 0, Math.PI / 4, 0, true);
    [-0.95, 0.95].forEach((bx) => {
      add(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), toon(0x78350f), bx, 0.82, 0.58);
      add(new THREE.BoxGeometry(0.26, 0.48, 0.04), toon(0xff2e63, 0xff2e63, 0.45), bx + 0.13, 1.18, 0.58);
    });
  }
  if (lvl >= 5) {
    add(new THREE.ConeGeometry(0.42, 0.72, 6), toon(0xfde047, 0xf59e0b, 0.7), 0, 2.38, 0, 0, 0, 0, true);
    const crystal = add(new THREE.OctahedronGeometry(0.28, 0), toon(0x00e5ff, 0x00e5ff, 1.35), 0, 3.05, 0);
    crystal.name = 'spinY';
    const miniSakura = makeSakuraTree(toonGrad, 0.5);
    miniSakura.position.set(-0.96, 0.2, 0.62);
    g.add(miniSakura);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.28, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    halo.position.y = 0.24;
    g.add(halo);
  }
  return g;
}

// Spectacular Mythic Crystal & Gold Monuments for Island #2 (Celestial Dragon Isle)!
function buildMythicMonument(id, lvl, toonGrad, roofGoldTex) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.18 });
  const crysCol = id === 'm_dragon' ? 0xff2e63 : id === 'm_breaker' ? 0xff7b00 : id === 'm_astral' ? 0x00e5ff : id === 'm_chronos' ? 0xd946ef : 0x38bdf8;
  const crysMat = new THREE.MeshStandardMaterial({ color: crysCol, emissive: crysCol, emissiveIntensity: 1.0, metalness: 0.4, roughness: 0.1 });
  const darkMarble = new THREE.MeshToonMaterial({ color: 0x1e1b4b, gradientMap: toonGrad });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.34, 8), darkMarble);
  dais.position.y = 0.17; dais.castShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.06, 8, 32), goldMat);
  trim.rotation.x = Math.PI / 2; trim.position.y = 0.34;
  g.add(dais, trim);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.3 + lvl * 0.25, 8), goldMat);
    p.position.set(Math.cos(a) * 0.85, 0.85 + lvl * 0.12, Math.sin(a) * 0.85);
    p.castShadow = true;
    g.add(p);
  }

  const roof = new THREE.Mesh(makeCurvedRoofGeo(1.42, 0.72), new THREE.MeshStandardMaterial({ map: roofGoldTex, color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.3, metalness: 0.7, roughness: 0.2 }));
  roof.position.y = 1.48 + lvl * 0.25; roof.rotation.y = Math.PI / 4;
  g.add(roof);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 + lvl * 0.1, 0), crysMat);
  core.position.y = 1.15; core.name = 'spinY';
  g.add(core);

  for (let r = 0; r < lvl; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9 + r * 0.28, 0.045, 10, 32), crysMat);
    ring.position.y = 2.45 + r * 0.35;
    ring.rotation.x = Math.PI / 3 * (r + 1);
    ring.name = 'spinY';
    g.add(ring);
  }
  return g;
}

export function renderIslandView(container, onHudUpdate) {
  disposeIsland();
  container.innerHTML = '';
  const isCel = currentIsland === 'celestial';

  const wrap = document.createElement('div');
  wrap.style.cssText = `position:relative;width:100%;height:100%;overflow:hidden;border-radius:10px;background:${isCel ? '#1e1044' : '#00a8ff'};`;

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
  wrap.appendChild(canvas);

  const topLeft = document.createElement('div');
  topLeft.style.cssText = 'position:absolute;top:8px;left:8px;z-index:5;display:flex;flex-direction:column;gap:5px;';

  const swRow = document.createElement('div');
  swRow.style.cssText = 'display:flex;gap:4px;';
  [['sakura', '🌸 Sakura Isle'], ['celestial', '🌌 Celestial (💎)']].forEach(([id, lbl]) => {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = currentIsland === id
      ? 'padding:5px 9px;border-radius:9px;border:1px solid #fde047;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;font-weight:900;font-size:11px;'
      : 'padding:5px 9px;border-radius:9px;border:1px solid #38bdf8;background:rgba(15,23,42,0.86);color:#e2e8f0;font-weight:800;font-size:11px;';
    b.addEventListener('click', () => {
      if (currentIsland !== id) {
        currentIsland = id;
        sfx.coin();
        renderIslandView(container, onHudUpdate);
      }
    });
    swRow.appendChild(b);
  });
  const badge = document.createElement('div');
  badge.style.cssText = 'background:rgba(15,23,42,0.85);backdrop-filter:blur(6px);border:1px solid #38bdf8;border-radius:10px;padding:5px 9px;font-size:11px;font-weight:700;color:#f8fafc;pointer-events:none;line-height:1.35;';
  topLeft.append(swRow, badge);
  wrap.appendChild(topLeft);

  const ctrlBox = document.createElement('div');
  ctrlBox.style.cssText = 'position:absolute;top:8px;right:8px;z-index:5;display:flex;gap:5px;';
  const mkBtn = (txt) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.style.cssText = 'min-width:32px;height:32px;padding:0 7px;border-radius:9px;border:1px solid #38bdf8;background:rgba(15,23,42,0.86);color:#fff;font-weight:800;font-size:14px;';
    return b;
  };
  const skyBtn = mkBtn(isCel ? '🌌' : '☀️');
  const zIn = mkBtn('+');
  const zOut = mkBtn('−');
  ctrlBox.append(skyBtn, zIn, zOut);
  wrap.appendChild(ctrlBox);

  const toast = document.createElement('div');
  toast.style.cssText = 'position:absolute;top:76px;left:50%;transform:translateX(-50%);z-index:6;background:rgba(15,23,42,0.92);border:1px solid #fbbf24;color:#fde047;font-size:12px;font-weight:800;padding:6px 12px;border-radius:999px;display:none;white-space:nowrap;';
  wrap.appendChild(toast);
  let toastTimer = null;
  const showToast = (txt) => {
    toast.textContent = txt; toast.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 2500);
  };

  const bottomBar = document.createElement('div');
  bottomBar.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;gap:6px;align-items:center;';
  const collectBtn = document.createElement('button');
  collectBtn.className = 'act-btn';
  collectBtn.style.cssText = isCel
    ? 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;'
    : 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;';
  const menuBtn = document.createElement('button');
  menuBtn.className = 'act-btn';
  menuBtn.style.cssText = isCel
    ? 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#e879f9,#9333ea);color:#fff;'
    : 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#00ff9d,#10b981);color:#03150e;';
  menuBtn.textContent = isCel ? '💎 Mythic Wonders (8)' : '🏗️ Build / Upgrade (20)';
  bottomBar.append(collectBtn, menuBtn);
  wrap.appendChild(bottomBar);

  const popCard = document.createElement('div');
  popCard.style.cssText = 'position:absolute;left:10px;right:10px;bottom:58px;z-index:7;display:none;background:rgba(15,23,42,0.96);border:2px solid #fbbf24;border-radius:14px;padding:11px 12px;box-shadow:0 8px 24px rgba(0,0,0,0.7);';
  wrap.appendChild(popCard);

  const drawer = document.createElement('div');
  drawer.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:70%;z-index:8;display:none;flex-direction:column;background:rgba(11,14,23,0.97);border-top:2px solid #38bdf8;border-radius:16px 16px 0 0;padding:10px;';
  const dHead = document.createElement('div');
  dHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;';
  dHead.innerHTML = isCel
    ? '<strong style="color:#e879f9;font-size:14px;">🌌 Celestial Mythic Wonders (💎 Diamonds Only)</strong>'
    : '<strong style="color:#fde047;font-size:14px;">🌸 Sakura Colony Buildings (Starts 2,000g)</strong>';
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

  const toonGrad = makeToonGradient();
  const shojiTex = makeShojiTexture();
  const roofRedTex = makeRoofTileTexture('#e11d48');
  const roofBlueTex = makeRoofTileTexture('#1d4ed8');
  const roofGoldTex = makeRoofTileTexture('#d97706');
  const grassTex = makeGrassTexture(isCel);

  const scene = new THREE.Scene();
  const skyModes = isCel
    ? [
        { icon: '🌌', top: '#090524', mid: '#3b0764', bot: '#0284c7', fog: 0x1e1b4b, sunCol: 0x7dd3fc, sunInt: 1.85, hemiSky: 0xe879f9, hemiGnd: 0x38bdf8, hemiInt: 1.15, winEm: 1.3 },
        { icon: '✨', top: '#1e1b4b', mid: '#7e22ce', bot: '#fde047', fog: 0x3b0764, sunCol: 0xfde047, sunInt: 2.0,  hemiSky: 0xfef08a, hemiGnd: 0x6366f1, hemiInt: 1.2,  winEm: 1.5 }
      ]
    : [
        { icon: '☀️', top: '#0284c7', mid: '#38bdf8', bot: '#fef9c3', fog: 0x7dd3fc, sunCol: 0xffffff, sunInt: 1.95, hemiSky: 0xe0f2fe, hemiGnd: 0xfef08a, hemiInt: 1.18, winEm: 0.45 },
        { icon: '🌅', top: '#4c1d95', mid: '#ff5e7e', bot: '#fde047', fog: 0xffb3c6, sunCol: 0xffe4b5, sunInt: 1.7,  hemiSky: 0xff8fa3, hemiGnd: 0x92400e, hemiInt: 0.95, winEm: 1.0 },
        { icon: '🌙', top: '#090d24', mid: '#1e1b4b', bot: '#312e81', fog: 0x1e1b4b, sunCol: 0xbae6fd, sunInt: 0.95, hemiSky: 0x6366f1, hemiGnd: 0x1e293b, hemiInt: 0.85, winEm: 1.65 }
      ];
  let skyIdx = 0;

  const skyDomeMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(75, 24, 16), skyDomeMat);
  scene.add(skyDome);

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 160);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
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

  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 16), new THREE.MeshBasicMaterial({ color: isCel ? 0xe879f9 : 0xfef08a }));
  sunOrb.position.set(24, 24, -36);
  scene.add(sunOrb);

  const windowMats = [];
  const applySky = () => {
    const s = skyModes[skyIdx];
    skyBtn.textContent = s.icon;
    skyDomeMat.map = makeSkyDome(s.top, s.mid, s.bot);
    skyDomeMat.needsUpdate = true;
    scene.fog = new THREE.FogExp2(s.fog, 0.0085);
    sun.color.setHex(s.sunCol); sun.intensity = s.sunInt;
    hemi.color.setHex(s.hemiSky); hemi.groundColor.setHex(s.hemiGnd); hemi.intensity = s.hemiInt;
    windowMats.forEach((m) => { m.emissiveIntensity = s.winEm; });
  };
  skyBtn.addEventListener('click', () => { skyIdx = (skyIdx + 1) % skyModes.length; applySky(); });

  const oceanGeo = new THREE.PlaneGeometry(120, 120, 40, 40);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const oceanBaseY = new Float32Array(oceanPos.count);
  for (let i = 0; i < oceanPos.count; i++) oceanBaseY[i] = oceanPos.getY(i);
  const ocean = new THREE.Mesh(
    oceanGeo,
    new THREE.MeshStandardMaterial({
      color: isCel ? 0x1e1b4b : 0x00a8ff,
      emissive: isCel ? 0x3b0764 : 0x0066aa,
      emissiveIntensity: isCel ? 0.55 : 0.25,
      metalness: 0.35, roughness: 0.2
    })
  );
  ocean.position.y = isCel ? -2.4 : -0.18;
  ocean.receiveShadow = true;
  scene.add(ocean);

  const terrGeo = new THREE.PlaneGeometry(24, 24, 62, 62);
  terrGeo.rotateX(-Math.PI / 2);
  const tPos = terrGeo.attributes.position;
  const colors = [];
  const cDeep = new THREE.Color(isCel ? 0x38bdf8 : 0x00f5ff);
  const cSand = new THREE.Color(isCel ? 0xe879f9 : 0xffe985);
  const cGrass = new THREE.Color(isCel ? 0x6366f1 : 0xffffff);
  const cRock = new THREE.Color(isCel ? 0xfde047 : 0x94a3b8);

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i), z = tPos.getZ(i);
    const h = islandHeight(x, z, isCel);
    tPos.setY(i, h);
    let col;
    if (h < -0.15) col = cDeep;
    else if (h < 0.42) col = cSand;
    else if (h < 1.3) col = cGrass;
    else col = cRock;
    colors.push(col.r, col.g, col.b);
  }
  terrGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrGeo,
    new THREE.MeshToonMaterial({ map: grassTex, vertexColors: true, gradientMap: toonGrad })
  );
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  scene.add(terrain);

  let auroraRing = null;
  if (isCel) {
    const under = new THREE.Mesh(new THREE.ConeGeometry(9.0, 6.5, 16), new THREE.MeshToonMaterial({ color: 0x1e1b4b, gradientMap: toonGrad }));
    under.rotation.x = Math.PI; under.position.y = -3.4;
    scene.add(under);
    auroraRing = new THREE.Mesh(
      new THREE.TorusGeometry(11.6, 0.14, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.72 })
    );
    auroraRing.rotation.x = Math.PI / 2.2;
    auroraRing.position.y = 1.6;
    scene.add(auroraRing);
  } else {
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.75, 0.08, 24),
      new THREE.MeshToonMaterial({ color: 0xd6d3d1, gradientMap: toonGrad })
    );
    plaza.position.set(0, islandHeight(0, 0) + 0.02, 0.4);
    scene.add(plaza);

    const torii = makeToriiGate(toonGrad);
    torii.position.set(6.4, islandHeight(6.4, 2.8) - 0.04, 2.8);
    torii.rotation.y = Math.PI / 2;
    scene.add(torii);

    const dock = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.96), new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: toonGrad }));
    dock.position.set(9.5, 0.16, 2.2); dock.castShadow = true;
    scene.add(dock);

    const waterfall = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 2.8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.88 })
    );
    waterfall.position.set(1.6, 1.55, -5.8); waterfall.rotation.x = -0.35;
    scene.add(waterfall);
  }

  const swayObjects = [];
  const treeCoords = [[-7.8, 2.2, 1.15], [-6.8, -5.6, 1.05], [7.5, -2.5, 1.2], [5.8, 6.2, 1.0], [-1.5, 7.6, 1.1], [8.2, 0.4, 0.95], [-8.0, -0.5, 1.1], [-2.5, -6.8, 1.0]];
  treeCoords.forEach(([px, pz, sc]) => {
    const tree = makeSakuraTree(toonGrad, sc, isCel);
    tree.position.set(px, islandHeight(px, pz, isCel) - 0.05, pz);
    tree.rotation.y = Math.random() * Math.PI * 2;
    scene.add(tree);
    const cr = tree.getObjectByName('sway');
    if (cr) swayObjects.push(cr);
  });

  const petals = [];
  const petalGeo = new THREE.PlaneGeometry(0.15, 0.11);
  const petalMat = new THREE.MeshBasicMaterial({ color: isCel ? 0x38bdf8 : 0xffb3d9, side: THREE.DoubleSide });
  for (let i = 0; i < 48; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set((Math.random() - 0.5) * 18, 1 + Math.random() * 6, (Math.random() - 0.5) * 18);
    scene.add(p);
    petals.push({ m: p, sp: 0.015 + Math.random() * 0.015, off: Math.random() * 10 });
  }

  const chestGroup = new THREE.Group();
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.46), new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: toonGrad }));
  chestBox.position.y = 0.22;
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.11, 0.48), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, metalness: 0.8 }));
  chestTrim.position.y = 0.36;
  chestGroup.add(chestBox, chestTrim);
  chestGroup.userData = { type: 'chest' };
  const placeChest = () => {
    const ang = Math.random() * Math.PI * 2, r = 8.4;
    const cx = Math.cos(ang) * r, cz = Math.sin(ang) * r;
    chestGroup.position.set(cx, islandHeight(cx, cz, false), cz);
    chestGroup.visible = !isCel;
  };
  placeChest();
  scene.add(chestGroup);

  const fxParts = [];
  const pGeo = new THREE.OctahedronGeometry(0.14, 0);
  const burst3D = (x, y, z, hex = 0xfde047, count = 20) => {
    const pMat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      m.position.set(x, y + 0.5, z);
      scene.add(m);
      fxParts.push({ m, vx: (Math.random() - 0.5) * 0.15, vy: 0.12 + Math.random() * 0.13, vz: (Math.random() - 0.5) * 0.15, life: 45 });
    }
  };

  const buildingsGroup = new THREE.Group();
  scene.add(buildingsGroup);
  let clickTargets = [];

  const syncBuildings = () => {
    while (buildingsGroup.children.length) buildingsGroup.remove(buildingsGroup.children[0]);
    windowMats.length = 0;
    clickTargets = isCel ? [] : [chestGroup];

    if (isCel) {
      for (const b of MYTHIC_BUILDINGS) {
        const [bx, bz] = b.pos;
        const by = islandHeight(bx, bz, true);
        const lvl = state.mythic[b.id] || 0;
        const unlocked = isMythicUnlocked(b);
        if (lvl > 0) {
          const mesh = buildMythicMonument(b.id, lvl, toonGrad, roofGoldTex);
          mesh.position.set(bx, by, bz);
          mesh.userData = { type: 'mythic', id: b.id };
          buildingsGroup.add(mesh);
          clickTargets.push(mesh);
        } else {
          const pad = new THREE.Group();
          pad.position.set(bx, by + 0.08, bz);
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 8), new THREE.MeshToonMaterial({ color: unlocked ? 0x1e1b4b : 0x334155, gradientMap: toonGrad }));
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.62, 0.78, 24).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: unlocked ? 0x00e5ff : 0xf43f5e, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
          );
          ring.position.y = 0.09;
          const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: unlocked ? 0x00e5ff : 0xf43f5e, emissive: unlocked ? 0x0284c7 : 0xbe123c, emissiveIntensity: 1.0 }));
          marker.position.y = 0.6; marker.name = 'spinY';
          pad.add(disc, ring, marker);
          pad.userData = { type: 'mythic', id: b.id };
          buildingsGroup.add(pad);
          clickTargets.push(pad);
        }
      }
    } else {
      for (const b of COLONY_BUILDINGS) {
        const [bx, bz] = b.pos;
        const by = islandHeight(bx, bz, false);
        const lvl = state.colony[b.id] || 0;
        if (lvl > 0) {
          const mesh = buildAnimeStructure(b.id, lvl, toonGrad, shojiTex, roofRedTex, roofBlueTex, roofGoldTex, windowMats);
          mesh.position.set(bx, by, bz);
          mesh.userData = { type: 'building', id: b.id };
          buildingsGroup.add(mesh);
          clickTargets.push(mesh);
        } else {
          const pad = new THREE.Group();
          pad.position.set(bx, by + 0.05, bz);
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.65, 0.1, 16), new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad }));
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.48, 0.6, 20).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: state.gold >= colonyBuildingCost(b) ? 0x00ff9d : 0xfde047, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
          );
          ring.position.y = 0.07;
          const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.95 }));
          marker.position.y = 0.48; marker.name = 'spinY';
          pad.add(disc, ring, marker);
          pad.userData = { type: 'building', id: b.id };
          buildingsGroup.add(pad);
          clickTargets.push(pad);
        }
      }
    }
    applySky();
  };

  let camTargetX = 0, camTargetZ = 0, desiredTargetX = 0, desiredTargetZ = 0;

  const openMythicPopup = (id) => {
    const b = MYTHIC_BUILDINGS.find((x) => x.id === id);
    if (!b) return;
    drawer.style.display = 'none';
    desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45;

    const lvl = state.mythic[b.id] || 0;
    const maxed = lvl >= 3;
    const unlocked = isMythicUnlocked(b);
    const curVal = state.stats[b.stat] || 0;
    const pct = Math.min(100, Math.floor((curVal / b.target) * 100));
    const cost = mythicBuildingCost(b);

    popCard.innerHTML = '';
    popCard.style.display = 'block';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-size:14px;font-weight:900;color:#e879f9;">${b.name} <span style="font-size:11px;color:#38bdf8;">${lvl === 0 ? (unlocked ? 'Unlocked!' : 'Locked') : `Lv ${lvl}/3`}</span></div>
      <div class="sub" style="color:#00ff9d;">✨ ${b.perk}</div>
      <div class="sub" style="color:${unlocked ? '#34d399' : '#fb7185'};">🏆 ${b.achLabel}: <strong>${curVal.toLocaleString()} / ${b.target.toLocaleString()} (${pct}%)</strong></div>`;
    const closeX = mkBtn('✕');
    closeX.addEventListener('click', () => { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; });
    row.append(info, closeX);

    const btn = document.createElement('button');
    btn.className = 'act-btn';
    btn.style.cssText = 'width:100%;margin-top:9px;padding:10px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;';
    btn.textContent = maxed ? 'MAX MYTHIC LV ✓' : !unlocked ? `🔒 Complete Achievement First (${pct}%)` : `${lvl === 0 ? 'Construct' : `Upgrade Lv ${lvl + 1}`} · 💎 ${cost}`;
    btn.disabled = maxed || !unlocked || state.diamonds < cost;
    btn.addEventListener('click', () => {
      const res = buyMythicBuilding(b.id);
      if (res === 'built' || res === 'upgraded') {
        sfx.jackpot();
        burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], true), b.pos[1], 0x00e5ff, 30);
        syncBuildings(); refreshUI(); onHudUpdate(); openMythicPopup(b.id);
        showToast(`🌌 ${b.name} Lv ${state.mythic[b.id]} Awakened!`);
      }
    });
    popCard.append(row, btn);
  };

  const openBuildingPopup = (id) => {
    const b = COLONY_BUILDINGS.find((x) => x.id === id);
    if (!b) return;
    drawer.style.display = 'none';
    desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45;

    const lvl = state.colony[b.id] || 0;
    const maxed = lvl >= 5;
    const cost = colonyBuildingCost(b);
    const dCost = diamondCost(cost);
    popCard.innerHTML = '';
    popCard.style.display = 'block';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-size:14px;font-weight:900;color:#fde047;">${b.name} <span style="font-size:11px;color:#34d399;">${lvl === 0 ? 'Empty Plot' : `Lv ${lvl}/5`}</span></div>
      <div class="sub" style="color:#38bdf8;">✨ ${b.perk}</div>
      <div class="sub">+${b.gpm}g/min · +${b.pop} Pop</div>`;
    const closeX = mkBtn('✕');
    closeX.addEventListener('click', () => { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; });
    row.append(info, closeX);

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:6px;margin-top:9px;';
    const doBuy = (useDia) => {
      const res = buyColonyBuilding(b.id, useDia);
      if (res === 'built' || res === 'upgraded') {
        sfx.jackpot();
        burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], false), b.pos[1], useDia ? 0x00e5ff : 0xff85c0, 26);
        syncBuildings(); refreshUI(); onHudUpdate(); openBuildingPopup(b.id);
        showToast(res === 'built' ? `🌸 Built ${b.name}!` : `⬆️ Expanded ${b.name} to Lv ${state.colony[b.id]}!`);
      }
    };
    const gBtn = document.createElement('button');
    gBtn.className = 'act-btn'; gBtn.style.cssText = 'flex:1;padding:10px 6px;font-size:12px;';
    gBtn.textContent = maxed ? 'MAX LEVEL ✓' : `${lvl === 0 ? 'Build' : `Lv ${lvl + 1}`} · ${cost.toLocaleString()}g`;
    gBtn.disabled = maxed || state.gold < cost;
    gBtn.addEventListener('click', () => doBuy(false));
    btnRow.appendChild(gBtn);
    if (!maxed) {
      const dBtn = document.createElement('button');
      dBtn.className = 'act-btn'; dBtn.style.cssText = 'padding:10px 10px;font-size:12px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;';
      dBtn.textContent = `💎 ${dCost}`; dBtn.disabled = state.diamonds < dCost;
      dBtn.addEventListener('click', () => doBuy(true));
      btnRow.appendChild(dBtn);
    }
    popCard.append(row, btnRow);
  };

  let yaw = 0.55, pitch = 0.54, dist = 18.5;
  let dragging = false, downX = 0, downY = 0, lastX = 0, lastY = 0, movedPx = 0, pinchDist = 0;
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();

  zIn.addEventListener('click', () => { dist = Math.max(9.5, dist - 2.5); });
  zOut.addEventListener('click', () => { dist = Math.min(29, dist + 2.5); });

  const handleTap = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickTargets, true);
    if (!hits.length) { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; return; }
    let obj = hits[0].object;
    while (obj && !obj.userData?.type) obj = obj.parent;
    if (obj?.userData?.type === 'chest' && chestGroup.visible) {
      const bonus = 50 + getColonySummary().built * 25;
      const gotDia = Math.random() < 0.2 ? 1 : 0;
      addGold(bonus);
      if (gotDia) state.diamonds += gotDia;
      saveState(); sfx.jackpot();
      burst3D(chestGroup.position.x, chestGroup.position.y, chestGroup.position.z, gotDia ? 0x00e5ff : 0xfde047, 22);
      chestGroup.visible = false;
      showToast(gotDia ? `🎁 Beach Treasure! +${bonus}g & +1 💎!` : `🎁 Beach Treasure Found! +${bonus}g!`);
      refreshUI(); onHudUpdate();
      setTimeout(() => { if (islandRenderer && currentIsland === 'sakura') placeChest(); }, 25000);
    } else if (obj?.userData?.type === 'building') {
      sfx.coin(); openBuildingPopup(obj.userData.id);
    } else if (obj?.userData?.type === 'mythic') {
      sfx.coin(); openMythicPopup(obj.userData.id);
    }
  };

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) { pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); dragging = false; }
    else if (e.touches[0]) { dragging = true; movedPx = 0; downX = lastX = e.touches[0].clientX; downY = lastY = e.touches[0].clientY; }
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
  canvas.addEventListener('touchend', () => { if (dragging && movedPx < 10) handleTap(downX, downY); dragging = false; pinchDist = 0; });
  canvas.addEventListener('mousedown', (e) => { dragging = true; movedPx = 0; downX = lastX = e.clientX; downY = lastY = e.clientY; });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    movedPx += Math.hypot(e.clientX - lastX, e.clientY - lastY);
    yaw -= (e.clientX - lastX) * 0.009;
    pitch = Math.max(0.24, Math.min(1.12, pitch + (e.clientY - lastY) * 0.007));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => { if (dragging && movedPx < 8) handleTap(downX, downY); dragging = false; });

  const refreshUI = () => {
    dList.innerHTML = '';
    if (isCel) {
      const mSum = getMythicSummary();
      const pendDia = pendingMythicDiamonds();
      badge.innerHTML = `🌌 ${mSum.built}/${MYTHIC_BUILDINGS.length} Wonders · 💎 ${mSum.diaPerHour}/hr`;
      collectBtn.textContent = pendDia > 0 ? `💎 Collect +${pendDia} 💎` : '💎 Astral Forge Accruing...';
      collectBtn.disabled = pendDia <= 0;

      for (const b of MYTHIC_BUILDINGS) {
        const lvl = state.mythic[b.id] || 0;
        const maxed = lvl >= 3;
        const unlocked = isMythicUnlocked(b);
        const curVal = state.stats[b.stat] || 0;
        const pct = Math.min(100, Math.floor((curVal / b.target) * 100));
        const cost = mythicBuildingCost(b);

        const card = document.createElement('div');
        card.className = 'card';
        const info = document.createElement('div');
        info.innerHTML = `<div><strong>${b.name}</strong> <span style="color:${lvl ? '#00ff9d' : unlocked ? '#38bdf8' : '#fb7185'}">${lvl ? `Lv ${lvl}/3` : unlocked ? 'Ready!' : `${pct}%`}</span></div>
          <div class="sub" style="color:#00ff9d;">${b.perk}</div>
          <div class="sub" style="color:${unlocked ? '#34d399' : '#f43f5e'};">🏆 ${b.achLabel} (${curVal.toLocaleString()}/${b.target.toLocaleString()})</div>`;
        const btn = document.createElement('button');
        btn.className = 'act-btn';
        btn.style.cssText = 'background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;';
        btn.textContent = maxed ? 'MAX ✓' : !unlocked ? '🔒 Locked' : `💎 ${cost}`;
        btn.disabled = maxed || !unlocked || state.diamonds < cost;
        btn.addEventListener('click', () => {
          const res = buyMythicBuilding(b.id);
          if (res === 'built' || res === 'upgraded') {
            sfx.jackpot();
            burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], true), b.pos[1], 0x00e5ff, 30);
            syncBuildings(); refreshUI(); onHudUpdate(); drawer.style.display = 'none';
            desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45;
            showToast(`🌌 Built ${b.name} Lv ${state.mythic[b.id]}!`);
          }
        });
        card.append(info, btn);
        dList.appendChild(card);
      }
    } else {
      const sum = getColonySummary();
      const pending = pendingColonyGold();
      badge.innerHTML = `🌸 ${sum.built}/${COLONY_BUILDINGS.length} Built · 👥 ${sum.pop} Pop · <span style="color:#fbbf24;">+${sum.gpm}g/m</span>`;
      collectBtn.textContent = pending > 0 ? `💰 Collect +${pending.toLocaleString()}g` : '💰 Colony Accruing...';
      collectBtn.disabled = pending <= 0;

      for (const b of COLONY_BUILDINGS) {
        const lvl = state.colony[b.id] || 0;
        const maxed = lvl >= 5;
        const cost = colonyBuildingCost(b);
        const dCost = diamondCost(cost);
        const card = document.createElement('div');
        card.className = 'card';
        const info = document.createElement('div');
        info.innerHTML = `<div><strong>${b.name}</strong> <span style="color:${lvl ? '#34d399' : '#94a3b8'}">${lvl ? `Lv ${lvl}/5` : `[${b.cat}]`}</span></div>
          <div class="sub" style="color:#38bdf8;">${b.perk}</div>
          <div class="sub">+${b.gpm}g/m · +${b.pop} Pop</div>`;
        const bWrap = document.createElement('div');
        bWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex-shrink:0;';
        const runBuy = (useDia) => {
          const res = buyColonyBuilding(b.id, useDia);
          if (res === 'built' || res === 'upgraded') {
            sfx.jackpot();
            burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], false), b.pos[1], useDia ? 0x00e5ff : 0xff85c0, 26);
            syncBuildings(); refreshUI(); onHudUpdate(); drawer.style.display = 'none';
            desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45;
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
          dBtn.textContent = `💎 ${dCost}`; dBtn.disabled = state.diamonds < dCost;
          dBtn.addEventListener('click', () => runBuy(true));
          bWrap.appendChild(dBtn);
        }
        card.append(info, bWrap);
        dList.appendChild(card);
      }
    }
  };

  collectBtn.addEventListener('click', () => {
    if (isCel) {
      const got = collectMythicDiamonds();
      if (got > 0) { sfx.jackpot(); burst3D(0, 2, 0, 0x00e5ff, 22); showToast(`💎 Collected +${got} Diamonds!`); refreshUI(); onHudUpdate(); }
    } else {
      const got = collectColonyGold();
      if (got > 0) { sfx.coin(); burst3D(0, 1.5, 0, 0xfde047, 18); showToast(`💰 Collected +${got.toLocaleString()}g!`); refreshUI(); onHudUpdate(); }
    }
  });

  syncBuildings();
  refreshUI();

  let lastSec = 0;
  function animate(now) {
    islandRaf = requestAnimationFrame(animate);
    const t = now * 0.001;
    if (!dragging && popCard.style.display === 'none') yaw += 0.0018;

    for (let i = 0; i < oceanPos.count; i++) {
      const ox = oceanPos.getX(i), oz = oceanPos.getZ(i);
      oceanPos.setY(i, oceanBaseY[i] + Math.sin(ox * 0.28 + t * 1.8) * 0.1 + Math.cos(oz * 0.25 + t * 1.4) * 0.08);
    }
    oceanPos.needsUpdate = true;

    if (auroraRing) auroraRing.rotation.z = t * 0.22;
    swayObjects.forEach((cr, i) => { cr.rotation.z = Math.sin(t * 1.6 + i) * 0.07; });

    petals.forEach((p) => {
      p.m.position.x += p.sp;
      p.m.position.y += isCel ? p.sp * 0.4 : -p.sp * 0.55;
      p.m.rotation.x += 0.04; p.m.rotation.y += 0.05;
      if (p.m.position.y < 0.2 || p.m.position.y > 9 || p.m.position.x > 11) {
        p.m.position.set(-10 + Math.random() * 14, isCel ? 0.8 : 5.5 + Math.random() * 2.5, (Math.random() - 0.5) * 16);
      }
    });

    if (chestGroup.visible) chestGroup.rotation.y = t * 1.4;

    buildingsGroup.traverse((obj) => {
      if (obj.name === 'spinY') obj.rotation.y = t * 1.8;
      if (obj.name === 'spinZ') obj.rotation.z = -t * 3.5;
      if (obj.name === 'spinX') obj.rotation.x = t * 8;
      if (obj.name === 'pulse') obj.scale.setScalar(0.9 + Math.sin(t * 7) * 0.16);
    });

    for (let i = fxParts.length - 1; i >= 0; i--) {
      const p = fxParts[i];
      p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz;
      p.vy -= 0.008; p.m.rotation.y += 0.2;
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
      if (isCel) {
        const pd = pendingMythicDiamonds();
        collectBtn.textContent = pd > 0 ? `💎 Collect +${pd} 💎` : '💎 Astral Forge Accruing...';
        collectBtn.disabled = pd <= 0;
      } else {
        const pending = pendingColonyGold();
        collectBtn.textContent = pending > 0 ? `💰 Collect +${pending.toLocaleString()}g` : '💰 Colony Accruing...';
        collectBtn.disabled = pending <= 0;
      }
    }
  }
  islandRaf = requestAnimationFrame(animate);
}
