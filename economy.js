const SAVE_KEY = 'gem_miner_save_v1';

export const GEMS = {
  crude:    { name: 'Crude',    rate: 1000, color: '#cbd5e1' },
  flawed:   { name: 'Flawed',   rate: 500,  color: '#38bdf8' },
  normal:   { name: 'Normal',   rate: 250,  color: '#00ff9d' },
  pristine: { name: 'Pristine', rate: 125,  color: '#e879f9' },
  perfect:  { name: 'Perfect',  rate: 50,   color: '#fde047' }
};

// 12 Ascending Mine Tiers — deeper mines require more floors to reach the Boss!
export const MINES = [
  { name: 'Coal Mine',     floors: 2,  cost: 0,     mineMs: 450,  bossHp: 120,  rock: '#4b5563', vein: '#cbd5e1', yield: [40,   80],   weights: [75, 20, 4,  1,  0] },
  { name: 'Copper Mine',   floors: 3,  cost: 500,   mineMs: 700,  bossHp: 200,  rock: '#6b4632', vein: '#ff7b29', yield: [80,   150],  weights: [45, 35, 15, 4,  1] },
  { name: 'Iron Mine',     floors: 4,  cost: 500,   mineMs: 1000, bossHp: 300,  rock: '#525b6e', vein: '#e2e8f0', yield: [130,  230],  weights: [25, 35, 28, 10, 2] },
  { name: 'Emerald Mine',  floors: 5,  cost: 500,   mineMs: 1350, bossHp: 420,  rock: '#245946', vein: '#00ff9d', yield: [200,  340],  weights: [10, 25, 38, 22, 5] },
  { name: 'Ruby Mine',     floors: 6,  cost: 500,   mineMs: 1750, bossHp: 560,  rock: '#63293a', vein: '#ff2e63', yield: [280,  460],  weights: [5,  15, 30, 35, 15] },
  { name: 'Diamond Mine',  floors: 7,  cost: 500,   mineMs: 2150, bossHp: 720,  rock: '#254c70', vein: '#00e5ff', yield: [380,  620],  weights: [0,  5,  20, 40, 35] },
  { name: 'Uranium Mine',  floors: 8,  cost: 500,   mineMs: 2550, bossHp: 950,  rock: '#2f4d22', vein: '#a3ff00', yield: [520,  820],  weights: [0,  0,  10, 35, 55] },
  { name: 'Titanium Mine', floors: 9,  cost: 1200,  mineMs: 3000, bossHp: 1250, rock: '#475569', vein: '#f8fafc', yield: [700,  1100], weights: [0,  0,  5,  30, 65] },
  { name: 'Platinum Mine', floors: 10, cost: 2000,  mineMs: 3500, bossHp: 1650, rock: '#52525b', vein: '#fef08a', yield: [950,  1450], weights: [0,  0,  2,  23, 75] },
  { name: 'Obsidian Mine', floors: 11, cost: 3500,  mineMs: 4100, bossHp: 2200, rock: '#3b1f5e', vein: '#d946ef', yield: [1300, 1950], weights: [0,  0,  0,  18, 82] },
  { name: 'Mythril Mine',  floors: 12, cost: 6000,  mineMs: 4750, bossHp: 2900, rock: '#164e63', vein: '#00ffd5', yield: [1800, 2700], weights: [0,  0,  0,  10, 90] },
  { name: 'Quantum Core',  floors: 15, cost: 10000, mineMs: 5500, bossHp: 3800, rock: '#4a156e', vein: '#ff2cf5', yield: [2500, 3800], weights: [0,  0,  0,  4,  96] }
];

