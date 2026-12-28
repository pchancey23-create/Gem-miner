const SAVE_KEY = 'gem_miner_save_v1';
export const DIAMOND_MINE_COOLDOWN_MS = 13 * 3600 * 1000;

export const GEMS = {
  crude:    { name: 'Crude',    rate: 1000, color: '#cbd5e1' },
  flawed:   { name: 'Flawed',   rate: 500,  color: '#38bdf8' },
  normal:   { name: 'Normal',   rate: 250,  color: '#00ff9d' },
  pristine: { name: 'Pristine', rate: 125,  color: '#e879f9' },
  perfect:  { name: 'Perfect',  rate: 50,   color: '#fde047' }
};

// 13 Mines (1 Boss per Missing Girlfriend!) with 30× Gold Unlock Prices!
export const MINES = [
  { name: 'Coal Mine',     floors: 2,  cost: 0,      mineMs: 450,  bossHp: 120,  rock: '#4b5563', vein: '#cbd5e1', yield: [40,   80],   weights: [75, 20, 4,  1,  0] },
  { name: 'Copper Mine',   floors: 3,  cost: 15000,  mineMs: 700,  bossHp: 200,  rock: '#6b4632', vein: '#ff7b29', yield: [80,   150],  weights: [45, 35, 15, 4,  1] },
  { name: 'Iron Mine',     floors: 4,  cost: 15000,  mineMs: 1000, bossHp: 300,  rock: '#525b6e', vein: '#e2e8f0', yield: [130,  230],  weights: [25, 35, 28, 10, 2] },
  { name: 'Emerald Mine',  floors: 5,  cost: 15000,  mineMs: 1350, bossHp: 420,  rock: '#245946', vein: '#00ff9d', yield: [200,  340],  weights: [10, 25, 38, 22, 5] },
  { name: 'Ruby Mine',     floors: 6,  cost: 15000,  mineMs: 1750, bossHp: 560,  rock: '#63293a', vein: '#ff2e63', yield: [280,  460],  weights: [5,  15, 30, 35, 15] },
  { name: 'Diamond Mine',  floors: 7,  cost: 15000,  mineMs: 2150, bossHp: 720,  rock: '#254c70', vein: '#00e5ff', yield: [380,  620],  weights: [0,  5,  20, 40, 35] },
  { name: 'Uranium Mine',  floors: 8,  cost: 15000,  mineMs: 2550, bossHp: 950,  rock: '#2f4d22', vein: '#a3ff00', yield: [520,  820],  weights: [0,  0,  10, 35, 55] },
  { name: 'Titanium Mine', floors: 9,  cost: 36000,  mineMs: 3000, bossHp: 1250, rock: '#475569', vein: '#f8fafc', yield: [700,  1100], weights: [0,  0,  5,  30, 65] },
  { name: 'Platinum Mine', floors: 10, cost: 60000,  mineMs: 3500, bossHp: 1650, rock: '#52525b', vein: '#fef08a', yield: [950,  1450], weights: [0,  0,  2,  23, 75] },
  { name: 'Obsidian Mine', floors: 11, cost: 105000, mineMs: 4100, bossHp: 2200, rock: '#3b1f5e', vein: '#d946ef', yield: [1300, 1950], weights: [0,  0,  0,  18, 82] },
  { name: 'Mythril Mine',  floors: 12, cost: 180000, mineMs: 4750, bossHp: 2900, rock: '#164e63', vein: '#00ffd5', yield: [1800, 2700], weights: [0,  0,  0,  10, 90] },
  { name: 'Quantum Core',  floors: 14, cost: 300000, mineMs: 5500, bossHp: 3800, rock: '#4a156e', vein: '#ff2cf5', yield: [2500, 3800], weights: [0,  0,  0,  4,  96] },
  { name: 'Astral Sanctum',floors: 15, cost: 450000, mineMs: 6200, bossHp: 5000, rock: '#1e1b4b', vein: '#fde047', yield: [3500, 5200], weights: [0,  0,  0,  0,  100] }
];

export const DIAMOND_RIFT_MINE = {
  name: '💎 Diamond Rift (13h)',
  floors: 1, mineMs: 1350, bossHp: 300, rock: '#0c4a6e', vein: '#38bdf8', isDiamondRift: true
};

export const MINERS = [
  { name: 'Rookie Prospector',  req: null,                       spd: 1.0,  gems: 1.0,  hp: 0,   vis: 0,   suit: '#2563eb', sleeve: '#dc2626', hat: '#facc15', aura: null },
  { name: 'Ironclad Excavator', req: { id: 'forge', lvl: 1 },    spd: 1.2,  gems: 1.16, hp: 20,  vis: 0.25, suit: '#64748b', sleeve: '#334155', hat: '#ff7b00', aura: null },
  { name: 'Emerald Ranger',     req: { id: 'lumber', lvl: 2 },   spd: 1.4,  gems: 1.36, hp: 44,  vis: 0.56, suit: '#059669', sleeve: '#047857', hat: '#00ff9d', aura: 'rgba(0,255,157,0.32)' },
  { name: 'Crimson Exo-Miner',  req: { id: 'forge', lvl: 4 },    spd: 1.68, gems: 1.64, hp: 76,  vis: 0.88, suit: '#e11d48', sleeve: '#18181b', hat: '#ff2e63', aura: 'rgba(255,46,99,0.35)' },
  { name: 'Diamond Cyborg',     req: { id: 'refinery', lvl: 3 }, spd: 2.04, gems: 2.0,  hp: 120, vis: 1.28, suit: '#0284c7', sleeve: '#0f172a', hat: '#00e5ff', aura: 'rgba(0,229,255,0.38)' },
  { name: 'Uranium Titan',      req: { id: 'spaceport', lvl: 2 },spd: 2.52, gems: 2.48, hp: 176, vis: 1.68, suit: '#3f6212', sleeve: '#111827', hat: '#a3ff00', aura: 'rgba(163,255,0,0.42)' },
  { name: 'Golden Shogun',      req: { id: 'citadel', lvl: 1 },  spd: 3.0,  gems: 3.0,  hp: 256, vis: 2.24, suit: '#b45309', sleeve: '#1e1b4b', hat: '#fde047', aura: 'rgba(253,224,71,0.48)' }
];

