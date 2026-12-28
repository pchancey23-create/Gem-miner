import * as THREE from 'three';

function makeCaveTextures(baseHex, fleckHex, repeat = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d'); ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  const b = document.createElement('canvas'); b.width = 256; b.height = 256;
  const bctx = b.getContext('2d'); bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 800; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 2 + Math.random() * 12, ang = Math.random() * Math.PI;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.28)' : i % 3 === 1 ? 'rgba(255,255,255,0.11)' : fleckHex;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.65, ang, 0, Math.PI * 2); ctx.fill();
    bctx.fillStyle = i % 2 === 0 ? '#bcbcbc' : '#4a4a4a';
    bctx.beginPath(); bctx.ellipse(x, y, r, r * 0.65, ang, 0, Math.PI * 2); bctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2.5;
  bctx.strokeStyle = '#181818'; bctx.lineWidth = 3;
  for (let i = 0; i < 22; i++) {
    ctx.beginPath(); bctx.beginPath();
    let x = Math.random() * 256, y = Math.random() * 256; ctx.moveTo(x, y); bctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 42; y += (Math.random() - 0.5) * 42; ctx.lineTo(x, y); bctx.lineTo(x, y); }
    ctx.stroke(); bctx.stroke();
  }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeat, repeat); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(repeat, repeat);
  return { map, bump };
}

function makeOrganicBoulderGeo(radius = 0.62, detail = 2, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const n = 1 + Math.sin(vx * 4.3 + seed) * 0.14 + Math.cos(vy * 3.7 + seed * 2) * 0.12 + Math.sin(vz * 4.9 - seed) * 0.12;
    pos.setXYZ(i, vx * n, vy * n, vz * n);
  }
  geo.computeVertexNormals(); return geo;
}

export class Mine3DRenderer {
  constructor(canvas, fxCanvas, gridSize = 21) {
    this.canvas = canvas; this.fxCanvas = fxCanvas; this.fxCtx = fxCanvas.getContext('2d'); this.grid = gridSize;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x090e1c); this.scene.fog = new THREE.FogExp2(0x090e1c, 0.038);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.38;

