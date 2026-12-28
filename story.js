import * as THREE from 'three';
import { state, saveState } from './economy.js?v=15';
import { sfx } from './sfx.js?v=1';

export const BRA_COOLDOWN_MS = 13 * 60 * 1000;

export const FRIENDS = [
  {
    mineIdx: 0, name: 'Scarlett', hair: '#ef4444', eye: '#f59e0b', color: '#f43f5e', braName: 'Lace Ember Bra',
    perk: '+20% Mining Speed',
    rescueLine: 'Oh my hero! That long black hair and mustache are driving me wild... why don\'t we forget the mine and get cozy right here? 😘',
    heroReply: 'Easy there, Scarlett! I\'m flattered, truly—but my heart (and this glorious soul patch) belongs to Chloe. Let\'s get you topside!',
    giftLine: 'Ugh, a loyal gentleman?! That\'s somehow even hotter! Take my Lace Ember Bra as a souvenir—hang it proudly, handsome! 🔥'
  },
  {
    mineIdx: 1, name: 'Tiffany', hair: '#facc15', eye: '#38bdf8', color: '#f59e0b', braName: 'Velvet Rush Bra',
    perk: '+20% Movement Speed',
    rescueLine: 'You smashed that boss just for little ol\' me? Take off that helmet and let me reward you properly, stud! 💋',
    heroReply: 'Whoa now, Tiffany! Safety first—helmet stays on, and my heart is strictly reserved for Chloe!',
    giftLine: 'Playing hard to get, huh? Fine, keep my Velvet Rush Bra—it\'ll keep you moving fast, tiger! 🐆'
  },
  {
    mineIdx: 2, name: 'Roxanne', hair: '#38bdf8', eye: '#a855f7', color: '#0284c7', braName: 'Sapphire Gleam Bra',
    perk: '+24% Gem Drops',
    rescueLine: 'Ooh, tall, dark, and mustachioed! Come closer, sugar—I don\'t need rescuing, I need a date with YOU! 😉',
    heroReply: 'Much obliged, Roxanne, but I\'m a one-damsel miner! Chloe\'s waiting up at the Pink Villa!',
    giftLine: 'Chloe is one lucky girl... well, take my Sapphire Gleam Bra so you don\'t forget me! 💎'
  },
  {
    mineIdx: 3, name: 'Jade', hair: '#10b981', eye: '#fde047', color: '#059669', braName: 'Emerald Silk Bra',
    perk: '+20% Gem Sell Gold',
    rescueLine: 'Mmm, I love a man who knows how to swing a pickaxe! Forget the others—stay in this cavern with me tonight! 💚',
    heroReply: 'Tempting cave acoustics, Jade, really—but I swore an oath to Chloe! Up the elevator we go!',
    giftLine: 'You\'re impossible to seduce and I kinda respect it! Here\'s my Emerald Silk Bra for your wall, cutie! ✨'
  },
  {
    mineIdx: 4, name: 'Amber', hair: '#fb923c', eye: '#10b981', color: '#dc2626', braName: 'Crimson Spark Bra',
    perk: '+32% Combat DPS',
    rescueLine: 'Did it just get hot in this ruby mine, or is that just your soul patch? Kiss me right now, cowboy! 😘',
    heroReply: 'That\'s just the magma vents, Amber! And my lips are legally trademarked by Chloe!',
    giftLine: 'Haha, suit yourself! Take my Crimson Spark Bra—it packs a serious punch! 💥'
  },
  {
    mineIdx: 5, name: 'Crystal', hair: '#e0f2fe', eye: '#0284c7', color: '#00e5ff', braName: 'Frost Diamond Bra',
    perk: '+6.4% Rare 💎 Drop Chance',
    rescueLine: 'A rugged hero with silky black hair? Forget diamonds, YOU are the real gem! Let\'s slip away somewhere private! ❄️',
    heroReply: 'Flattery will get you safely escorted to the surface, Crystal—nothing more! Chloe has my heart!',
    giftLine: 'Such a tease! Keep my Frost Diamond Bra—maybe it\'ll bring you some sparkling luck! 💎'
  },
  {
    mineIdx: 6, name: 'Vixen', hair: '#a3e635', eye: '#ec4899', color: '#65a30d', braName: 'Neon Viper Bra',
    perk: '+80 Max HP & +4 HP/s Regen',
    rescueLine: 'Rawr! Look at those muscles! Drop the pickaxe and let me show you a REAL good time, handsome! 😈',
    heroReply: 'Down, Vixen! I\'ve got 13 rescues to finish so Chloe will finally go to dinner with me!',
    giftLine: 'Wait, you\'re doing ALL this for Chloe? Oh honey... haha, here, take my Neon Viper Bra! 💚'
  },
  {
    mineIdx: 7, name: 'Sasha', hair: '#e2e8f0', eye: '#6366f1', color: '#6366f1', braName: 'Silver Siren Bra',
    perk: '+28% Casino Luck & Payouts',
    rescueLine: 'You\'re my knight in dusty armor! Come back to my suite at the Vegas Casino—winner takes all! 🎰',
    heroReply: 'I only gamble with gold, Sasha, never with Chloe\'s trust! Let\'s get you home!',
    giftLine: 'You\'re adorable when you\'re loyal! Take my Silver Siren Bra—it\'ll make those 3D slots sing! 🎶'
  },
  {
    mineIdx: 8, name: 'Gigi', hair: '#fde047', eye: '#f43f5e', color: '#eab308', braName: 'Golden Satin Bra',
    perk: '+32% Colony Gold/min',
    rescueLine: 'Ooh la la! That mustache tickles my fancy! Forget Chloe for five minutes and dance with me! 💃',
    heroReply: 'Not even for five seconds, Gigi! I\'m saving my best dance moves for Chloe!',
    giftLine: 'Oh sweetie, you really have no idea, do you? Take my Golden Satin Bra—you earned it! 🌟'
  },
  {
    mineIdx: 9, name: 'Lola', hair: '#c084fc', eye: '#38bdf8', color: '#9333ea', braName: 'Midnight Lace Bra',
    perk: '+2 Free Mine Keys per Floor',
    rescueLine: 'Dark cavern, gorgeous hero, zero witnesses... what do you say we lock the vault door from the inside? 😉',
    heroReply: 'I\'m a key-finder, Lola, not a heartbreaker! Chloe\'s counting on me!',
    giftLine: 'Bold AND faithful! Here\'s my Midnight Lace Bra—it\'ll unlock every vault in your way! 🗝️'
  },
  {
    mineIdx: 10, name: 'Misty', hair: '#2dd4bf', eye: '#f59e0b', color: '#0d9488', braName: 'Mythril Shimmer Bra',
    perk: '-24% Monster & Boss Damage',
    rescueLine: 'You rescued me from a Mythril Boss! I\'m practically melting over here—let me give you a giant thank-you kiss! 💋',
    heroReply: 'A firm handshake will do nicely, Misty! My soul patch stays 100% faithful to Chloe!',
    giftLine: 'You\'re hilarious! Hang my Mythril Shimmer Bra on your wall—it\'ll keep you safe! 🛡️'
  },
  {
    mineIdx: 11, name: 'Nova', hair: '#f472b6', eye: '#00e5ff', color: '#db2777', braName: 'Quantum Glow Bra',
    perk: '+3.2 Headlamp Light & Free Sonar',
    rescueLine: 'Cosmic energy is pulling us together, babe! Stop resisting and let\'s make some fireworks! 🌌',
    heroReply: 'That\'s just static electricity, Nova! One more friend left and Chloe will finally be mine!',
    giftLine: 'Oh boy, wait till you rescue Elena... haha, take my Quantum Glow Bra! ✨'
  },
  {
    mineIdx: 12, name: 'Elena', hair: '#fef08a', eye: '#ec4899', color: '#ec4899', braName: 'Starlight Royal Bra',
    perk: '+40% ALL Stats & Legend Aura!',
    rescueLine: 'You actually cleared all 13 mines! You are gorgeous, brave, and that mustache is legendary—come here, you hunk! 💖',
    heroReply: 'Thank you, Elena, truly—I\'m honored! But I did all of this to win Chloe\'s heart! Let\'s go tell her the good news!',
    giftLine: 'Oh... OH!! Wait till you see Chloe\'s face! Take my Starlight Royal Bra—you\'re the best wingman in history! 👑'
  }
];