export const COLONY_BUILDINGS = [
  { id: 'camp',       name: 'Campfire & Tents',   cat: 'Housing',   cost: 2000,   pos: [-3.8, -1.8], gpm: 4,   pop: 6,  spd: 0,     sell: 0,     hp: 8,  gem: 0,     perk: '+8 Max HP/lv · Starter Colony', desc: 'Warm starter camp for your first colonists' },
  { id: 'lumber',     name: 'Lumber Mill',        cat: 'Industry',  cost: 2400,   pos: [-5.4,  1.2], gpm: 5,   pop: 5,  spd: 0.048, sell: 0,     hp: 8,  gem: 0,     perk: '+1 Boots Lv/lv · Lv2 Emerald Skin', desc: 'Upgrades Boots speed & unlocks Emerald Ranger at Lv 2' },
  { id: 'water',      name: 'Water Tower & Well', cat: 'Amenity',   cost: 3000,   pos: [-1.8, -4.4], gpm: 4,   pop: 12, spd: 0,     sell: 0,     hp: 16, gem: 0,     perk: '+16 Max HP/lv · Fresh Water', desc: 'Vital hydration for deeper mine expeditions' },
  { id: 'cottages',   name: 'Miner Cottages',     cat: 'Housing',   cost: 3600,   pos: [-4.6, -4.2], gpm: 8,   pop: 18, spd: 0,     sell: 0,     hp: 4,  gem: 0.032, perk: '+3.2% Gem Drops/lv · +18 Pop', desc: 'Cozy village homes that boost gem hauling' },
  { id: 'academy',    name: 'Colony Research Lab',cat: 'Science',   cost: 4000,   pos: [ 0.2, -6.2], gpm: 10,  pop: 14, spd: 0.048, sell: 0,     hp: 0,  gem: 0.048, perk: 'Unlocks Lab Tech Tiers (Lv 1–5)!', desc: 'Unlocks powerful Research Techs in the 🔬 Lab tab' },
  { id: 'store',      name: 'General Store',      cat: 'Commerce',  cost: 4400,   pos: [-2.2,  3.2], gpm: 10,  pop: 8,  spd: 0,     sell: 0.064, hp: 0,  gem: 0,     perk: '+6.4% Gem Sell Gold/lv', desc: 'Trade hub boosting all gem payouts' },
  { id: 'forge',      name: 'Blacksmith Forge',   cat: 'Industry',  cost: 5200,   pos: [ 2.6, -2.2], gpm: 9,   pop: 8,  spd: 0.08,  sell: 0,     hp: 12, gem: 0,     perk: '+1 Pick Lv/lv · Lv1/4 Miner Skins', desc: 'Upgrades Pickaxe & unlocks Ironclad (Lv1) & Crimson Exo (Lv4)' },
  { id: 'farm',       name: 'Hydroponic Farm',    cat: 'Amenity',   cost: 6000,   pos: [-6.4, -1.6], gpm: 11,  pop: 24, spd: 0,     sell: 0,     hp: 20, gem: 0,     perk: '+20 Max HP/lv · +24 Pop', desc: 'Glass greenhouse supplying hearty colony rations' },
  { id: 'wind',       name: 'Wind Turbine Array', cat: 'Power',     cost: 7000,   pos: [ 5.8, -4.5], gpm: 14,  pop: 5,  spd: 0.08,  sell: 0,     hp: 0,  gem: 0,     perk: '+8% Mine & Drill Speed/lv', desc: 'Clean wind power accelerating mining gear' },
  { id: 'lighthouse', name: 'Harbor Lighthouse',  cat: 'Amenity',   cost: 8400,   pos: [ 7.6,  5.2], gpm: 16,  pop: 10, spd: 0,     sell: 0.064, hp: 8,  gem: 0,     perk: '+1 Helmet Light Lv/lv · +6.4% Sell', desc: 'Upgrades 3D Headlamp visibility & harbor trade' },
  { id: 'clinic',     name: 'Colony Clinic',      cat: 'Amenity',   cost: 10000,  pos: [ 1.2,  4.4], gpm: 12,  pop: 20, spd: 0,     sell: 0,     hp: 28, gem: 0,     perk: '+1.6 HP/sec Mine Regen per lv!', desc: 'Heals your miner continuously underground' },
  { id: 'saloon',     name: 'Tavern & Izakaya',   cat: 'Leisure',   cost: 12000,  pos: [-0.8,  5.8], gpm: 22,  pop: 26, spd: 0,     sell: 0.04,  hp: 0,  gem: 0,     perk: '+8% Casino Luck & Payouts/lv!', desc: 'Boosts Casino win odds & payouts across Slots, Wheel & Blackjack' },
  { id: 'refinery',   name: 'Gem Refinery',       cat: 'Industry',  cost: 15000,  pos: [ 5.2, -1.4], gpm: 24,  pop: 12, spd: 0,     sell: 0.112, hp: 0,  gem: 0.08,  perk: '+5% Gem Quality Upgrade · Lv3 Cyborg', desc: 'Upgrades raw gems & unlocks Diamond Cyborg at Lv 3' },
  { id: 'fort',       name: 'Samurai Watchtower', cat: 'Defense',   cost: 18000,  pos: [-5.6,  4.6], gpm: 18,  pop: 16, spd: 0.096, sell: 0,     hp: 32, gem: 0,     perk: '-6.4% Monster/Boss Damage Taken/lv', desc: 'Armors your miner against cavern ambushes' },
  { id: 'solar',      name: 'Solar Power Plant',  cat: 'Power',     cost: 22000,  pos: [ 3.2, -5.8], gpm: 30,  pop: 10, spd: 0.112, sell: 0,     hp: 0,  gem: 0,     perk: '+11.2% Mine Speed & +30g/m', desc: 'High-output grid powering deep drills' },
  { id: 'bank',       name: 'Grand Bank & Vault', cat: 'Commerce',  cost: 28000,  pos: [ 3.8,  2.2], gpm: 42,  pop: 16, spd: 0,     sell: 0.144, hp: 0,  gem: 0,     perk: '+14.4% Sell Gold & +8% Boss Gold', desc: 'Gold bullion vault multiplying all payouts' },
  { id: 'resort',     name: 'Onsen Beach Resort', cat: 'Leisure',   cost: 36000,  pos: [-3.4,  6.4], gpm: 54,  pop: 48, spd: 0,     sell: 0.064, hp: 24, gem: 0,     perk: '-12% Boss Stun Duration/lv', desc: 'Hot-spring recovery & massive tourist gold' },
  { id: 'palace',     name: 'Grand Casino Palace',cat: 'Leisure',   cost: 64000,  pos: [ 6.2,  1.6], gpm: 88,  pop: 55, spd: 0,     sell: 0.16,  hp: 0,  gem: 0,     perk: '+88g/m & +16% Sell Gold', desc: 'Vegas flagship pouring gold into your treasury' },
  { id: 'spaceport',  name: 'Colony Spaceport',   cat: 'Science',   cost: 90000,  pos: [-7.2, -4.4], gpm: 130, pop: 45, spd: 0.144, sell: 0,     hp: 0,  gem: 0.176, perk: '+1.6% 💎 Diamond Drop · Lv2 Titan Skin', desc: 'Boosts rare 💎 drops & unlocks Uranium Titan at Lv 2' },
  { id: 'citadel',    name: 'Pagoda Citadel',     cat: 'Landmark',  cost: 130000, pos: [ 0.0, -0.4], gpm: 210, pop: 90, spd: 0.192, sell: 0.224, hp: 64, gem: 0.224, perk: 'Lv1 Golden Shogun Skin · Massive Buffs', desc: 'Ultimate golden castle unlocking the Shogun Skin!' }
];

