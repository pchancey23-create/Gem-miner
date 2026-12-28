import { state, saveState } from './economy.js?v=14';
import { sfx } from './sfx.js?v=1';

export const BRA_COOLDOWN_MS = 13 * 60 * 1000; // 13 minutes

// 13 Rescued Girlfriends (1 per Mine Boss 0..12) — each gifts a Trophy Bra with a unique perk!
export const FRIENDS = [
  {
    mineIdx: 0, name: 'Scarlett', hair: '#ef4444', color: '#f43f5e', braName: 'Lace Ember Bra',
    perk: '+25% Mining Speed',
    rescueLine: 'Oh my hero! That long black hair and mustache are driving me wild... why don\'t we forget the mine and get cozy right here? 😘',
    heroReply: 'Easy there, Scarlett! I\'m flattered, truly—but my heart (and this glorious soul patch) belongs to Chloe. Let\'s get you topside!',
    giftLine: 'Ugh, a loyal gentleman?! That\'s somehow even hotter! Take my Lace Ember Bra as a souvenir—hang it proudly, handsome! 🔥'
  },
  {
    mineIdx: 1, name: 'Tiffany', hair: '#facc15', color: '#f59e0b', braName: 'Velvet Rush Bra',
    perk: '+25% Movement Speed',
    rescueLine: 'You smashed that boss just for little ol\' me? Take off that helmet and let me reward you properly, stud! 💋',
    heroReply: 'Whoa now, Tiffany! Safety first—helmet stays on, and my heart is strictly reserved for Chloe!',
    giftLine: 'Playing hard to get, huh? Fine, keep my Velvet Rush Bra—it\'ll keep you moving fast, tiger! 🐆'
  },
  {
    mineIdx: 2, name: 'Roxanne', hair: '#38bdf8', color: '#0284c7', braName: 'Sapphire Gleam Bra',
    perk: '+30% Gem Drops',
    rescueLine: 'Ooh, tall, dark, and mustachioed! Come closer, sugar—I don\'t need rescuing, I need a date with YOU! 😉',
    heroReply: 'Much obliged, Roxanne, but I\'m a one-damsel miner! Chloe\'s waiting up at the Pink Villa!',
    giftLine: 'Chloe is one lucky girl... well, take my Sapphire Gleam Bra so you don\'t forget me! 💎'
  },
  {
    mineIdx: 3, name: 'Jade', hair: '#10b981', color: '#059669', braName: 'Emerald Silk Bra',
    perk: '+25% Gem Sell Gold',
    rescueLine: 'Mmm, I love a man who knows how to swing a pickaxe! Forget the others—stay in this cavern with me tonight! 💚',
    heroReply: 'Temping cave acoustics, Jade, really—but I swore an oath to Chloe! Up the elevator we go!',
    giftLine: 'You\'re impossible to seduce and I kinda respect it! Here\'s my Emerald Silk Bra for your wall, cutie! ✨'
  },
  {
    mineIdx: 4, name: 'Amber', hair: '#fb923c', color: '#dc2626', braName: 'Crimson Spark Bra',
    perk: '+40% Combat DPS',
    rescueLine: 'Did it just get hot in this ruby mine, or is that just your soul patch? Kiss me right now, cowboy! 😘',
    heroReply: 'That\'s just the magma vents, Amber! And my lips are legally trademarked by Chloe!',
    giftLine: 'Haha, suit yourself! Take my Crimson Spark Bra—it packs a serious punch! 💥'
  },
  {
    mineIdx: 5, name: 'Crystal', hair: '#e0f2fe', color: '#00e5ff', braName: 'Frost Diamond Bra',
    perk: '+8% Rare 💎 Drop Chance',
    rescueLine: 'A rugged hero with silky black hair? Forget diamonds, YOU are the real gem! Let\'s slip away somewhere private! ❄️',
    heroReply: 'Flattery will get you safely escorted to the surface, Crystal—nothing more! Chloe has my heart!',
    giftLine: 'Such a tease! Keep my Frost Diamond Bra—maybe it\'ll bring you some sparkling luck! 💎'
  },
  {
    mineIdx: 6, name: 'Vixen', hair: '#a3e635', color: '#65a30d', braName: 'Neon Viper Bra',
    perk: '+100 Max HP & +5 HP/s Regen',
    rescueLine: 'Rawr! Look at those muscles! Drop the pickaxe and let me show you a REAL good time, handsome! 😈',
    heroReply: 'Down, Vixen! I\'ve got 13 rescues to finish so Chloe will finally go to dinner with me!',
    giftLine: 'Wait, you\'re doing ALL this for Chloe? Oh honey... haha, here, take my Neon Viper Bra! 💚'
  },
  {
    mineIdx: 7, name: 'Sasha', hair: '#e2e8f0', color: '#6366f1', braName: 'Silver Siren Bra',
    perk: '+35% Casino Luck & Payouts',
    rescueLine: 'You\'re my knight in dusty armor! Come back to my suite at the Vegas Casino—winner takes all! 🎰',
    heroReply: 'I only gamble with gold, Sasha, never with Chloe\'s trust! Let\'s get you home!',
    giftLine: 'You\'re adorable when you\'re loyal! Take my Silver Siren Bra—it\'ll make those 3D slots sing! 🎶'
  },
  {
    mineIdx: 8, name: 'Gigi', hair: '#fde047', color: '#eab308', braName: 'Golden Satin Bra',
    perk: '+40% Colony Gold/min',
    rescueLine: 'Ooh la la! That mustache tickles my fancy! Forget Chloe for five minutes and dance with me! 💃',
    heroReply: 'Not even for five seconds, Gigi! I\'m saving my best dance moves for Chloe!',
    giftLine: 'Oh sweetie, you really have no idea, do you? Take my Golden Satin Bra—you earned it! 🌟'
  },
  {
    mineIdx: 9, name: 'Lola', hair: '#c084fc', color: '#9333ea', braName: 'Midnight Lace Bra',
    perk: '+2 Free Mine Keys per Floor',
    rescueLine: 'Dark cavern, gorgeous hero, zero witnesses... what do you say we lock the vault door from the inside? 😉',
    heroReply: 'I\'m a key-finder, Lola, not a heartbreaker! Chloe\'s counting on me!',
    giftLine: 'Bold AND faithful! Here\'s my Midnight Lace Bra—it\'ll unlock every vault in your way! 🗝️'
  },
  {
    mineIdx: 10, name: 'Misty', hair: '#2dd4bf', color: '#0d9488', braName: 'Mythril Shimmer Bra',
    perk: '-30% Monster & Boss Damage',
    rescueLine: 'You rescued me from a Mythril Boss! I\'m practically melting over here—let me give you a giant thank-you kiss! 💋',
    heroReply: 'A firm handshake will do nicely, Misty! My soul patch stays 100% faithful to Chloe!',
    giftLine: 'You\'re hilarious! Hang my Mythril Shimmer Bra on your wall—it\'ll keep you safe! 🛡️'
  },
  {
    mineIdx: 11, name: 'Nova', hair: '#f472b6', color: '#db2777', braName: 'Quantum Glow Bra',
    perk: '+4 Headlamp Light & Free Ore Sonar',
    rescueLine: 'Cosmic energy is pulling us together, babe! Stop resisting and let\'s make some fireworks! 🌌',
    heroReply: 'That\'s just static electricity, Nova! One more friend left and Chloe will finally be mine!',
    giftLine: 'Oh boy, wait till you rescue Elena... haha, take my Quantum Glow Bra! ✨'
  },
  {
    mineIdx: 12, name: 'Elena', hair: '#fde047', color: '#ec4899', braName: 'Starlight Royal Bra',
    perk: '+50% ALL Stats & Legend Aura!',
    rescueLine: 'You actually cleared all 13 mines! You are gorgeous, brave, and that mustache is legendary—come here, you hunk! 💖',
    heroReply: 'Thank you, Elena, truly—I\'m honored! But I did all of this to win Chloe\'s heart! Let\'s go tell her the good news!',
    giftLine: 'Oh... OH!! Wait till you see Chloe\'s face! Take my Starlight Royal Bra—you\'re the best wingman in history! 👑'
  }
];