const CHLOE_FLIRT_LINES = [
  'Mmm, look who finally came inside to visit me~ 💖 That long black hair and mustache get me every single time!',
  'Ooh, you\'re all dusty from the mines, handsome! Come a little closer so I can... dust you off~ 😘',
  'I wore my most daring pink dress just hoping you\'d stop by my villa today! Like what you see, tiger? 🎀',
  'Every time you rescue one of my besties, my heart beats a little faster! You\'re my big strong hero~ 💕',
  'Careful, darling—if you keep flashing that soul patch at me, I might never let you leave my bedroom! 😉',
  'Tell me my girls aren\'t trying to steal you away down there! You\'re way too gorgeous to leave unsupervised~ 💋',
  'I\'m wearing the trophy you picked out for me right now~ Feeling extra powerful yet, handsome? ✨',
  'You\'re seriously the bravest, sexiest, most ridiculously charming miner on this whole island! 🌸'
];

function makeAnimeEyeTexture(irisHex = '#0284c7') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 68, 8, 64, 64, 48);
  g.addColorStop(0, '#090d16'); g.addColorStop(0.32, irisHex); g.addColorStop(0.85, '#1e1b4b'); g.addColorStop(1, '#090d16');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(64, 66, 42, 48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(46, 44, 13, 15, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(82, 82, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.ellipse(64, 96, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#090d16'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(64, 68, 52, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAnimeWoman3D({ hairHex = '#fde047', dressHex = '#ff2e93', braHex = '#ff4da6', eyeHex = '#0284c7', isChloe = false }) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xffe0c8, roughness: 0.34, metalness: 0.02, clearcoat: 0.12, sheen: 0.35, sheenColor: 0xffb3c6 });
  const dressMat = new THREE.MeshPhysicalMaterial({ color: dressHex, roughness: 0.22, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.2, sheen: 0.8, sheenColor: 0xffffff });
  const braMat = new THREE.MeshPhysicalMaterial({ color: braHex, emissive: braHex, emissiveIntensity: 0.22, roughness: 0.25, metalness: 0.35, clearcoat: 0.5 });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: hairHex, roughness: 0.28, metalness: 0.1, clearcoat: 0.75, clearcoatRoughness: 0.18 });
  const eyeTex = makeAnimeEyeTexture(eyeHex);
  const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex });
  const lipMat = new THREE.MeshPhysicalMaterial({ color: '#ff3377', roughness: 0.12, clearcoat: 1.0 });
  const blushMat = new THREE.MeshBasicMaterial({ color: '#ff6b9d', transparent: true, opacity: 0.32 });

  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 22), dressMat);
  hips.scale.set(1.08, 0.92, 0.86); hips.position.set(0, -0.58, 0);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.45, 0.68, 28), dressMat);
  skirt.position.set(0, -0.82, 0);
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 0.46, 24), dressMat);
  waist.position.set(0, -0.22, 0);
  const chestCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.24, 14, 24), skinMat);
  chestCore.position.set(0, 0.18, -0.02);
  const bustL = new THREE.Mesh(new THREE.SphereGeometry(isChloe ? 0.225 : 0.21, 28, 24), skinMat);
  bustL.scale.set(1.0, 0.96, 1.15); bustL.position.set(-0.155, 0.16, 0.15);
  const bustR = bustL.clone(); bustR.position.x = 0.155;
  const cupGeo = new THREE.SphereGeometry(isChloe ? 0.232 : 0.218, 26, 20, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64);
  const cupL = new THREE.Mesh(cupGeo, dressMat); cupL.scale.set(1.0, 0.96, 1.15); cupL.position.set(-0.155, 0.155, 0.155); cupL.rotation.x = 0.22;
  const cupR = cupL.clone(); cupR.position.x = 0.155;
  const trimL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24, Math.PI * 1.15), braMat);
  trimL.position.set(-0.155, 0.23, 0.24); trimL.rotation.set(0.55, -0.25, 0.2);
  const trimR = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24, Math.PI * 1.15), braMat);
  trimR.position.set(0.155, 0.23, 0.24); trimR.rotation.set(0.55, 0.25, -0.2);
  const gemClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: braHex, emissiveIntensity: 0.9, metalness: 0.85, roughness: 0.1 }));
  gemClasp.position.set(0, 0.08, 0.3);

  [-0.24, 0.24].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 20, Math.PI), braMat);
    strap.position.set(sx, 0.34, 0.02); strap.rotation.y = Math.PI / 2; root.add(strap);
  });

  [-1, 1].forEach((side) => {
    const uArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.38, 10, 16), skinMat);
    uArm.position.set(side * 0.36, 0.12, 0.0); uArm.rotation.z = side * 0.36;
    const fArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.36, 10, 16), skinMat);
    fArm.position.set(side * 0.42, -0.26, 0.08); fArm.rotation.z = -side * 0.32; fArm.rotation.x = -0.28;
    root.add(uArm, fArm);
  });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.26, 20), skinMat); neck.position.set(0, 0.5, 0);
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.016, 10, 24), braMat); choker.rotation.x = Math.PI / 2; choker.position.set(0, 0.47, 0);

  const headGrp = new THREE.Group(); headGrp.position.set(0, 0.86, 0.02); headGrp.name = 'head';
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 28), skinMat); cranium.scale.set(0.94, 1.05, 0.96);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 16), skinMat); chin.position.set(0, -0.23, 0.08); chin.scale.set(1.05, 0.85, 1.0);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.065, 10), skinMat); nose.position.set(0, -0.04, 0.31); nose.rotation.x = Math.PI / 2.2;
  const eyeGeo = new THREE.SphereGeometry(0.078, 20, 20);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.115, 0.02, 0.255); eyeL.scale.set(1.05, 1.22, 0.55); eyeL.rotation.y = -0.18;
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat); eyeR.position.set(0.115, 0.02, 0.255); eyeR.scale.set(1.05, 1.22, 0.55); eyeR.rotation.y = 0.18;
  const blL = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), blushMat); blL.position.set(-0.165, -0.075, 0.265); blL.rotation.y = -0.35;
  const blR = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), blushMat); blR.position.set(0.165, -0.075, 0.265); blR.rotation.y = 0.35;
  const lips = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.017, 10, 20, Math.PI), lipMat); lips.position.set(0, -0.13, 0.285); lips.rotation.z = Math.PI;

  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.355, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat); hairTop.position.set(0, 0.03, -0.02);
  const hairBack = new THREE.Group(); hairBack.name = 'hair';
  for (let i = -3; i <= 3; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 - Math.abs(i) * 0.008, 0.85, 12, 16), hairMat);
    strand.position.set(i * 0.115, -0.34, -0.2 - Math.abs(i) * 0.02);
    strand.rotation.z = i * 0.06; strand.rotation.x = 0.12;
    hairBack.add(strand);
  }
  [-1, 1].forEach((side) => {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.58, 10, 14), hairMat);
    lock.position.set(side * 0.28, -0.18, 0.11); lock.rotation.z = side * 0.14;
    headGrp.add(lock);
  });
  for (let b = -2; b <= 2; b++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 10), hairMat);
    bang.position.set(b * 0.085, 0.18, 0.265 - Math.abs(b) * 0.025);
    bang.rotation.z = Math.PI + b * 0.15; bang.rotation.x = -0.18;
    headGrp.add(bang);
  }
  headGrp.add(cranium, chin, nose, eyeL, eyeR, blL, blR, lips, hairTop, hairBack);

  root.add(hips, skirt, waist, chestCore, bustL, bustR, cupL, cupR, trimL, trimR, gemClasp, neck, choker, headGrp);
  return root;
}

