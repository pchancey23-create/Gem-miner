import * as THREE from 'three';

function makeCaveTexture(baseHex, fleckHex, repeat = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d'); ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 2 + Math.random() * 11;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.22)' : i % 3 === 1 ? 'rgba(255,255,255,0.09)' : fleckHex;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.65, Math.random() * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat, repeat); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOrganicBoulderGeo(radius = 0.62, detail = 1, seed = 1) {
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
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0b101d); this.scene.fog = new THREE.FogExp2(0x0b101d, 0.042);
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.32;

    this.hemi = new THREE.HemisphereLight(0xdbeafe, 0x3b2f2f, 0.95); this.scene.add(this.hemi);
    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 0.85); this.dirLight.position.set(10, 18, 12); this.scene.add(this.dirLight);
    this.headlamp = new THREE.PointLight(0xfff7ed, 4.2, 13, 1.35); this.scene.add(this.headlamp);

    this.floorTex = makeCaveTexture('#2b2628', 'rgba(120,100,90,0.18)', 7);
    this.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(gridSize + 6, gridSize + 6), new THREE.MeshStandardMaterial({ map: this.floorTex, roughness: 0.92, metalness: 0.05 }));
    this.floorMesh.rotation.x = -Math.PI / 2; this.floorMesh.position.set(gridSize / 2 - 0.5, 0, gridSize / 2 - 0.5); this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.worldGroup = new THREE.Group(); this.scene.add(this.worldGroup);
    this.tileMeshes = new Map(); this.enemyMeshes = new Map(); this.particles = [];
    this.bossGroup = null; this.bossRing = null;
    this.wallGeos = [makeOrganicBoulderGeo(0.72, 1, 1.1), makeOrganicBoulderGeo(0.74, 1, 2.7), makeOrganicBoulderGeo(0.7, 1, 4.3)];
    this.rockGeo = makeOrganicBoulderGeo(0.46, 1, 5.5); this.partGeo = new THREE.OctahedronGeometry(0.09, 0);

    this.minerGroup = this._buildMiner(); this.scene.add(this.minerGroup);
    this.droneMesh = this._buildDrone(); this.scene.add(this.droneMesh);
    this.resize();
  }

  _buildMiner() {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.4 });
    this.suitMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 });
    this.sleeveMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    this.hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.25 });

    this.legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 6, 8), this.sleeveMat); this.legL.position.set(-0.11, 0.2, 0);
    this.legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 6, 8), this.sleeveMat); this.legR.position.set(0.11, 0.2, 0);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.24, 8, 12), this.suitMat); torso.position.y = 0.56;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.16), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })); pack.position.set(0, 0.58, -0.2);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), skin); head.position.y = 0.94;
    // Hero's flowing long black hair, handlebar mustache & soul patch!
    const blackHair = new THREE.MeshStandardMaterial({ color: 0x0b0e17, roughness: 0.45 });
    const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.34, 8, 12), blackHair); hairBack.position.set(0, 0.78, -0.14);
    const hairL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 8), blackHair); hairL.position.set(-0.18, 0.8, -0.02);
    const hairR = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 8), blackHair); hairR.position.set(0.18, 0.8, -0.02);
    const stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), blackHair); stacheL.position.set(-0.05, 0.88, 0.195); stacheL.rotation.z = 0.18;
    const stacheR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), blackHair); stacheR.position.set(0.05, 0.88, 0.195); stacheR.rotation.z = -0.18;
    const soulPatch = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.065, 5), blackHair); soulPatch.position.set(0, 0.81, 0.195); soulPatch.rotation.x = Math.PI;

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), this.hatMat); helmet.position.y = 0.98;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 1.8 }));
    lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 1.08, 0.2);

    this.pickArm = new THREE.Group(); this.pickArm.position.set(0.26, 0.68, 0.05);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 8), this.sleeveMat); arm.position.set(0, -0.06, 0.14); arm.rotation.x = Math.PI / 3;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 8), new THREE.MeshStandardMaterial({ color: 0x92400e })); handle.position.set(0, 0.08, 0.34); handle.rotation.x = Math.PI / 2.2;
    const pickHead = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 12, Math.PI * 0.78), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.15 })); pickHead.position.set(0, 0.22, 0.44); pickHead.rotation.y = Math.PI / 2;
    this.pickArm.add(arm, handle, pickHead);

    g.add(this.legL, this.legR, torso, pack, head, hairBack, hairL, hairR, stacheL, stacheR, soulPatch, helmet, lamp, this.pickArm);
    return g;
  }

  _buildDrone() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9, metalness: 0.6 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 20), new THREE.MeshBasicMaterial({ color: 0xfde047 })); ring.rotation.x = Math.PI / 2;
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
    this.curMine = mine;
    const rockHex = mine.rock || '#4b5563', veinHex = mine.vein || '#38bdf8';
    this.wallTex = makeCaveTexture(rockHex, 'rgba(255,255,255,0.08)', 1);
    this.wallMat = new THREE.MeshStandardMaterial({ map: this.wallTex, roughness: 0.88, metalness: 0.06 });
    this.terraceMat = new THREE.MeshStandardMaterial({ map: this.floorTex, color: 0xcbd5e1, roughness: 0.85 });
    this.veinMat = new THREE.MeshStandardMaterial({ color: veinHex, emissive: veinHex, emissiveIntensity: 0.95, metalness: 0.5, roughness: 0.15 });
    this.goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.75, metalness: 0.85, roughness: 0.15 });
    const bgCol = mine.isDiamondRift ? 0x071a2f : 0x0c111d; this.scene.background.setHex(bgCol); this.scene.fog.color.setHex(bgCol);

    const N = map.length;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const t = map[y][x], el = elev[y][x] || 0;
        if (el > 0 && t !== 5) { const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, el * 0.72, 10), this.terraceMat); plat.position.set(x, el * 0.36, y); this.worldGroup.add(plat); }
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
    const base = new THREE.Mesh(this.wallGeos[seed], this.wallMat); base.position.set(0, 0.58, 0); base.scale.set(1.08, 1.15, 1.08); base.rotation.set(seed * 0.6, (x + y) * 0.8, 0); g.add(base);
    const top = new THREE.Mesh(this.wallGeos[(seed + 1) % 3], this.wallMat); top.position.set((seed - 1) * 0.14, 1.32, ((x % 3) - 1) * 0.12); top.scale.set(0.95, 0.9, 0.95); g.add(top);
    const h = (x * 73 + y * 19) % 13;
    if (h === 0) { const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.veinMat); crys.position.set(0, 0.95, 0.52); crys.scale.set(0.7, 1.4, 0.7); g.add(crys); }
    else if (h === 5) { const torch = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6), new THREE.MeshBasicMaterial({ color: 0xffb703 })); torch.position.set(0, 1.05, 0.55); g.add(torch); }
    g.position.set(x, 0, y); this.worldGroup.add(g);
  }

  addTileMesh(x, y, t, el = 0) {
    const key = `${x},${y}`; if (this.tileMeshes.has(key)) this.removeTile(x, y);
    const g = new THREE.Group(), baseY = el * 0.72;
    if (t === 1 || t === 2 || t === 3) {
      const sc = t === 3 ? 1.18 : t === 2 ? 0.98 : 0.85;
      const rock = new THREE.Mesh(this.rockGeo, this.wallMat); rock.position.y = 0.4 * sc; rock.scale.setScalar(sc); rock.rotation.set(x * 0.7, y * 1.1, 0); g.add(rock);
      if (t >= 2) {
        const cMat = t === 3 ? this.goldMat : this.veinMat, cnt = t === 3 ? 6 : 3;
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.OctahedronGeometry(t === 3 ? 0.18 : 0.14, 0), cMat);
          sp.position.set(Math.cos(a) * 0.28 * sc, 0.45 * sc + (i % 2) * 0.15, Math.sin(a) * 0.28 * sc); sp.scale.set(0.7, 1.5, 0.7); sp.rotation.z = Math.cos(a) * 0.4; g.add(sp);
        }
      }
    } else if (t === 4) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.4, 8), this.terraceMat); ped.position.y = 0.2;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.4 })); orb.position.y = 0.82; orb.name = 'spin'; g.add(ped, orb);
    } else if (t === 6) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 1.15), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 })); ramp.position.set(0, 0.36, 0); ramp.rotation.x = 0.62; g.add(ramp);
    } else if (t === 7) {
      const wood = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      [-0.24, 0.24].forEach((lx) => { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), wood); rail.position.set(lx, 0.45, 0); rail.rotation.x = 0.25; g.add(rail); });
      for (let r = 0; r < 4; r++) { const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), wood); rung.rotation.z = Math.PI / 2; rung.position.set(0, 0.16 + r * 0.2, 0.06 - r * 0.04); g.add(rung); }
    } else if (t === 8) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.28), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.25 })); frame.position.y = 0.68;
      const lock = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 8, 16), this.goldMat); lock.position.set(0, 0.72, 0.16); g.add(frame, lock);
    } else if (t === 9) {
      const keyG = new THREE.Group(); keyG.position.y = 0.58; keyG.name = 'spin';
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 14), this.goldMat); bow.position.y = 0.14;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), this.goldMat); shaft.position.y = -0.1;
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
    const g = new THREE.Group(), col = kind === 'goblin' ? 0x22c55e : kind === 'golem' ? 0xf97316 : 0x7c3aed;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(kind === 'golem' ? 0.32 : 0.22, 0.28, 8, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })); body.position.y = 0.5;
    const head = new THREE.Mesh(new THREE.SphereGeometry(kind === 'golem' ? 0.24 : 0.19, 12, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })); head.position.y = 0.92;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2e63 });
    [-0.07, 0.07].forEach((ex) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat); e.position.set(ex, 0.94, 0.16); g.add(e); });
    g.add(body, head); return g;
  }

  render({ visX, visY, visElev, playerAngle, stepPhase, digPct, digging, boss, enemies, mine, miner, hasDrone, visRadius, shakeAmt, floats, now }) {
    const t = now * 0.001;
    this.suitMat.color.set(miner.suit); this.sleeveMat.color.set(miner.sleeve); this.hatMat.color.set(miner.hat);
    const wy = visElev * 0.72;
    this.minerGroup.position.set(visX, wy + Math.abs(Math.sin(stepPhase)) * 0.07, visY);
    this.minerGroup.rotation.y = playerAngle;
    this.legL.rotation.x = Math.sin(stepPhase) * 0.55; this.legR.rotation.x = -Math.sin(stepPhase) * 0.55;
    this.pickArm.rotation.x = digPct > 0 ? -Math.sin(digPct * Math.PI * 2) * 1.15 : Math.sin(stepPhase) * 0.25;
    this.headlamp.position.set(visX, wy + 1.5, visY); this.headlamp.distance = Math.max(10, visRadius * 2.5);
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
        const core = new THREE.Mesh(makeOrganicBoulderGeo(0.78, 1, 9.1), new THREE.MeshStandardMaterial({ color: mine.vein, emissive: mine.vein, emissiveIntensity: 0.8, roughness: 0.25 }));
        core.position.y = 0.95; this.bossGroup.add(core); this.scene.add(this.bossGroup);
        this.bossRing = new THREE.Mesh(new THREE.RingGeometry(boss.blastRadius - 0.14, boss.blastRadius, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a3c, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
        this.scene.add(this.bossRing);
      }
      this.bossGroup.position.set(boss.x, Math.sin(t * 3) * 0.14, boss.y); this.bossGroup.rotation.y = t * 0.9; this.bossGroup.scale.setScalar(boss.hitFlash > 0 ? 1.12 : 1.0);
      this.bossRing.visible = boss.charging; this.bossRing.position.set(boss.x, 0.06, boss.y);
    } else if (this.bossGroup) this.clearBoss();

    for (let i = this.particles.length - 1; i >= 0; i--) { const p = this.particles[i]; p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz; p.vy -= 0.008; if (--p.life <= 0) { this.scene.remove(p.m); this.particles.splice(i, 1); } }
    const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.04 : 0, sz = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.04 : 0;
    this.camera.position.set(visX + sx, wy + 7.6, visY + 6.4 + sz); this.camera.lookAt(visX, wy + 0.4, visY - 0.2); this.renderer.render(this.scene, this.camera);

    const ctx = this.fxCtx, w = this.fxCanvas.width, h = this.fxCanvas.height; ctx.clearRect(0, 0, w, h);
    const project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; };
    if (digging && digPct > 0) { const p = project(digging.x, wy + 1.1, digging.y); ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(p.x - 26, p.y - 6, 52, 8); ctx.fillStyle = '#00ff9d'; ctx.fillRect(p.x - 25, p.y - 5, 50 * digPct, 6); }
    ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.wy += 0.014; const p = project(f.wx, f.wy, f.wz); ctx.globalAlpha = Math.min(1, f.life / 20); ctx.fillStyle = '#000'; ctx.fillText(f.text, p.x + 1, p.y + 1); ctx.fillStyle = f.color; ctx.fillText(f.text, p.x, p.y); if (--f.life <= 0) floats.splice(i, 1); }
    ctx.globalAlpha = 1;
  }
}
