const SAVE_KEY = 'gem_miner_save_v1';

export const GEMS = {
  crude:    { name: 'Crude',    rate: 1000, color: '#9ca3af' },
  flawed:   { name: 'Flawed',   rate: 500,  color: '#60a5fa' },
  normal:   { name: 'Normal',   rate: 250,  color: '#34d399' },
  pristine: { name: 'Pristine', rate: 125,  color: '#c084fc' },
  perfect:  { name: 'Perfect',  rate: 50,   color: '#fbbf24' }
};

export const MINES = [
  { name: 'Coal Mine',    cost: 0,   mineMs: 450,  rock: '#2b2f38', vein: '#525866', yield: [40,  80],  weights: [75, 20, 4,  1,  0] },
  { name: 'Copper Mine',  cost: 175, mineMs: 700,  rock: '#3d2c24', vein: '#d97742', yield: [80,  150], weights: [45, 35, 15, 4,  1] },
  { name: 'Iron Mine',    cost: 175, mineMs: 1000, rock: '#353942', vein: '#94a3b8', yield: [130, 230], weights: [25, 35, 28, 10, 2] },
  { name: 'Emerald Mine', cost: 175, mineMs: 1350, rock: '#1e352b', vein: '#10b981', yield: [200, 340], weights: [10, 25, 38, 22, 5] },
  { name: 'Ruby Mine',    cost: 175, mineMs: 1750, rock: '#3b1f27', vein: '#f43f5e', yield: [280, 460], weights: [5,  15, 30, 35, 15] },
  { name: 'Diamond Mine', cost: 175, mineMs: 2200, rock: '#1c2f42', vein: '#38bdf8', yield: [380, 620], weights: [0,  5,  20, 40, 35] }
];

export const SHOP_ITEMS = [
  { id: 'gold_250',  name: '250 Gold Pack',        desc: 'Instant +250 Gold',                 price: '$0.99', type: 'gold',  amount: 250 },
  { id: 'gold_1000', name: '1,000 Gold Pack',      desc: 'Instant +1,000 Gold',               price: '$2.99', type: 'gold',  amount: 1000 },
  { id: 'boost_spd', name: '2× Speed Boost (3m)',  desc: 'Double mine & move speed for 3 min', price: '$0.99', type: 'speed', mins: 3 },
  { id: 'boost_vis', name: 'Super Light (3m)',     desc: '+4 tile helmet visibility for 3 min', price: '$0.99', type: 'vis',   mins: 3 }
];

const DEFAULT_STATE = {
  gold: 0,
  gems: { crude: 0, flawed: 0, normal: 0, pristine: 0, perfect: 0 },
  upgrades: { pick: 0, boots: 0, helmet: 0 },
  unlockedMines: [0],
  currentMine: 0,
  boosts: { speedUntil: 0, visUntil: 0 }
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
      boosts: { ...DEFAULT_STATE.boosts, ...(raw.boosts || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export const state = loadState();

export function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function upgradeCost(key) {
  return 10 * Math.pow(2, state.upgrades[key]);
}

export function getStats() {
  const now = Date.now();
  const spdMult = now < state.boosts.speedUntil ? 2 : 1;
  const visBonus = now < state.boosts.visUntil ? 4 : 0;
  return {
    mineTimeMs: Math.max(100, Math.round(MINES[state.currentMine].mineMs / ((1 + state.upgrades.pick * 0.35) * spdMult))),
    moveDelayMs: Math.max(70, Math.round(240 / ((1 + state.upgrades.boots * 0.2) * spdMult))),
    visRadius: 2.8 + state.upgrades.helmet * 1.1 + visBonus
  };
}

export function rollGemDrop(tileType) {
  const mine = MINES[state.currentMine];
  const keys = Object.keys(GEMS);
  const total = mine.weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let idx = 0;
  for (let i = 0; i < keys.length; i++) {
    r -= mine.weights[i];
    if (r <= 0) { idx = i; break; }
  }
  // Motherlode stone (type 3) bumps gem quality up 1 tier + gives 8x gems
  if (tileType === 3 && idx < keys.length - 1) idx++;
  const chosen = keys[idx];
  const [minY, maxY] = mine.yield;
  const mult = tileType === 3 ? 8 : tileType === 2 ? 2 : 1;
  const qty = Math.floor((minY + Math.random() * (maxY - minY)) * mult);
  state.gems[chosen] += qty;
  saveState();
  return { quality: chosen, qty, jackpot: tileType === 3 };
}

export function sellGem(q) {
  const rate = GEMS[q].rate;
  const earned = Math.floor(state.gems[q] / rate);
  if (earned <= 0) return 0;
  state.gems[q] -= earned * rate;
  state.gold += earned;
  saveState();
  return earned;
}

export function sellAllGems() {
  return Object.keys(GEMS).reduce((sum, q) => sum + sellGem(q), 0);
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
  if (state.gold < MINES[idx].cost) return 'need_gold';
  state.gold -= MINES[idx].cost;
  state.unlockedMines.push(idx);
  state.currentMine = idx;
  saveState();
  return 'bought';
}

export async function buyShopItem(item) {
  // Uses Google Play Billing when packaged via PWABuilder; test mode in browser
  if ('getDigitalGoodsService' in window) {
    try {
      const svc = await window.getDigitalGoodsService('https://play.google.com/billing');
      const req = new PaymentRequest(
        [{ supportedMethods: 'https://play.google.com/billing', data: { sku: item.id } }],
        { total: { label: item.name, amount: { currency: 'USD', value: item.price.slice(1) } } }
      );
      const res = await req.show();
      await res.complete('success');
      if (res.details?.purchaseToken) await svc.consume(res.details.purchaseToken);
    } catch {
      return false;
    }
  }
  if (item.type === 'gold') state.gold += item.amount;
  if (item.type === 'speed') state.boosts.speedUntil = Math.max(Date.now(), state.boosts.speedUntil) + item.mins * 60000;
  if (item.type === 'vis') state.boosts.visUntil = Math.max(Date.now(), state.boosts.visUntil) + item.mins * 60000;
  saveState();
  return true;
}

export function activeBoostText() {
  const now = Date.now(), parts = [];
  if (now < state.boosts.speedUntil) parts.push(`2× Speed: ${Math.ceil((state.boosts.speedUntil - now) / 1000)}s`);
  if (now < state.boosts.visUntil) parts.push(`Super Light: ${Math.ceil((state.boosts.visUntil - now) / 1000)}s`);
  return parts.length ? parts.join('  ·  ') : 'Move with D-pad into rocks to mine';
}
