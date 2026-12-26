const SAVE_KEY = 'gem_miner_save_v1';

export const GEMS = {
  crude:    { name: 'Crude',    rate: 1000, color: '#9ca3af' },
  flawed:   { name: 'Flawed',   rate: 500,  color: '#60a5fa' },
  normal:   { name: 'Normal',   rate: 250,  color: '#34d399' },
  pristine: { name: 'Pristine', rate: 125,  color: '#c084fc' },
  perfect:  { name: 'Perfect',  rate: 50,   color: '#fbbf24' }
};

export const MINES = [
  { name: 'Coal Mine',    cost: 0,   mineMs: 450,  bossHp: 120, rock: '#2b2f38', vein: '#64748b', yield: [40,  80],  weights: [75, 20, 4,  1,  0] },
  { name: 'Copper Mine',  cost: 500, mineMs: 700,  bossHp: 200, rock: '#3d2c24', vein: '#d97742', yield: [80,  150], weights: [45, 35, 15, 4,  1] },
  { name: 'Iron Mine',    cost: 500, mineMs: 1000, bossHp: 300, rock: '#353942', vein: '#94a3b8', yield: [130, 230], weights: [25, 35, 28, 10, 2] },
  { name: 'Emerald Mine', cost: 500, mineMs: 1350, bossHp: 420, rock: '#1e352b', vein: '#10b981', yield: [200, 340], weights: [10, 25, 38, 22, 5] },
  { name: 'Ruby Mine',    cost: 500, mineMs: 1750, bossHp: 560, rock: '#3b1f27', vein: '#f43f5e', yield: [280, 460], weights: [5,  15, 30, 35, 15] },
  { name: 'Diamond Mine', cost: 500, mineMs: 2150, bossHp: 720, rock: '#1c2f42', vein: '#38bdf8', yield: [380, 620], weights: [0,  5,  20, 40, 35] },
  { name: 'Uranium Mine', cost: 500, mineMs: 2550, bossHp: 950, rock: '#1f2b1b', vein: '#84cc16', yield: [520, 820], weights: [0,  0,  10, 35, 55] }
];

export const MINERS = [
  { name: 'Rookie Prospector',   cost: 0,     spd: 1.0,  gems: 1.0,  hp: 0,   vis: 0,   suit: '#1d4ed8', sleeve: '#b91c1c', hat: '#eab308', aura: null },
  { name: 'Ironclad Excavator',  cost: 850,   spd: 1.25, gems: 1.25, hp: 25,  vis: 0.3, suit: '#475569', sleeve: '#334155', hat: '#f97316', aura: null },
  { name: 'Emerald Ranger',      cost: 1700,  spd: 1.55, gems: 1.5,  hp: 55,  vis: 0.7, suit: '#047857', sleeve: '#065f46', hat: '#10b981', aura: 'rgba(16,185,129,0.22)' },
  { name: 'Crimson Exo-Miner',   cost: 3400,  spd: 1.9,  gems: 1.85, hp: 95,  vis: 1.1, suit: '#9f1239', sleeve: '#18181b', hat: '#f43f5e', aura: 'rgba(244,63,94,0.25)' },
  { name: 'Diamond Cyborg',      cost: 6800,  spd: 2.35, gems: 2.3,  hp: 150, vis: 1.6, suit: '#0284c7', sleeve: '#0f172a', hat: '#38bdf8', aura: 'rgba(56,189,248,0.28)' },
  { name: 'Uranium Titan',       cost: 13600, spd: 3.0,  gems: 3.0,  hp: 230, vis: 2.2, suit: '#1a2e05', sleeve: '#111827', hat: '#84cc16', aura: 'rgba(132,204,22,0.34)' }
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
  currentMine: 0,
  unlockedMiners: [0],
  currentMiner: 0,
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
  state.currentMine = 0;
  saveState();
  return true;
}

export function getStats() {
  const now = Date.now();
  const miner = activeMiner();
  const spdMult = now < state.boosts.speedUntil ? 2 : 1;
  const visBonus = (now < state.boosts.visUntil ? 4 : 0) + (state.perks.drone ? 1.5 : 0) + miner.vis;
  const droneSpd = state.perks.drone ? 1.15 : 1;
  const pickPower = (1 + state.upgrades.pick * 0.35) * spdMult * droneSpd * miner.spd;
  return {
    mineTimeMs: Math.max(75, Math.round(MINES[state.currentMine].mineMs / pickPower)),
    bossDps: 28 * pickPower,
    moveDelayMs: Math.max(55, Math.round(240 / ((1 + state.upgrades.boots * 0.2) * spdMult * Math.sqrt(miner.spd)))),
    visRadius: 2.8 + state.upgrades.helmet * 1.1 + visBonus,
    maxHp: 50 + (state.upgrades.pick + state.upgrades.boots + state.upgrades.helmet) * 10 + miner.hp
  };
}

export function rollGemDrop(tileType) {
  const mine = MINES[state.currentMine];
  const miner = activeMiner();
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
  const mult = (tileType === 3 ? 8 : tileType === 2 ? 2 : 1) * prestigeMult() * miner.gems;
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
  const next = idx + 1;
  let unlockedName = null;
  if (next < MINES.length && state.solvedPuzzles.includes(idx) && !state.unlockedMines.includes(next)) {
    state.unlockedMines.push(next);
    unlockedName = MINES[next].name;
  }
  const bonusGold = Math.round((25 + idx * 25) * prestigeMult());
  state.gold += bonusGold;
  saveState();
  return { bonusGold, unlockedName, needsPuzzle: next < MINES.length && !state.solvedPuzzles.includes(idx) };
}

export function markPuzzleSolved(idx) {
  if (!state.solvedPuzzles.includes(idx)) {
    state.solvedPuzzles.push(idx);
    state.gold += 30;
  }
  const next = idx + 1;
  let unlockedName = null;
  if (next < MINES.length && state.clearedMines.includes(idx) && !state.unlockedMines.includes(next)) {
    state.unlockedMines.push(next);
    unlockedName = MINES[next].name;
  }
  saveState();
  return { unlockedName };
}

export function sellGem(q) {
  const rate = GEMS[q].rate;
  const units = Math.floor(state.gems[q] / rate);
  if (units <= 0) return 0;
  state.gems[q] -= units * rate;
  const earned = Math.round(units * (state.perks.vip ? 2 : 1) * prestigeMult());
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
    state.currentMine = idx;
    saveState();
    return 'selected';
  }
  if (idx !== nextUnlockIndex()) return 'locked_order';
  if (state.gold < MINES[idx].cost) return 'need_gold';
  state.gold -= MINES[idx].cost;
  state.unlockedMines.push(idx);
  state.currentMine = idx;
  saveState();
  return 'bought';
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
