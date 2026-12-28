import * as THREE from 'three';
import {
  COLONY_BUILDINGS, MYTHIC_BUILDINGS, state, colonyBuildingCost, getColonySummary,
  pendingColonyGold, collectColonyGold, buyColonyBuilding, diamondCost, saveState, addGold,
  isMythicUnlocked, mythicBuildingCost, buyMythicBuilding, getMythicSummary,
  pendingMythicDiamonds, collectMythicDiamonds
} from './economy.js?v=15';
import { sfx } from './sfx.js?v=1';
import { openChloeVillaCutscene } from './story.js?v=2';

let islandRenderer = null;
let islandRaf = null;
let currentIsland = 'sakura';

export function disposeIsland() {
  if (islandRaf) { cancelAnimationFrame(islandRaf); islandRaf = null; }
  if (islandRenderer) { islandRenderer.dispose(); islandRenderer = null; }
}

function makeToonGradient() {
  const data = new Uint8Array([108,112,135,255, 168,172,192,255, 224,228,242,255, 255,255,255,255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  return tex;
}

function makeGrassTexture(celestial = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = celestial ? '#2e2b7a' : '#2dd65b'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 550; i++) {
    ctx.fillStyle = celestial ? (Math.random() < 0.5 ? 'rgba(56,189,248,0.38)' : 'rgba(217,70,239,0.32)') : (Math.random() < 0.65 ? 'rgba(22,163,74,0.45)' : 'rgba(134,239,172,0.5)');
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 8);
  }
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = celestial ? '#fde047' : (Math.random() < 0.5 ? '#ff99cc' : '#fef08a');
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(7, 7); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoofTileTexture(hexStr) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d'); ctx.fillStyle = hexStr; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
  for (let y = 0; y < 128; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
    for (let x = (y % 32 === 0 ? 0 : 8); x < 128; x += 16) { ctx.beginPath(); ctx.arc(x, y + 8, 8, 0, Math.PI); ctx.stroke(); }
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 2); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShojiTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fef08a'; ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, 60, 60);
  for (let i = 16; i < 64; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeSkyDome(topHex, midHex, botHex) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 256;
  const ctx = c.getContext('2d'), g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex); g.addColorStop(0.55, midHex); g.addColorStop(1, botHex);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeCurvedRoofGeo(radius = 0.85, height = 0.5) {
  return new THREE.LatheGeometry([
    new THREE.Vector2(0.01, height), new THREE.Vector2(radius * 0.25, height * 0.72),
    new THREE.Vector2(radius * 0.58, height * 0.34), new THREE.Vector2(radius * 0.9, height * 0.08),
    new THREE.Vector2(radius * 1.08, height * 0.14), new THREE.Vector2(radius * 0.95, 0)
  ], 4);
}

const INK_MAT = new THREE.MeshBasicMaterial({ color: 0x161c33, side: THREE.BackSide });

function islandHeight(x, z, celestial = false) {
  const r = Math.hypot(x, z), ang = Math.atan2(z, x);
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
  if (mDist < 4.8) { const mt = 1 - mDist / 4.8; h += mt * mt * 3.3; }
  return h;
}

function makeSakuraTree(toonGrad, scale = 1, crystal = false) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshToonMaterial({ color: crystal ? 0x312e81 : 0x5c3324, gradientMap: toonGrad });
  const c1 = new THREE.MeshToonMaterial({ color: crystal ? 0x38bdf8 : 0xff7eb9, emissive: crystal ? 0x0284c7 : 0x000000, emissiveIntensity: crystal ? 0.55 : 0, gradientMap: toonGrad });
  const c2 = new THREE.MeshToonMaterial({ color: crystal ? 0xe879f9 : 0xffb8dc, emissive: crystal ? 0xa21caf : 0x000000, emissiveIntensity: crystal ? 0.45 : 0, gradientMap: toonGrad });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.17, 1.25, 8), trunkMat); trunk.position.y = 0.62; trunk.rotation.z = 0.08; trunk.castShadow = true;
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.65, 6), trunkMat); branch.position.set(-0.22, 0.95, 0.08); branch.rotation.z = 0.65;
  g.add(trunk, branch);
  const crown = new THREE.Group(); crown.position.set(0.06, 1.32, 0); crown.name = 'sway';
  [[0,0.25,0,0.58,c1],[-0.4,0.04,0.22,0.44,c2],[0.42,0.08,-0.18,0.46,c2],[0.1,0.14,0.38,0.4,c1],[-0.15,0.35,-0.25,0.38,c2]].forEach(([x,y,z,r,m]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m); puff.position.set(x, y, z); puff.castShadow = true; crown.add(puff);
  });
  g.add(crown); g.scale.setScalar(scale); return g;
}

function makeToriiGate(toonGrad) {
  const g = new THREE.Group();
  const red = new THREE.MeshToonMaterial({ color: 0xff2a3c, gradientMap: toonGrad }), dark = new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad });
  [-0.58, 0.58].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 10), red); p.position.set(x, 0.88, 0); p.castShadow = true; g.add(p);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 10), dark); foot.position.set(x, 0.12, 0); g.add(foot);
  });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), red); lower.position.y = 1.38;
  const topRed = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.15, 0.2), red); topRed.position.y = 1.72;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.1, 0.26), dark); topCap.position.y = 1.83;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.08), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.6 })); plaque.position.set(0, 1.54, 0.06);
  g.add(lower, topRed, topCap, plaque); return g;
}

function makeStoneLantern(toonGrad, windowMats) {
  const g = new THREE.Group();
  const stone = new THREE.MeshToonMaterial({ color: 0xcbd5e1, gradientMap: toonGrad });
  const glow = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xffb703, emissiveIntensity: 0.85 });
  windowMats.push(glow);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.48, 8), stone); post.position.y = 0.24;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), glow); box.position.y = 0.55;
  const roof = new THREE.Mesh(makeCurvedRoofGeo(0.24, 0.16), stone); roof.position.y = 0.63; roof.rotation.y = Math.PI / 4;
  g.add(post, box, roof); return g;
}

function makeAnimeCloud() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  [[0,0,0,1.6],[-1.3,-0.15,0.2,1.1],[1.4,-0.1,-0.15,1.2],[0.3,0.45,0.2,1.0]].forEach(([x,y,z,r]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m); p.position.set(x, y, z); p.scale.set(1.2, 0.62, 0.9); g.add(p);
  });
  return g;
}

