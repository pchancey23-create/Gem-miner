import * as THREE from 'three';

function makeRockTexture(baseHex, fleckHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : i % 3 === 1 ? 'rgba(0,0,0,0.18)' : fleckHex;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 10, 2 + Math.random() * 6);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 128, Math.random() * 128);
    ctx.lineTo(Math.random() * 128, Math.random() * 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#333a4a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#475569' : '#262d3d';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 7, 3 + Math.random() * 7);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

const ELEV_H = 0.72;

export class Mine3DRenderer {
  constructor(canvas, overlayCanvas, gridSize) {
    this.GRID = gridSize;
    this.CENTER = Math.floor(gridSize / 2);
    this.overlay = overlayCanvas;
    this.oCtx = overlayCanvas.getContext('2d');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161d2e);
    this.scene.fog = new THREE.FogExp2(0x161d2e, 0.045);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 75);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.38;

    this.hemi = new THREE.HemisphereLight(0xdbeafe, 0x475569, 1.35);
    this.scene.add(this.hemi);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    this.dirLight.position.set(12, 22, 14);
    this.scene.add(this.dirLight);

    this.headlamp = new THREE.PointLight(0xfff7d6, 5.4, 13, 1.1);
    this.scene.add(this.headlamp);

    const floorGeo = new THREE.PlaneGeometry(gridSize + 6, gridSize + 6);
    const floorMat = new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.85, metalness: 0.1 });
    this.floor = new THREE.Mesh(floorGeo, floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.set((gridSize - 1) / 2, 0, (gridSize - 1) / 2);
    this.scene.add(this.floor);

    this._buildMineShaftProps();

    this.rockGeo = new THREE.BoxGeometry(0.92, 0.82, 0.92);
    this.capGeo = new THREE.DodecahedronGeometry(0.45, 0);
    this.bedrockGeo = new THREE.BoxGeometry(1.0, 1.85, 1.0);
    this.ledgeGeo = new THREE.BoxGeometry(1.0, ELEV_H, 1.0);
    this.crystalGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.bigCrystalGeo = new THREE.OctahedronGeometry(0.36, 0);
    this.partGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);

    this.tileMeshes = new Map();
    this.ledgeGroup = new THREE.Group();
    this.scene.add(this.ledgeGroup);
    this.enemyMeshes = new Map();
    this.particles = [];
    this.bossGroup = null;
    this.shockRing = null;

    this.minerGroup = this._buildMiner();
    this.scene.add(this.minerGroup);
    this.droneGroup = this._buildDrone();
    this.scene.add(this.droneGroup);

    this.lastMinerStyle = '';
    this.resize();
  }

  _buildMineShaftProps() {
    const C = this.CENTER;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.5 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a3444, roughness: 0.92 });

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.06, 3.1), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
    shaft.position.set(C, 0.02, C);
    this.scene.add(shaft);

    const addTrack = (horizontal) => {
      for (let i = 1; i < this.GRID - 1; i++) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? 0.12 : 0.6, 0.04, horizontal ? 0.6 : 0.12), woodMat);
        tie.position.set(horizontal ? i : C, 0.04, horizontal ? C : i);
        this.scene.add(tie);
      }
      [-0.2, 0.2].forEach((off) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? this.GRID - 2 : 0.05, 0.05, horizontal ? 0.05 : this.GRID - 2), railMat);
        rail.position.set(horizontal ? C : C + off, 0.07, horizontal ? C + off : C);
        this.scene.add(rail);
      });
    };
    addTrack(true);
    addTrack(false);

    [[C - 1.5, C - 1.5], [C + 1.5, C - 1.5], [C - 1.5, C + 1.5], [C + 1.5, C + 1.5]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.85, 0.18), woodMat);
      post.position.set(px, 0.92, pz);
      this.scene.add(post);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), lanternMat);
      lantern.position.set(px, 1.55, pz);
      this.scene.add(lantern);
    });
    const beamN = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 0.16), woodMat);
    beamN.position.set(C, 1.82, C - 1.5);
    const beamS = beamN.clone(); beamS.position.z = C + 1.5;
    this.scene.add(beamN, beamS);

    const shaftLight = new THREE.PointLight(0xfde68a, 3.6, 12, 1.2);
    shaftLight.position.set(C, 2.2, C);
    this.scene.add(shaftLight);

    const cart = new THREE.Group();
    cart.position.set(C - 0.95, 0.08, C - 0.95);
    cart.rotation.y = 0.7;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.4), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 }));
    body.position.y = 0.24;
    const gemPile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.85 }));
    gemPile.position.set(0, 0.42, 0);
    cart.add(body, gemPile);
    this.scene.add(cart);

    for (let i = -1; i <= this.GRID; i++) {
      [[-1, i], [this.GRID, i], [i, -1], [i, this.GRID]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.0 + ((wx + wz) % 3) * 0.25, 1.05), wallMat);
        w.position.set(wx, 0.95, wz);
        this.scene.add(w);
      });
    }
  }

  resize() {
    const w = this.overlay.clientWidth || window.innerWidth;
    const h = this.overlay.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.overlay.width = w;
    this.overlay.height = h;
  }

  _buildMiner() {
    const g = new THREE.Group();
    const mat = (c, em = 0x000000) => new THREE.MeshStandardMaterial({ color: c, emissive: em, emissiveIntensity: em ? 0.35 : 0, roughness: 0.45, metalness: 0.25 });

    this.mBootL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), mat(0x4a3525));
    this.mBootL.position.set(-0.13, 0.09, 0);
    this.mBootR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), mat(0x4a3525));
    this.mBootR.position.set(0.13, 0.09, 0);

    this.mBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.28), mat(0x2563eb));
    this.mBody.position.set(0, 0.39, 0);

    this.mArmL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), mat(0xdc2626));
    this.mArmL.position.set(-0.29, 0.40, 0);
    this.mArmR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), mat(0xdc2626));
    this.mArmR.position.set(0.29, 0.40, 0);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mat(0xf6cfa8));
    head.position.set(0, 0.74, 0);

    this.mHat = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0xfacc15));
    this.mHat.position.set(0, 0.77, 0);
    this.mBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16), mat(0xfacc15));
    this.mBrim.position.set(0, 0.78, 0);

    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.85, 0.21);

    this.mVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    this.mVisor.position.set(0, 0.74, 0.17);
    this.mVisor.visible = false;

    this.pickPivot = new THREE.Group();
    this.pickPivot.position.set(0.32, 0.44, 0.1);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 8), mat(0x92400e));
    handle.position.set(0, 0.18, 0.12);
    handle.rotation.x = 0.5;
    this.pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.09), mat(0xe2e8f0, 0x334155));
    this.pickHead.position.set(0, 0.42, 0.25);
    this.pickPivot.add(handle, this.pickHead);

    this.mAura = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.52, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    this.mAura.position.y = 0.05;
    this.mAura.visible = false;

    g.add(this.mBootL, this.mBootR, this.mBody, this.mArmL, this.mArmR, head, this.mHat, this.mBrim, lamp, this.mVisor, this.pickPivot, this.mAura);
    return g;
  }

  _buildDrone() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 20), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    ring.rotation.x = Math.PI / 2;
    g.add(core, ring);
    g.visible = false;
    return g;
  }

  syncMap(map, elev, mine) {
    for (const m of this.tileMeshes.values()) this.scene.remove(m);
    this.tileMeshes.clear();
    while (this.ledgeGroup.children.length) this.ledgeGroup.remove(this.ledgeGroup.children[0]);
    this._elev = elev;

    const bgCol = new THREE.Color(mine.rock).lerp(new THREE.Color(0x1e293b), 0.45);
    this.scene.background = bgCol;
    this.scene.fog.color.copy(bgCol);

    const rockTex = makeRockTexture(mine.rock, mine.vein);
    const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.78, metalness: 0.12 });
    const bedrockMat = new THREE.MeshStandardMaterial({ color: 0x262f40, roughness: 0.94, metalness: 0.08 });
    const ledgeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.1 });
    const motherMat = new THREE.MeshStandardMaterial({ map: rockTex, color: 0xfef3c7, roughness: 0.45, metalness: 0.45, emissive: 0xb45309, emissiveIntensity: 0.25 });
    const veinMat = new THREE.MeshStandardMaterial({ color: mine.vein, emissive: mine.vein, emissiveIntensity: 0.95, roughness: 0.15, metalness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.95, roughness: 0.15, metalness: 0.85 });
    const shrineBaseMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.4, metalness: 0.35 });
    const shrineGemMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xd946ef, emissiveIntensity: 1.2, roughness: 0.1 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 });

    this._mats = { rockMat, bedrockMat, ledgeMat, motherMat, veinMat, goldMat, shrineBaseMat, shrineGemMat, woodMat, ironMat };

    for (let y = 0; y < this.GRID; y++) {
      for (let x = 0; x < this.GRID; x++) {
        if (elev[y][x] > 0) {
          const pl = new THREE.Mesh(this.ledgeGeo, ledgeMat);
          pl.position.set(x, ELEV_H / 2, y);
          this.ledgeGroup.add(pl);
        }
        const t = map[y][x];
        if (t === 0) continue;
        this.addTileMesh(x, y, t, elev[y][x]);
      }
    }
  }

  addTileMesh(x, y, t, el = (this._elev ? this._elev[y][x] : 0)) {
    const mats = this._mats;
    const key = `${x},${y}`;
    if (this.tileMeshes.has(key)) { this.scene.remove(this.tileMeshes.get(key)); this.tileMeshes.delete(key); }
    if (t === 0 || !mats) return;

    const g = new THREE.Group();
    const baseY = el * ELEV_H;
    g.position.set(x, baseY, y);

    if (t === 5) {
      const wall = new THREE.Mesh(this.bedrockGeo, mats.bedrockMat);
      wall.position.y = 0.92;
      g.add(wall);
    } else if (t === 6) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 1.18), mats.woodMat);
      ramp.position.set(0, ELEV_H * 0.48, 0);
      ramp.rotation.x = -0.6;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 1.18), mats.ironMat);
      railL.position.set(-0.4, ELEV_H * 0.54, 0); railL.rotation.x = -0.6;
      const railR = railL.clone(); railR.position.x = 0.4;
      g.add(ramp, railL, railR);
    } else if (t === 7) {
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, ELEV_H + 0.35, 0.08), mats.woodMat);
      sideL.position.set(-0.24, (ELEV_H + 0.25) / 2, 0); sideL.rotation.x = -0.25;
      const sideR = sideL.clone(); sideR.position.x = 0.24;
      g.add(sideL, sideR);
      for (let r = 0; r < 4; r++) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.06), mats.woodMat);
        rung.position.set(0, 0.16 + r * 0.22, 0.06 - r * 0.04);
        g.add(rung);
      }
    } else if (t === 8) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.45, 0.28), mats.ironMat);
      frame.position.y = 0.72;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.34), mats.woodMat);
      door.position.y = 0.65;
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.42), mats.goldMat);
      lock.position.y = 0.68;
      g.add(frame, door, lock);
    } else if (t === 9) {
      const kg = new THREE.Group();
      kg.position.y = 0.55;
      kg.name = 'spinGem';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), mats.goldMat);
      ring.position.x = -0.16;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06), mats.goldMat);
      shaft.position.x = 0.1;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), mats.goldMat);
      tooth.position.set(0.22, -0.07, 0);
      kg.add(ring, shaft, tooth);
      const glow = new THREE.PointLight(0xfde047, 2.4, 4.5);
      glow.position.y = 0.7;
      g.add(kg, glow);
    } else if (t === 4) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.55, 0.84), mats.shrineBaseMat);
      ped.position.y = 0.275;
      const orb = new THREE.Mesh(this.bigCrystalGeo, mats.shrineGemMat);
      orb.position.y = 1.08;
      orb.name = 'spinGem';
      const glow = new THREE.PointLight(0xe879f9, 3.2, 5.5);
      glow.position.y = 1.2;
      g.add(ped, orb, glow);
    } else {
      const box = new THREE.Mesh(this.rockGeo, t === 3 ? mats.motherMat : mats.rockMat);
      box.position.y = 0.41;
      g.add(box);
      const cap = new THREE.Mesh(this.capGeo, t === 3 ? mats.motherMat : mats.rockMat);
      cap.scale.set(1.05, 0.42, 1.05);
      cap.position.y = 0.84;
      cap.rotation.y = (x * 1.7 + y * 2.3) % 6;
      g.add(cap);

      if (t === 2) {
        [[0.26, 0.94, 0.18], [-0.22, 0.92, -0.2], [0.05, 1.0, -0.14], [-0.34, 0.54, 0.36]].forEach(([cx, cy, cz], i) => {
          const c = new THREE.Mesh(this.crystalGeo, mats.veinMat);
          c.position.set(cx, cy, cz);
          c.rotation.set(i, i * 0.7, 0.3);
          g.add(c);
        });
      } else if (t === 3) {
        const center = new THREE.Mesh(this.bigCrystalGeo, mats.goldMat);
        center.position.set(0, 1.12, 0);
        center.name = 'spinGem';
        g.add(center);
        [[0.3, 0.92, 0.22], [-0.28, 0.92, -0.22], [-0.25, 0.92, 0.25], [0.26, 0.92, -0.25]].forEach(([cx, cy, cz]) => {
          const c = new THREE.Mesh(this.crystalGeo, mats.veinMat);
          c.position.set(cx, cy, cz);
          g.add(c);
        });
      }
    }

    this.scene.add(g);
    this.tileMeshes.set(key, g);
  }

  removeTile(x, y) {
    const key = `${x},${y}`;
    const m = this.tileMeshes.get(key);
    if (m) { this.scene.remove(m); this.tileMeshes.delete(key); }
  }

  spawnParticles(x, y, colorHex, count = 12, el = 0) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.75 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.partGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.4, el * ELEV_H + 0.55, y + (Math.random() - 0.5) * 0.4);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.14,
        vy: 0.08 + Math.random() * 0.14,
        vz: (Math.random() - 0.5) * 0.14,
        life: 28 + Math.random() * 14
      });
    }
  }

  _buildEnemyMesh(e) {
    const g = new THREE.Group();
    const mat = (c, em = 0x000000, ei = 0.6) => new THREE.MeshStandardMaterial({ color: c, emissive: em, emissiveIntensity: em ? ei : 0, roughness: 0.55, metalness: 0.2 });

    if (e.kind === 'goblin') {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), mat(0x4d7c0f)); legL.position.set(-0.1, 0.11, 0);
      const legR = legL.clone(); legR.position.x = 0.1;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.24), mat(0x65a30d)); body.position.y = 0.36;
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.09, 0.27), mat(0x78350f)); belt.position.y = 0.24;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat(0x84cc16)); head.position.set(0, 0.65, 0.03);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), mat(0x84cc16)); earL.position.set(-0.24, 0.69, 0); earL.rotation.z = 1.25;
      const earR = earL.clone(); earR.position.x = 0.24; earR.rotation.z = -1.25;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xff1e1e })); eyeL.position.set(-0.07, 0.68, 0.18);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.07;
      const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff })); teeth.position.set(0, 0.57, 0.19);
      const armR = new THREE.Group(); armR.position.set(0.25, 0.44, 0.06); armR.name = 'swingArm';
      const club = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.48, 7), mat(0x92400e)); club.position.set(0, 0.16, 0.16); club.rotation.x = 0.9;
      const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), mat(0xe2e8f0)); spike.position.set(0, 0.28, 0.32);
      armR.add(club, spike);
      g.add(legL, legR, body, belt, head, earL, earR, eyeL, eyeR, teeth, armR);
    } else if (e.kind === 'golem') {
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mat(0x475569)); torso.position.y = 0.54; torso.scale.set(1.1, 1.15, 0.9);
      const magma = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.38), mat(0xff6b00, 0xff5500, 1.2)); magma.position.set(0, 0.52, 0.18);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), mat(0x64748b)); head.position.set(0, 0.95, 0.08);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: 0xffaa00 })); eyeL.position.set(-0.08, 0.97, 0.22);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.08;
      const shL = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mat(0xff7b00, 0xff5500, 0.9)); shL.position.set(-0.44, 0.82, 0);
      const shR = shL.clone(); shR.position.x = 0.44;
      const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.24), mat(0x64748b)); fistL.position.set(-0.48, 0.36, 0.14); fistL.name = 'swingArm';
      const fistR = fistL.clone(); fistR.position.x = 0.48;
      g.add(torso, magma, head, eyeL, eyeR, shL, shR, fistL, fistR);
    } else {
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.82, 10), mat(0x2e1065, 0x7e22ce, 0.45)); cloak.position.y = 0.42;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), mat(0x1e1b4b, 0x581c87, 0.4)); hood.position.set(0, 0.78, 0);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.05), new THREE.MeshBasicMaterial({ color: 0xf0abfc })); eyeL.position.set(-0.07, 0.78, 0.19);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.07;
      const armGrp = new THREE.Group(); armGrp.position.set(0, 0.48, 0.16); armGrp.name = 'swingArm';
      const dagL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.38, 4), mat(0xe879f9, 0xd946ef, 1.2)); dagL.position.set(-0.28, 0, 0.12); dagL.rotation.x = Math.PI / 2.2;
      const dagR = dagL.clone(); dagR.position.x = 0.28;
      armGrp.add(dagL, dagR);
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
      aura.position.y = 0.05;
      g.add(cloak, hood, eyeL, eyeR, armGrp, aura);
    }
    this.scene.add(g);
    return g;
  }

  _ensureBoss(mine) {
    if (this.bossGroup) return;
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({ color: 0x312e81, emissive: mine.vein, emissiveIntensity: 0.9, roughness: 0.22, metalness: 0.55 })
    );
    core.position.y = 0.74;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 5), new THREE.MeshStandardMaterial({ color: mine.vein, emissive: mine.vein, emissiveIntensity: 0.9 }));
    hornL.position.set(-0.34, 1.28, 0); hornL.rotation.z = 0.35;
    const hornR = hornL.clone(); hornR.position.x = 0.34; hornR.rotation.z = -0.35;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    eyeL.position.set(-0.2, 0.84, 0.52);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.2;
    const orbit = new THREE.Group(); orbit.position.y = 0.74; orbit.name = 'bossOrbit';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: mine.vein, emissiveIntensity: 1.0 }));
      shard.position.set(Math.cos(a) * 0.95, Math.sin(i) * 0.15, Math.sin(a) * 0.95);
      orbit.add(shard);
    }
    const glow = new THREE.PointLight(mine.vein, 4.5, 9);
    glow.position.y = 1.2;
    g.add(core, hornL, hornR, eyeL, eyeR, orbit, glow);
    this.scene.add(g);
    this.bossGroup = g;

    this.shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.0, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    this.shockRing.position.y = 0.08;
    this.shockRing.visible = false;
    this.scene.add(this.shockRing);
  }

  clearBoss() {
    if (this.bossGroup) { this.scene.remove(this.bossGroup); this.bossGroup = null; }
    if (this.shockRing) { this.scene.remove(this.shockRing); this.shockRing = null; }
  }

  _project(wx, wy, wz) {
    const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.overlay.width,
      y: (-v.y * 0.5 + 0.5) * this.overlay.height
    };
  }

  render({ visX, visY, visElev = 0, facing, stepPhase, digPct, digging, boss, enemies, mine, miner, upgrades, hasDrone, stunned, visRadius, shakeAmt, floats, now }) {
    const styleKey = `${miner.name}-${upgrades.pick}`;
    if (styleKey !== this.lastMinerStyle) {
      this.lastMinerStyle = styleKey;
      this.mBody.material.color.set(miner.suit);
      this.mArmL.material.color.set(miner.sleeve);
      this.mArmR.material.color.set(miner.sleeve);
      this.mHat.material.color.set(miner.hat);
      this.mBrim.material.color.set(miner.hat);
      this.mVisor.visible = !!miner.aura;
      this.mVisor.material.color.set(miner.hat);
      this.mAura.visible = !!miner.aura;
      if (miner.aura) this.mAura.material.color.set(miner.hat);
      const pCol = miner.aura ? miner.hat : (upgrades.pick >= 4 ? '#38bdf8' : upgrades.pick === 3 ? '#10b981' : upgrades.pick === 2 ? '#fbbf24' : upgrades.pick === 1 ? '#f97316' : '#e2e8f0');
      this.pickHead.material.color.set(pCol);
    }

    const py = visElev * ELEV_H;
    const dirAngles = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
    this.minerGroup.position.set(visX, py, visY);
    this.minerGroup.rotation.y = dirAngles[facing] || 0;
    this.mBootL.position.z = Math.sin(stepPhase) * 0.08;
    this.mBootR.position.z = -Math.sin(stepPhase) * 0.08;
    this.pickPivot.rotation.x = digPct > 0 ? Math.sin(digPct * Math.PI * 4) * 1.1 : 0;

    this.droneGroup.visible = !!hasDrone;
    if (hasDrone) {
      this.droneGroup.position.set(visX + Math.cos(now * 0.004) * 0.65, py + 1.05 + Math.sin(now * 0.007) * 0.14, visY + Math.sin(now * 0.004) * 0.65);
      this.droneGroup.rotation.y = now * 0.004;
    }

    this.headlamp.position.set(visX, py + 1.5, visY);
    this.headlamp.distance = Math.max(9.5, visRadius * 2.8);
    this.scene.fog.density = Math.max(0.016, 0.075 - visRadius * 0.007);

    for (const [key, group] of this.tileMeshes.entries()) {
      const spin = group.getObjectByName('spinGem');
      if (spin) { spin.rotation.y = now * 0.0035; spin.position.y = (spin.children.length ? 0.62 : 1.12) + Math.sin(now * 0.006) * 0.07; }
      if (digging && key === `${digging.x},${digging.y}`) {
        group.position.x = digging.x + (Math.random() - 0.5) * 0.07;
        group.position.z = digging.y + (Math.random() - 0.5) * 0.07;
      }
    }

    const activeIds = new Set(enemies.map((e) => e.id));
    for (const [id, mesh] of this.enemyMeshes.entries()) {
      if (!activeIds.has(id)) { this.scene.remove(mesh); this.enemyMeshes.delete(id); }
    }
    for (const e of enemies) {
      let mesh = this.enemyMeshes.get(e.id);
      if (!mesh) { mesh = this._buildEnemyMesh(e); this.enemyMeshes.set(e.id, mesh); }
      const ey = (this._elev?.[e.y]?.[e.x] || 0) * ELEV_H;
      mesh.position.set(e.x, ey + Math.abs(Math.sin(now * 0.008 + e.id)) * 0.08, e.y);
      mesh.lookAt(visX, ey + 0.3, visY);
      mesh.scale.setScalar(e.hitFlash > 0 ? 1.15 : 1);
      const sw = mesh.getObjectByName('swingArm');
      if (sw) sw.rotation.x = Math.sin(now * 0.012 + e.id) * 0.55;
    }

    if (boss) {
      this._ensureBoss(mine);
      this.bossGroup.position.set(boss.x + (boss.hitFlash > 0 ? (Math.random() - 0.5) * 0.1 : 0), Math.sin(now * 0.006) * 0.1, boss.y);
      this.bossGroup.rotation.y = now * 0.0015;
      const orb = this.bossGroup.getObjectByName('bossOrbit');
      if (orb) orb.rotation.y = -now * 0.004;
      if (boss.charging) {
        const pct = Math.min(1, (now - boss.chargeStart) / boss.chargeMs);
        this.shockRing.visible = true;
        this.shockRing.position.set(boss.x, 0.08, boss.y);
        const s = Math.max(0.2, boss.blastRadius * pct);
        this.shockRing.scale.set(s, s, 1);
      } else {
        this.shockRing.visible = false;
      }
    } else {
      this.clearBoss();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.mesh.position.x += p.vx; p.mesh.position.y += p.vy; p.mesh.position.z += p.vz;
      p.vy -= 0.012;
      if (p.mesh.position.y < 0.06) { p.mesh.position.y = 0.06; p.vy *= -0.4; }
      p.mesh.rotation.x += 0.15; p.mesh.rotation.y += 0.12;
      if (--p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
    }

    const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.03 : 0;
    const sz = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.03 : 0;
    this.camera.position.set(visX + sx, py + 6.4, visY + 5.0 + sz);
    this.camera.lookAt(visX, py + 0.4, visY);
    this.renderer.render(this.scene, this.camera);

    const o = this.oCtx;
    o.clearRect(0, 0, this.overlay.width, this.overlay.height);

    if (digging) {
      const de = (this._elev?.[digging.y]?.[digging.x] || 0) * ELEV_H;
      const pt = this._project(digging.x, de + 1.2, digging.y);
      o.fillStyle = 'rgba(0,0,0,0.8)'; o.fillRect(pt.x - 24, pt.y - 6, 48, 8);
      o.fillStyle = '#00ff88'; o.fillRect(pt.x - 23, pt.y - 5, 46 * digPct, 6);
    }

    if (boss) {
      const pt = this._project(boss.x, 1.55, boss.y);
      o.fillStyle = 'rgba(0,0,0,0.85)'; o.fillRect(pt.x - 36, pt.y - 8, 72, 10);
      o.fillStyle = boss.charging ? '#ef4444' : '#00ff88';
      o.fillRect(pt.x - 35, pt.y - 7, 70 * Math.max(0, boss.hp / boss.maxHp), 8);
    }

    for (const e of enemies) {
      const ee = (this._elev?.[e.y]?.[e.x] || 0) * ELEV_H;
      const pt = this._project(e.x, ee + 1.15, e.y);
      o.fillStyle = 'rgba(0,0,0,0.8)'; o.fillRect(pt.x - 18, pt.y - 5, 36, 6);
      o.fillStyle = '#ef4444'; o.fillRect(pt.x - 17, pt.y - 4, 34 * Math.max(0, e.hp / e.maxHp), 4);
    }

    if (stunned) {
      const pt = this._project(visX, py + 1.25, visY);
      o.fillStyle = '#fde047'; o.font = 'bold 14px system-ui'; o.textAlign = 'center';
      o.fillText('★ STUNNED ★', pt.x, pt.y);
    }

    o.font = 'bold 13px system-ui';
    o.textAlign = 'center';
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      const pt = this._project(f.wx, f.wy, f.wz);
      o.fillStyle = 'rgba(0,0,0,0.75)';
      o.fillText(f.text, pt.x + 1, pt.y + 1);
      o.fillStyle = f.color;
      o.fillText(f.text, pt.x, pt.y);
      f.wy += 0.022;
      if (--f.life <= 0) floats.splice(i, 1);
    }
  }
}