// Diamond Island Wonders — Start at 200💎! Buildable EITHER directly with Diamonds OR Free Lv1 via Achievement!
export const MYTHIC_BUILDINGS = [
  { id: 'm_spire',    name: '🎰 Imperial Golden Spire', diaCost: 200, pos: [ 5.2,  3.0], stat: 'casinoSpins',  target: 1000,     achLabel: 'Play 1,000 Casino Games',      perk: '+40% Casino Luck & 1.8× Casino Jackpots!' },
  { id: 'm_vault',    name: '🗝️ Vault of Eternity',     diaCost: 250, pos: [-2.4,  5.2], stat: 'vaultsOpened', target: 500,      achLabel: 'Unlock 500 Mine Vault Doors',  perk: '+3 Free Keys/Floor & +80% Gem Yield/lv!' },
  { id: 'm_dragon',   name: '🐉 Dragon Slayer Citadel', diaCost: 300, pos: [-4.8, -2.6], stat: 'enemiesSlain', target: 10001,    achLabel: 'Slay 10,001 Monsters',         perk: '+160% Combat DPS & +80% Boss Gold per lv!' },
  { id: 'm_breaker',  name: '🌋 World-Breaker Core',    diaCost: 350, pos: [ 4.8, -2.6], stat: 'rocksMined',   target: 50000,    achLabel: 'Mine 50,000 Rocks',            perk: '+120% Mine Speed & 2× Motherlode Spawns!' },
  { id: 'm_titan',    name: '👑 Titan Throne Hall',     diaCost: 400, pos: [-5.2,  3.0], stat: 'bossesBeaten', target: 250,      achLabel: 'Defeat 250 Mine Bosses',       perk: '+400 Max HP, +12 HP/s Regen & -28% Damage!' },
  { id: 'm_astral',   name: '💎 Astral Diamond Forge',  diaCost: 450, pos: [ 0.0, -5.4], stat: 'motherlodes',  target: 1500,     achLabel: 'Crack 1,500 Motherlodes',      perk: '+12% 💎 Drop Chance & +2 💎/hr Passive per lv!' },
  { id: 'm_chronos',  name: '🌌 Chronos Warp Gate',     diaCost: 500, pos: [ 2.4,  5.2], stat: 'floorsCleared',target: 1000,     achLabel: 'Clear 1,000 Mine Floors',      perk: '+80% Move Speed, +4 Light & 2.6× Colony Gold!' },
  { id: 'm_shogun',   name: '⛩️ Celestial Shogun Keep', diaCost: 600, pos: [ 0.0,  0.0], stat: 'goldEarned',   target: 10000000, achLabel: 'Earn 10,000,000 Lifetime Gold',perk: '2.6× Sell Gold, +80% All Stats & +1,200g/m!' }
];

export const RESEARCH_TECHS = [
  { id: 'carbide',    labLv: 1, cost: 1500,  name: '🔩 Carbide Drill Tips',     desc: '+20% Mining Speed in all mines' },
  { id: 'sonar',      labLv: 1, cost: 2000,  name: '📡 Seismic Ore Sonar',      desc: 'Live compass arrow in the mine pointing to nearest Ore/Key' },
  { id: 'magnet',     labLv: 1, cost: 2500,  name: '🧲 Auto-Siphon Magnet',     desc: '+16% Gem Drops from every rock & monster' },
  { id: 'exoboots',   labLv: 2, cost: 4000,  name: '🥾 Hydraulic Exo-Boots',    desc: '+24% Movement Speed through mine tunnels' },
  { id: 'plasma',     labLv: 2, cost: 5000,  name: '⚡ Plasma Torch Cutter',    desc: '+28% Combat DPS against monsters & bosses' },
  { id: 'skeleton',   labLv: 2, cost: 6500,  name: '🗝️ Keysmith Skeleton Key',  desc: 'Start every mine floor with +1 free Mine Key!' },
  { id: 'crystal',    labLv: 3, cost: 10000, name: '💎 Diamond Crystallizer',   desc: 'Doubles rare 💎 Diamond drops from Motherlodes & Bosses' },
  { id: 'q_lamp',     labLv: 3, cost: 12000, name: '🔦 Quantum Headlamp',       desc: '+2.4 tile 3D headlamp light & crystal-clear cavern fog' },
  { id: 'ai_colony',  labLv: 4, cost: 20000, name: '🤖 Colony AI Logistics',    desc: '+40% Passive Colony Gold/min across all buildings' },
  { id: 'overdrive',  labLv: 5, cost: 40000, name: '🌌 Dark-Matter Overdrive',  desc: '+32% All Stats (Mining, Combat, Gems & Sell Gold)!' }
];