function buildAnimeHero3D() {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xf4c7a1, roughness: 0.38, clearcoat: 0.08 });
  const jacketMat = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.18, clearcoat: 0.25 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0e17, roughness: 0.25, clearcoat: 0.85, clearcoatRoughness: 0.16 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.22 });
  const eyeMat = new THREE.MeshBasicMaterial({ map: makeAnimeEyeTexture('#1e293b') });

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.78, 24), jacketMat); chest.position.set(0, -0.1, 0);
  const vNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.4, 16), shirtMat); vNeck.position.set(0, 0.08, 0.24);
  [-0.46, 0.46].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), jacketMat); sh.position.set(sx, 0.18, 0); root.add(sh);
  });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.26, 20), skinMat); neck.position.set(0, 0.42, 0);

  const headGrp = new THREE.Group(); headGrp.position.set(0, 0.82, 0.02); headGrp.name = 'head';
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 24), skinMat); cranium.scale.set(0.95, 1.06, 0.98);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.32), skinMat); jaw.position.set(0, -0.18, 0.06);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 10), skinMat); nose.position.set(0, -0.02, 0.32); nose.rotation.x = Math.PI / 2.2;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 18, 18), eyeMat); eyeL.position.set(-0.115, 0.04, 0.265); eyeL.scale.set(1.1, 0.95, 0.55);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.115;

  const stacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 8, 12), hairMat);
  stacheL.position.set(-0.075, -0.105, 0.295); stacheL.rotation.z = 1.25; stacheL.rotation.y = 0.22;
  const stacheR = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 8, 12), hairMat);
  stacheR.position.set(0.075, -0.105, 0.295); stacheR.rotation.z = -1.25; stacheR.rotation.y = -0.22;
  const soulPatch = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.095, 8), hairMat);
  soulPatch.position.set(0, -0.21, 0.285); soulPatch.rotation.x = Math.PI;

  const hairBack = new THREE.Group(); hairBack.name = 'hair';
  for (let i = -3; i <= 3; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.9, 10, 14), hairMat);
    strand.position.set(i * 0.11, -0.35, -0.22 - Math.abs(i) * 0.02); strand.rotation.z = i * 0.05;
    hairBack.add(strand);
  }
  [-1, 1].forEach((side) => {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.62, 10, 12), hairMat);
    lock.position.set(side * 0.29, -0.2, 0.08); headGrp.add(lock);
  });

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.365, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), goldMat); helmet.position.set(0, 0.06, 0);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.2 }));
  lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 0.24, 0.34);

  headGrp.add(cranium, jaw, nose, eyeL, eyeR, stacheL, stacheR, soulPatch, hairBack, helmet, lamp);
  root.add(chest, vNeck, neck, headGrp);
  return root;
}