// 6 Ascending Miner Tiers (starts at 850 Gold)
export const MINERS = [
  { name: 'Rookie Prospector',   cost: 0,     spd: 1.0,  gems: 1.0,  hp: 0,   vis: 0,   suit: '#2563eb', sleeve: '#dc2626', hat: '#facc15', aura: null },
  { name: 'Ironclad Excavator',  cost: 850,   spd: 1.25, gems: 1.25, hp: 25,  vis: 0.3, suit: '#64748b', sleeve: '#334155', hat: '#ff7b00', aura: null },
  { name: 'Emerald Ranger',      cost: 1700,  spd: 1.55, gems: 1.5,  hp: 55,  vis: 0.7, suit: '#059669', sleeve: '#047857', hat: '#00ff9d', aura: 'rgba(0,255,157,0.32)' },
  { name: 'Crimson Exo-Miner',   cost: 3400,  spd: 1.9,  gems: 1.85, hp: 95,  vis: 1.1, suit: '#e11d48', sleeve: '#18181b', hat: '#ff2e63', aura: 'rgba(255,46,99,0.35)' },
  { name: 'Diamond Cyborg',      cost: 6800,  spd: 2.35, gems: 2.3,  hp: 150, vis: 1.6, suit: '#0284c7', sleeve: '#0f172a', hat: '#00e5ff', aura: 'rgba(0,229,255,0.38)' },
  { name: 'Uranium Titan',       cost: 13600, spd: 3.0,  gems: 3.0,  hp: 230, vis: 2.2, suit: '#3f6212', sleeve: '#111827', hat: '#a3ff00', aura: 'rgba(163,255,0,0.42)' }
];