const CHLOE_FLIRT_LINES = [
  'Mmm, look who finally came inside to visit me~ 💖 That long black hair and mustache get me every single time!',
  'Ooh, you\'re all dusty from the mines, handsome! Come a little closer so I can... dust you off~ 😘',
  'I wore my favorite pink dress just hoping you\'d stop by my villa today! Do you like how it fits? 🎀',
  'Every time you rescue one of my besties, my heart beats a little faster! You\'re my big strong hero~ 💕',
  'Careful, darling—if you keep flashing that soul patch at me, I might never let you leave my house! 😉',
  'Tell me my girls aren\'t trying to steal you away down there! You\'re way too handsome to leave unsupervised~ 💋',
  'I\'m wearing the trophy you picked out for me right now~ Feeling extra powerful yet, tiger? ✨',
  'You\'re seriously the bravest, sweetest, most ridiculously attractive miner on this whole island! 🌸'
];

// Inline Stylized Anime Portrait SVG for Chloe (slim blonde in glamorous pink dress)
export function chloePortraitSvg(braColor = '#ec4899') {
  return `<svg viewBox="0 0 120 140" width="96" height="112" style="flex-shrink:0;border-radius:12px;background:radial-gradient(circle at 50% 30%,#4c1d95,#1e1b4b);border:2px solid #f472b6;">
    <path d="M24 38 Q60 4 96 38 L102 104 Q60 112 18 104 Z" fill="#fde047"/>
    <ellipse cx="60" cy="48" rx="22" ry="24" fill="#ffe0c2"/>
    <path d="M38 36 Q60 18 82 36 Q74 24 60 26 Q46 24 38 36 Z" fill="#facc15"/>
    <circle cx="51" cy="48" r="3.2" fill="#0284c7"/><circle cx="69" cy="48" r="3.2" fill="#0284c7"/>
    <circle cx="52" cy="47" r="1.1" fill="#fff"/><circle cx="70" cy="47" r="1.1" fill="#fff"/>
    <path d="M54 58 Q60 63 66 58" stroke="#ec4899" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M40 82 Q60 72 80 82 L88 138 L32 138 Z" fill="#ff4da6"/>
    <path d="M48 82 Q60 100 72 82" fill="#ffe0c2"/>
    <path d="M42 86 Q51 98 60 88 Q69 98 78 86" fill="none" stroke="${braColor}" stroke-width="3"/>
    <circle cx="48" cy="54" r="3" fill="#ff85c0" opacity="0.45"/><circle cx="72" cy="54" r="3" fill="#ff85c0" opacity="0.45"/>
  </svg>`;
}