let activeStages = [];
export function disposeStoryStages() {
  activeStages.forEach((s) => s.dispose());
  activeStages = [];
}

function mountCharacterStage(container, charCfg, heightPx = 220) {
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:relative;width:100%;height:${heightPx}px;border-radius:14px;overflow:hidden;border:2px solid ${charCfg.accent || '#ff4da6'};background:radial-gradient(circle at 50% 25%, #3b0764, #090d16);box-shadow:0 10px 28px rgba(0,0,0,0.75);`;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  wrap.appendChild(canvas);
  container.appendChild(wrap);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 0.42, 3.15);
  camera.lookAt(0, 0.28, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  const resize = () => {
    const w = wrap.clientWidth || 320, h = wrap.clientHeight || heightPx;
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
  };
  resize();

  scene.add(new THREE.HemisphereLight(0xffe4e6, 0x312e81, 0.95));
  const key = new THREE.DirectionalLight(0xfff7ed, 2.0); key.position.set(2.2, 3.2, 3.5); scene.add(key);
  const rim = new THREE.PointLight(charCfg.accent || '#ff4da6', 4.5, 10); rim.position.set(-2.0, 1.4, -1.6); scene.add(rim);
  const rim2 = new THREE.PointLight(0x38bdf8, 3.2, 10); rim2.position.set(2.2, 0.6, -1.4); scene.add(rim2);

  const sparkles = [];
  const spGeo = new THREE.OctahedronGeometry(0.055, 0);
  const spMat = new THREE.MeshBasicMaterial({ color: charCfg.accent || '#ff85c0', transparent: true, opacity: 0.75 });
  for (let i = 0; i < 22; i++) {
    const m = new THREE.Mesh(spGeo, spMat);
    m.position.set((Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 2.6, -1.2 - Math.random() * 1.4);
    scene.add(m); sparkles.push({ m, sp: 0.005 + Math.random() * 0.008, ph: Math.random() * 6 });
  }

  let charMesh = null;
  const setCharacter = (cfg) => {
    if (charMesh) scene.remove(charMesh);
    rim.color.set(cfg.accent || '#ff4da6');
    spMat.color.set(cfg.accent || '#ff85c0');
    wrap.style.borderColor = cfg.accent || '#ff4da6';
    charMesh = cfg.type === 'hero' ? buildAnimeHero3D() : buildAnimeWoman3D(cfg);
    charMesh.position.y = -0.06;
    scene.add(charMesh);
  };
  setCharacter(charCfg);

  let raf = null, disposed = false;
  const animate = (now) => {
    if (disposed) return;
    raf = requestAnimationFrame(animate);
    const t = now * 0.001;
    if (charMesh) {
      charMesh.position.y = -0.06 + Math.sin(t * 2.1) * 0.025;
      charMesh.rotation.y = Math.sin(t * 0.9) * 0.24;
      const hd = charMesh.getObjectByName('head');
      if (hd) { hd.rotation.z = Math.sin(t * 1.4) * 0.06; hd.rotation.x = Math.sin(t * 1.1) * 0.04; }
      const hr = charMesh.getObjectByName('hair');
      if (hr) hr.rotation.z = Math.sin(t * 2.0) * 0.045;
    }
    sparkles.forEach((s) => {
      s.m.position.y += s.sp; s.m.rotation.y = t * 2 + s.ph;
      if (s.m.position.y > 1.5) s.m.position.y = -1.3;
    });
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(animate);

  const handle = {
    setCharacter,
    dispose() { disposed = true; if (raf) cancelAnimationFrame(raf); renderer.dispose(); }
  };
  activeStages.push(handle);
  return handle;
}

export function braIconSvg(color, locked = false) {
  const c = locked ? '#334155' : color;
  return `<svg viewBox="0 0 64 40" width="52" height="32">
    <path d="M12 6 L16 20 M52 6 L48 20" stroke="${c}" stroke-width="2.5" fill="none"/>
    <path d="M6 22 Q18 36 30 24 L34 24 Q46 36 58 22 Q48 16 32 22 Q16 16 6 22 Z" fill="${c}" stroke="${locked ? '#475569' : '#fde047'}" stroke-width="2"/>
  </svg>`;
}

export function braSwapCooldownRemaining() {
  if (!state.lastBraSwapAt) return 0;
  return Math.max(0, (state.lastBraSwapAt + BRA_COOLDOWN_MS) - Date.now());
}

export function equipBra(mineIdx) {
  if (!state.rescuedFriends.includes(mineIdx)) return 'locked';
  if (state.equippedBra === mineIdx) return 'same';
  if (braSwapCooldownRemaining() > 0) return 'cooldown';
  state.equippedBra = mineIdx;
  state.lastBraSwapAt = Date.now();
  saveState();
  return 'ok';
}

export function openCutsceneOverlay(steps, onClose = null) {
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(7,5,18,0.92);backdrop-filter:blur(8px);display:flex;flex-direction:column;justify-content:center;gap:10px;padding:14px;';
  let idx = 0;

  const stageSlot = document.createElement('div');
  const box = document.createElement('div');
  box.style.cssText = 'background:linear-gradient(180deg,#1e1b4b,#0f172a);border:2px solid #f472b6;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,0.85);';
  ov.append(stageSlot, box);
  document.body.appendChild(ov);

  const stage3d = mountCharacterStage(stageSlot, steps[0].charCfg, 260);

  const renderStep = () => {
    const s = steps[idx];
    stage3d.setCharacter(s.charCfg);
    box.style.borderColor = s.nameColor || '#f472b6';
    box.innerHTML = `
      <div style="font-size:15px;font-weight:900;color:${s.nameColor || '#fde047'};">${s.speaker}</div>
      <div style="font-size:13.5px;color:#f8fafc;line-height:1.5;">${s.text}</div>
    `;
    const btn = document.createElement('button');
    btn.className = 'act-btn';
    btn.style.cssText = 'width:100%;padding:12px;font-size:13px;background:linear-gradient(180deg,#f472b6,#db2777);color:#fff;';
    btn.textContent = idx < steps.length - 1 ? 'Next ▶' : (s.btnLabel || 'Continue ✨');
    btn.addEventListener('click', () => {
      sfx.coin();
      if (idx < steps.length - 1) { idx++; renderStep(); }
      else { stage3d.dispose(); ov.remove(); if (onClose) onClose(); }
    });
    box.appendChild(btn);
  };
  renderStep();
}

export function playRescueCutscene(mineIdx, onDone = null) {
  const f = FRIENDS[mineIdx];
  if (!f) { if (onDone) onDone(); return; }
  const friendCfg = { type: 'woman', hairHex: f.hair, dressHex: f.color, braHex: '#fde047', eyeHex: f.eye, accent: f.color };
  const heroCfg = { type: 'hero', accent: '#38bdf8' };
  const chloeCfg = { type: 'woman', isChloe: true, hairHex: '#fde047', dressHex: '#ff2e93', braHex: f.color, eyeHex: '#0284c7', accent: '#ff4da6' };

  const steps = [
    { speaker: `${f.name} (Rescued!)`, nameColor: f.color, charCfg: friendCfg, text: f.rescueLine },
    { speaker: 'You (Heroic Miner)', nameColor: '#38bdf8', charCfg: heroCfg, text: f.heroReply },
    { speaker: `${f.name} · Trophy Gifted!`, nameColor: '#fde047', charCfg: friendCfg, text: `${f.giftLine} [Unlocked "${f.braName}" (${f.perk}) on your 🎀 Wall tab!]`, btnLabel: mineIdx === 12 ? 'Return to Chloe\'s Villa! 💖' : 'Hang on Trophy Wall! 🎀' }
  ];

  if (mineIdx === 12) {
    steps.push(
      { speaker: 'Chloe (Pink Villa)', nameColor: '#ff4da6', charCfg: chloeCfg, text: 'ELENA!! YOU BROUGHT MY ELENA BACK!! Oh my gosh, come here, baby! 💖💖' },
      { speaker: 'You (Heroic Miner)', nameColor: '#38bdf8', charCfg: heroCfg, text: 'Wait... "baby"?! Chloe, I braved 13 mines and turned down TWELVE gorgeous women for you! Even my mustache is confused!' },
      { speaker: 'Chloe & Elena 💕', nameColor: '#fde047', charCfg: chloeCfg, text: 'Aww, you sweet, clueless hunk! Elena has had my heart the whole time—we\'re getting married on Sakura Island! You\'re officially our Best Man & Island Legend! 😂💍', btnLabel: 'Accept Best Man Honor! 👑' }
    );
  }
  openCutsceneOverlay(steps, onDone);
}

export function openChloeVillaCutscene(onGoWall) {
  const rescuedCount = state.rescuedFriends.length;
  const activeBra = state.equippedBra != null ? FRIENDS[state.equippedBra] : null;
  let lineIdx = Math.floor(Math.random() * CHLOE_FLIRT_LINES.length);

  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:120;background:radial-gradient(circle at 50% 20%,rgba(190,24,93,0.92),rgba(12,8,28,0.97));backdrop-filter:blur(8px);display:flex;flex-direction:column;justify-content:center;gap:10px;padding:14px;';

  const stageSlot = document.createElement('div');
  const card = document.createElement('div');
  card.style.cssText = 'background:linear-gradient(180deg,#2e1065,#0f172a);border:2px solid #ff4da6;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 16px 40px rgba(0,0,0,0.85);';
  ov.append(stageSlot, card);
  document.body.appendChild(ov);

  const stage3d = mountCharacterStage(stageSlot, {
    type: 'woman', isChloe: true, hairHex: '#fde047', dressHex: '#ff2e93',
    braHex: activeBra ? activeBra.color : '#ff85c0', eyeHex: '#0284c7', accent: '#ff4da6'
  }, 265);

  const renderInner = () => {
    const line = rescuedCount >= 13
      ? 'Hehe, Best Man! Don\'t pout—Elena and I still think you\'re the hottest mustachioed hero on the island! Come flirt with us anytime~ 😘💍'
      : CHLOE_FLIRT_LINES[lineIdx % CHLOE_FLIRT_LINES.length];

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:15px;font-weight:900;color:#fde047;">💖 Chloe · Pink Villa</span>
        <span style="font-size:11px;font-weight:800;color:#ff85c0;">${rescuedCount}/13 Rescued</span>
      </div>
      <div style="font-size:13.5px;color:#f8fafc;line-height:1.48;">"${line}"</div>
      <div style="font-size:11px;color:#38bdf8;">Wearing: <strong>${activeBra ? `${activeBra.braName} (${activeBra.perk})` : 'Default Pink Silk (Equip on 🎀 Wall!)'}</strong></div>
    `;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;';
    const talkBtn = document.createElement('button');
    talkBtn.className = 'act-btn';
    talkBtn.style.cssText = 'flex:1;padding:11px;background:linear-gradient(180deg,#f472b6,#db2777);color:#fff;';
    talkBtn.textContent = '💬 Flirt / Talk Again';
    talkBtn.addEventListener('click', () => { sfx.coin(); lineIdx++; renderInner(); });

    const wallBtn = document.createElement('button');
    wallBtn.className = 'act-btn';
    wallBtn.style.cssText = 'flex:1;padding:11px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1c1003;';
    wallBtn.textContent = '🎀 Trophy Wall';
    wallBtn.addEventListener('click', () => { stage3d.dispose(); ov.remove(); if (onGoWall) onGoWall(); });

    const closeBtn = document.createElement('button');
    closeBtn.className = 'act-btn';
    closeBtn.style.cssText = 'width:100%;padding:9px;background:#1e293b;color:#cbd5e1;border:1px solid #334155;';
    closeBtn.textContent = 'Leave Villa';
    closeBtn.addEventListener('click', () => { stage3d.dispose(); ov.remove(); });

    row.append(talkBtn, wallBtn);
    card.append(row, closeBtn);
  };
  renderInner();
}

export function renderTrophyWall(container, onHudUpdate) {
  disposeStoryStages();
  container.innerHTML = '';
  const rescued = state.rescuedFriends || [];
  const activeBra = state.equippedBra != null ? FRIENDS[state.equippedBra] : null;
  const cdMs = braSwapCooldownRemaining();
  const cdTxt = cdMs > 0 ? `${Math.ceil(cdMs / 60000)}m ${Math.floor((cdMs % 60000) / 1000)}s` : 'Ready!';

  const heroWrap = document.createElement('div');
  heroWrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;';
  const stageSlot = document.createElement('div');
  heroWrap.appendChild(stageSlot);
  const infoBar = document.createElement('div');
  infoBar.style.cssText = 'background:linear-gradient(135deg,#2e1065,#131b2e);border:1px solid #f472b6;border-radius:12px;padding:10px 12px;';
  infoBar.innerHTML = `
    <div style="font-size:15px;font-weight:900;color:#ff85c0;">🎀 Trophy Wall (${rescued.length}/13 Friends Rescued)</div>
    <div class="sub" style="color:#fde047;">Chloe is wearing: <strong>${activeBra ? activeBra.braName : 'Default Pink Silk'}</strong></div>
    <div class="sub" style="color:#00ff9d;">Active Perk: <strong>${activeBra ? activeBra.perk : 'Defeat Mine Bosses to rescue Chloe\'s 13 friends!'}</strong></div>
    <div class="sub" style="color:${cdMs > 0 ? '#fb7185' : '#38bdf8'};">⏱️ Swap Cooldown (13 min): <strong>${cdTxt}</strong></div>
  `;
  heroWrap.appendChild(infoBar);
  container.appendChild(heroWrap);

  mountCharacterStage(stageSlot, {
    type: 'woman', isChloe: true, hairHex: '#fde047', dressHex: '#ff2e93',
    braHex: activeBra ? activeBra.color : '#ff85c0', eyeHex: '#0284c7', accent: activeBra ? activeBra.color : '#ff4da6'
  }, 190);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:4px;';

  FRIENDS.forEach((f, idx) => {
    const unlocked = rescued.includes(idx);
    const equipped = state.equippedBra === idx;
    const card = document.createElement('div');
    card.style.cssText = `background:${equipped ? 'linear-gradient(180deg,#3b0764,#1e1b4b)' : '#131b2e'};border:2px solid ${equipped ? '#fde047' : unlocked ? f.color : '#24324d'};border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;`;
    card.innerHTML = `
      <div style="font-size:11px;font-weight:900;color:${unlocked ? f.color : '#64748b'};">#${idx + 1} · ${unlocked ? f.name : `Mine ${idx + 1} Boss`}</div>
      ${braIconSvg(f.color, !unlocked)}
      <div style="font-size:12px;font-weight:800;color:${unlocked ? '#fff' : '#64748b'};">${unlocked ? f.braName : '??? (Locked)'}</div>
      <div style="font-size:10px;color:${unlocked ? '#00ff9d' : '#64748b'};">${f.perk}</div>
    `;

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:4px;width:100%;margin-top:4px;';
    const eqBtn = document.createElement('button');
    eqBtn.className = 'act-btn';
    eqBtn.style.cssText = 'flex:1;padding:6px;font-size:11px;';
    eqBtn.textContent = equipped ? 'Wearing ✓' : !unlocked ? 'Locked' : cdMs > 0 ? `⏳ ${Math.ceil(cdMs / 60000)}m` : 'Equip';
    eqBtn.disabled = equipped || !unlocked || cdMs > 0;
    eqBtn.addEventListener('click', () => {
      if (equipBra(idx) === 'ok') { sfx.jackpot(); onHudUpdate(); renderTrophyWall(container, onHudUpdate); }
    });
    btnRow.appendChild(eqBtn);

    if (unlocked) {
      const repBtn = document.createElement('button');
      repBtn.className = 'act-btn';
      repBtn.style.cssText = 'padding:6px 8px;font-size:11px;background:#38bdf8;color:#031520;';
      repBtn.textContent = '🎬';
      repBtn.addEventListener('click', () => playRescueCutscene(idx));
      btnRow.appendChild(repBtn);
    }
    card.appendChild(btnRow);
    grid.appendChild(card);
  });

  container.appendChild(grid);
}