function buildAnimeStructure(id, lvl, toonGrad, shojiTex, roofRedTex, roofBlueTex, roofGoldTex, windowMats) {
  const g = new THREE.Group();
  const toon = (c, em = 0x000000, ei = 0.55, map = null) => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad, map, emissive: em, emissiveIntensity: em ? ei : 0 });
  const metal = (c, em = 0x000000, ei = 0.4) => new THREE.MeshPhysicalMaterial({ color: c, emissive: em, emissiveIntensity: em ? ei : 0, metalness: 0.78, roughness: 0.18, clearcoat: 0.5 });
  const winMat = new THREE.MeshStandardMaterial({ map: shojiTex, emissive: 0xffbe0b, emissiveIntensity: 0.48, roughness: 0.22 });
  windowMats.push(winMat);
  const redRoof = toon(0xffffff, 0x000000, 0, roofRedTex), blueRoof = toon(0xffffff, 0x000000, 0, roofBlueTex), goldRoof = toon(0xffffff, 0xf59e0b, 0.35, roofGoldTex);

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, outline = false) => {
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; mesh.receiveShadow = true;
    if (outline) { const ink = new THREE.Mesh(geo, INK_MAT); ink.scale.setScalar(1.036); mesh.add(ink); }
    g.add(mesh); return mesh;
  };
  add(new THREE.CylinderGeometry(1.05, 1.2, 0.26, 16), toon(0x94a3b8), 0, 0.04, 0);

  switch (id) {
    case 'camp':
      add(new THREE.ConeGeometry(0.52, 0.78, 5), toon(0xff9f0a), -0.35, 0.58, -0.05, 0, 0.4, 0, true);
      add(new THREE.TorusGeometry(0.24, 0.06, 6, 10), toon(0x64748b), 0.34, 0.22, 0.24, Math.PI / 2);
      add(new THREE.ConeGeometry(0.17, 0.42, 7), toon(0xff5500, 0xff5500, 1.25), 0.34, 0.4, 0.24).name = 'pulse';
      add(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8), toon(0x78350f), 0.34, 0.25, -0.25, 0, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.26, 0.24, 0.26), toon(0xb45309), -0.45, 0.3, 0.45);
      break;
    case 'lumber':
      add(new THREE.BoxGeometry(1.08, 0.68, 0.82), toon(0x92400e), -0.05, 0.52, 0, 0, 0, 0, true);
      add(makeCurvedRoofGeo(0.95, 0.48), redRoof, -0.05, 0.86, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 18), metal(0xe2e8f0), 0.56, 0.48, 0.1, 0, 0, Math.PI / 2).name = 'spinX';
      add(new THREE.TorusGeometry(0.34, 0.06, 8, 14), toon(0x78350f), -0.65, 0.48, 0, 0, Math.PI / 2, 0).name = 'spinX';
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), toon(0xb45309), -0.2 + i * 0.18, 0.26, 0.62, 0, 0, Math.PI / 2);
      break;
    case 'water':
      [[-0.26,-0.26],[0.26,-0.26],[-0.26,0.26],[0.26,0.26]].forEach(([x,z]) => add(new THREE.CylinderGeometry(0.055,0.07,1.0,8), toon(0x78350f), x, 0.66, z));
      add(new THREE.CylinderGeometry(0.48, 0.48, 0.68, 16), toon(0x0284c7), 0, 1.38, 0, 0, 0, 0, true);
      add(new THREE.TorusGeometry(0.49, 0.03, 6, 18), metal(0x334155), 0, 1.25, 0, Math.PI / 2);
      add(new THREE.TorusGeometry(0.49, 0.03, 6, 18), metal(0x334155), 0, 1.52, 0, Math.PI / 2);
      add(makeCurvedRoofGeo(0.62, 0.42), blueRoof, 0, 1.72, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.CylinderGeometry(0.28, 0.3, 0.28, 12), toon(0x64748b), 0.45, 0.3, 0.45);
      add(new THREE.CircleGeometry(0.22, 12), toon(0x38bdf8, 0x0284c7, 0.6), 0.45, 0.45, 0.45, -Math.PI / 2);
      break;
    case 'cottages':
      add(new THREE.BoxGeometry(0.72, 0.56, 0.62), toon(0xfffbeb), -0.26, 0.46, 0.1, 0, 0, 0, true);
      add(makeCurvedRoofGeo(0.64, 0.42), redRoof, -0.26, 0.74, 0.1, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.24, 0.22, 0.05), winMat, -0.26, 0.48, 0.42);
      add(new THREE.BoxGeometry(0.54, 0.44, 0.52), toon(0xfef3c7), 0.46, 0.4, -0.2, 0, 0, 0, true);
      add(makeCurvedRoofGeo(0.5, 0.34), blueRoof, 0.46, 0.62, -0.2, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.14, 0.55, 0.14), toon(0x64748b), -0.48, 0.92, -0.1);
      break;
    case 'academy':
      add(new THREE.CylinderGeometry(0.7, 0.78, 0.88, 18), toon(0xf8fafc), 0, 0.62, 0, 0, 0, 0, true);
      add(new THREE.SphereGeometry(0.68, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x6d28d9, 0x4f46e5, 0.45), 0, 1.04, 0, 0, 0, 0, true);
      add(new THREE.CylinderGeometry(0.1, 0.13, 0.75, 10), metal(0xfde047), 0.42, 1.52, 0.25, 0.55, 0, -0.65);
      add(new THREE.TorusGeometry(0.86, 0.04, 8, 28), metal(0x00e5ff, 0x00e5ff, 1.1), 0, 1.15, 0, Math.PI / 2.4).name = 'spinY';
      break;
    case 'store':
      add(new THREE.BoxGeometry(1.18, 0.74, 0.86), toon(0xfef08a), 0, 0.55, -0.05, 0, 0, 0, true);
      add(makeCurvedRoofGeo(1.02, 0.44), redRoof, 0, 0.92, -0.05, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(1.26, 0.12, 0.42), toon(0xff2e63), 0, 0.74, 0.5, 0.35);
      add(new THREE.BoxGeometry(0.32, 0.24, 0.05), winMat, -0.32, 0.52, 0.4);
      add(new THREE.BoxGeometry(0.32, 0.24, 0.05), winMat,  0.32, 0.52, 0.4);
      add(new THREE.BoxGeometry(0.34, 0.22, 0.24), toon(0xb45309), -0.36, 0.28, 0.62);
      add(new THREE.OctahedronGeometry(0.12, 0), metal(0x00ff9d, 0x00ff9d, 0.9), -0.36, 0.48, 0.62);
      break;
    case 'forge':
      add(new THREE.BoxGeometry(1.12, 0.76, 0.9), toon(0x475569), 0, 0.56, 0, 0, 0, 0, true);
      add(makeCurvedRoofGeo(0.96, 0.44), blueRoof, 0, 0.94, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.CylinderGeometry(0.18, 0.24, 1.35, 10), toon(0x334155), 0.42, 1.38, -0.2);
      add(new THREE.BoxGeometry(0.46, 0.36, 0.12), toon(0xff5500, 0xff5500, 1.35), -0.18, 0.4, 0.46).name = 'pulse';
      add(new THREE.BoxGeometry(0.32, 0.18, 0.18), metal(0x1e293b), 0.42, 0.28, 0.56);
      break;
    case 'farm': {
      add(new THREE.BoxGeometry(1.32, 0.22, 0.92), toon(0x78716c), 0, 0.28, 0);
      const glass = new THREE.MeshPhysicalMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.52, metalness: 0.25, roughness: 0.08, clearcoat: 1.0 });
      add(new THREE.CylinderGeometry(0.46, 0.46, 1.22, 16, 1, false, 0, Math.PI), glass, 0, 0.4, 0, 0, 0, Math.PI / 2);
      [-0.22, 0.22].forEach((rz) => add(new THREE.BoxGeometry(1.02, 0.18, 0.22), toon(0x22c55e, 0x16a34a, 0.3), 0, 0.46, rz));
      add(new THREE.BoxGeometry(0.5, 0.04, 0.04), metal(0x38bdf8), 0, 0.92, 0).name = 'spinY';
      break;
    }
    case 'wind': {
      add(new THREE.BoxGeometry(0.55, 0.38, 0.48), toon(0x475569), -0.45, 0.36, 0.2);
      add(new THREE.CylinderGeometry(0.09, 0.16, 2.05, 12), toon(0xffffff), 0.12, 1.18, 0, 0, 0, 0, true);
      const hub = new THREE.Group(); hub.position.set(0.12, 2.15, 0.14); hub.name = 'spinZ';
      for (let i = 0; i < 3; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.03), toon(0xe0f2fe)); bl.position.y = 0.44; const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3; pv.add(bl); hub.add(pv); }
      g.add(hub); break;
    }
    case 'lighthouse': {
      add(new THREE.CylinderGeometry(0.28, 0.45, 1.95, 16), toon(0xffffff), -0.15, 1.14, 0, 0, 0, 0, true);
      add(new THREE.CylinderGeometry(0.35, 0.39, 0.38, 16), toon(0xff2a3c), -0.15, 1.24, 0);
      add(new THREE.CylinderGeometry(0.4, 0.43, 0.32, 16), toon(0xff2a3c), -0.15, 0.62, 0);
      add(makeCurvedRoofGeo(0.46, 0.38), redRoof, -0.15, 2.1, 0, 0, Math.PI / 4, 0, true);
      const bp = new THREE.Group(); bp.position.set(-0.15, 2.04, 0); bp.name = 'spinY';
      bp.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), toon(0xfef08a, 0xfde047, 1.4)));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
      cone.rotation.z = -Math.PI / 2; cone.position.x = 1.45; bp.add(cone); g.add(bp);
      add(new THREE.BoxGeometry(0.55, 0.46, 0.5), toon(0xfffbeb), 0.48, 0.4, 0.25);
      add(makeCurvedRoofGeo(0.48, 0.28), blueRoof, 0.48, 0.62, 0.25, 0, Math.PI / 4, 0);
      break;
    }
    case 'clinic':
      add(new THREE.BoxGeometry(1.24, 0.84, 0.9), toon(0xffffff), 0, 0.6, 0, 0, 0, 0, true);
      add(new THREE.BoxGeometry(1.32, 0.14, 0.98), toon(0x38bdf8), 0, 1.06, 0);
      add(new THREE.BoxGeometry(0.44, 0.14, 0.08), toon(0xff2a3c, 0xff2a3c, 0.8), 0, 0.72, 0.47);
      add(new THREE.BoxGeometry(0.14, 0.44, 0.08), toon(0xff2a3c, 0xff2a3c, 0.8), 0, 0.72, 0.47);
      add(new THREE.BoxGeometry(0.6, 0.08, 0.34), toon(0xe0f2fe), 0, 0.45, 0.62);
      break;
    case 'saloon':
      add(new THREE.BoxGeometry(1.22, 0.9, 0.88), toon(0x78350f), 0, 0.62, 0, 0, 0, 0, true);
      add(makeCurvedRoofGeo(1.12, 0.48), redRoof, 0, 1.06, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.86, 0.18, 0.08), toon(0xff2e63, 0xff2e63, 1.2), 0, 1.28, 0.48);
      [-0.44, 0, 0.44].forEach((lx) => add(new THREE.SphereGeometry(0.11, 10, 10), toon(0xff2a3c, 0xff2a3c, 1.1), lx, 0.82, 0.56));
      add(new THREE.BoxGeometry(0.32, 0.26, 0.05), winMat, -0.32, 0.52, 0.45);
      add(new THREE.BoxGeometry(0.32, 0.26, 0.05), winMat,  0.32, 0.52, 0.45);
      break;
    case 'refinery':
      add(new THREE.BoxGeometry(1.12, 0.78, 0.84), toon(0x334155), 0, 0.56, -0.05, 0, 0, 0, true);
      [-0.68, 0.68].forEach((vx) => add(new THREE.CylinderGeometry(0.22, 0.22, 0.76, 12), metal(0x00e5ff, 0x0284c7, 0.75), vx, 0.56, 0.18));
      add(new THREE.OctahedronGeometry(0.38, 0), metal(0x00e5ff, 0x00e5ff, 1.3), 0, 1.48, 0).name = 'spinY';
      break;
    case 'fort':
      add(new THREE.CylinderGeometry(0.75, 0.98, 0.65, 4), toon(0x64748b), 0, 0.48, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.92, 0.72, 0.92), toon(0xf8fafc), 0, 1.14, 0, 0, 0, 0, true);
      add(makeCurvedRoofGeo(0.98, 0.48), blueRoof, 0, 1.48, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.24, 0.26, 0.05), winMat, 0, 1.14, 0.47);
      break;
    case 'solar':
      for (let i = -1; i <= 1; i++) { add(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 6), toon(0x64748b), i * 0.52, 0.34, 0); add(new THREE.BoxGeometry(0.44, 0.06, 0.92), metal(0x0284c7, 0x0088ff, 0.65), i * 0.52, 0.56, 0, 0.44); }
      add(new THREE.OctahedronGeometry(0.22, 0), metal(0xfde047, 0xfde047, 1.2), 0, 1.12, -0.35).name = 'spinY';
      break;
    case 'bank':
      add(new THREE.BoxGeometry(1.36, 0.88, 1.0), toon(0xf8fafc), 0, 0.6, 0, 0, 0, 0, true);
      [-0.5, -0.17, 0.17, 0.5].forEach((px) => add(new THREE.CylinderGeometry(0.065, 0.075, 0.86, 10), toon(0xe2e8f0), px, 0.6, 0.54));
      add(new THREE.SphereGeometry(0.54, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), metal(0xfde047, 0xf59e0b, 0.45), 0, 1.04, 0, 0, 0, 0, true);
      add(new THREE.BoxGeometry(0.28, 0.14, 0.16), metal(0xfde047), 0.68, 0.26, 0.58);
      break;
    case 'resort':
      add(new THREE.BoxGeometry(1.3, 0.88, 0.66), toon(0xfffbeb), 0, 0.6, -0.32, 0, 0, 0, true);
      add(makeCurvedRoofGeo(1.08, 0.44), redRoof, 0, 1.04, -0.32, 0, Math.PI / 4, 0, true);
      add(new THREE.CylinderGeometry(0.62, 0.68, 0.14, 14), toon(0x00e5ff, 0x00b4ff, 0.8), 0, 0.24, 0.46);
      add(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 6), toon(0x78350f), 0.55, 0.42, 0.52);
      add(new THREE.ConeGeometry(0.28, 0.16, 8), toon(0xff2e63), 0.55, 0.68, 0.52);
      break;
    case 'palace':
      add(new THREE.BoxGeometry(1.5, 1.02, 1.06), toon(0x6b21a8), 0, 0.68, 0, 0, 0, 0, true);
      add(new THREE.BoxGeometry(1.58, 0.18, 1.14), metal(0xfde047, 0xf59e0b, 0.65), 0, 1.24, 0);
      add(new THREE.BoxGeometry(0.46, 0.05, 0.65), toon(0xef4444), 0, 0.2, 0.78);
      add(new THREE.OctahedronGeometry(0.36, 0), metal(0xff2e63, 0xff2e63, 1.3), 0, 1.78, 0).name = 'spinY';
      break;
    case 'spaceport':
      add(new THREE.CylinderGeometry(0.92, 1.02, 0.2, 16), toon(0x475569), 0, 0.26, 0);
      add(new THREE.CylinderGeometry(0.24, 0.3, 1.5, 14), toon(0xffffff), -0.1, 1.1, 0, 0, 0, 0, true);
      add(new THREE.ConeGeometry(0.24, 0.58, 14), toon(0xff2a3c), -0.1, 2.12, 0, 0, 0, 0, true);
      add(new THREE.BoxGeometry(0.18, 1.7, 0.18), toon(0xf59e0b), 0.52, 1.12, 0);
      break;
    default:
      add(new THREE.BoxGeometry(1.42, 0.78, 1.42), toon(0xffffff), 0, 0.56, 0, 0, 0, 0, true);
      add(makeCurvedRoofGeo(1.32, 0.46), goldRoof, 0, 0.94, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(1.0, 0.6, 1.0), toon(0xfffbeb), 0, 1.46, 0, 0, 0, 0, true);
      add(makeCurvedRoofGeo(1.02, 0.42), goldRoof, 0, 1.76, 0, 0, Math.PI / 4, 0, true);
      add(new THREE.BoxGeometry(0.4, 0.32, 0.05), winMat, 0, 0.58, 0.72);
      break;
  }

  if (lvl >= 2) { add(new THREE.BoxGeometry(0.58, 0.52, 0.58), toon(0xfffbeb), 0.88, 0.46, 0.16, 0, 0, 0, true); add(makeCurvedRoofGeo(0.56, 0.32), redRoof, 0.88, 0.72, 0.16, 0, Math.PI / 4, 0, true); add(new THREE.BoxGeometry(0.2, 0.18, 0.04), winMat, 0.88, 0.46, 0.46); }
  if (lvl >= 3) { const l1 = makeStoneLantern(toonGrad, windowMats); l1.position.set(-0.82, 0.18, 0.74); const l2 = makeStoneLantern(toonGrad, windowMats); l2.position.set(0.82, 0.18, 0.74); g.add(l1, l2); }
  if (lvl >= 4) { add(new THREE.BoxGeometry(0.56, 0.54, 0.58), toon(0xe0f2fe), -0.88, 0.46, -0.16, 0, 0, 0, true); add(makeCurvedRoofGeo(0.54, 0.32), blueRoof, -0.88, 0.72, -0.16, 0, Math.PI / 4, 0, true); }
  if (lvl >= 5) { add(new THREE.OctahedronGeometry(0.26, 0), metal(0x00e5ff, 0x00e5ff, 1.35), 0, 2.75, 0).name = 'spinY'; const halo = new THREE.Mesh(new THREE.RingGeometry(1.14, 1.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); halo.position.y = 0.22; g.add(halo); }
  return g;
}