// 20 3D Anime Colony Island Buildings & Amenities (doubled prices starting at 2,000 Gold; upgrades double per level)
export const COLONY_BUILDINGS = [
  { id: 'camp',       name: 'Campfire & Tents',   cat: 'Housing',   cost: 2000,   pos: [-3.8, -1.8], gpm: 3,   pop: 5,  spd: 0,    sell: 0,    hp: 5,  gem: 0,    desc: 'Warm starter camp for your first colonists' },
  { id: 'lumber',     name: 'Lumber Mill',        cat: 'Industry',  cost: 2400,   pos: [-5.4,  1.2], gpm: 4,   pop: 4,  spd: 0.05, sell: 0,    hp: 0,  gem: 0,    desc: '+5% Mine Speed per level & timber income' },
  { id: 'water',      name: 'Water Tower & Well', cat: 'Amenity',   cost: 3000,   pos: [-1.8, -4.4], gpm: 3,   pop: 10, spd: 0,    sell: 0,    hp: 15, gem: 0,    desc: 'Fresh water · +15 Max HP & +10 Pop per level' },
  { id: 'cottages',   name: 'Miner Cottages',     cat: 'Housing',   cost: 3600,   pos: [-4.6, -4.2], gpm: 6,   pop: 16, spd: 0,    sell: 0,    hp: 0,  gem: 0,    desc: 'Cozy village homes · +16 Pop & +6g/min' },
  { id: 'store',      name: 'General Store',      cat: 'Commerce',  cost: 4400,   pos: [-2.2,  3.2], gpm: 8,   pop: 6,  spd: 0,    sell: 0.05, hp: 0,  gem: 0,    desc: '+5% Gem Sell Gold per level & +8g/min' },
  { id: 'forge',      name: 'Blacksmith Forge',   cat: 'Industry',  cost: 5200,   pos: [ 2.6, -2.2], gpm: 7,   pop: 6,  spd: 0.08, sell: 0,    hp: 10, gem: 0,    desc: '+8% Mining & Combat Power per level' },
  { id: 'farm',       name: 'Hydroponic Farm',    cat: 'Amenity',   cost: 6000,   pos: [-6.4, -1.6], gpm: 9,   pop: 22, spd: 0,    sell: 0,    hp: 20, gem: 0,    desc: 'Glass greenhouse · +20 Max HP & +22 Pop' },
  { id: 'wind',       name: 'Wind Turbine Array', cat: 'Power',     cost: 7000,   pos: [ 5.8, -4.5], gpm: 11,  pop: 4,  spd: 0.08, sell: 0,    hp: 0,  gem: 0,    desc: 'Spinning clean energy · +8% Mine Speed' },
  { id: 'lighthouse', name: 'Harbor Lighthouse',  cat: 'Amenity',   cost: 8400,   pos: [ 7.6,  5.2], gpm: 14,  pop: 10, spd: 0,    sell: 0.08, hp: 0,  gem: 0,    desc: 'Rotating beacon & pier · +8% Sell Gold' },
  { id: 'clinic',     name: 'Colony Clinic',      cat: 'Amenity',   cost: 10000,  pos: [ 1.2,  4.4], gpm: 10,  pop: 18, spd: 0,    sell: 0,    hp: 35, gem: 0,    desc: 'Medical center · +35 Max HP per level' },
  { id: 'saloon',     name: 'Tavern & Izakaya',   cat: 'Leisure',   cost: 12000,  pos: [-0.8,  5.8], gpm: 18,  pop: 24, spd: 0,    sell: 0.04, hp: 0,  gem: 0,    desc: 'Lively lantern tavern · +18g/min & +24 Pop' },
  { id: 'refinery',   name: 'Gem Refinery',       cat: 'Industry',  cost: 15000,  pos: [ 5.2, -1.4], gpm: 20,  pop: 10, spd: 0,    sell: 0.12, hp: 0,  gem: 0.08, desc: '+12% Gem Sell & +8% Gem Drops per level' },
  { id: 'fort',       name: 'Samurai Watchtower', cat: 'Defense',   cost: 18000,  pos: [-5.6,  4.6], gpm: 16,  pop: 14, spd: 0.10, sell: 0,    hp: 35, gem: 0,    desc: '+10% Combat/Mine Speed & +35 Max HP' },
  { id: 'solar',      name: 'Solar Power Plant',  cat: 'Power',     cost: 22000,  pos: [ 3.2, -5.8], gpm: 26,  pop: 8,  spd: 0.12, sell: 0,    hp: 0,  gem: 0,    desc: 'High-output grid · +12% Mine Speed & +26g/min' },
  { id: 'bank',       name: 'Grand Bank & Vault', cat: 'Commerce',  cost: 28000,  pos: [ 3.8,  2.2], gpm: 38,  pop: 14, spd: 0,    sell: 0.15, hp: 0,  gem: 0,    desc: 'Gold bullion vault · +15% Sell & +38g/min' },
  { id: 'resort',     name: 'Onsen Beach Resort', cat: 'Leisure',   cost: 36000,  pos: [-3.4,  6.4], gpm: 48,  pop: 45, spd: 0,    sell: 0.06, hp: 25, gem: 0,    desc: 'Luxury hot-spring resort · +48g/min & +45 Pop' },
  { id: 'academy',    name: 'Research Academy',   cat: 'Science',   cost: 48000,  pos: [ 0.2, -6.2], gpm: 55,  pop: 30, spd: 0.14, sell: 0,    hp: 0,  gem: 0.14, desc: 'Observatory dome · +14% Speed & +14% Gems' },
  { id: 'palace',     name: 'Grand Casino Palace',cat: 'Leisure',   cost: 64000,  pos: [ 6.2,  1.6], gpm: 78,  pop: 50, spd: 0,    sell: 0.18, hp: 0,  gem: 0,    desc: 'Vegas flagship · +78g/min & +18% Sell Gold' },
  { id: 'spaceport',  name: 'Colony Spaceport',   cat: 'Science',   cost: 90000,  pos: [-7.2, -4.4], gpm: 115, pop: 40, spd: 0.15, sell: 0,    hp: 0,  gem: 0.20, desc: 'Orbital rocket pad · +115g/min & +20% Gems' },
  { id: 'citadel',    name: 'Pagoda Citadel',     cat: 'Landmark',  cost: 130000, pos: [ 0.0, -0.4], gpm: 180, pop: 80, spd: 0.20, sell: 0.25, hp: 60, gem: 0.25, desc: 'Golden multi-tier castle · Massive boost to all stats!' }
];