export const SHOP_ITEMS = [
  { id: 'dia_50',       name: '💎 50 Diamond Pouch',    desc: 'Instant +50 💎 Diamonds',                   price: '$0.99',  type: 'diamonds', amount: 50 },
  { id: 'dia_150',      name: '💎 150 Diamond Chest',   desc: 'Instant +150 💎 Diamonds',                  price: '$2.49',  type: 'diamonds', amount: 150 },
  { id: 'dia_500',      name: '💎 500 Diamond Vault',   desc: 'Instant +500 💎 Diamonds',                  price: '$6.99',  type: 'diamonds', amount: 500 },
  { id: 'dia_1500',     name: '💎 1,500 Imperial Crate',desc: 'Instant +1,500 💎 Diamonds',                price: '$14.99', type: 'diamonds', amount: 1500 },
  { id: 'starter_pack', name: '⭐ Starter Pack',        desc: '500 Gold + 25 💎 + 5m Speed Boost',         price: '$1.99',  type: 'starter',  once: true },
  { id: 'vip_pass',     name: '👑 VIP Pass',            desc: 'Permanent 2× Sell Gold + No Knockout Loss', price: '$3.99',  type: 'vip',      once: true },
  { id: 'light_drone',  name: '🤖 Companion Drone',     desc: 'Follows you, +1.5 light & +15% mine speed', price: '$2.99',  type: 'drone',    once: true },
  { id: 'boost_spd',    name: '2× Speed Boost (3m)',    desc: 'Double mine & move speed for 3 min',        price: '$0.99',  type: 'speed',    mins: 3 }
];

export const BOUNTIES = [
  { id: 'b_rocks', stat: 'rocksMined',   target: 50, reward: 35,  dia: 2, title: 'Tunnel Rat',        desc: 'Mine 50 rocks' },
  { id: 'b_moth',  stat: 'motherlodes',  target: 5,  reward: 75,  dia: 3, title: 'Motherlode Hunter', desc: 'Crack 5 Motherlode stones' },
  { id: 'b_slay',  stat: 'enemiesSlain', target: 10, reward: 90,  dia: 3, title: 'Cavern Brawler',    desc: 'Defeat 10 mine enemies' },
  { id: 'b_boss',  stat: 'bossesBeaten', target: 3,  reward: 180, dia: 5, title: 'Core Crusher',      desc: 'Defeat 3 Boss Rocks' }
];