// Inline Stylized Anime Portrait SVG for Hero (long black hair, mustache & soul patch!)
export function heroPortraitSvg() {
  return `<svg viewBox="0 0 120 140" width="84" height="98" style="flex-shrink:0;border-radius:12px;background:radial-gradient(circle at 50% 30%,#1e3a8a,#0f172a);border:2px solid #38bdf8;">
    <path d="M22 36 Q60 6 98 36 L100 115 Q60 120 20 115 Z" fill="#0f172a"/>
    <ellipse cx="60" cy="50" rx="22" ry="24" fill="#f6cfa9"/>
    <path d="M36 36 Q60 16 84 36 Z" fill="#facc15"/>
    <circle cx="51" cy="48" r="3" fill="#1e293b"/><circle cx="69" cy="48" r="3" fill="#1e293b"/>
    <path d="M47 59 Q54 55 60 58 Q66 55 73 59" stroke="#090d16" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    <polygon points="57,65 63,65 60,71" fill="#090d16"/>
    <path d="M32 82 L88 82 L94 138 L26 138 Z" fill="#2563eb"/>
  </svg>`;
}

export function friendPortraitSvg(f) {
  return `<svg viewBox="0 0 120 140" width="90" height="106" style="flex-shrink:0;border-radius:12px;background:radial-gradient(circle at 50% 30%,#3b0764,#0f172a);border:2px solid ${f.color};">
    <path d="M24 38 Q60 6 96 38 L100 106 Q60 112 20 106 Z" fill="${f.hair}"/>
    <ellipse cx="60" cy="48" rx="21" ry="23" fill="#ffe0c2"/>
    <circle cx="51" cy="48" r="3" fill="#1e293b"/><circle cx="69" cy="48" r="3" fill="#1e293b"/>
    <path d="M54 58 Q60 63 66 58" stroke="#f43f5e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M38 82 Q60 72 82 82 L88 138 L32 138 Z" fill="${f.color}"/>
    <path d="M48 82 Q60 98 72 82" fill="#ffe0c2"/>
  </svg>`;
}