export const SHOP_ITEMS = [
  { id: 'starter_pack', name: '⭐ Starter Pack',     desc: '500 Gold + 5m Speed + Golden Pro Skin',        price: '$1.99', type: 'starter', once: true },
  { id: 'vip_pass',     name: '👑 VIP Pass',         desc: 'Permanent 2× Sell Gold + No Knockout Loss',    price: '$3.99', type: 'vip',     once: true },
  { id: 'light_drone',  name: '🤖 Companion Drone',  desc: 'Follows you, +1.5 light & +15% mine speed',    price: '$2.99', type: 'drone',   once: true },
  { id: 'gold_250',     name: '250 Gold Pack',       desc: 'Instant +250 Gold',                            price: '$0.99', type: 'gold',    amount: 250 },
  { id: 'gold_1000',    name: '1,000 Gold Pack',     desc: 'Instant +1,000 Gold',                          price: '$2.99', type: 'gold',    amount: 1000 },
  { id: 'boost_spd',    name: '2× Speed Boost (3m)', desc: 'Double mine & move speed for 3 min',           price: '$0.99', type: 'speed',   mins: 3 },
  { id: 'boost_vis',    name: 'Super Light (3m)',    desc: '+4 tile helmet visibility for 3 min',          price: '$0.99', type: 'vis',     mins: 3 }
];

export const BOUNTIES = [
  { id: 'b_rocks', stat: 'rocksMined',   target: 50, reward: 35,  title: 'Tunnel Rat',        desc: 'Mine 50 rocks' },
  { id: 'b_moth',  stat: 'motherlodes',  target: 5,  reward: 75,  title: 'Motherlode Hunter', desc: 'Crack 5 Motherlode stones' },
  { id: 'b_slay',  stat: 'enemiesSlain', target: 10, reward: 90,  title: 'Cavern Brawler',    desc: 'Defeat 10 mine enemies' },
  { id: 'b_boss',  stat: 'bossesBeaten', target: 3,  reward: 180, title: 'Core Crusher',      desc: 'Defeat 3 Boss Rocks' }
];

