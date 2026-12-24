// Pure questions about a game state: costs, rates, limits, power. No mutation here.
import { ALLIANCES, BLOCKS, BUILDINGS, FIELD, GRID, hqNeeds, MAX_LEVEL, MAX_UNIT_LEVEL, PLOTS, RES, RESEARCH, UNITS, VIP_AT } from './config.js';
import { rng } from '../gfx/math.js';

export const vipLevel = (s) => VIP_AT.filter((v) => s.vip >= v).length - 1;
export const alliance = (s) => (s.ally ? (s.ally.id === 'own' ? { id: 'own', tag: s.ally.tag, name: s.ally.name, color: '#e4492f', motto: 'Founded by you.', perk: ['atk', 5], perkText: '+5% unit attack', power: 42000 } : ALLIANCES.find((a) => a.id === s.ally.id)) : null);

/** Total percentage bonus for a key, from research, VIP, alliance and captured relay towers. */
export function bonus(s, key) {
  let v = 0;
  for (const r of RESEARCH) if (r.gives.includes(key)) v += (s.research[r.id] || 0) * r.per;
  const vip = vipLevel(s), a = alliance(s), al = s.ally?.level || 0;
  if (key.startsWith('make')) { v += vip * 5 + al * 2; if (a?.perk[0] === 'make') v += a.perk[1]; }
  else if (a?.perk[0] === key) v += a.perk[1];
  if (key === 'build') v += vip >= 2 ? vip * 2 : 0;
  if (key === 'atk') v += Object.values(s.sites).filter((x) => x.held).length * 3;
  return v;
}
export const b1 = (s, type) => s.buildings.filter((b) => b.type === type && b.level > 0).reduce((m, b) => (b.level > (m?.level || 0) ? b : m), null);
export const lvl = (s, type) => b1(s, type)?.level || 0;
export const hq = (s) => lvl(s, 'hq');

const less = (p) => Math.max(0.25, 1 - p / 100);
const scale = (o, k) => Object.fromEntries(Object.entries(o).map(([a, v]) => [a, Math.round((v * k) / 5) * 5]));
/** Cost to reach level `to` (1 = place a new building). */
export const buildCost = (s, type, to) => scale(BUILDINGS[type].base, (to <= 1 ? 0.7 : Math.pow(1.52, to - 2)) * less(bonus(s, 'buildCost')));
export const buildTime = (s, type, to) => Math.max(3, Math.round(BUILDINGS[type].time * Math.pow(1.62, Math.max(0, to - 2)) * less(bonus(s, 'build'))));
export const crews = (s) => 2 + (vipLevel(s) >= 3 ? 1 : 0);
export const busyCrews = (s) => s.buildings.filter((b) => b.end).length;

/** Every reason an upgrade can't start, as {ok, text} rows for the panel. */
export function upgradeNeeds(s, b) {
  const to = b.level + 1; if (to > MAX_LEVEL) return [];
  if (b.type === 'hq') return Object.entries(hqNeeds(to)).filter(([, l]) => l > 0).map(([t, l]) => ({ type: t, text: `${BUILDINGS[t].name} level ${l}`, ok: lvl(s, t) >= l }));
  return [{ type: 'hq', text: `Headquarters level ${to}`, ok: hq(s) >= to }];
}
export const rateAt = (s, type, level) => (level < 1 ? 0 : BUILDINGS[type].rate * Math.pow(1.3, level - 1) * (1 + bonus(s, `make.${BUILDINGS[type].makes}`) / 100));
export const holdMinutes = 90;
export const pending = (s, b, now) => (b.level < 1 || !BUILDINGS[b.type].makes ? 0 : Math.min(rateAt(s, b.type, b.level) * holdMinutes, (b.bank || 0) + (rateAt(s, b.type, b.level) * Math.max(0, now - b.since)) / 60000));
export const capacity = (s) => Math.round((4200 * Math.pow(1.5, hq(s) - 1) * (1 + s.buildings.filter((b) => b.type === 'warehouse').reduce((a, b) => a + b.level * 0.22, 0))) / 100) * 100;
export const energyMax = (s) => 100 + vipLevel(s) * 5;
export const ENERGY_MS = 30000;