export function braIconSvg(color, locked = false) {
  const c = locked ? '#334155' : color;
  return `<svg viewBox="0 0 64 40" width="48" height="30">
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
  ov.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(7,5,18,0.92);backdrop-filter:blur(5px);display:flex;flex-direction:column;justify-content:flex-end;padding:14px;';
  let idx = 0;

  const box = document.createElement('div');
  box.style.cssText = 'background:linear-gradient(180deg,#1e1b4b,#0f172a);border:2px solid #f472b6;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,0.8);';

  const renderStep = () => {
    const s = steps[idx];
    box.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;">
        ${s.portrait}
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:900;color:${s.nameColor || '#fde047'};">${s.speaker}</div>
          <div style="font-size:13px;color:#f8fafc;line-height:1.45;margin-top:4px;">${s.text}</div>
        </div>
      </div>
    `;
    const btn = document.createElement('button');
    btn.className = 'act-btn';
    btn.style.cssText = 'width:100%;padding:11px;font-size:13px;background:linear-gradient(180deg,#f472b6,#db2777);color:#fff;';
    btn.textContent = idx < steps.length - 1 ? 'Next ▶' : (s.btnLabel || 'Continue ✨');
    btn.addEventListener('click', () => {
      sfx.coin();
      if (idx < steps.length - 1) { idx++; renderStep(); }
      else { ov.remove(); if (onClose) onClose(); }
    });
    box.appendChild(btn);
  };

  ov.appendChild(box);
  document.body.appendChild(ov);
  renderStep();
}

export function playRescueCutscene(mineIdx, onDone = null) {
  const f = FRIENDS[mineIdx];
  if (!f) { if (onDone) onDone(); return; }
  const steps = [
    { speaker: `${f.name} (Rescued!)`, nameColor: f.color, portrait: friendPortraitSvg(f), text: f.rescueLine },
    { speaker: 'You (Heroic Miner)', nameColor: '#38bdf8', portrait: heroPortraitSvg(), text: f.heroReply },
    { speaker: `${f.name} · Trophy Gifted!`, nameColor: '#fde047', portrait: friendPortraitSvg(f), text: `${f.giftLine} [Unlocked "${f.braName}" (${f.perk}) on your 🎀 Wall tab!]`, btnLabel: mineIdx === 12 ? 'Return to Chloe\'s Villa! 💖' : 'Hang on Trophy Wall! 🎀' }
  ];

  // THE BIG COMEDIC PLOT TWIST FINALE after rescuing Friend #13 (Elena)!
  if (mineIdx === 12) {
    steps.push(
      { speaker: 'Chloe (Pink Villa)', nameColor: '#ff4da6', portrait: chloePortraitSvg(f.color), text: 'ELENA!! YOU BROUGHT MY ELENA BACK!! Oh my gosh, come here, baby! 💖💖' },
      { speaker: 'You (Heroic Miner)', nameColor: '#38bdf8', portrait: heroPortraitSvg(), text: 'Wait... "baby"?! Chloe, I braved 13 mines and turned down TWELVE gorgeous women for you! Even my mustache is confused!' },
      { speaker: 'Chloe & Elena 💕', nameColor: '#fde047', portrait: chloePortraitSvg('#fde047'), text: 'Aww, you sweet, clueless hunk! Elena has had my heart the whole time—we\'re getting married on Sakura Island! You\'re officially our Best Man & Island Legend! 😂💍', btnLabel: 'Accept Best Man Honor! 👑' }
    );
  }
  openCutsceneOverlay(steps, onDone);
}