const DEFAULT_STATE = {
  gold: 0,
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
  lastColonyCollect: Date.now(),
  boosts: { speedUntil: 0, visUntil: 0 },
  prestige: 0,
  perks: { starter: false, vip: false, drone: false },
  stats: { rocksMined: 0, motherlodes: 0, enemiesSlain: 0, bossesBeaten: 0 },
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
      gems: { ...DEFAULT_STATE.gems, ...(raw.gems || {}) },
      upgrades: { ...DEFAULT_STATE.upgrades, ...(raw.upgrades || {}) },
      boosts: { ...DEFAULT_STATE.boosts, ...(raw.boosts || {}) },
      perks: { ...DEFAULT_STATE.perks, ...(raw.perks || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(raw.stats || {}) },
      colony: raw.colony && typeof raw.colony === 'object' ? raw.colony : {},
      mineFloors: raw.mineFloors && typeof raw.mineFloors === 'object' ? raw.mineFloors : {},
      completedUpkeep: Array.isArray(raw.completedUpkeep) ? raw.completedUpkeep : [0],
      lastColonyCollect: typeof raw.lastColonyCollect === 'number' ? raw.lastColonyCollect : Date.now(),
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
export function upgradeCost(key) { return 10 * Math.pow(2, state.upgrades[key]); }
export function nextUnlockIndex() { return Math.max(...state.unlockedMines) + 1; }
export function prestigeMult() { return 1 + state.prestige * 0.25; }
export function activeMiner() { return MINERS[state.currentMiner] || MINERS[0]; }

export function currentFloor(mineIdx = state.currentMine) {
  return Math.max(1, Math.min(MINES[mineIdx].floors, state.mineFloors[mineIdx] || 1));
}

export function advanceFloor(mineIdx = state.currentMine) {
  const cur = currentFloor(mineIdx);
  const maxF = MINES[mineIdx].floors;
  if (cur >= maxF) return { reachedBoss: true, floor: cur, maxFloors: maxF, bonusGold: 0 };
  state.mineFloors[mineIdx] = cur + 1;
  const bonusGold = Math.round((15 + mineIdx * 12 + cur * 5) * prestigeMult());
  state.gold += bonusGold;
  saveState();
  return { reachedBoss: false, floor: cur + 1, maxFloors: maxF, bonusGold };
}

export function needsUpkeep(mineIdx) {
  return mineIdx > 0 && state.unlockedMines.includes(mineIdx) && !state.completedUpkeep.includes(mineIdx);
}

export function completeUpkeep(mineIdx) {
  if (!state.completedUpkeep.includes(mineIdx)) {
    state.completedUpkeep.push(mineIdx);
    const reward = Math.round((75 + mineIdx * 45) * prestigeMult());
    state.gold += reward;
    state.currentMine = mineIdx;
    saveState();
    return reward;
  }
  state.currentMine = mineIdx;
  saveState();
  return 0;
}

export function colonyBuildingCost(b) {
  const lvl = state.colony[b.id] || 0;
  return Math.round(b.cost * Math.pow(2, lvl));
}

export function getColonySummary() {
  let gpm = 0, pop = 0, spd = 0, sell = 0, hp = 0, gem = 0, built = 0, totalLvls = 0;
  for (const b of COLONY_BUILDINGS) {
    const lvl = state.colony[b.id] || 0;
    if (lvl > 0) {
      built++;
      totalLvls += lvl;
      gpm += b.gpm * lvl;
      pop += b.pop * lvl;
      spd += b.spd * lvl;
      sell += b.sell * lvl;
      hp += b.hp * lvl;
      gem += b.gem * lvl;
    }
  }
  return { gpm: Math.round(gpm * prestigeMult()), pop, spd, sell, hp, gem, built, totalLvls };
}

export function pendingColonyGold() {
  const { gpm } = getColonySummary();
  if (gpm <= 0) return 0;
  const elapsedMin = Math.min(1440, Math.max(0, (Date.now() - state.lastColonyCollect) / 60000));
  return Math.floor(elapsedMin * gpm);
}

export function collectColonyGold() {
  const amt = pendingColonyGold();
  state.lastColonyCollect = Date.now();
  if (amt > 0) state.gold += amt;
  saveState();
  return amt;
}

export function buyColonyBuilding(id) {
  const b = COLONY_BUILDINGS.find((x) => x.id === id);
  if (!b) return 'invalid';
  const lvl = state.colony[id] || 0;
  if (lvl >= 5) return 'maxed';
  const cost = colonyBuildingCost(b);
  if (state.gold < cost) return 'need_gold';
  const accrued = pendingColonyGold();
  state.lastColonyCollect = Date.now();
  state.gold = state.gold + accrued - cost;
  state.colony[id] = lvl + 1;
  saveState();
  return lvl === 0 ? 'built' : 'upgraded';
}

export function buyOrSelectMiner(idx) {
  if (state.unlockedMiners.includes(idx)) {
    state.currentMiner = idx;
    saveState();
    return 'selected';
  }
  const m = MINERS[idx];
  if (!m || state.gold < m.cost) return 'need_gold';
  state.gold -= m.cost;
  state.unlockedMiners.push(idx);
  state.currentMiner = idx;
  saveState();
  return 'bought';
}

export function canClaimDaily() {
  return state.lastDaily !== new Date().toISOString().slice(0, 10);
}

export function claimDaily() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastDaily === today) return null;
  state.lastDaily = today;
  state.dailyStreak = Math.min(7, state.dailyStreak + 1);
  const goldBonus = 25 * state.dailyStreak;
  state.gold += goldBonus;
  if (state.dailyStreak >= 3) {
    state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + 180000;
  }
  saveState();
  return { goldBonus, streak: state.dailyStreak, gotBoost: state.dailyStreak >= 3 };
}