export const fieldCap = (s) => Math.min(FIELD.n * FIELD.n, 12 + hq(s) + lvl(s, 'training') * 2);
export const squadMax = (s) => Math.min(12, 5 + Math.floor(hq(s) / 3) + bonus(s, 'squad'));
export const marchMax = (s) => 1 + (hq(s) >= 3) + (hq(s) >= 6) + (hq(s) >= 10);
export const unitCap = (s) => Math.min(MAX_UNIT_LEVEL, hq(s) + 2);

export function unitStats(s, type, level) {
  const u = UNITS[type], k = Math.pow(1.46, level - 1), g = (key) => (s ? 1 + (bonus(s, key) + (key === 'atk' ? bonus(s, `atk.${u.cls}`) : 0)) / 100 : 1);
  return { atk: Math.round(u.atk * k * g('atk')), hp: Math.round(u.hp * k * g('hp')), def: Math.round(u.def * (1 + (level - 1) * 0.12) * g('def')) };
}
export function unitPower(s, type, level) { const u = UNITS[type], a = unitStats(s, type, level); return Math.round((a.atk / u.cd) * 3.2 * (u.splash ? 1.25 : 1) + a.hp * 0.32 * (1 + a.def / 100)); }
export const armyPower = (s) => s.units.reduce((a, u) => a + unitPower(s, u.type, u.level), 0);
export const totalPower = (s) => armyPower(s) + s.buildings.reduce((a, b) => a + Math.round(BUILDINGS[b.type].time * 9 * Math.pow(1.42, b.level - 1) * (b.level > 0)), 0) + RESEARCH.reduce((a, r) => a + (s.research[r.id] || 0) * r.lab * 60, 0);

export const recruitLevel = (bl) => 1 + Math.floor((bl - 1) / 4);
export const recruitCost = (s, type, level) => scale(UNITS[type].cost, Math.pow(2, level - 1) * 0.98 * less(bonus(s, 'trainCost')));
export const recruitTime = (s, type, level) => Math.max(2, Math.round(UNITS[type].time * Math.pow(1.6, level - 1) * less(bonus(s, 'train'))));
/** Promoting with resources costs half again what the matching recruits would. */
export const promoteCost = (s, type, level) => scale(UNITS[type].cost, Math.pow(2, level - 1) * 1.5 * less(bonus(s, 'trainCost')));
export const healSecs = (s, u) => Math.round((18 * Math.pow(1.45, u.level - 1)) / (0.4 + lvl(s, 'hospital') * 0.3 + bonus(s, 'heal') / 100));

export const techCost = (r, to) => scale(r.base, Math.pow(1.6, to - 1));
export const techTime = (r, to) => Math.round(r.time * Math.pow(1.65, to - 1));
export function techNeeds(s, r) {
  const out = [{ text: `Laboratory level ${r.lab}`, ok: lvl(s, 'lab') >= r.lab }];
  if (r.req) { const q = RESEARCH.find((x) => x.id === r.req); out.push({ text: `${q.name} level 1`, ok: (s.research[r.req] || 0) >= 1 }); }
  return out;
}

export const missing = (s, cost) => Object.entries(cost).filter(([k, v]) => (k === 'diamonds' ? s.diamonds : k === 'energy' ? s.energy : s.res[k]) < v).map(([k]) => k);
export const canPay = (s, cost) => missing(s, cost).length === 0;
/** Diamonds to skip the rest of a timer. The last ten seconds are free. */
export const skipCost = (ms) => (ms <= 10000 ? 0 : Math.max(1, Math.ceil(Math.pow(ms / 1000, 0.82) / 6)));