const DEFAULT_STATE = {
  gold: 0,
  diamonds: 0,
  gems: { crude: 0, flawed: 0, normal: 0, pristine: 0, perfect: 0 },
  upgrades: { pick: 0, boots: 0, helmet: 0 },
  unlockedMines: [0],
  clearedMines: [],
  solvedPuzzles: [],
  completedUpkeep: [0],
  mineFloors: {},
  currentMine: 0,
  unlockedMiners: [0],
  currentMiner: 0,
  colony: {},
  mythic: {},
  research: [],
  rescuedFriends: [],
  equippedBra: null,
  lastBraSwapAt: 0,
  lastColonyCollect: Date.now(),
  lastDiamondCollect: Date.now(),
  lastDiamondMineAt: 0,
  boosts: { speedUntil: 0, visUntil: 0 },
  prestige: 0,
  perks: { starter: false, vip: false, drone: false },
  stats: { rocksMined: 0, motherlodes: 0, enemiesSlain: 0, bossesBeaten: 0, goldEarned: 0, casinoSpins: 0, floorsCleared: 0, vaultsOpened: 0 },
  claimedBounties: [],
  lastDaily: '',
  dailyStreak: 0
};

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!raw) return structuredClone(DEFAULT_STATE);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...raw,
      diamonds: typeof raw.diamonds === 'number' ? raw.diamonds : 0,
      lastDiamondMineAt: typeof raw.lastDiamondMineAt === 'number' ? raw.lastDiamondMineAt : 0,
      lastBraSwapAt: typeof raw.lastBraSwapAt === 'number' ? raw.lastBraSwapAt : 0,
      equippedBra: typeof raw.equippedBra === 'number' ? raw.equippedBra : null,
      rescuedFriends: Array.isArray(raw.rescuedFriends) ? raw.rescuedFriends : [],
      gems: { ...DEFAULT_STATE.gems, ...(raw.gems || {}) },
      upgrades: { ...DEFAULT_STATE.upgrades, ...(raw.upgrades || {}) },
      boosts: { ...DEFAULT_STATE.boosts, ...(raw.boosts || {}) },
      perks: { ...DEFAULT_STATE.perks, ...(raw.perks || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(raw.stats || {}) },
      colony: raw.colony && typeof raw.colony === 'object' ? raw.colony : {},
      mythic: raw.mythic && typeof raw.mythic === 'object' ? raw.mythic : {},
      research: Array.isArray(raw.research) ? raw.research : [],
      mineFloors: raw.mineFloors && typeof raw.mineFloors === 'object' ? raw.mineFloors : {},
      completedUpkeep: Array.isArray(raw.completedUpkeep) ? raw.completedUpkeep : [0],
      lastColonyCollect: typeof raw.lastColonyCollect === 'number' ? raw.lastColonyCollect : Date.now(),
      lastDiamondCollect: typeof raw.lastDiamondCollect === 'number' ? raw.lastDiamondCollect : Date.now(),
      clearedMines: Array.isArray(raw.clearedMines) ? raw.clearedMines : [],
      solvedPuzzles: Array.isArray(raw.solvedPuzzles) ? raw.solvedPuzzles : [],
      claimedBounties: Array.isArray(raw.claimedBounties) ? raw.claimedBounties : [],
      unlockedMiners: Array.isArray(raw.unlockedMiners) ? raw.unlockedMiners : [0]
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export const state = loadState();
export function saveState() { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
export function addGold(amt) { if (amt > 0) { state.gold += amt; state.stats.goldEarned = (state.stats.goldEarned || 0) + amt; } }
export function recordCasinoSpin() { state.stats.casinoSpins = (state.stats.casinoSpins || 0) + 1; saveState(); }
export function recordVaultOpened() { state.stats.vaultsOpened = (state.stats.vaultsOpened || 0) + 1; saveState(); }
export function diamondCost(goldPrice) { return Math.max(1, Math.ceil(goldPrice * 0.01)); }
export function hasResearch(id) { return state.research.includes(id); }
export function nextUnlockIndex() { return Math.max(...state.unlockedMines) + 1; }
export function prestigeMult() { return 1 + state.prestige * 0.20; }

// Active Trophy Bra Perks (worn by Chloe!)
export function getBraBonus() {
  const b = state.equippedBra;
  const all = b === 12 ? 1.4 : 1;
  return {
    mineSpd: (b === 0 ? 1.2 : 1) * all,
    moveSpd: (b === 1 ? 1.2 : 1) * all,
    gemMult: (b === 2 ? 1.24 : 1) * all,
    sellMult: (b === 3 ? 1.2 : 1) * all,
    dpsMult: (b === 4 ? 1.32 : 1) * all,
    diaChance: b === 5 ? 0.064 : 0,
    hpBonus: b === 6 ? 80 : 0,
    regenBonus: b === 6 ? 4 : 0,
    casinoLuck: b === 7 ? 0.28 : 0,
    colonyGpm: (b === 8 ? 1.32 : 1) * all,
    extraKeys: b === 9 ? 2 : 0,
    armorBonus: b === 10 ? 0.24 : 0,
    lightBonus: b === 11 ? 3.2 : 0,
    freeSonar: b === 11
  };
}

export function diamondMineCooldownRemaining() { return Math.max(0, (state.lastDiamondMineAt + DIAMOND_MINE_COOLDOWN_MS) - Date.now()); }
export function canEnterDiamondMine() { return diamondMineCooldownRemaining() <= 0; }
export function startDiamondMineRun() { if (!canEnterDiamondMine()) return false; state.lastDiamondMineAt = Date.now(); saveState(); return true; }
export function rollDiamondRiftDrop(tileType) {
  state.stats.rocksMined++;
  let dia = tileType === 3 ? (Math.random() < 0.45 ? 2 : 1) : tileType === 2 ? (Math.random() < 0.55 ? 1 : 0) : (Math.random() < 0.25 ? 1 : 0);
  if (tileType === 3) state.stats.motherlodes++;
  if (dia > 0) state.diamonds += dia;
  saveState();
  return dia;
}

export function isMinerUnlocked(idx) {
  const m = MINERS[idx]; if (!m) return false; if (!m.req) return true;
  if (state.unlockedMiners.includes(idx)) return true;
  return (state.colony[m.req.id] || 0) >= m.req.lvl;
}
export function activeMiner() { if (!isMinerUnlocked(state.currentMiner)) state.currentMiner = 0; return MINERS[state.currentMiner] || MINERS[0]; }
export function selectMiner(idx) { if (!isMinerUnlocked(idx)) return false; state.currentMiner = idx; saveState(); return true; }
export function getEquipLevels() { return { pick: state.colony.forge || 0, boots: state.colony.lumber || 0, helmet: state.colony.lighthouse || 0 }; }

export function isMythicUnlocked(b) { return (state.stats[b.stat] || 0) >= b.target; }
export function mythicBuildingCost(b) {
  const lvl = state.mythic[b.id] || 0;
  return Math.round(b.diaCost * Math.pow(2, lvl));
}
export function buyMythicBuilding(id, useAchievement = false) {
  const b = MYTHIC_BUILDINGS.find((x) => x.id === id);
  if (!b) return 'invalid';
  const lvl = state.mythic[id] || 0;
  if (lvl >= 3) return 'maxed';
  if (useAchievement) {
    if (lvl > 0 || !isMythicUnlocked(b)) return 'locked_ach';
    state.mythic[id] = 1;
    saveState();
    return 'built';
  }
  const cost = mythicBuildingCost(b);
  if (state.diamonds < cost) return 'need_diamonds';
  state.diamonds -= cost;
  state.mythic[id] = lvl + 1;
  saveState();
  return lvl === 0 ? 'built' : 'upgraded';
}

export function getMythicSummary() {
  const m = state.mythic || {};
  let built = 0;
  for (const b of MYTHIC_BUILDINGS) if ((m[b.id] || 0) > 0) built++;
  const shogun = m.m_shogun || 0;
  return {
    built,
    dpsMult: (1 + (m.m_dragon || 0) * 1.6) * (1 + shogun * 0.8),
    bossGoldMult: 1 + (m.m_dragon || 0) * 0.8,
    mineSpdMult: (1 + (m.m_breaker || 0) * 1.2) * (1 + shogun * 0.8),
    motherlodeMult: (m.m_breaker || 0) > 0 ? 2 : 1,
    diaDropBonus: (m.m_astral || 0) * 0.12,
    diaPerHour: (m.m_astral || 0) * 2,
    hpBonus: (m.m_titan || 0) * 400,
    regenBonus: (m.m_titan || 0) * 12,
    armorBonus: Math.min(0.45, (m.m_titan || 0) * 0.28),
    casinoLuckBonus: (m.m_spire || 0) * 0.4,
    casinoJackpotMult: (m.m_spire || 0) > 0 ? 1 + (m.m_spire || 0) * 0.8 : 1,
    extraKeys: (m.m_vault || 0) * 3,
    gemMult: (1 + (m.m_vault || 0) * 0.8) * (1 + shogun * 0.8),
    moveSpdMult: 1 + (m.m_chronos || 0) * 0.8,
    lightBonus: (m.m_chronos || 0) * 4,
    colonyGoldMult: (m.m_chronos || 0) > 0 ? 1 + (m.m_chronos || 0) * 1.6 : 1,
    sellMult: shogun > 0 ? 1 + shogun * 1.6 : 1,
    gpmBonus: shogun * 1200
  };
}

export function pendingMythicDiamonds() {
  const { diaPerHour } = getMythicSummary();
  if (diaPerHour <= 0) return 0;
  return Math.floor(Math.min(24, Math.max(0, (Date.now() - state.lastDiamondCollect) / 3600000)) * diaPerHour);
}
export function collectMythicDiamonds() {
  const amt = pendingMythicDiamonds();
  state.lastDiamondCollect = Date.now();
  if (amt > 0) state.diamonds += amt;
  saveState();
  return amt;
}

export function getCasinoLuck() {
  const saloonLv = state.colony.saloon || 0;
  const myth = getMythicSummary();
  const bra = getBraBonus();
  return {
    saloonLv,
    luckPct: Math.round((saloonLv * 8) + (myth.casinoLuckBonus * 100) + (bra.casinoLuck * 100)),
    winBoost: saloonLv * 0.032 + myth.casinoLuckBonus * 0.16 + bra.casinoLuck * 0.12,
    payoutMult: (1 + saloonLv * 0.08 + bra.casinoLuck) * myth.casinoJackpotMult
  };
}

export function currentFloor(mineIdx = state.currentMine) { return Math.max(1, Math.min(MINES[mineIdx].floors, state.mineFloors[mineIdx] || 1)); }
export function advanceFloor(mineIdx = state.currentMine) {
  const cur = currentFloor(mineIdx), maxF = MINES[mineIdx].floors;
  state.stats.floorsCleared = (state.stats.floorsCleared || 0) + 1;
  if (cur >= maxF) { saveState(); return { reachedBoss: true, floor: cur, maxFloors: maxF, bonusGold: 0 }; }
  state.mineFloors[mineIdx] = cur + 1;
  const bonusGold = Math.round((15 + mineIdx * 12 + cur * 5) * prestigeMult());
  addGold(bonusGold); saveState();
  return { reachedBoss: false, floor: cur + 1, maxFloors: maxF, bonusGold };
}

export function needsUpkeep(mineIdx) { return mineIdx > 0 && state.unlockedMines.includes(mineIdx) && !state.completedUpkeep.includes(mineIdx); }
export function completeUpkeep(mineIdx) {
  if (!state.completedUpkeep.includes(mineIdx)) {
    state.completedUpkeep.push(mineIdx);
    const reward = Math.round((75 + mineIdx * 45) * prestigeMult());
    addGold(reward); state.diamonds += 2; state.currentMine = mineIdx; saveState();
    return { gold: reward, diamonds: 2 };
  }
  state.currentMine = mineIdx; saveState(); return { gold: 0, diamonds: 0 };
}

export function colonyBuildingCost(b) { return Math.round(b.cost * Math.pow(2, state.colony[b.id] || 0)); }

export function getColonySummary() {
  let gpm = 0, pop = 0, spd = 0, sell = 0, hp = 0, gem = 0, built = 0, totalLvls = 0;
  for (const b of COLONY_BUILDINGS) {
    const lvl = state.colony[b.id] || 0;
    if (lvl > 0) { built++; totalLvls += lvl; gpm += b.gpm * lvl; pop += b.pop * lvl; spd += b.spd * lvl; sell += b.sell * lvl; hp += b.hp * lvl; gem += b.gem * lvl; }
  }
  const myth = getMythicSummary(), bra = getBraBonus(), aiMult = hasResearch('ai_colony') ? 1.4 : 1;
  return {
    gpm: Math.round((gpm * prestigeMult() * aiMult * myth.colonyGoldMult * bra.colonyGpm) + myth.gpmBonus),
    pop, spd, sell, hp, gem, built, totalLvls,
    regenPerSec: (state.colony.clinic || 0) * 1.6 + myth.regenBonus + bra.regenBonus,
    armorPct: Math.min(0.75, (state.colony.fort || 0) * 0.064 + myth.armorBonus + bra.armorBonus),
    stunReduce: Math.min(0.72, (state.colony.resort || 0) * 0.12),
    gemUpgradeChance: (state.colony.refinery || 0) * 0.05,
    diamondBonus: (state.colony.spaceport || 0) * 0.016 + myth.diaDropBonus + bra.diaChance,
    labLevel: state.colony.academy || 0
  };
}

export function pendingColonyGold() {
  const { gpm } = getColonySummary();
  if (gpm <= 0) return 0;
  return Math.floor(Math.min(1440, Math.max(0, (Date.now() - state.lastColonyCollect) / 60000)) * gpm);
}
export function collectColonyGold() {
  const amt = pendingColonyGold(); state.lastColonyCollect = Date.now();
  if (amt > 0) addGold(amt); saveState(); return amt;
}

export function buyColonyBuilding(id, useDiamonds = false) {
  const b = COLONY_BUILDINGS.find((x) => x.id === id);
  if (!b) return 'invalid';
  const lvl = state.colony[id] || 0; if (lvl >= 5) return 'maxed';
  const gCost = colonyBuildingCost(b), dCost = diamondCost(gCost);
  if (useDiamonds) { if (state.diamonds < dCost) return 'need_diamonds'; state.diamonds -= dCost; }
  else {
    const accrued = pendingColonyGold(); state.lastColonyCollect = Date.now(); addGold(accrued);
    if (state.gold < gCost) { saveState(); return 'need_gold'; }
    state.gold -= gCost;
  }
  state.colony[id] = lvl + 1;
  MINERS.forEach((m, idx) => {
    if (m.req && m.req.id === id && state.colony[id] === m.req.lvl) {
      if (!state.unlockedMiners.includes(idx)) state.unlockedMiners.push(idx);
      if (idx > state.currentMiner) state.currentMiner = idx;
    }
  });
  saveState(); return lvl === 0 ? 'built' : 'upgraded';
}

export function buyResearch(id, useDiamonds = false) {
  const tech = RESEARCH_TECHS.find((t) => t.id === id);
  if (!tech || hasResearch(id)) return 'done';
  if ((state.colony.academy || 0) < tech.labLv) return 'need_lab';
  const dCost = diamondCost(tech.cost);
  if (useDiamonds) { if (state.diamonds < dCost) return 'need_diamonds'; state.diamonds -= dCost; }
  else { if (state.gold < tech.cost) return 'need_gold'; state.gold -= tech.cost; }
  state.research.push(id); saveState(); return 'ok';
}

export function canClaimDaily() { return state.lastDaily !== new Date().toISOString().slice(0, 10); }
export function claimDaily() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastDaily === today) return null;
  state.lastDaily = today; state.dailyStreak = Math.min(7, state.dailyStreak + 1);
  const goldBonus = 25 * state.dailyStreak, diaBonus = state.dailyStreak >= 5 ? 3 : 1;
  addGold(goldBonus); state.diamonds += diaBonus;
  if (state.dailyStreak >= 3) state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + 180000;
  saveState(); return { goldBonus, diaBonus, streak: state.dailyStreak, gotBoost: state.dailyStreak >= 3 };
}
export function claimBounty(id) {
  const b = BOUNTIES.find((x) => x.id === id);
  if (!b || state.claimedBounties.includes(id) || state.stats[b.stat] < b.target) return null;
  state.claimedBounties.push(id); addGold(b.reward); state.diamonds += (b.dia || 1); saveState();
  return { gold: b.reward, diamonds: b.dia || 1 };
}