export function claimBounty(id) {
  const b = BOUNTIES.find((x) => x.id === id);
  if (!b || state.claimedBounties.includes(id) || state.stats[b.stat] < b.target) return 0;
  state.claimedBounties.push(id);
  state.gold += b.reward;
  saveState();
  return b.reward;
}

export function canPrestige() {
  return state.clearedMines.includes(MINES.length - 1);
}

export function doPrestige() {
  if (!canPrestige()) return false;
  state.prestige += 1;
  state.gold = 0;
  state.gems = { crude: 0, flawed: 0, normal: 0, pristine: 0, perfect: 0 };
  state.upgrades = { pick: 0, boots: 0, helmet: 0 };
  state.unlockedMines = [0];
  state.clearedMines = [];
  state.solvedPuzzles = [];
  state.completedUpkeep = [0];
  state.mineFloors = {};
  state.currentMine = 0;
  saveState();
  return true;
}

export function getStats() {
  const now = Date.now();
  const miner = activeMiner();
  const col = getColonySummary();
  const spdMult = now < state.boosts.speedUntil ? 2 : 1;
  const visBonus = (now < state.boosts.visUntil ? 4 : 0) + (state.perks.drone ? 1.5 : 0) + miner.vis;
  const droneSpd = state.perks.drone ? 1.15 : 1;
  const pickPower = (1 + state.upgrades.pick * 0.35) * spdMult * droneSpd * miner.spd * (1 + col.spd);
  return {
    mineTimeMs: Math.max(65, Math.round(MINES[state.currentMine].mineMs / pickPower)),
    bossDps: 28 * pickPower,
    moveDelayMs: Math.max(85, Math.round(480 / ((1 + state.upgrades.boots * 0.25) * spdMult * Math.sqrt(miner.spd)))),
    visRadius: 2.8 + state.upgrades.helmet * 1.1 + visBonus,
    maxHp: 50 + (state.upgrades.pick + state.upgrades.boots + state.upgrades.helmet) * 10 + miner.hp + col.hp
  };
}

export function rollGemDrop(tileType) {
  const mine = MINES[state.currentMine];
  const miner = activeMiner();
  const col = getColonySummary();
  const keys = Object.keys(GEMS);
  const total = mine.weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total, idx = 0;
  for (let i = 0; i < keys.length; i++) {
    r -= mine.weights[i];
    if (r <= 0) { idx = i; break; }
  }
  if (tileType === 3 && idx < keys.length - 1) idx++;
  const chosen = keys[idx];
  const [minY, maxY] = mine.yield;
  const mult = (tileType === 3 ? 8 : tileType === 2 ? 2 : 1) * prestigeMult() * miner.gems * (1 + col.gem);
  const qty = Math.floor((minY + Math.random() * (maxY - minY)) * mult);
  state.gems[chosen] += qty;
  state.stats.rocksMined++;
  if (tileType === 3) state.stats.motherlodes++;
  saveState();
  return { quality: chosen, qty, jackpot: tileType === 3 };
}

export function clearCurrentMine() {
  const idx = state.currentMine;
  if (!state.clearedMines.includes(idx)) state.clearedMines.push(idx);
  state.stats.bossesBeaten++;
  state.mineFloors[idx] = 1;
  const next = idx + 1;
  let unlockedName = null, unlockedIdx = null;
  if (next < MINES.length && state.solvedPuzzles.includes(idx) && !state.unlockedMines.includes(next)) {
    state.unlockedMines.push(next);
    unlockedName = MINES[next].name;
    unlockedIdx = next;
  }
  const bonusGold = Math.round((35 + idx * 40) * prestigeMult());
  state.gold += bonusGold;
  saveState();
  return { bonusGold, unlockedName, unlockedIdx, needsPuzzle: next < MINES.length && !state.solvedPuzzles.includes(idx) };
}