    this.hemi = new THREE.HemisphereLight(0xbae6fd, 0x3b261d, 0.9); this.scene.add(this.hemi);
    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 0.95); this.dirLight.position.set(12, 20, 14);
    this.dirLight.castShadow = true; this.dirLight.shadow.mapSize.set(1024, 1024); this.scene.add(this.dirLight);
    this.headlamp = new THREE.PointLight(0xfff4d6, 5.2, 15, 1.3); this.headlamp.castShadow = true; this.scene.add(this.headlamp);

    const floorTex = makeCaveTextures('#292429', 'rgba(130,110,100,0.22)', 8);
    this.floorTex = floorTex.map; this.floorBump = floorTex.bump;
    this.floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(gridSize + 6, gridSize + 6),
      new THREE.MeshStandardMaterial({ map: this.floorTex, bumpMap: this.floorBump, bumpScale: 0.16, roughness: 0.72, metalness: 0.12 })
    );
    this.floorMesh.rotation.x = -Math.PI / 2; this.floorMesh.position.set(gridSize / 2 - 0.5, 0, gridSize / 2 - 0.5); this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.worldGroup = new THREE.Group(); this.scene.add(this.worldGroup);
    this.tileMeshes = new Map(); this.enemyMeshes = new Map(); this.particles = []; this.torchLights = [];
    this.bossGroup = null; this.bossRing = null;
    this.wallGeos = [makeOrganicBoulderGeo(0.72, 2, 1.1), makeOrganicBoulderGeo(0.74, 2, 2.7), makeOrganicBoulderGeo(0.7, 2, 4.3)];
    this.rockGeo = makeOrganicBoulderGeo(0.46, 2, 5.5); this.partGeo = new THREE.OctahedronGeometry(0.085, 0);

    const moteGeo = new THREE.BufferGeometry();
    const motePos = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) { motePos[i * 3] = Math.random() * gridSize; motePos[i * 3 + 1] = 0.4 + Math.random() * 2.2; motePos[i * 3 + 2] = Math.random() * gridSize; }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.dustMotes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.08, transparent: true, opacity: 0.55 }));
    this.scene.add(this.dustMotes);

    this.minerGroup = this._buildMiner(); this.scene.add(this.minerGroup);
    this.droneMesh = this._buildDrone(); this.scene.add(this.droneMesh);
    this.resize();
  }

  _buildMiner() {
    const g = new THREE.Group();
    const skin = new THREE.MeshPhysicalMaterial({ color: 0xf6cfa9, roughness: 0.36, clearcoat: 0.1 });
    this.suitMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.32, metalness: 0.18, clearcoat: 0.28 });
    this.sleeveMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
    this.hatMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.2, clearcoat: 0.6 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x5c2d0c, roughness: 0.65 });

    this.legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 8, 12), this.sleeveMat); this.legL.position.set(-0.11, 0.2, 0); this.legL.castShadow = true;
    this.legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 8, 12), this.sleeveMat); this.legR.position.set(0.11, 0.2, 0); this.legR.castShadow = true;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.25, 10, 16), this.suitMat); torso.position.y = 0.57; torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), leather); belt.position.y = 0.44;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.17), leather); pack.position.set(0, 0.6, -0.2);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 18), skin); head.position.y = 0.96; head.castShadow = true;
    const blackHair = new THREE.MeshPhysicalMaterial({ color: 0x0b0e17, roughness: 0.25, clearcoat: 0.8 });
    const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.38, 10, 14), blackHair); hairBack.position.set(0, 0.78, -0.14);
    const hairL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 8, 10), blackHair); hairL.position.set(-0.185, 0.8, -0.02);
    const hairR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 8, 10), blackHair); hairR.position.set(0.185, 0.8, -0.02);
    const stacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.09, 6, 8), blackHair); stacheL.position.set(-0.052, 0.89, 0.198); stacheL.rotation.z = 1.25;
    const stacheR = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.09, 6, 8), blackHair); stacheR.position.set(0.052, 0.89, 0.198); stacheR.rotation.z = -1.25;
    const soulPatch = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.065, 6), blackHair); soulPatch.position.set(0, 0.82, 0.196); soulPatch.rotation.x = Math.PI;

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), this.hatMat); helmet.position.y = 1.0;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.2 }));
    lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 1.1, 0.21);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 1.08, 1.35);

    this.pickArm = new THREE.Group(); this.pickArm.position.set(0.27, 0.68, 0.05);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 10), this.sleeveMat); arm.position.set(0, -0.06, 0.14); arm.rotation.x = Math.PI / 3;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), leather); handle.position.set(0, 0.08, 0.35); handle.rotation.x = Math.PI / 2.2;
    const pickHead = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.038, 10, 16, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, metalness: 0.9, roughness: 0.12 }));
    pickHead.position.set(0, 0.23, 0.46); pickHead.rotation.y = Math.PI / 2;
    this.pickArm.add(arm, handle, pickHead);

    g.add(this.legL, this.legR, torso, belt, pack, head, hairBack, hairL, hairR, stacheL, stacheR, soulPatch, helmet, lamp, beam, this.pickArm);
    return g;
  }

  _buildDrone() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.0, metalness: 0.65, clearcoat: 0.8 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 10, 24), new THREE.MeshBasicMaterial({ color: 0xfde047 })); ring.rotation.x = Math.PI / 2;
    g.add(body, ring); g.visible = false; return g;
  }

  resize() {
    const w = this.canvas.parentElement?.clientWidth || window.innerWidth, h = this.canvas.parentElement?.clientHeight || 480;
    this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h, false);
    this.fxCanvas.width = w; this.fxCanvas.height = h;
  }

  clearBoss() {
    if (this.bossGroup) { this.scene.remove(this.bossGroup); this.bossGroup = null; }
    if (this.bossRing) { this.scene.remove(this.bossRing); this.bossRing = null; }
  }

  syncMap(map, elev, mine) {
    while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);
    this.tileMeshes.clear(); this.enemyMeshes.forEach((m) => this.scene.remove(m)); this.enemyMeshes.clear();
    this.torchLights = [];
    this.curMine = mine;
    const rockHex = mine.rock || '#4b5563', veinHex = mine.vein || '#38bdf8';
    const wallT = makeCaveTextures(rockHex, 'rgba(255,255,255,0.1)', 1);
    this.wallMat = new THREE.MeshStandardMaterial({ map: wallT.map, bumpMap: wallT.bump, bumpScale: 0.14, roughness: 0.78, metalness: 0.1 });
    this.terraceMat = new THREE.MeshStandardMaterial({ map: this.floorTex, bumpMap: this.floorBump, bumpScale: 0.12, color: 0xcbd5e1, roughness: 0.75 });
    this.veinMat = new THREE.MeshPhysicalMaterial({ color: veinHex, emissive: veinHex, emissiveIntensity: 1.1, metalness: 0.45, roughness: 0.12, clearcoat: 0.9 });
    this.goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, metalness: 0.88, roughness: 0.12, clearcoat: 0.8 });
    const bgCol = mine.isDiamondRift ? 0x061930 : 0x090e1c; this.scene.background.setHex(bgCol); this.scene.fog.color.setHex(bgCol);

    const puddleMat = new THREE.MeshPhysicalMaterial({ color: 0x0c4a6e, roughness: 0.05, metalness: 0.6, clearcoat: 1.0, transparent: true, opacity: 0.55 });
    const N = map.length;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const t = map[y][x], el = elev[y][x] || 0;
        if (el > 0 && t !== 5) { const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, el * 0.72, 12), this.terraceMat); plat.position.set(x, el * 0.36, y); plat.receiveShadow = true; this.worldGroup.add(plat); }
        if (t === 0 && el === 0 && ((x * 29 + y * 47) % 19 === 0)) {
          const pud = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), puddleMat); pud.rotation.x = -Math.PI / 2; pud.position.set(x, 0.015, y); this.worldGroup.add(pud);
        }
        if (t === 5) {
          let adjOpen = false;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map[y + dy]?.[x + dx] !== undefined && map[y + dy][x + dx] !== 5) adjOpen = true;
          if (adjOpen) this._addOrganicCaveWall(x, y);
        } else if (t !== 0) this.addTileMesh(x, y, t, el);
      }
    }
  }

  _addOrganicCaveWall(x, y) {
    const g = new THREE.Group(), seed = (x * 17 + y * 31) % 3;
    const base = new THREE.Mesh(this.wallGeos[seed], this.wallMat); base.position.set(0, 0.58, 0); base.scale.set(1.08, 1.15, 1.08); base.rotation.set(seed * 0.6, (x + y) * 0.8, 0); base.castShadow = true; base.receiveShadow = true; g.add(base);
    const top = new THREE.Mesh(this.wallGeos[(seed + 1) % 3], this.wallMat); top.position.set((seed - 1) * 0.14, 1.32, ((x % 3) - 1) * 0.12); top.scale.set(0.95, 0.9, 0.95); g.add(top);
    const h = (x * 73 + y * 19) % 15;
    if (h === 0) { const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.veinMat); crys.position.set(0, 0.98, 0.54); crys.scale.set(0.7, 1.45, 0.7); g.add(crys); }
    else if (h === 5) {
      const torch = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 7), new THREE.MeshBasicMaterial({ color: 0xffb703 })); torch.position.set(0, 1.12, 0.56); g.add(torch);
      if (this.torchLights.length < 6) {
        const pt = new THREE.PointLight(0xff9f1c, 2.2, 6.5, 1.5); pt.position.set(0, 1.25, 0.68); g.add(pt); this.torchLights.push(pt);
      }
    }
    g.position.set(x, 0, y); this.worldGroup.add(g);
  }

  addTileMesh(x, y, t, el = 0) {
    const key = `${x},${y}`; if (this.tileMeshes.has(key)) this.removeTile(x, y);
    const g = new THREE.Group(), baseY = el * 0.72;
    if (t === 1 || t === 2 || t === 3) {
      const sc = t === 3 ? 1.18 : t === 2 ? 0.98 : 0.85;
      const rock = new THREE.Mesh(this.rockGeo, this.wallMat); rock.position.y = 0.4 * sc; rock.scale.setScalar(sc); rock.rotation.set(x * 0.7, y * 1.1, 0); rock.castShadow = true; g.add(rock);
      if (t >= 2) {
        const cMat = t === 3 ? this.goldMat : this.veinMat, cnt = t === 3 ? 6 : 3;
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.OctahedronGeometry(t === 3 ? 0.19 : 0.15, 0), cMat);
          sp.position.set(Math.cos(a) * 0.28 * sc, 0.45 * sc + (i % 2) * 0.15, Math.sin(a) * 0.28 * sc); sp.scale.set(0.7, 1.55, 0.7); sp.rotation.z = Math.cos(a) * 0.4; g.add(sp);
        }
      }
    } else if (t === 4) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.42, 10), this.terraceMat); ped.position.y = 0.21;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshPhysicalMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.5, clearcoat: 1.0 })); orb.position.y = 0.86; orb.name = 'spin'; g.add(ped, orb);
    } else if (t === 6) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 1.15), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 })); ramp.position.set(0, 0.36, 0); ramp.rotation.x = 0.62; g.add(ramp);
    } else if (t === 7) {
      const wood = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      [-0.24, 0.24].forEach((lx) => { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), wood); rail.position.set(lx, 0.45, 0); rail.rotation.x = 0.25; g.add(rail); });
      for (let r = 0; r < 4; r++) { const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), wood); rung.rotation.z = Math.PI / 2; rung.position.set(0, 0.16 + r * 0.2, 0.06 - r * 0.04); g.add(rung); }
    } else if (t === 8) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.38, 0.3), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 })); frame.position.y = 0.69;
      const lock = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 10, 18), this.goldMat); lock.position.set(0, 0.72, 0.17); g.add(frame, lock);
    } else if (t === 9) {
      const keyG = new THREE.Group(); keyG.position.y = 0.6; keyG.name = 'spin';
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 10, 16), this.goldMat); bow.position.y = 0.14;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), this.goldMat); shaft.position.y = -0.1;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.04), this.goldMat); tooth.position.set(0.07, -0.2, 0);
      keyG.add(bow, shaft, tooth); g.add(keyG);
    }
    g.position.set(x, baseY, y); this.worldGroup.add(g); this.tileMeshes.set(key, g);
  }

  removeTile(x, y) { const key = `${x},${y}`, m = this.tileMeshes.get(key); if (m) { this.worldGroup.remove(m); this.tileMeshes.delete(key); } }
  spawnParticles(wx, wz, hexCss, count = 12, el = 0) {
    const mat = new THREE.MeshBasicMaterial({ color: hexCss });
    for (let i = 0; i < count; i++) { const m = new THREE.Mesh(this.partGeo, mat); m.position.set(wx, el * 0.72 + 0.45, wz); this.scene.add(m); this.particles.push({ m, vx: (Math.random() - 0.5) * 0.14, vy: 0.08 + Math.random() * 0.12, vz: (Math.random() - 0.5) * 0.14, life: 30 }); }
  }

  _buildEnemy(kind) {
    const g = new THREE.Group();
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2e63 });
    if (kind === 'golem') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75, emissive: 0xea580c, emissiveIntensity: 0.35 });
      const body = new THREE.Mesh(makeOrganicBoulderGeo(0.38, 1, 2.2), mat); body.position.y = 0.56;
      const shL = new THREE.Mesh(makeOrganicBoulderGeo(0.22, 1, 4.1), mat); shL.position.set(-0.36, 0.78, 0);
      const shR = shL.clone(); shR.position.x = 0.36;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 })); core.position.set(0, 0.58, 0.28);
      g.add(body, shL, shR, core);
    } else if (kind === 'bandit') {
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 10), new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 })); cloak.position.y = 0.45;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 })); hood.position.y = 0.92;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.08), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x00e5ff, emissiveIntensity: 0.9 })); blade.position.set(0.24, 0.55, 0.22); blade.rotation.x = Math.PI / 3;
      g.add(cloak, hood, blade);
    } else {
      const mat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.24, 8, 12), mat); body.position.y = 0.44;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), mat); head.position.y = 0.82;
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), mat); earL.position.set(-0.22, 0.85, 0); earL.rotation.z = 1.2;
      const earR = earL.clone(); earR.position.x = 0.22; earR.rotation.z = -1.2;
      g.add(body, head, earL, earR);
    }
    [-0.07, 0.07].forEach((ex) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat); e.position.set(ex, kind === 'goblin' ? 0.84 : 0.94, 0.17); g.add(e); });
    return g;
  }

  render({ visX, visY, visElev, playerAngle, stepPhase, digPct, digging, boss, enemies, mine, miner, hasDrone, visRadius, shakeAmt, floats, now }) {
    const t = now * 0.001;
    this.suitMat.color.set(miner.suit); this.sleeveMat.color.set(miner.sleeve); this.hatMat.color.set(miner.hat);
    const wy = visElev * 0.72;
    this.minerGroup.position.set(visX, wy + Math.abs(Math.sin(stepPhase)) * 0.07, visY);
    this.minerGroup.rotation.y = playerAngle;
    this.legL.rotation.x = Math.sin(stepPhase) * 0.55; this.legR.rotation.x = -Math.sin(stepPhase) * 0.55;
    this.pickArm.rotation.x = digPct > 0 ? -Math.sin(digPct * Math.PI * 2) * 1.15 : Math.sin(stepPhase) * 0.25;
    this.headlamp.position.set(visX, wy + 1.55, visY); this.headlamp.distance = Math.max(12, visRadius * 2.7);
    this.torchLights.forEach((pt, i) => { pt.intensity = 1.9 + Math.sin(t * 9 + i * 2.1) * 0.45; });
    this.dustMotes.position.y = Math.sin(t * 0.8) * 0.12;
    this.droneMesh.visible = !!hasDrone;
    if (hasDrone) { this.droneMesh.position.set(visX + Math.cos(t * 2.4) * 0.65, wy + 1.45 + Math.sin(t * 4) * 0.12, visY + Math.sin(t * 2.4) * 0.65); this.droneMesh.rotation.y = t * 2.5; }
    this.tileMeshes.forEach((g) => { const sp = g.getObjectByName('spin'); if (sp) sp.rotation.y = t * 2.2; });

    const aliveIds = new Set(enemies.map((e) => e.id));
    this.enemyMeshes.forEach((mesh, id) => { if (!aliveIds.has(id)) { this.scene.remove(mesh); this.enemyMeshes.delete(id); } });
    for (const e of enemies) {
      let mesh = this.enemyMeshes.get(e.id); if (!mesh) { mesh = this._buildEnemy(e.kind); this.scene.add(mesh); this.enemyMeshes.set(e.id, mesh); }
      mesh.position.set(e.x, (e.el || 0) * 0.72 + Math.abs(Math.sin(t * 7 + e.id)) * 0.06, e.y); mesh.rotation.y = e.angle || 0; mesh.scale.setScalar(e.hitFlash > 0 ? 1.15 : 1.0);
    }
    if (boss) {
      if (!this.bossGroup) {
        this.bossGroup = new THREE.Group();
        const core = new THREE.Mesh(makeOrganicBoulderGeo(0.82, 2, 9.1), new THREE.MeshPhysicalMaterial({ color: mine.vein, emissive: mine.vein, emissiveIntensity: 0.9, roughness: 0.18, clearcoat: 0.9 }));
        core.position.y = 1.0; this.bossGroup.add(core);
        for (let i = 0; i < 4; i++) {
          const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.goldMat);
          const a = (i * Math.PI) / 2; sh.position.set(Math.cos(a) * 1.15, 1.0, Math.sin(a) * 1.15); this.bossGroup.add(sh);
        }
        this.scene.add(this.bossGroup);
        this.bossRing = new THREE.Mesh(new THREE.RingGeometry(boss.blastRadius - 0.16, boss.blastRadius, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a3c, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
        this.scene.add(this.bossRing);
      }
      this.bossGroup.position.set(boss.x, Math.sin(t * 3) * 0.16, boss.y); this.bossGroup.rotation.y = t * 1.1; this.bossGroup.scale.setScalar(boss.hitFlash > 0 ? 1.14 : 1.0);
      this.bossRing.visible = boss.charging; this.bossRing.position.set(boss.x, 0.06, boss.y);
    } else if (this.bossGroup) this.clearBoss();

    for (let i = this.particles.length - 1; i >= 0; i--) { const p = this.particles[i]; p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz; p.vy -= 0.008; if (--p.life <= 0) { this.scene.remove(p.m); this.particles.splice(i, 1); } }
    const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.04 : 0, sz = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.04 : 0;
    this.camera.position.set(visX + sx, wy + 7.4, visY + 6.3 + sz); this.camera.lookAt(visX, wy + 0.45, visY - 0.2); this.renderer.render(this.scene, this.camera);

    const ctx = this.fxCtx, w = this.fxCanvas.width, h = this.fxCanvas.height; ctx.clearRect(0, 0, w, h);
    const project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; };
    if (digging && digPct > 0) { const p = project(digging.x, wy + 1.1, digging.y); ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(p.x - 26, p.y - 6, 52, 8); ctx.fillStyle = '#00ff9d'; ctx.fillRect(p.x - 25, p.y - 5, 50 * digPct, 6); }
    ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.wy += 0.014; const p = project(f.wx, f.wy, f.wz); ctx.globalAlpha = Math.min(1, f.life / 20); ctx.fillStyle = '#000'; ctx.fillText(f.text, p.x + 1, p.y + 1); ctx.fillStyle = f.color; ctx.fillText(f.text, p.x, p.y); if (--f.life <= 0) floats.splice(i, 1); }
    ctx.globalAlpha = 1;
  }
}