export function openChloeVillaCutscene(onGoWall) {
  const rescuedCount = state.rescuedFriends.length;
  const activeBra = state.equippedBra != null ? FRIENDS[state.equippedBra] : null;
  let lineIdx = Math.floor(Math.random() * CHLOE_FLIRT_LINES.length);

  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:120;background:radial-gradient(circle at 50% 20%,rgba(190,24,93,0.92),rgba(15,10,30,0.96));display:flex;flex-direction:column;justify-content:center;padding:16px;';

  const card = document.createElement('div');
  card.style.cssText = 'background:linear-gradient(180deg,#2e1065,#0f172a);border:2px solid #ff4da6;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:12px;box-shadow:0 16px 40px rgba(0,0,0,0.85);';

  const renderInner = () => {
    const line = rescuedCount >= 13
      ? 'Hehe, Best Man! Don\'t pout—Elena and I still think you\'re the hottest mustachioed hero on the island! Come flirt with us anytime~ 😘💍'
      : CHLOE_FLIRT_LINES[lineIdx % CHLOE_FLIRT_LINES.length];

    card.innerHTML = `
      <div style="text-align:center;font-size:15px;font-weight:900;color:#ff85c0;">💖 Inside Chloe's Pink Villa · ${rescuedCount}/13 Friends Rescued</div>
      <div style="display:flex;align-items:center;gap:12px;background:rgba(15,23,42,0.75);border-radius:12px;padding:10px;border:1px solid #f472b6;">
        ${chloePortraitSvg(activeBra ? activeBra.color : '#ff4da6')}
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:900;color:#fde047;">Chloe</div>
          <div style="font-size:13px;color:#f8fafc;line-height:1.45;margin-top:4px;">"${line}"</div>
          <div style="font-size:11px;color:#38bdf8;margin-top:6px;">Wearing: <strong>${activeBra ? `${activeBra.braName} (${activeBra.perk})` : 'Default Pink Silk (Equip on 🎀 Wall!)'}</strong></div>
        </div>
      </div>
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
    wallBtn.addEventListener('click', () => { ov.remove(); if (onGoWall) onGoWall(); });

    const closeBtn = document.createElement('button');
    closeBtn.className = 'act-btn';
    closeBtn.style.cssText = 'width:100%;padding:9px;background:#1e293b;color:#cbd5e1;border:1px solid #334155;';
    closeBtn.textContent = 'Leave Villa';
    closeBtn.addEventListener('click', () => ov.remove());

    row.append(talkBtn, wallBtn);
    card.append(row, closeBtn);
  };

  ov.appendChild(card);
  document.body.appendChild(ov);
  renderInner();
}

export function renderTrophyWall(container, onHudUpdate) {
  container.innerHTML = '';
  const rescued = state.rescuedFriends || [];
  const activeBra = state.equippedBra != null ? FRIENDS[state.equippedBra] : null;
  const cdMs = braSwapCooldownRemaining();
  const cdTxt = cdMs > 0 ? `${Math.ceil(cdMs / 60000)}m ${Math.floor((cdMs % 60000) / 1000)}s` : 'Ready!';

  // Top Chloe Showcase Banner
  const top = document.createElement('div');
  top.style.cssText = 'display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,#2e1065,#131b2e);border:2px solid #f472b6;border-radius:14px;padding:10px 12px;';
  top.innerHTML = `
    ${chloePortraitSvg(activeBra ? activeBra.color : '#ff4da6')}
    <div style="flex:1;">
      <div style="font-size:15px;font-weight:900;color:#ff85c0;">🎀 Trophy Wall (${rescued.length}/13 Rescued)</div>
      <div class="sub" style="color:#fde047;">Chloe is wearing: <strong>${activeBra ? activeBra.braName : 'None'}</strong></div>
      <div class="sub" style="color:#00ff9d;">Active Perk: <strong>${activeBra ? activeBra.perk : 'Defeat Mine Bosses to rescue Chloe\'s 13 friends!'}</strong></div>
      <div class="sub" style="color:${cdMs > 0 ? '#fb7185' : '#38bdf8'};">⏱️ Swap Cooldown (13 min): <strong>${cdTxt}</strong></div>
    </div>
  `;
  container.appendChild(top);

  // Wall Grid of all 13 Trophy Hooks!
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
      if (equipBra(idx) === 'ok') {
        sfx.jackpot();
        onHudUpdate();
        renderTrophyWall(container, onHudUpdate);
      }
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