export function canPrestige() { return state.clearedMines.includes(MINES.length - 1); }
export function doPrestige() {
  if (!canPrestige()) return false;
  state.prestige += 1; state.gold = 0; state.gems = { crude: 0, flawed: 0, normal: 0, pristine: 0, perfect: 0 };
  state.unlockedMines = [0]; state.clearedMines = []; state.solvedPuzzles = []; state.completedUpkeep = [0];
  state.mineFloors = {}; state.currentMine = 0; saveState(); return true;
}

export function getStats(inDiamondRift = false) {
  const now = Date.now(), miner = activeMiner(), col = getColonySummary(), myth = getMythicSummary(), bra = getBraBonus(), eq = getEquipLevels();
  const spdMult = now < state.boosts.speedUntil ? 1.8 : 1;
  const visBonus = (now < state.boosts.visUntil ? 3.2 : 0) + (state.perks.drone ? 1.2 : 0) + miner.vis + (hasResearch('q_lamp') ? 2.4 : 0) + myth.lightBonus + bra.lightBonus;
  const droneSpd = state.perks.drone ? 1.12 : 1;
  const resSpd = (hasResearch('carbide') ? 1.2 : 1) * (hasResearch('overdrive') ? 1.32 : 1);
  const resDps = (hasResearch('plasma') ? 1.28 : 1) * (hasResearch('overdrive') ? 1.32 : 1);
  const resMove = (hasResearch('exoboots') ? 1.24 : 1) * myth.moveSpdMult * bra.moveSpd;

  const baseMineMs = inDiamondRift ? DIAMOND_RIFT_MINE.mineMs : MINES[state.currentMine].mineMs;
  // Base move speed raised +25% (1.25 -> 1.56), upgrade scaling intensity cut by 20%!
  const pickPower = (1 + eq.pick * 0.32) * spdMult * droneSpd * miner.spd * (1 + col.spd) * resSpd * myth.mineSpdMult * bra.mineSpd;
  const moveSpeed = Math.min(7.0, 1.56 * (1 + eq.boots * 0.144) * Math.sqrt(miner.spd) * resMove * (spdMult > 1 ? 1.36 : 1));

  return {
    mineTimeMs: Math.max(55, Math.round(baseMineMs / pickPower)),
    bossDps: 28 * pickPower * resDps * myth.dpsMult * bra.dpsMult,
    moveSpeed,
    visRadius: 3.0 + eq.helmet * 0.96 + visBonus,
    maxHp: 50 + (eq.pick + eq.boots + eq.helmet) * 12 + miner.hp + col.hp + myth.hpBonus + bra.hpBonus,
    regenPerSec: col.regenPerSec,
    armorPct: col.armorPct,
    stunReduce: col.stunReduce,
    extraKeys: myth.extraKeys + bra.extraKeys,
    motherlodeMult: myth.motherlodeMult,
    freeSonar: bra.freeSonar
  };
}

