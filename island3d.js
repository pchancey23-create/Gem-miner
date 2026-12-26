import * as THREE from 'three';
import {
  COLONY_BUILDINGS, state, colonyBuildingCost, getColonySummary,
  pendingColonyGold, collectColonyGold, buyColonyBuilding
} from './economy.js?v=12';
import { sfx } from './sfx.js?v=1';

let islandRenderer = null;
let islandRaf = null;

export function disposeIsland() {
  if (islandRaf) { cancelAnimationFrame(islandRaf); islandRaf = null; }
  if (islandRenderer) { islandRenderer.dispose(); islandRenderer = null; }
}

function build3DStructure(id, lvl) {
  const g = new THREE.Group();
  const s = 1 + (lvl - 1) * 0.14;
  const std = (c, r = 0.7, m = 0.15, em = 0x000000) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: em, emissiveIntensity: em ? 0.55 : 0 });

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    g.add(mesh);
    return mesh;
  };

  if (id === 'camp') {
    add(new THREE.ConeGeometry(0.6, 0.75, 4), std(0xf59e0b), -0.45, 0.37, 0.2, 0, Math.PI / 4);
    add(new THREE.ConeGeometry(0.5, 0.65, 4), std(0x38bdf8),  0.45, 0.32, -0.2, 0, Math.PI / 4);
    const fire = add(new THREE.ConeGeometry(0.18, 0.36, 6), std(0xf97316, 0.3, 0, 0xf97316), 0, 0.18, 0.35);
    fire.name = 'pulse';
  } else if (id === 'lumber') {
    add(new THREE.BoxGeometry(1.1, 0.65, 0.85), std(0x78350f), 0, 0.33, 0);
    add(new THREE.ConeGeometry(0.88, 0.45, 4), std(0x451a03), 0, 0.88, 0, 0, Math.PI / 4);
    const saw = add(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), std(0xcbd5e1, 0.25, 0.8), 0.62, 0.35, 0, 0, 0, Math.PI / 2);
    saw.name = 'spinX';
  } else if (id === 'water') {
    [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => {
      add(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6), std(0x64748b), x, 0.45, z);
    });
    add(new THREE.CylinderGeometry(0.48, 0.48, 0.65, 14), std(0x38bdf8, 0.3, 0.4), 0, 1.15, 0);
    add(new THREE.ConeGeometry(0.55, 0.32, 14), std(0x1e3a8a), 0, 1.62, 0);
  } else if (id === 'cottages') {
    [[-0.45, 0.2, 0xef4444], [0.42, -0.2, 0x3b82f6], [0.0, 0.55, 0x10b981]].forEach(([x, z, rc]) => {
      add(new THREE.BoxGeometry(0.62, 0.5, 0.55), std(0xfef3c7), x, 0.25, z);
      add(new THREE.ConeGeometry(0.48, 0.36, 4), std(rc), x, 0.68, z, 0, Math.PI / 4);
    });
  } else if (id === 'store') {
    add(new THREE.BoxGeometry(1.25, 0.75, 0.9), std(0xfde68a), 0, 0.38, 0);
    add(new THREE.BoxGeometry(1.32, 0.16, 0.35), std(0xe11d48), 0, 0.62, 0.55, 0.3);
    add(new THREE.BoxGeometry(0.85, 0.22, 0.08), std(0xfbbf24, 0.3, 0.6, 0xd97706), 0, 0.9, 0.42);
  } else if (id === 'forge') {
    add(new THREE.BoxGeometry(1.15, 0.72, 0.95), std(0x475569), 0, 0.36, 0);
    add(new THREE.CylinderGeometry(0.18, 0.24, 0.85, 8), std(0x334155), 0.35, 1.05, -0.2);
    const glow = add(new THREE.BoxGeometry(0.42, 0.32, 0.12), std(0xf97316, 0.2, 0, 0xf97316), -0.2, 0.24, 0.46);
    glow.name = 'pulse';
  } else if (id === 'farm') {
    add(new THREE.BoxGeometry(1.45, 0.18, 1.0), std(0x57534e), 0, 0.09, 0);
    const glass = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.68, roughness: 0.15, metalness: 0.2 });
    add(new THREE.CylinderGeometry(0.48, 0.48, 1.35, 12, 1, false, 0, Math.PI), glass, 0, 0.18, 0, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(1.1, 0.22, 0.6), std(0x22c55e), 0, 0.24, 0);
  } else if (id === 'wind') {
    add(new THREE.CylinderGeometry(0.08, 0.14, 1.85, 10), std(0xf8fafc, 0.3, 0.3), 0, 0.92, 0);
    const hub = new THREE.Group();
    hub.position.set(0, 1.8, 0.12);
    hub.name = 'spinZ';
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.03), std(0xe2e8f0));
      blade.position.y = 0.38;
      const pivot = new THREE.Group();
      pivot.rotation.z = (i * Math.PI * 2) / 3;
      pivot.add(blade);
      hub.add(pivot);
    }
    g.add(hub);
  } else if (id === 'lighthouse') {
    add(new THREE.BoxGeometry(1.4, 0.15, 0.55), std(0x78350f), -0.6, 0.08, 0);
    add(new THREE.CylinderGeometry(0.28, 0.42, 1.65, 14), std(0xf8fafc), 0.1, 0.82, 0);
    add(new THREE.CylinderGeometry(0.35, 0.37, 0.35, 14), std(0xef4444), 0.1, 0.95, 0);
    const beacon = add(new THREE.SphereGeometry(0.22, 10, 10), std(0xfef08a, 0.1, 0, 0xfde047), 0.1, 1.78, 0);
    beacon.name = 'pulse';
  } else if (id === 'clinic') {
    add(new THREE.BoxGeometry(1.3, 0.85, 0.95), std(0xf8fafc), 0, 0.43, 0);
    add(new THREE.BoxGeometry(0.45, 0.14, 0.08), std(0xef4444, 0.3, 0, 0xef4444), 0, 0.58, 0.48);
    add(new THREE.BoxGeometry(0.14, 0.45, 0.08), std(0xef4444, 0.3, 0, 0xef4444), 0, 0.58, 0.48);
  } else if (id === 'saloon') {
    add(new THREE.BoxGeometry(1.3, 0.95, 0.9), std(0x92400e), 0, 0.48, 0);
    add(new THREE.BoxGeometry(1.35, 0.32, 0.12), std(0x78350f), 0, 1.08, 0.4);
    add(new THREE.BoxGeometry(0.9, 0.16, 0.08), std(0xf43f5e, 0.2, 0, 0xf43f5e), 0, 1.08, 0.47);
  } else if (id === 'refinery') {
    add(new THREE.BoxGeometry(1.35, 0.85, 1.0), std(0x1e293b, 0.5, 0.5), 0, 0.42, 0);
    const gem = add(new THREE.OctahedronGeometry(0.36, 0), std(0x38bdf8, 0.15, 0.5, 0x0ea5e9), 0, 1.25, 0);
    gem.name = 'spinY';
  } else if (id === 'fort') {
    add(new THREE.BoxGeometry(1.15, 1.2, 1.15), std(0x64748b, 0.85), 0, 0.6, 0);
    [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([x, z]) => {
      add(new THREE.BoxGeometry(0.26, 0.28, 0.26), std(0x475569), x, 1.32, z);
    });
  } else if (id === 'solar') {
    for (let i = -1; i <= 1; i++) {
      add(new THREE.BoxGeometry(0.45, 0.06, 0.95), std(0x1d4ed8, 0.2, 0.7, 0x1e40af), i * 0.55, 0.35, 0, 0.42);
    }
  } else if (id === 'bank') {
    add(new THREE.BoxGeometry(1.45, 0.95, 1.1), std(0xe2e8f0, 0.4, 0.2), 0, 0.48, 0);
    add(new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xfbbf24, 0.25, 0.8, 0xb45309), 0, 0.95, 0);
  } else if (id === 'resort') {
    add(new THREE.BoxGeometry(1.4, 1.15, 0.75), std(0xfef9c3), 0, 0.58, -0.25);
    add(new THREE.BoxGeometry(1.2, 0.08, 0.65), std(0x06b6d4, 0.1, 0.3, 0x0891b2), 0, 0.05, 0.55);
  } else if (id === 'academy') {
    add(new THREE.CylinderGeometry(0.7, 0.75, 0.85, 16), std(0xcbd5e1), 0, 0.42, 0);
    add(new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x6366f1, 0.25, 0.5, 0x4338ca), 0, 0.85, 0);
  } else if (id === 'palace') {
    add(new THREE.BoxGeometry(1.6, 1.1, 1.15), std(0x581c87, 0.4, 0.4), 0, 0.55, 0);
    add(new THREE.BoxGeometry(1.68, 0.16, 1.22), std(0xfbbf24, 0.2, 0.8, 0xd97706), 0, 1.15, 0);
    const sign = add(new THREE.OctahedronGeometry(0.32, 0), std(0xf43f5e, 0.2, 0.5, 0xf43f5e), 0, 1.55, 0);
    sign.name = 'spinY';
  } else if (id === 'spaceport') {
    add(new THREE.CylinderGeometry(0.85, 0.95, 0.16, 16), std(0x334155), 0, 0.08, 0);
    add(new THREE.CylinderGeometry(0.24, 0.3, 1.45, 14), std(0xf8fafc, 0.3, 0.4), 0, 0.88, 0);
    add(new THREE.ConeGeometry(0.24, 0.55, 14), std(0xef4444), 0, 1.88, 0);
    const thr = add(new THREE.SphereGeometry(0.2, 10, 10), std(0x38bdf8, 0.1, 0, 0x38bdf8), 0, 0.2, 0);
    thr.name = 'pulse';
  } else {
    // Capitol Citadel
    add(new THREE.CylinderGeometry(1.05, 1.25, 0.95, 8), std(0xf8fafc, 0.35, 0.3), 0, 0.48, 0);
    add(new THREE.CylinderGeometry(0.65, 0.82, 1.1, 8), std(0xfde68a, 0.25, 0.6), 0, 1.45, 0);
    add(new THREE.ConeGeometry(0.68, 1.1, 8), std(0xfbbf24, 0.2, 0.85, 0xd97706), 0, 2.55, 0);
    const crown = add(new THREE.OctahedronGeometry(0.34, 0), std(0x38bdf8, 0.1, 0.6, 0x38bdf8), 0, 3.35, 0);
    crown.name = 'spinY';
  }

  if (lvl >= 3) {
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 0.94, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: lvl >= 5 ? 0x38bdf8 : 0xfbbf24, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    halo.position.y = 0.04;
    g.add(halo);
  }

  g.scale.setScalar(s);
  return g;
}