export function markPuzzleSolved(idx) {
  if (!state.solvedPuzzles.includes(idx)) {
    state.solvedPuzzles.push(idx);
    state.gold += 30 + idx * 10;
  }
  const next = idx + 1;
  let unlockedName = null, unlockedIdx = null;
  if (next < MINES.length && state.clearedMines.includes(idx) && !state.unlockedMines.includes(next)) {
    state.unlockedMines.push(next);
    unlockedName = MINES[next].name;
    unlockedIdx = next;
  }
  saveState();
  return { unlockedName, unlockedIdx };
}

export function sellGem(q) {
  const rate = GEMS[q].rate;
  const units = Math.floor(state.gems[q] / rate);
  if (units <= 0) return 0;
  state.gems[q] -= units * rate;
  const col = getColonySummary();
  const earned = Math.round(units * (state.perks.vip ? 2 : 1) * prestigeMult() * (1 + col.sell));
  state.gold += earned;
  saveState();
  return earned;
}

export function sellAllGems() {
  return Object.keys(GEMS).reduce((s, q) => s + sellGem(q), 0);
}

export function buyUpgrade(key) {
  const cost = upgradeCost(key);
  if (state.gold < cost) return false;
  state.gold -= cost;
  state.upgrades[key]++;
  saveState();
  return true;
}

export function buyOrSelectMine(idx) {
  if (state.unlockedMines.includes(idx)) {
    if (needsUpkeep(idx)) return 'needs_upkeep';
    state.currentMine = idx;
    saveState();
    return 'selected';
  }
  if (idx !== nextUnlockIndex()) return 'locked_order';
  if (state.gold < MINES[idx].cost) return 'need_gold';
  state.gold -= MINES[idx].cost;
  state.unlockedMines.push(idx);
  saveState();
  return 'bought_needs_upkeep';
}

export async function buyShopItem(item) {
  if (item.once && state.perks[item.type]) return false;
  if ('getDigitalGoodsService' in window) {
    try {
      const svc = await window.getDigitalGoodsService('https://play.google.com/billing');
      const req = new PaymentRequest(
        [{ supportedMethods: 'https://play.google.com/billing', data: { sku: item.id } }],
        { total: { label: item.name, amount: { currency: 'USD', value: item.price.slice(1) } } }
      );
      const res = await req.show();
      await res.complete('success');
      if (!item.once && res.details?.purchaseToken) await svc.consume(res.details.purchaseToken);
    } catch { return false; }
  }
  if (item.type === 'gold') state.gold += item.amount;
  if (item.type === 'speed') state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + item.mins * 60000;
  if (item.type === 'vis') state.boosts.visUntil = Math.max(Date.now(), state.boosts.visUntil) + item.mins * 60000;
  if (item.type === 'starter') {
    state.perks.starter = true;
    state.gold += 500;
    state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + 300000;
  }
  if (item.type === 'vip') state.perks.vip = true;
  if (item.type === 'drone') state.perks.drone = true;
  saveState();
  return true;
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
  if (preferGold && state.gold > 0) {
    const amt = Math.min(state.gold, 2 + mineIdx * 2);
    state.gold -= amt;
    saveState();
    return `${amt}g`;
  }
  let best = null, bestAmt = 0;
  Object.keys(GEMS).forEach((q) => {
    if (state.gems[q] > bestAmt) { best = q; bestAmt = state.gems[q]; }
  });
  if (!best) return null;
  const amt = Math.min(bestAmt, 25 + mineIdx * 35);
  state.gems[best] -= amt;
  saveState();
  return `${amt} ${GEMS[best].name}`;
}

export function applyKnockoutPenalty() {
  if (state.perks.vip) return false;
  Object.keys(GEMS).forEach((q) => { state.gems[q] = Math.floor(state.gems[q] * 0.85); });
  saveState();
  return true;
}