export function rollGemDrop(tileType) {
  const mine = MINES[state.currentMine], miner = activeMiner(), col = getColonySummary(), myth = getMythicSummary(), bra = getBraBonus();
  const keys = Object.keys(GEMS), total = mine.weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total, idx = 0;
  for (let i = 0; i < keys.length; i++) { r -= mine.weights[i]; if (r <= 0) { idx = i; break; } }
  if (tileType === 3 && idx < keys.length - 1) idx++;
  if (col.gemUpgradeChance > 0 && Math.random() < col.gemUpgradeChance && idx < keys.length - 1) idx++;
  const chosen = keys[idx], [minY, maxY] = mine.yield;
  const resMult = (hasResearch('magnet') ? 1.16 : 1) * (hasResearch('overdrive') ? 1.32 : 1);
  const mult = (tileType === 3 ? 8 : tileType === 2 ? 2 : 1) * prestigeMult() * miner.gems * (1 + col.gem) * resMult * myth.gemMult * bra.gemMult;
  const qty = Math.floor((minY + Math.random() * (maxY - minY)) * mult);
  state.gems[chosen] += qty; state.stats.rocksMined++;

  let diaFound = 0;
  if (tileType === 3) {
    state.stats.motherlodes++;
    const chance = (0.06 + col.diamondBonus) * (hasResearch('crystal') ? 2 : 1);
    if (Math.random() < chance) { diaFound = 1; state.diamonds += 1; }
  }
  saveState(); return { quality: chosen, qty, jackpot: tileType === 3, diaFound };
}