function buildMythicMonument(id, lvl, toonGrad, roofGoldTex) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.45, metalness: 0.88, roughness: 0.15, clearcoat: 0.6 });
  const crysCol = id === 'm_dragon' ? 0xff2e63 : id === 'm_breaker' ? 0xff7b00 : id === 'm_astral' ? 0x00e5ff : id === 'm_chronos' ? 0xd946ef : 0x38bdf8;
  const crysMat = new THREE.MeshPhysicalMaterial({ color: crysCol, emissive: crysCol, emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.08, clearcoat: 1.0 });
  const darkMarble = new THREE.MeshToonMaterial({ color: 0x1e1b4b, gradientMap: toonGrad });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.34, 8), darkMarble); dais.position.y = 0.17;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.06, 8, 32), goldMat); trim.rotation.x = Math.PI / 2; trim.position.y = 0.34;
  g.add(dais, trim);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.3 + lvl * 0.25, 8), goldMat); p.position.set(Math.cos(a) * 0.85, 0.85 + lvl * 0.12, Math.sin(a) * 0.85); g.add(p); }
  const roof = new THREE.Mesh(makeCurvedRoofGeo(1.42, 0.72), new THREE.MeshStandardMaterial({ map: roofGoldTex, color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.3, metalness: 0.7, roughness: 0.2 })); roof.position.y = 1.48 + lvl * 0.25; roof.rotation.y = Math.PI / 4; g.add(roof);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 + lvl * 0.1, 0), crysMat); core.position.y = 1.15; core.name = 'spinY'; g.add(core);
  for (let r = 0; r < lvl; r++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9 + r * 0.28, 0.045, 10, 32), crysMat); ring.position.y = 2.45 + r * 0.35; ring.rotation.x = Math.PI / 3 * (r + 1); ring.name = 'spinY'; g.add(ring); }
  return g;
}

