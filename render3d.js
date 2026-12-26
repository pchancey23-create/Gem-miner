import * as THREE from 'three';

export class Mine3DRenderer {
  constructor(canvas, overlayCanvas, gridSize) {
    this.GRID = gridSize;
    this.overlay = overlayCanvas;
    this.oCtx = overlayCanvas.getContext('2d');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07090e);
    this.scene.fog = new THREE.FogExp2(0x07090e, 0.14);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 60);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Lighting
    this.ambient = new THREE.AmbientLight(0x3a4660, 0.75);
    this.scene.add(this.ambient);

    this.dirLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
    this.dirLight.position.set(8, 18, 10);
    this.scene.add(this.dirLight);

    // Dynamic Miner Headlamp PointLight
    this.headlamp = new THREE.PointLight(0xfff1cc, 3.2, 8, 1.4);
    this.scene.add(this.headlamp);

    // Floor base plane
    const floorGeo = new THREE.PlaneGeometry(gridSize + 4, gridSize + 4);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x12151f, roughness: 0.92, metalness: 0.08 });
    this.floor = new THREE.Mesh(floorGeo, floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.set((gridSize - 1) / 2, 0, (gridSize - 1) / 2);
    this.scene.add(this.floor);

    // Wooden spawn-shaft platform in center (5, 5)
    const shaftGeo = new THREE.BoxGeometry(3.05, 0.06, 3.05);
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x452c1b, roughness: 0.9 });
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.set(5, 0.02, 5);
    this.scene.add(shaft);

    // Reusable geometries
    this.rockGeo = new THREE.BoxGeometry(0.94, 0.92, 0.94);
    this.crystalGeo = new THREE.OctahedronGeometry(0.22, 0);
    this.bigCrystalGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.partGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);

    this.tileMeshes = new Map();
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
    const mat = (c, em = 0x000000) => new THREE.MeshStandardMaterial({ color: c, emissive: em, roughness: 0.55, metalness: 0.25 });

    this.mBootL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), mat(0x4a3525));
    this.mBootL.position.set(-0.13, 0.09, 0);
    this.mBootR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), mat(0x4a3525));
    this.mBootR.position.set(0.13, 0.09, 0);

    this.mBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.28), mat(0x1d4ed8));
    this.mBody.position.set(0, 0.39, 0);

    this.mArmL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), mat(0xb91c1c));
    this.mArmL.position.set(-0.29, 0.40, 0);
    this.mArmR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), mat(0xb91c1c));
    this.mArmR.position.set(0.29, 0.40, 0);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mat(0xf3c69f));
    head.position.set(0, 0.74, 0);

    this.mHat = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0xeab308));
    this.mHat.position.set(0, 0.77, 0);
    this.mBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16), mat(0xeab308));
    this.mBrim.position.set(0, 0.78, 0);

    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.85, 0.21);

    this.mVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    this.mVisor.position.set(0, 0.74, 0.17);
    this.mVisor.visible = false;

    // 3D Pickaxe attached to pivot
    this.pickPivot = new THREE.Group();
    this.pickPivot.position.set(0.32, 0.44, 0.1);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 8), mat(0x78350f));
    handle.position.set(0, 0.18, 0.12);
    handle.rotation.x = 0.5;
    this.pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.09), mat(0xcbd5e1, 0x111111));
    this.pickHead.position.set(0, 0.42, 0.25);
    this.pickPivot.add(handle, this.pickHead);

    // High-tier glowing aura ring
    this.mAura = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.50, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    this.mAura.position.y = 0.04;
    this.mAura.visible = false;

    g.add(this.mBootL, this.mBootR, this.mBody, this.mArmL, this.mArmR, head, this.mHat, this.mBrim, lamp, this.mVisor, this.pickPivot, this.mAura);
    return g;
  }

  _buildDrone() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, roughness: 0.3 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    ring.rotation.x = Math.PI / 2;
    g.add(core, ring);
    g.visible = false;
    return g;
  }

  syncMap(map, mine) {
    // Clear previous tiles
    for (const m of this.tileMeshes.values()) this.scene.remove(m);
    this.tileMeshes.clear();

    const rockMat = new THREE.MeshStandardMaterial({ color: mine.rock, roughness: 0.88, metalness: 0.1 });
    const motherMat = new THREE.MeshStandardMaterial({ color: 0x1e1b29, roughness: 0.65, metalness: 0.35 });
    const veinMat = new THREE.MeshStandardMaterial({ color: mine.vein, emissive: mine.vein, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.7 });
    const shrineBaseMat = new THREE.MeshStandardMaterial({ color: 0x2a1f45, roughness: 0.5, metalness: 0.3 });
    const shrineGemMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 0.85, roughness: 0.15 });

    for (let y = 0; y < this.GRID; y++) {
      for (let x = 0; x < this.GRID; x++) {
        const t = map[y][x];
        if (t === 0) continue;
        this.addTileMesh(x, y, t, { rockMat, motherMat, veinMat, goldMat, shrineBaseMat, shrineGemMat });
      }
    }
    this._mats = { rockMat, motherMat, veinMat, goldMat, shrineBaseMat, shrineGemMat };
  }

  addTileMesh(x, y, t, mats = this._mats) {
    const key = `${x},${y}`;
    if (this.tileMeshes.has(key)) { this.scene.remove(this.tileMeshes.get(key)); this.tileMeshes.delete(key); }
    if (t === 0 || !mats) return;

    const g = new THREE.Group();
    g.position.set(x, 0, y);

    if (t === 4) {
      // Glowing 3D Ancient Rune Shrine obelisk + hovering crystal
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.55, 0.84), mats.shrineBaseMat);
      ped.position.y = 0.275;
      const orb = new THREE.Mesh(this.bigCrystalGeo, mats.shrineGemMat);
      orb.position.y = 1.05;
      orb.name = 'spinGem';
      const glow = new THREE.PointLight(0xc084fc, 1.8, 4);
      glow.position.y = 1.1;
      g.add(ped, orb, glow);
    } else {
      const box = new THREE.Mesh(this.rockGeo, t === 3 ? mats.motherMat : mats.rockMat);
      box.position.y = 0.46;
      g.add(box);

      if (t === 2) {
        [[0.26, 0.94, 0.18], [-0.22, 0.92, -0.2], [0.05, 0.96, -0.15]].forEach(([cx, cy, cz], i) => {
          const c = new THREE.Mesh(this.crystalGeo, mats.veinMat);
          c.position.set(cx, cy, cz);
          c.rotation.set(i, i * 0.7, 0.3);
          g.add(c);
        });
      } else if (t === 3) {
        const center = new THREE.Mesh(this.bigCrystalGeo, mats.goldMat);
        center.position.set(0, 1.08, 0);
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

  spawnParticles(x, y, colorHex, count = 12) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.35 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.partGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.4, 0.55, y + (Math.random() - 0.5) * 0.4);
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
    if (e.kind === 'goblin') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.24), new THREE.MeshStandardMaterial({ color: 0x4d7c0f }));
      body.position.y = 0.28;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0x65a30d }));
      head.position.y = 0.58;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      eyeL.position.set(-0.07, 0.60, 0.16);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.07;
      g.add(body, head, eyeL, eyeR);
    } else if (e.kind === 'golem') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.52), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
      body.position.y = 0.42;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      eyeL.position.set(-0.14, 0.58, 0.26);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.14;
      g.add(body, eyeL, eyeR);
    } else {
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 8), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x3b0764, emissiveIntensity: 0.3 }));
      cloak.position.y = 0.4;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
      eyeL.position.set(-0.07, 0.56, 0.18);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.07;
      g.add(cloak, eyeL, eyeR);
    }
    this.scene.add(g);
    return g;
  }

  _ensureBoss(mine) {
    if (this.bossGroup) return;
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.56, 0),
      new THREE.MeshStandardMaterial({ color: 0x1a1328, emissive: mine.vein, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.5 })
    );
    core.position.y = 0.68;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    eyeL.position.set(-0.18, 0.78, 0.48);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.18;
    const glow = new THREE.PointLight(mine.vein, 2.5, 6);
    glow.position.y = 1.0;
    g.add(core, eyeL, eyeR, glow);
    this.scene.add(g);
    this.bossGroup = g;

    this.shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.0, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    this.shockRing.position.y = 0.06;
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

  render({ visX, visY, facing, stepPhase, digPct, digging, boss, enemies, mine, miner, upgrades, hasDrone, stunned, visRadius, shakeAmt, floats, now }) {
    // Update Miner visual tier colors if changed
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
      const pCol = miner.aura ? miner.hat : (upgrades.pick >= 4 ? '#38bdf8' : upgrades.pick === 3 ? '#10b981' : upgrades.pick === 2 ? '#fbbf24' : upgrades.pick === 1 ? '#d97742' : '#cbd5e1');
      this.pickHead.material.color.set(pCol);
    }

    // Position & animate 3D Miner
    const dirAngles = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
    this.minerGroup.position.set(visX, 0, visY);
    this.minerGroup.rotation.y = dirAngles[facing] || 0;
    this.mBootL.position.z = Math.sin(stepPhase) * 0.08;
    this.mBootR.position.z = -Math.sin(stepPhase) * 0.08;
    this.pickPivot.rotation.x = digPct > 0 ? Math.sin(digPct * Math.PI * 4) * 1.1 : 0;

    // Companion Drone orbiting miner
    this.droneGroup.visible = !!hasDrone;
    if (hasDrone) {
      this.droneGroup.position.set(visX + Math.cos(now * 0.004) * 0.65, 1.05 + Math.sin(now * 0.007) * 0.14, visY + Math.sin(now * 0.004) * 0.65);
      this.droneGroup.rotation.y = now * 0.004;
    }

    // Headlamp + Fog radius driven by Helmet visibility stat
    this.headlamp.position.set(visX, 1.35, visY);
    this.headlamp.distance = visRadius * 2.3;
    this.scene.fog.density = Math.max(0.035, 0.24 - visRadius * 0.022);

    // Animate spinning Shrine / Motherlode crystals & shaking mined rock
    for (const [key, group] of this.tileMeshes.entries()) {
      const spin = group.getObjectByName('spinGem');
      if (spin) { spin.rotation.y = now * 0.003; spin.position.y = 1.06 + Math.sin(now * 0.006) * 0.07; }
      if (digging && key === `${digging.x},${digging.y}`) {
        group.position.x = digging.x + (Math.random() - 0.5) * 0.07;
        group.position.z = digging.y + (Math.random() - 0.5) * 0.07;
      }
    }

    // Sync 3D Enemies
    const activeIds = new Set(enemies.map((e) => e.id));
    for (const [id, mesh] of this.enemyMeshes.entries()) {
      if (!activeIds.has(id)) { this.scene.remove(mesh); this.enemyMeshes.delete(id); }
    }
    for (const e of enemies) {
      let mesh = this.enemyMeshes.get(e.id);
      if (!mesh) { mesh = this._buildEnemyMesh(e); this.enemyMeshes.set(e.id, mesh); }
      mesh.position.set(e.x, Math.abs(Math.sin(now * 0.008 + e.id)) * 0.08, e.y);
      mesh.lookAt(visX, 0.3, visY);
      mesh.scale.setScalar(e.hitFlash > 0 ? 1.15 : 1);
    }

    // Sync 3D Boss
    if (boss) {
      this._ensureBoss(mine);
      this.bossGroup.position.set(boss.x + (boss.hitFlash > 0 ? (Math.random() - 0.5) * 0.1 : 0), Math.sin(now * 0.006) * 0.1, boss.y);
      this.bossGroup.rotation.y = now * 0.0015;
      if (boss.charging) {
        const pct = Math.min(1, (now - boss.chargeStart) / boss.chargeMs);
        this.shockRing.visible = true;
        this.shockRing.position.set(boss.x, 0.06, boss.y);
        const s = Math.max(0.2, boss.blastRadius * pct);
        this.shockRing.scale.set(s, s, 1);
      } else {
        this.shockRing.visible = false;
      }
    } else {
      this.clearBoss();
    }

    // Update 3D shatter particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.mesh.position.x += p.vx; p.mesh.position.y += p.vy; p.mesh.position.z += p.vz;
      p.vy -= 0.012;
      if (p.mesh.position.y < 0.06) { p.mesh.position.y = 0.06; p.vy *= -0.4; }
      p.mesh.rotation.x += 0.15; p.mesh.rotation.y += 0.12;
      if (--p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
    }

    // Angled 3D follow camera + screen shake
    const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.03 : 0;
    const sz = shakeAmt ? (Math.random() - 0.5) * shakeAmt * 0.03 : 0;
    this.camera.position.set(visX + sx, 6.2, visY + 4.8 + sz);
    this.camera.lookAt(visX, 0.4, visY);
    this.renderer.render(this.scene, this.camera);

    // 2D Crisp Overlay (Dig bar, HP bars, Stun indicator, Floating drops)
    const o = this.oCtx;
    o.clearRect(0, 0, this.overlay.width, this.overlay.height);

    if (digging) {
      const pt = this._project(digging.x, 1.15, digging.y);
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
      const pt = this._project(e.x, 1.05, e.y);
      o.fillStyle = 'rgba(0,0,0,0.8)'; o.fillRect(pt.x - 18, pt.y - 5, 36, 6);
      o.fillStyle = '#ef4444'; o.fillRect(pt.x - 17, pt.y - 4, 34 * Math.max(0, e.hp / e.maxHp), 4);
    }

    if (stunned) {
      const pt = this._project(visX, 1.25, visY);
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