export function clearCurrentMine() {
  const idx = state.currentMine;
  if (!state.clearedMines.includes(idx)) state.clearedMines.push(idx);
  const newlyRescued = !state.rescuedFriends.includes(idx);
  if (newlyRescued) state.rescuedFriends.push(idx);

  state.stats.bossesBeaten++;
  state.stats.floorsCleared = (state.stats.floorsCleared || 0) + 1;
  state.mineFloors[idx] = 1;
  const next = idx + 1;
  let unlockedName = null, unlockedIdx = null;
  if (next < MINES.length && state.solvedPuzzles.includes(idx) && !state.unlockedMines.includes(next)) {
    state.unlockedMines.push(next); unlockedName = MINES[next].name; unlockedIdx = next;
  }
  const myth = getMythicSummary(), bankBonus = 1 + (state.colony.bank || 0) * 0.08;
  const bonusGold = Math.round((35 + idx * 40) * prestigeMult() * bankBonus * myth.bossGoldMult);
  const diaBonus = (1 + Math.floor(idx / 4)) * (hasResearch('crystal') ? 2 : 1);
  addGold(bonusGold); state.diamonds += diaBonus; saveState();
  return { bonusGold, diaBonus, unlockedName, unlockedIdx, newlyRescued, rescuedMineIdx: idx, needsPuzzle: next < MINES.length && !state.solvedPuzzles.includes(idx) };
}

export function markPuzzleSolved(idx) {
  if (!state.solvedPuzzles.includes(idx)) { state.solvedPuzzles.push(idx); addGold(30 + idx * 10); state.diamonds += 1; }
  const next = idx + 1; let unlockedName = null, unlockedIdx = null;
  if (next < MINES.length && state.clearedMines.includes(idx) && !state.unlockedMines.includes(next)) {
    state.unlockedMines.push(next); unlockedName = MINES[next].name; unlockedIdx = next;
  }
  saveState(); return { unlockedName, unlockedIdx };
}

export function sellGem(q) {
  const rate = GEMS[q].rate, units = Math.floor(state.gems[q] / rate);
  if (units <= 0) return 0;
  state.gems[q] -= units * rate;
  const col = getColonySummary(), myth = getMythicSummary(), bra = getBraBonus(), od = hasResearch('overdrive') ? 1.32 : 1;
  const earned = Math.round(units * (state.perks.vip ? 2 : 1) * prestigeMult() * (1 + col.sell) * od * myth.sellMult * bra.sellMult);
  addGold(earned); saveState(); return earned;
}
export function sellAllGems() { return Object.keys(GEMS).reduce((s, q) => s + sellGem(q), 0); }

export function buyOrSelectMine(idx, useDiamonds = false) {
  if (state.unlockedMines.includes(idx)) {
    if (needsUpkeep(idx)) return 'needs_upkeep';
    state.currentMine = idx; saveState(); return 'selected';
  }
  if (idx !== nextUnlockIndex()) return 'locked_order';
  if (useDiamonds) {
    const dc = diamondCost(MINES[idx].cost);
    if (state.diamonds < dc) return 'need_diamonds';
    state.diamonds -= dc;
  } else {
    if (state.gold < MINES[idx].cost) return 'need_gold';
    state.gold -= MINES[idx].cost;
  }
  state.unlockedMines.push(idx); saveState(); return 'bought_needs_upkeep';
}

export async function buyShopItem(item) {
  if (item.once && state.perks[item.type]) return false;
  if ('getDigitalGoodsService' in window) {
    try {
      const svc = await window.getDigitalGoodsService('https://play.google.com/billing');
      const req = new PaymentRequest([{ supportedMethods: 'https://play.google.com/billing', data: { sku: item.id } }], { total: { label: item.name, amount: { currency: 'USD', value: item.price.slice(1) } } });
      const res = await req.show(); await res.complete('success');
      if (!item.once && res.details?.purchaseToken) await svc.consume(res.details.purchaseToken);
    } catch { return false; }
  }
  if (item.type === 'diamonds') state.diamonds += item.amount;
  if (item.type === 'gold') addGold(item.amount);
  if (item.type === 'speed') state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + item.mins * 60000;
  if (item.type === 'starter') { state.perks.starter = true; addGold(500); state.diamonds += 25; state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + 300000; }
  if (item.type === 'vip') state.perks.vip = true;
  if (item.type === 'drone') state.perks.drone = true;
  saveState(); return true;
}

export function activeBoostText(extra) {
  const now = Date.now(), parts = [];
  if (state.prestige > 0) parts.push(`★P${state.prestige}`);
  if (extra) parts.push(extra);
  if (now < state.boosts.speedUntil) parts.push(`2×Spd ${Math.ceil((state.boosts.speedUntil - now) / 1000)}s`);
  if (now < state.boosts.visUntil) parts.push(`Light ${Math.ceil((state.boosts.visUntil - now) / 1000)}s`);
  return parts.join(' · ');
}

export function stealFromPlayer(mineIdx, preferGold) {
  if (preferGold && state.gold > 0) { const amt = Math.min(state.gold, 2 + mineIdx * 2); state.gold -= amt; saveState(); return `${amt}g`; }
  let best = null, bestAmt = 0;
  Object.keys(GEMS).forEach((q) => { if (state.gems[q] > bestAmt) { best = q; bestAmt = state.gems[q]; } });
  if (!best) return null;
  const amt = Math.min(bestAmt, 25 + mineIdx * 35); state.gems[best] -= amt; saveState(); return `${amt} ${GEMS[best].name}`;
}

export function applyKnockoutPenalty() {
  if (state.perks.vip) return false;
  Object.keys(GEMS).forEach((q) => { state.gems[q] = Math.floor(state.gems[q] * 0.85); });
  saveState(); return true;
}