export function renderIslandView(container, onHudUpdate) {
  disposeIsland();
  container.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;height:100%;';

  // Top 3D Island Viewport
  const stageBox = document.createElement('div');
  stageBox.style.cssText = 'position:relative;width:100%;height:265px;flex-shrink:0;border-radius:14px;overflow:hidden;border:1px solid #1e3a5f;background:#07192f;';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;';
  stageBox.appendChild(canvas);

  const badge = document.createElement('div');
  badge.style.cssText = 'position:absolute;top:8px;left:8px;background:rgba(7,15,28,0.78);border:1px solid #334155;border-radius:9px;padding:5px 8px;font-size:11px;font-weight:700;color:#e2e8f0;pointer-events:none;';
  stageBox.appendChild(badge);

  const zoomBox = document.createElement('div');
  zoomBox.style.cssText = 'position:absolute;top:8px;right:8px;display:flex;gap:4px;';
  const mkZ = (txt) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.style.cssText = 'width:28px;height:28px;border-radius:8px;border:1px solid #334155;background:rgba(15,23,42,0.82);color:#fff;font-weight:800;font-size:15px;';
    return b;
  };
  const zIn = mkZ('+'), zOut = mkZ('−');
  zoomBox.append(zIn, zOut);
  stageBox.appendChild(zoomBox);

  const hint = document.createElement('div');
  hint.textContent = 'Drag to orbit 3D Colony Island';
  hint.style.cssText = 'position:absolute;bottom:6px;left:50%;transform:translateX(-50%);background:rgba(7,15,28,0.7);color:#94a3b8;font-size:10px;padding:3px 8px;border-radius:999px;pointer-events:none;';
  stageBox.appendChild(hint);

  // Collect Colony Income Bar
  const collectBar = document.createElement('div');
  collectBar.className = 'card';
  collectBar.style.cssText = 'padding:9px 11px;background:linear-gradient(135deg,#0f2942,#111d32);border-color:#1e40af;';
  const collectInfo = document.createElement('div');
  const collectBtn = document.createElement('button');
  collectBtn.className = 'act-btn';
  collectBar.append(collectInfo, collectBtn);

  // Scrollable Buildings List
  const list = document.createElement('div');
  list.style.cssText = 'display:flex;flex-direction:column;gap:8px;overflow-y:auto;flex:1;padding-bottom:14px;';

  wrap.append(stageBox, collectBar, list);
  container.appendChild(wrap);

  // --- Three.js 3D Island Scene ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x38bdf8);
  scene.fog = new THREE.FogExp2(0x7dd3fc, 0.016);

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  islandRenderer = renderer;

  const resize = () => {
    const w = stageBox.clientWidth || 340, h = stageBox.clientHeight || 265;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();

  scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sun.position.set(14, 22, 12);
  scene.add(sun);

  // Animated Ocean
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.35 })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.35;
  scene.add(ocean);

  // Bare 3D Island Terrain (Sandy Beach + Lush Grass Plateau + Central Mine Entrance)
  const beach = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, 11.2, 0.7, 28),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.92 })
  );
  beach.position.y = -0.1;
  scene.add(beach);

  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 8.9, 0.45, 28),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.88 })
  );
  grass.position.y = 0.28;
  scene.add(grass);

  // Starter Mine Shaft Entrance
  const mineArch = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.1), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
  mineArch.position.set(0, 0.95, 2.2);
  const mineHole = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 0.15), new THREE.MeshBasicMaterial({ color: 0x05070c }));
  mineHole.position.set(0, 0.82, 2.75);
  scene.add(mineArch, mineHole);

  // Starter palm trees
  [[-7.2, 2.4], [7.2, -2.6], [-2.8, -7.2], [4.4, 6.4]].forEach(([px, pz]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    trunk.position.set(px, 0.9, pz);
    const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.65, 7), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
    leaves.position.set(px, 1.65, pz);
    scene.add(trunk, leaves);
  });

  // Dynamic Colony Buildings Group
  const buildingsGroup = new THREE.Group();
  buildingsGroup.position.y = 0.5;
  scene.add(buildingsGroup);

  const syncBuildings = () => {
    while (buildingsGroup.children.length) buildingsGroup.remove(buildingsGroup.children[0]);
    for (const b of COLONY_BUILDINGS) {
      const lvl = state.colony[b.id] || 0;
      if (lvl > 0) {
        const mesh = build3DStructure(b.id, lvl);
        mesh.position.set(b.pos[0], 0, b.pos[1]);
        buildingsGroup.add(mesh);
      } else {
        const pad = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.46, 16).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
        );
        pad.position.set(b.pos[0], 0.02, b.pos[1]);
        buildingsGroup.add(pad);
      }
    }
  };

  // Orbit Camera State
  let yaw = 0.6, pitch = 0.58, dist = 19;
  let dragging = false, lastX = 0, lastY = 0;

  zIn.addEventListener('click', () => { dist = Math.max(10, dist - 2.5); });
  zOut.addEventListener('click', () => { dist = Math.min(30, dist + 2.5); });

  const startDrag = (x, y) => { dragging = true; lastX = x; lastY = y; };
  const moveDrag = (x, y) => {
    if (!dragging) return;
    yaw -= (x - lastX) * 0.01;
    pitch = Math.max(0.22, Math.min(1.15, pitch + (y - lastY) * 0.008));
    lastX = x; lastY = y;
  };
  canvas.addEventListener('touchstart', (e) => { if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  canvas.addEventListener('touchmove',  (e) => { if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  canvas.addEventListener('touchend', () => { dragging = false; });
  canvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
  window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
  window.addEventListener('mouseup', () => { dragging = false; });

  const refreshUI = () => {
    const sum = getColonySummary();
    const pending = pendingColonyGold();
    badge.textContent = `🏝️ ${sum.built}/${COLONY_BUILDINGS.length} Built · 👥 ${sum.pop} Pop · +${sum.gpm}g/m`;
    collectInfo.innerHTML = `<div><strong>💰 Colony Treasury: +${pending.toLocaleString()}g ready</strong></div><div class="sub">Income: ${sum.gpm.toLocaleString()}g/min · +${Math.round(sum.spd * 100)}% Spd · +${Math.round(sum.sell * 100)}% Sell · +${sum.hp} HP</div>`;
    collectBtn.textContent = pending > 0 ? `Collect +${pending}g` : 'Accruing...';
    collectBtn.disabled = pending <= 0;

    list.innerHTML = '';
    for (const b of COLONY_BUILDINGS) {
      const lvl = state.colony[b.id] || 0;
      const maxed = lvl >= 5;
      const cost = colonyBuildingCost(b);
      const card = document.createElement('div');
      card.className = 'card';
      const info = document.createElement('div');
      const statusTag = lvl === 0 ? `<span style="color:#94a3b8">[${b.cat}]</span>` : `<span style="color:#34d399">Lv ${lvl}/5</span>`;
      info.innerHTML = `<div><strong>${b.name}</strong> ${statusTag}</div><div class="sub">${b.desc} · +${b.gpm}g/m</div>`;
      const btn = document.createElement('button');
      btn.className = 'act-btn';
      btn.textContent = maxed ? 'MAX ✓' : lvl === 0 ? `Build ${cost.toLocaleString()}g` : `Up ${cost.toLocaleString()}g`;
      btn.disabled = maxed || state.gold < cost;
      btn.addEventListener('click', () => {
        const res = buyColonyBuilding(b.id);
        if (res === 'built' || res === 'upgraded') {
          sfx.jackpot();
          syncBuildings();
          refreshUI();
          onHudUpdate();
        }
      });
      card.append(info, btn);
      list.appendChild(card);
    }
  };

  collectBtn.addEventListener('click', () => {
    if (collectColonyGold() > 0) {
      sfx.coin();
      refreshUI();
      onHudUpdate();
    }
  });

  syncBuildings();
  refreshUI();

  let lastSec = 0;
  function animate(now) {
    islandRaf = requestAnimationFrame(animate);
    if (!dragging) yaw += 0.0025;
    ocean.position.y = -0.35 + Math.sin(now * 0.002) * 0.06;

    buildingsGroup.traverse((obj) => {
      if (obj.name === 'spinY') obj.rotation.y = now * 0.0025;
      if (obj.name === 'spinZ') obj.rotation.z = -now * 0.004;
      if (obj.name === 'spinX') obj.rotation.x = now * 0.012;
      if (obj.name === 'pulse') {
        const sc = 0.9 + Math.sin(now * 0.008) * 0.16;
        obj.scale.setScalar(sc);
      }
    });

    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(0, 0.7, 0);
    renderer.render(scene, camera);

    if (now - lastSec > 1000) {
      lastSec = now;
      const pending = pendingColonyGold();
      collectBtn.textContent = pending > 0 ? `Collect +${pending}g` : 'Accruing...';
      collectBtn.disabled = pending <= 0;
    }
  }
  islandRaf = requestAnimationFrame(animate);
}