// ---- land ----
export const blockOf = (x, z) => { const f = (v) => BLOCKS.findIndex(([a, b]) => v >= a && v <= b); const a = f(x), b = f(z); return a < 0 || b < 0 ? null : `${a},${b}`; };
export const cell = (gx, gz, w) => [gx - GRID / 2 + w / 2, gz - GRID / 2 + w / 2];
export function canPlace(s, type, gx, gz, ignore) {
  const w = BUILDINGS[type].w, k = blockOf(gx, gz);
  if (!k || k !== blockOf(gx + w - 1, gz + w - 1) || !s.plots[k]) return false;
  return s.buildings.every((b) => b.id === ignore || gx + w <= b.x || b.x + BUILDINGS[b.type].w <= gx || gz + w <= b.z || b.z + BUILDINGS[b.type].w <= gz);
}
export function findSpot(s, type, ignore) { for (const k of ['1,2', '2,1', '0,2', '2,0', '0,1', '1,0', '0,0']) { if (!s.plots[k]) continue; const [bx, bz] = k.split(',').map(Number); for (let z = BLOCKS[bz][0]; z <= BLOCKS[bz][1]; z++) for (let x = BLOCKS[bx][0]; x <= BLOCKS[bx][1]; x++) if ((x - BLOCKS[bx][0]) % 2 === 0 && (z - BLOCKS[bz][0]) % 2 === 0 && canPlace(s, type, x, z, ignore)) return [x, z]; } return null; }
export const buildLimit = (s, type) => (hq(s) < BUILDINGS[type].unlock ? 0 : BUILDINGS[type].count(hq(s)));
export const slotPos = (i) => [FIELD.x + (i % FIELD.n) - GRID / 2 + 0.5, FIELD.z + Math.floor(i / FIELD.n) - GRID / 2 + 0.5];

// ---- enemies ----
const pool = (lv) => ['infantry', 'infantry', lv > 1 && 'assault', lv > 1 && 'tank', lv > 3 && 'tank', lv > 4 && 'artillery', lv > 5 && 'heli', lv > 7 && 'heavy', lv > 9 && 'jet'].filter(Boolean);
export function enemyArmy(kind, lv, seed) {
  const r = rng(seed * 97 + lv), hard = kind === 'base' || kind === 'tower' ? 1 : 0, p = pool(lv + hard * 2), n = Math.min(12, 3 + Math.floor(lv / 2.2) + hard * 2);
  const out = []; for (let i = 0; i < n; i++) out.push({ type: i === 0 && lv > 2 ? 'tank' : p[Math.floor(r() * p.length)], level: Math.max(1, Math.min(MAX_UNIT_LEVEL, Math.floor(0.55 + lv / 2.05 + r() * 0.9))) });
  if (hard) out.push({ type: 'gunner', level: Math.max(1, Math.round(lv / 2)) }, ...(lv > 8 ? [{ type: 'gunner', level: Math.round(lv / 2) }] : []));
  return out;
}
export const GUNNER = { atk: 34, hp: 420, def: 30, range: 6, cd: 1.3, speed: 0, cls: 'armour' };
export const gunnerPower = (l) => Math.round(190 * Math.pow(2.05, l - 1));
export const enemyPower = (army) => army.reduce((a, u) => a + (u.type === 'gunner' ? gunnerPower(u.level) : unitPower(null, u.type, u.level)), 0);
export function siteReward(kind, lv) {
  const k = Math.pow(1.34, lv - 1), base = kind === 'base' || kind === 'tower' ? 2.4 : 1;
  return { gold: Math.round(140 * k * base), food: Math.round(120 * k * base), iron: Math.round(80 * k * base), oil: Math.round(50 * k * base), xp: Math.round((24 + lv * 9) * base), ...(base > 1 && { diamonds: 15 + lv * 3 }), ...(kind === 'camp' && lv % 3 === 0 && { diamonds: 5 }) };
}
export const gatherYield = (lv) => Math.round(420 * Math.pow(1.45, lv - 1));
export const siteEnergy = (kind) => ({ camp: 8, base: 15, tower: 15 }[kind] ?? 5);
export const revealRadius = (s) => 15 + hq(s) * 4.2;
export const resOf = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => RES.includes(k)));
export { PLOTS };