export function renderIslandView(container, onHudUpdate, onOpenWall = null) {
  disposeIsland(); container.innerHTML = '';
  const isCel = currentIsland === 'celestial';
  const wrap = document.createElement('div'); wrap.style.cssText = `position:relative;width:100%;height:100%;overflow:hidden;border-radius:10px;background:${isCel ? '#1e1044' : '#00a8ff'};`;
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;'; wrap.appendChild(canvas);

  const topLeft = document.createElement('div'); topLeft.style.cssText = 'position:absolute;top:8px;left:8px;z-index:5;display:flex;flex-direction:column;gap:5px;';
  const swRow = document.createElement('div'); swRow.style.cssText = 'display:flex;gap:4px;';
  [['sakura', '🌸 Sakura Isle'], ['celestial', '🌌 Celestial (💎)']].forEach(([id, lbl]) => {
    const b = document.createElement('button'); b.textContent = lbl;
    b.style.cssText = currentIsland === id ? 'padding:5px 9px;border-radius:9px;border:1px solid #fde047;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;font-weight:900;font-size:11px;' : 'padding:5px 9px;border-radius:9px;border:1px solid #38bdf8;background:rgba(15,23,42,0.86);color:#e2e8f0;font-weight:800;font-size:11px;';
    b.addEventListener('click', () => { if (currentIsland !== id) { currentIsland = id; sfx.coin(); renderIslandView(container, onHudUpdate, onOpenWall); } });
    swRow.appendChild(b);
  });
  const badge = document.createElement('div'); badge.style.cssText = 'background:rgba(15,23,42,0.85);backdrop-filter:blur(6px);border:1px solid #38bdf8;border-radius:10px;padding:5px 9px;font-size:11px;font-weight:700;color:#f8fafc;pointer-events:none;line-height:1.35;';
  topLeft.append(swRow, badge); wrap.appendChild(topLeft);

  const ctrlBox = document.createElement('div'); ctrlBox.style.cssText = 'position:absolute;top:8px;right:8px;z-index:5;display:flex;gap:5px;';
  const mkBtn = (txt) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'min-width:32px;height:32px;padding:0 7px;border-radius:9px;border:1px solid #38bdf8;background:rgba(15,23,42,0.86);color:#fff;font-weight:800;font-size:14px;'; return b; };
  const skyBtn = mkBtn(isCel ? '🌌' : '☀️'), zIn = mkBtn('+'), zOut = mkBtn('−');
  ctrlBox.append(skyBtn, zIn, zOut); wrap.appendChild(ctrlBox);

  const toast = document.createElement('div'); toast.style.cssText = 'position:absolute;top:76px;left:50%;transform:translateX(-50%);z-index:6;background:rgba(15,23,42,0.92);border:1px solid #fbbf24;color:#fde047;font-size:12px;font-weight:800;padding:6px 12px;border-radius:999px;display:none;white-space:nowrap;';
  wrap.appendChild(toast);
  let toastTimer = null;
  const showToast = (txt) => { toast.textContent = txt; toast.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 2500); };

  const bottomBar = document.createElement('div'); bottomBar.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;gap:6px;align-items:center;';
  const collectBtn = document.createElement('button'); collectBtn.className = 'act-btn';
  collectBtn.style.cssText = isCel ? 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;' : 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;';
  const menuBtn = document.createElement('button'); menuBtn.className = 'act-btn';
  menuBtn.style.cssText = isCel ? 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#e879f9,#9333ea);color:#fff;' : 'flex:1;padding:10px 8px;font-size:12px;background:linear-gradient(180deg,#00ff9d,#10b981);color:#03150e;';
  menuBtn.textContent = isCel ? '💎 Mythic Wonders (8)' : '🏗️ Build / Upgrade (20)';
  bottomBar.append(collectBtn, menuBtn); wrap.appendChild(bottomBar);

  const popCard = document.createElement('div'); popCard.style.cssText = 'position:absolute;left:10px;right:10px;bottom:58px;z-index:7;display:none;background:rgba(15,23,42,0.96);border:2px solid #fbbf24;border-radius:14px;padding:11px 12px;box-shadow:0 8px 24px rgba(0,0,0,0.7);';
  wrap.appendChild(popCard);

  const drawer = document.createElement('div'); drawer.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:70%;z-index:8;display:none;flex-direction:column;background:rgba(11,14,23,0.97);border-top:2px solid #38bdf8;border-radius:16px 16px 0 0;padding:10px;';
  const dHead = document.createElement('div'); dHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;';
  dHead.innerHTML = isCel ? '<strong style="color:#e879f9;font-size:14px;">🌌 Celestial Wonders (Buy 💎200+ OR Free via Achievement!)</strong>' : '<strong style="color:#fde047;font-size:14px;">🌸 Sakura Colony Buildings (20 Unique!)</strong>';
  const dClose = mkBtn('✕'); dClose.addEventListener('click', () => { drawer.style.display = 'none'; }); dHead.appendChild(dClose);
  const dList = document.createElement('div'); dList.style.cssText = 'display:flex;flex-direction:column;gap:8px;overflow-y:auto;flex:1;padding-bottom:8px;';
  drawer.append(dHead, dList); wrap.appendChild(drawer);
  menuBtn.addEventListener('click', () => { popCard.style.display = 'none'; drawer.style.display = drawer.style.display === 'flex' ? 'none' : 'flex'; });
  container.appendChild(wrap);

  const toonGrad = makeToonGradient(), shojiTex = makeShojiTexture();
  const roofRedTex = makeRoofTileTexture('#e11d48'), roofBlueTex = makeRoofTileTexture('#1d4ed8'), roofGoldTex = makeRoofTileTexture('#d97706');
  const grassTex = makeGrassTexture(isCel);

  const scene = new THREE.Scene();
  const skyModes = isCel
    ? [{ icon: '🌌', top: '#090524', mid: '#3b0764', bot: '#0284c7', fog: 0x1e1b4b, sunCol: 0x7dd3fc, sunInt: 1.9, hemiSky: 0xe879f9, hemiGnd: 0x38bdf8, hemiInt: 1.2, winEm: 1.3 },
       { icon: '✨', top: '#1e1b4b', mid: '#7e22ce', bot: '#fde047', fog: 0x3b0764, sunCol: 0xfde047, sunInt: 2.1, hemiSky: 0xfef08a, hemiGnd: 0x6366f1, hemiInt: 1.25, winEm: 1.5 }]
    : [{ icon: '☀️', top: '#0284c7', mid: '#38bdf8', bot: '#fef9c3', fog: 0x7dd3fc, sunCol: 0xffffff, sunInt: 2.0, hemiSky: 0xe0f2fe, hemiGnd: 0xfef08a, hemiInt: 1.22, winEm: 0.45 },
       { icon: '🌅', top: '#4c1d95', mid: '#ff5e7e', bot: '#fde047', fog: 0xffb3c6, sunCol: 0xffe4b5, sunInt: 1.75, hemiSky: 0xff8fa3, hemiGnd: 0x92400e, hemiInt: 0.98, winEm: 1.0 },
       { icon: '🌙', top: '#090d24', mid: '#1e1b4b', bot: '#312e81', fog: 0x1e1b4b, sunCol: 0xbae6fd, sunInt: 1.0, hemiSky: 0x6366f1, hemiGnd: 0x1e293b, hemiInt: 0.88, winEm: 1.7 }];
  let skyIdx = 0;
  const skyDomeMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide }); scene.add(new THREE.Mesh(new THREE.SphereGeometry(78, 28, 18), skyDomeMat));

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 160);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.32; islandRenderer = renderer;

  const resize = () => { const w = wrap.clientWidth || window.innerWidth, h = wrap.clientHeight || 460; camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); renderer.setSize(w, h, false); };
  resize();

  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xfef08a, 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(16, 24, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -16; sun.shadow.camera.right = 16; sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16; scene.add(sun);
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(2.8, 18, 18), new THREE.MeshBasicMaterial({ color: isCel ? 0xe879f9 : 0xfef08a })); sunOrb.position.set(24, 24, -36); scene.add(sunOrb);

  const clouds = [];
  if (!isCel) {
    for (let i = 0; i < 6; i++) {
      const cl = makeAnimeCloud();
      cl.position.set(-28 + i * 11, 11 + (i % 3) * 2.5, -18 + (i % 2) * 26);
      scene.add(cl); clouds.push(cl);
    }
  }

  const windowMats = [];
  const applySky = () => {
    const s = skyModes[skyIdx]; skyBtn.textContent = s.icon;
    skyDomeMat.map = makeSkyDome(s.top, s.mid, s.bot); skyDomeMat.needsUpdate = true;
    scene.fog = new THREE.FogExp2(s.fog, 0.008); sun.color.setHex(s.sunCol); sun.intensity = s.sunInt;
    hemi.color.setHex(s.hemiSky); hemi.groundColor.setHex(s.hemiGnd); hemi.intensity = s.hemiInt;
    windowMats.forEach((m) => { m.emissiveIntensity = s.winEm; });
  };
  skyBtn.addEventListener('click', () => { skyIdx = (skyIdx + 1) % skyModes.length; applySky(); });

  const oceanGeo = new THREE.PlaneGeometry(120, 120, 44, 44); oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position, oceanBaseY = new Float32Array(oceanPos.count);
  for (let i = 0; i < oceanPos.count; i++) oceanBaseY[i] = oceanPos.getY(i);
  const ocean = new THREE.Mesh(oceanGeo, new THREE.MeshPhysicalMaterial({ color: isCel ? 0x1e1b4b : 0x00a8ff, emissive: isCel ? 0x3b0764 : 0x005599, emissiveIntensity: isCel ? 0.55 : 0.25, metalness: 0.35, roughness: 0.12, clearcoat: 0.9 }));
  ocean.position.y = isCel ? -2.4 : -0.18; ocean.receiveShadow = true; scene.add(ocean);

  const terrGeo = new THREE.PlaneGeometry(24, 24, 64, 64); terrGeo.rotateX(-Math.PI / 2);
  const tPos = terrGeo.attributes.position, colors = [];
  const cDeep = new THREE.Color(isCel ? 0x38bdf8 : 0x00f5ff), cSand = new THREE.Color(isCel ? 0xe879f9 : 0xffe985), cGrass = new THREE.Color(isCel ? 0x6366f1 : 0xffffff), cRock = new THREE.Color(isCel ? 0xfde047 : 0x94a3b8);
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i), z = tPos.getZ(i), h = islandHeight(x, z, isCel); tPos.setY(i, h);
    const col = h < -0.15 ? cDeep : h < 0.42 ? cSand : h < 1.3 ? cGrass : cRock; colors.push(col.r, col.g, col.b);
  }
  terrGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); terrGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrGeo, new THREE.MeshToonMaterial({ map: grassTex, vertexColors: true, gradientMap: toonGrad }));
  terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);

  let auroraRing = null, chloeVilla = null, sailBoat = null;
  if (isCel) {
    const under = new THREE.Mesh(new THREE.ConeGeometry(9.0, 6.5, 16), new THREE.MeshToonMaterial({ color: 0x1e1b4b, gradientMap: toonGrad })); under.rotation.x = Math.PI; under.position.y = -3.4; scene.add(under);
    auroraRing = new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.14, 10, 64), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.75 })); auroraRing.rotation.x = Math.PI / 2.2; auroraRing.position.y = 1.6; scene.add(auroraRing);
  } else {
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.85, 0.08, 28), new THREE.MeshToonMaterial({ color: 0xe7e5e4, gradientMap: toonGrad })); plaza.position.set(0, islandHeight(0, 0) + 0.02, 0.4); scene.add(plaza);
    const foam = new THREE.Mesh(new THREE.RingGeometry(9.2, 10.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); foam.position.y = -0.12; scene.add(foam);

    chloeVilla = new THREE.Group();
    const vx = 1.85, vz = 0.75, vy = islandHeight(vx, vz, false);
    chloeVilla.position.set(vx, vy, vz);
    const vBase = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.24, 18), new THREE.MeshToonMaterial({ color: 0xfbcfe8, gradientMap: toonGrad })); vBase.position.y = 0.06;
    const vWall = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.96, 1.02), new THREE.MeshToonMaterial({ color: 0xff85c0, gradientMap: toonGrad })); vWall.position.y = 0.64; vWall.castShadow = true;
    const vBalc = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.1, 0.42), new THREE.MeshToonMaterial({ color: 0xfff1f2, gradientMap: toonGrad })); vBalc.position.set(0, 0.88, 0.65);
    const vRoof = new THREE.Mesh(makeCurvedRoofGeo(1.18, 0.56), new THREE.MeshToonMaterial({ color: 0xff2e63, gradientMap: toonGrad })); vRoof.position.y = 1.12; vRoof.rotation.y = Math.PI / 4;
    const vDoor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.06), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xffbe0b, emissiveIntensity: 0.75 })); vDoor.position.set(0, 0.44, 0.52);
    const miniDress = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0xff2e93, emissive: 0xff2e93, emissiveIntensity: 0.25 })); miniDress.position.set(0, 1.1, 0.68);
    const miniHead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), new THREE.MeshStandardMaterial({ color: 0xffe0c8 })); miniHead.position.set(0, 1.36, 0.68);
    const miniHair = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfde047 })); miniHair.position.set(0, 1.38, 0.64);
    const vHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshPhysicalMaterial({ color: 0xff4da6, emissive: 0xff2e63, emissiveIntensity: 1.45, clearcoat: 1.0 })); vHeart.position.y = 2.05; vHeart.name = 'spinY';
    chloeVilla.add(vBase, vWall, vBalc, vRoof, vDoor, miniDress, miniHead, miniHair, vHeart);
    chloeVilla.userData = { type: 'chloe_villa' };
    scene.add(chloeVilla);

    const torii = makeToriiGate(toonGrad); torii.position.set(6.4, islandHeight(6.4, 2.8) - 0.04, 2.8); torii.rotation.y = Math.PI / 2; scene.add(torii);
    const dock = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.96), new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: toonGrad })); dock.position.set(9.5, 0.16, 2.2); dock.castShadow = true; scene.add(dock);
    sailBoat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.56), new THREE.MeshToonMaterial({ color: 0x92400e, gradientMap: toonGrad }));
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.25, 8), new THREE.MeshToonMaterial({ color: 0xfef3c7, gradientMap: toonGrad })); mast.position.y = 0.65;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.05, 3), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGrad })); sail.position.set(0.12, 0.72, 0); sail.scale.set(0.18, 1, 1);
    sailBoat.add(hull, mast, sail); sailBoat.position.set(12.2, 0.05, 4.2); scene.add(sailBoat);

    const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.85), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.88 })); waterfall.position.set(1.6, 1.55, -5.8); waterfall.rotation.x = -0.35; scene.add(waterfall);
  }

  const swayObjects = [];
  [[-7.8,2.2,1.15],[-6.8,-5.6,1.05],[7.5,-2.5,1.2],[5.8,6.2,1.0],[-1.5,7.6,1.1],[8.2,0.4,0.95],[-8.0,-0.5,1.1],[-2.5,-6.8,1.0]].forEach(([px, pz, sc]) => {
    const tree = makeSakuraTree(toonGrad, sc, isCel); tree.position.set(px, islandHeight(px, pz, isCel) - 0.05, pz); tree.rotation.y = Math.random() * Math.PI * 2; scene.add(tree);
    const cr = tree.getObjectByName('sway'); if (cr) swayObjects.push(cr);
  });

  const petals = [], petalGeo = new THREE.PlaneGeometry(0.15, 0.11), petalMat = new THREE.MeshBasicMaterial({ color: isCel ? 0x38bdf8 : 0xffb3d9, side: THREE.DoubleSide });
  for (let i = 0; i < 48; i++) { const p = new THREE.Mesh(petalGeo, petalMat); p.position.set((Math.random() - 0.5) * 18, 1 + Math.random() * 6, (Math.random() - 0.5) * 18); scene.add(p); petals.push({ m: p, sp: 0.015 + Math.random() * 0.015, off: Math.random() * 10 }); }

  const chestGroup = new THREE.Group();
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.46), new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: toonGrad })); chestBox.position.y = 0.22;
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.11, 0.48), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, metalness: 0.8 })); chestTrim.position.y = 0.36;
  chestGroup.add(chestBox, chestTrim); chestGroup.userData = { type: 'chest' };
  const placeChest = () => { const ang = Math.random() * Math.PI * 2, r = 8.4, cx = Math.cos(ang) * r, cz = Math.sin(ang) * r; chestGroup.position.set(cx, islandHeight(cx, cz, false), cz); chestGroup.visible = !isCel; };
  placeChest(); scene.add(chestGroup);

  const fxParts = [], pGeo = new THREE.OctahedronGeometry(0.14, 0);
  const burst3D = (x, y, z, hex = 0xfde047, count = 20) => {
    const pMat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count; i++) { const m = new THREE.Mesh(pGeo, pMat); m.position.set(x, y + 0.5, z); scene.add(m); fxParts.push({ m, vx: (Math.random() - 0.5) * 0.15, vy: 0.12 + Math.random() * 0.13, vz: (Math.random() - 0.5) * 0.15, life: 45 }); }
  };

  const buildingsGroup = new THREE.Group(); scene.add(buildingsGroup);
  let clickTargets = [];

  const syncBuildings = () => {
    while (buildingsGroup.children.length) buildingsGroup.remove(buildingsGroup.children[0]);
    windowMats.length = 0; clickTargets = isCel ? [] : (chloeVilla ? [chestGroup, chloeVilla] : [chestGroup]);
    if (isCel) {
      for (const b of MYTHIC_BUILDINGS) {
        const [bx, bz] = b.pos, by = islandHeight(bx, bz, true), lvl = state.mythic[b.id] || 0, unlocked = isMythicUnlocked(b);
        if (lvl > 0) {
          const mesh = buildMythicMonument(b.id, lvl, toonGrad, roofGoldTex); mesh.position.set(bx, by, bz); mesh.userData = { type: 'mythic', id: b.id }; buildingsGroup.add(mesh); clickTargets.push(mesh);
        } else {
          const pad = new THREE.Group(); pad.position.set(bx, by + 0.08, bz);
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 8), new THREE.MeshToonMaterial({ color: unlocked ? 0x065f46 : 0x1e1b4b, gradientMap: toonGrad }));
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: unlocked ? 0x00ff9d : 0x38bdf8, transparent: true, opacity: 0.95, side: THREE.DoubleSide })); ring.position.y = 0.09;
          const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: unlocked ? 0x00ff9d : 0x38bdf8, emissive: unlocked ? 0x10b981 : 0x0284c7, emissiveIntensity: 1.0 })); marker.position.y = 0.6; marker.name = 'spinY';
          pad.add(disc, ring, marker); pad.userData = { type: 'mythic', id: b.id }; buildingsGroup.add(pad); clickTargets.push(pad);
        }
      }
    } else {
      for (const b of COLONY_BUILDINGS) {
        const [bx, bz] = b.pos, by = islandHeight(bx, bz, false), lvl = state.colony[b.id] || 0;
        if (lvl > 0) {
          const mesh = buildAnimeStructure(b.id, lvl, toonGrad, shojiTex, roofRedTex, roofBlueTex, roofGoldTex, windowMats); mesh.position.set(bx, by, bz); mesh.userData = { type: 'building', id: b.id }; buildingsGroup.add(mesh); clickTargets.push(mesh);
        } else {
          const pad = new THREE.Group(); pad.position.set(bx, by + 0.05, bz);
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.65, 0.1, 16), new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad }));
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: state.gold >= colonyBuildingCost(b) ? 0x00ff9d : 0xfde047, transparent: true, opacity: 0.95, side: THREE.DoubleSide })); ring.position.y = 0.07;
          const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.95 })); marker.position.y = 0.48; marker.name = 'spinY';
          pad.add(disc, ring, marker); pad.userData = { type: 'building', id: b.id }; buildingsGroup.add(pad); clickTargets.push(pad);
        }
      }
    }
    applySky();
  };

  let camTargetX = 0, camTargetZ = 0, desiredTargetX = 0, desiredTargetZ = 0;

  const openMythicPopup = (id) => {
    const b = MYTHIC_BUILDINGS.find((x) => x.id === id); if (!b) return;
    drawer.style.display = 'none'; desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45;
    const lvl = state.mythic[b.id] || 0, maxed = lvl >= 3, unlocked = isMythicUnlocked(b), curVal = state.stats[b.stat] || 0, pct = Math.min(100, Math.floor((curVal / b.target) * 100)), cost = mythicBuildingCost(b);
    popCard.innerHTML = ''; popCard.style.display = 'block';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-size:14px;font-weight:900;color:#e879f9;">${b.name} <span style="font-size:11px;color:#38bdf8;">${lvl === 0 ? 'Buildable!' : `Lv ${lvl}/3`}</span></div><div class="sub" style="color:#00ff9d;">✨ ${b.perk}</div><div class="sub" style="color:${unlocked ? '#34d399' : '#fb7185'};">🏆 Free Lv 1 Achievement: <strong>${b.achLabel} (${curVal.toLocaleString()}/${b.target.toLocaleString()} · ${pct}%)</strong></div>`;
    const closeX = mkBtn('✕'); closeX.addEventListener('click', () => { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; }); row.append(info, closeX);
    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:9px;';
    const dBtn = document.createElement('button'); dBtn.className = 'act-btn'; dBtn.style.cssText = 'flex:1;padding:10px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;';
    dBtn.textContent = maxed ? 'MAX MYTHIC LV ✓' : `${lvl === 0 ? 'Buy Now' : `Upgrade Lv ${lvl + 1}`} · 💎 ${cost}`; dBtn.disabled = maxed || state.diamonds < cost;
    dBtn.addEventListener('click', () => { const res = buyMythicBuilding(b.id, false); if (res === 'built' || res === 'upgraded') { sfx.jackpot(); burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], true), b.pos[1], 0x00e5ff, 30); syncBuildings(); refreshUI(); onHudUpdate(); openMythicPopup(b.id); showToast(`🌌 ${b.name} Lv ${state.mythic[b.id]} Awakened!`); } });
    btnRow.appendChild(dBtn);
    if (lvl === 0 && unlocked) {
      const aBtn = document.createElement('button'); aBtn.className = 'act-btn'; aBtn.style.cssText = 'flex:1;padding:10px;background:linear-gradient(180deg,#00ff9d,#10b981);color:#03150e;';
      aBtn.textContent = '🏆 Claim FREE Lv 1!';
      aBtn.addEventListener('click', () => { if (buyMythicBuilding(b.id, true) === 'built') { sfx.jackpot(); burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], true), b.pos[1], 0x00ff9d, 30); syncBuildings(); refreshUI(); onHudUpdate(); openMythicPopup(b.id); showToast(`🏆 Claimed ${b.name}!`); } });
      btnRow.appendChild(aBtn);
    }
    popCard.append(row, btnRow);
  };

  const openBuildingPopup = (id) => {
    const b = COLONY_BUILDINGS.find((x) => x.id === id); if (!b) return;
    drawer.style.display = 'none'; desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45;
    const lvl = state.colony[b.id] || 0, maxed = lvl >= 5, cost = colonyBuildingCost(b), dCost = diamondCost(cost);
    popCard.innerHTML = ''; popCard.style.display = 'block';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-size:14px;font-weight:900;color:#fde047;">${b.name} <span style="font-size:11px;color:#34d399;">${lvl === 0 ? 'Empty Plot' : `Lv ${lvl}/5`}</span></div><div class="sub" style="color:#38bdf8;">✨ ${b.perk}</div><div class="sub">+${b.gpm}g/min · +${b.pop} Pop</div>`;
    const closeX = mkBtn('✕'); closeX.addEventListener('click', () => { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; }); row.append(info, closeX);
    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:9px;';
    const doBuy = (useDia) => { const res = buyColonyBuilding(b.id, useDia); if (res === 'built' || res === 'upgraded') { sfx.jackpot(); burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], false), b.pos[1], useDia ? 0x00e5ff : 0xff85c0, 26); syncBuildings(); refreshUI(); onHudUpdate(); openBuildingPopup(b.id); showToast(res === 'built' ? `🌸 Built ${b.name}!` : `⬆️ Expanded ${b.name} to Lv ${state.colony[b.id]}!`); } };
    const gBtn = document.createElement('button'); gBtn.className = 'act-btn'; gBtn.style.cssText = 'flex:1;padding:10px 6px;font-size:12px;';
    gBtn.textContent = maxed ? 'MAX LEVEL ✓' : `${lvl === 0 ? 'Build' : `Lv ${lvl + 1}`} · ${cost.toLocaleString()}g`; gBtn.disabled = maxed || state.gold < cost; gBtn.addEventListener('click', () => doBuy(false)); btnRow.appendChild(gBtn);
    if (!maxed) { const dBtn = document.createElement('button'); dBtn.className = 'act-btn'; dBtn.style.cssText = 'padding:10px 10px;font-size:12px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;'; dBtn.textContent = `💎 ${dCost}`; dBtn.disabled = state.diamonds < dCost; dBtn.addEventListener('click', () => doBuy(true)); btnRow.appendChild(dBtn); }
    popCard.append(row, btnRow);
  };

  let yaw = 0.55, pitch = 0.54, dist = 18.5, dragging = false, downX = 0, downY = 0, lastX = 0, lastY = 0, movedPx = 0, pinchDist = 0;
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  zIn.addEventListener('click', () => { dist = Math.max(9.5, dist - 2.5); });
  zOut.addEventListener('click', () => { dist = Math.min(29, dist + 2.5); });

  const handleTap = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickTargets, true);
    if (!hits.length) { popCard.style.display = 'none'; desiredTargetX = 0; desiredTargetZ = 0; return; }
    let obj = hits[0].object; while (obj && !obj.userData?.type) obj = obj.parent;
    if (obj?.userData?.type === 'chloe_villa') { sfx.jackpot(); openChloeVillaCutscene(onOpenWall); }
    else if (obj?.userData?.type === 'chest' && chestGroup.visible) {
      const bonus = 50 + getColonySummary().built * 25, gotDia = Math.random() < 0.2 ? 1 : 0;
      addGold(bonus); if (gotDia) state.diamonds += gotDia; saveState(); sfx.jackpot();
      burst3D(chestGroup.position.x, chestGroup.position.y, chestGroup.position.z, gotDia ? 0x00e5ff : 0xfde047, 22); chestGroup.visible = false;
      showToast(gotDia ? `🎁 Beach Treasure! +${bonus}g & +1 💎!` : `🎁 Beach Treasure Found! +${bonus}g!`);
      refreshUI(); onHudUpdate(); setTimeout(() => { if (islandRenderer && currentIsland === 'sakura') placeChest(); }, 25000);
    } else if (obj?.userData?.type === 'building') { sfx.coin(); openBuildingPopup(obj.userData.id); }
    else if (obj?.userData?.type === 'mythic') { sfx.coin(); openMythicPopup(obj.userData.id); }
  };

  canvas.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); dragging = false; } else if (e.touches[0]) { dragging = true; movedPx = 0; downX = lastX = e.touches[0].clientX; downY = lastY = e.touches[0].clientY; } }, { passive: true });
  canvas.addEventListener('touchmove', (e) => { if (e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinchDist > 0) dist = Math.max(9.5, Math.min(29, dist - (d - pinchDist) * 0.04)); pinchDist = d; } else if (dragging && e.touches[0]) { const x = e.touches[0].clientX, y = e.touches[0].clientY; movedPx += Math.hypot(x - lastX, y - lastY); yaw -= (x - lastX) * 0.009; pitch = Math.max(0.24, Math.min(1.12, pitch + (y - lastY) * 0.007)); lastX = x; lastY = y; } }, { passive: true });
  canvas.addEventListener('touchend', () => { if (dragging && movedPx < 10) handleTap(downX, downY); dragging = false; pinchDist = 0; });
  canvas.addEventListener('mousedown', (e) => { dragging = true; movedPx = 0; downX = lastX = e.clientX; downY = lastY = e.clientY; });
  window.addEventListener('mousemove', (e) => { if (!dragging) return; movedPx += Math.hypot(e.clientX - lastX, e.clientY - lastY); yaw -= (e.clientX - lastX) * 0.009; pitch = Math.max(0.24, Math.min(1.12, pitch + (e.clientY - lastY) * 0.007)); lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('mouseup', () => { if (dragging && movedPx < 8) handleTap(downX, downY); dragging = false; });

  const refreshUI = () => {
    dList.innerHTML = '';
    if (isCel) {
      const mSum = getMythicSummary(), pendDia = pendingMythicDiamonds();
      badge.innerHTML = `🌌 ${mSum.built}/${MYTHIC_BUILDINGS.length} Wonders · 💎 ${mSum.diaPerHour}/hr`;
      collectBtn.textContent = pendDia > 0 ? `💎 Collect +${pendDia} 💎` : '💎 Astral Forge Accruing...'; collectBtn.disabled = pendDia <= 0;
      for (const b of MYTHIC_BUILDINGS) {
        const lvl = state.mythic[b.id] || 0, maxed = lvl >= 3, unlocked = isMythicUnlocked(b), curVal = state.stats[b.stat] || 0, pct = Math.min(100, Math.floor((curVal / b.target) * 100)), cost = mythicBuildingCost(b);
        const card = document.createElement('div'); card.className = 'card';
        const info = document.createElement('div');
        info.innerHTML = `<div><strong>${b.name}</strong> <span style="color:${lvl ? '#00ff9d' : '#38bdf8'}">${lvl ? `Lv ${lvl}/3` : `💎 ${cost} or 🏆`}</span></div><div class="sub" style="color:#00ff9d;">${b.perk}</div><div class="sub" style="color:${unlocked ? '#34d399' : '#f43f5e'};">🏆 ${b.achLabel} (${curVal.toLocaleString()}/${b.target.toLocaleString()} · ${pct}%)</div>`;
        const bWrap = document.createElement('div'); bWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex-shrink:0;';
        const btn = document.createElement('button'); btn.className = 'act-btn'; btn.style.cssText = 'background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;';
        btn.textContent = maxed ? 'MAX ✓' : `💎 ${cost}`; btn.disabled = maxed || state.diamonds < cost;
        btn.addEventListener('click', () => { const res = buyMythicBuilding(b.id, false); if (res === 'built' || res === 'upgraded') { sfx.jackpot(); burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], true), b.pos[1], 0x00e5ff, 30); syncBuildings(); refreshUI(); onHudUpdate(); drawer.style.display = 'none'; desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45; showToast(`🌌 Built ${b.name} Lv ${state.mythic[b.id]}!`); } });
        bWrap.appendChild(btn);
        if (lvl === 0 && unlocked) {
          const ab = document.createElement('button'); ab.className = 'act-btn'; ab.style.cssText = 'background:#00ff9d;color:#03150e;padding:5px 8px;font-size:11px;';
          ab.textContent = '🏆 FREE'; ab.addEventListener('click', () => { if (buyMythicBuilding(b.id, true) === 'built') { sfx.jackpot(); syncBuildings(); refreshUI(); onHudUpdate(); drawer.style.display = 'none'; showToast(`🏆 Claimed ${b.name}!`); } });
          bWrap.appendChild(ab);
        }
        card.append(info, bWrap); dList.appendChild(card);
      }
    } else {
      const sum = getColonySummary(), pending = pendingColonyGold();
      badge.innerHTML = `🌸 ${sum.built}/${COLONY_BUILDINGS.length} Built · 💖 Tap Pink Villa for Chloe!`;
      collectBtn.textContent = pending > 0 ? `💰 Collect +${pending.toLocaleString()}g` : '💰 Colony Accruing...'; collectBtn.disabled = pending <= 0;
      for (const b of COLONY_BUILDINGS) {
        const lvl = state.colony[b.id] || 0, maxed = lvl >= 5, cost = colonyBuildingCost(b), dCost = diamondCost(cost);
        const card = document.createElement('div'); card.className = 'card';
        const info = document.createElement('div');
        info.innerHTML = `<div><strong>${b.name}</strong> <span style="color:${lvl ? '#34d399' : '#94a3b8'}">${lvl ? `Lv ${lvl}/5` : `[${b.cat}]`}</span></div><div class="sub" style="color:#38bdf8;">${b.perk}</div><div class="sub">+${b.gpm}g/m · +${b.pop} Pop</div>`;
        const bWrap = document.createElement('div'); bWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex-shrink:0;';
        const runBuy = (useDia) => { const res = buyColonyBuilding(b.id, useDia); if (res === 'built' || res === 'upgraded') { sfx.jackpot(); burst3D(b.pos[0], islandHeight(b.pos[0], b.pos[1], false), b.pos[1], useDia ? 0x00e5ff : 0xff85c0, 26); syncBuildings(); refreshUI(); onHudUpdate(); drawer.style.display = 'none'; desiredTargetX = b.pos[0] * 0.45; desiredTargetZ = b.pos[1] * 0.45; showToast(res === 'built' ? `🌸 Built ${b.name}!` : `⬆️ Expanded ${b.name} to Lv ${state.colony[b.id]}!`); } };
        const gBtn = document.createElement('button'); gBtn.className = 'act-btn'; gBtn.textContent = maxed ? 'MAX ✓' : `${cost.toLocaleString()}g`; gBtn.disabled = maxed || state.gold < cost; gBtn.addEventListener('click', () => runBuy(false)); bWrap.appendChild(gBtn);
        if (!maxed) { const dBtn = document.createElement('button'); dBtn.className = 'act-btn'; dBtn.style.cssText = 'background:linear-gradient(180deg,#38bdf8,#0284c7);color:#031520;padding:5px 8px;font-size:11px;'; dBtn.textContent = `💎 ${dCost}`; dBtn.disabled = state.diamonds < dCost; dBtn.addEventListener('click', () => runBuy(true)); bWrap.appendChild(dBtn); }
        card.append(info, bWrap); dList.appendChild(card);
      }
    }
  };

  collectBtn.addEventListener('click', () => {
    if (isCel) { const got = collectMythicDiamonds(); if (got > 0) { sfx.jackpot(); burst3D(0, 2, 0, 0x00e5ff, 22); showToast(`💎 Collected +${got} Diamonds!`); refreshUI(); onHudUpdate(); } }
    else { const got = collectColonyGold(); if (got > 0) { sfx.coin(); burst3D(0, 1.5, 0, 0xfde047, 18); showToast(`💰 Collected +${got.toLocaleString()}g!`); refreshUI(); onHudUpdate(); } }
  });

  syncBuildings(); refreshUI();
  let lastSec = 0;
  function animate(now) {
    islandRaf = requestAnimationFrame(animate); const t = now * 0.001;
    if (!dragging && popCard.style.display === 'none') yaw += 0.0018;
    for (let i = 0; i < oceanPos.count; i++) { const ox = oceanPos.getX(i), oz = oceanPos.getZ(i); oceanPos.setY(i, oceanBaseY[i] + Math.sin(ox * 0.28 + t * 1.8) * 0.1 + Math.cos(oz * 0.25 + t * 1.4) * 0.08); }
    oceanPos.needsUpdate = true;
    clouds.forEach((cl) => { cl.position.x += 0.015; if (cl.position.x > 34) cl.position.x = -34; });
    if (sailBoat) { sailBoat.position.y = 0.05 + Math.sin(t * 2.1) * 0.08; sailBoat.rotation.z = Math.sin(t * 1.7) * 0.06; }
    if (auroraRing) auroraRing.rotation.z = t * 0.22;
    if (chloeVilla) { const h = chloeVilla.getObjectByName('spinY'); if (h) h.rotation.y = t * 2.2; }
    swayObjects.forEach((cr, i) => { cr.rotation.z = Math.sin(t * 1.6 + i) * 0.07; });
    petals.forEach((p) => { p.m.position.x += p.sp; p.m.position.y += isCel ? p.sp * 0.4 : -p.sp * 0.55; p.m.rotation.x += 0.04; p.m.rotation.y += 0.05; if (p.m.position.y < 0.2 || p.m.position.y > 9 || p.m.position.x > 11) p.m.position.set(-10 + Math.random() * 14, isCel ? 0.8 : 5.5 + Math.random() * 2.5, (Math.random() - 0.5) * 16); });
    if (chestGroup.visible) chestGroup.rotation.y = t * 1.4;
    buildingsGroup.traverse((obj) => { if (obj.name === 'spinY') obj.rotation.y = t * 1.8; if (obj.name === 'spinZ') obj.rotation.z = -t * 3.5; if (obj.name === 'spinX') obj.rotation.x = t * 8; if (obj.name === 'pulse') obj.scale.setScalar(0.9 + Math.sin(t * 7) * 0.16); });
    for (let i = fxParts.length - 1; i >= 0; i--) { const p = fxParts[i]; p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz; p.vy -= 0.008; p.m.rotation.y += 0.2; if (--p.life <= 0) { scene.remove(p.m); fxParts.splice(i, 1); } }
    camTargetX += (desiredTargetX - camTargetX) * 0.08; camTargetZ += (desiredTargetZ - camTargetZ) * 0.08;
    camera.position.set(camTargetX + Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, camTargetZ + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(camTargetX, 0.9, camTargetZ); renderer.render(scene, camera);
    if (now - lastSec > 1000) {
      lastSec = now;
      if (isCel) { const pd = pendingMythicDiamonds(); collectBtn.textContent = pd > 0 ? `💎 Collect +${pd} 💎` : '💎 Astral Forge Accruing...'; collectBtn.disabled = pd <= 0; }
      else { const pending = pendingColonyGold(); collectBtn.textContent = pending > 0 ? `💰 Collect +${pending.toLocaleString()}g` : '💰 Colony Accruing...'; collectBtn.disabled = pending <= 0; }
    }
  }
  islandRaf = requestAnimationFrame(animate);
}
