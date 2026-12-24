// The one place game state changes. Actions validate, mutate, then notify; screens only read.
import { ALLY_NAMES, BUILDINGS, COIN_SHOP, GEM_SHOP, ITEMS, LOGIN, MAX_LEVEL, PLOTS, RES, RES_NAME, RESEARCH, UNITS, xpFor } from './config.js';
import * as R from './rules.js';
import { Battle } from './battle.js';
import { missionList, STORY } from './missions.js';
import { SITES, siteById, siteDist } from './world.js';

const KEY = 'freewar.save.v1';
let clock = () => Date.now();
export const setClock = (f) => { clock = f; };
export const now = () => clock();
const dayKey = (t = now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const listeners = new Set(), fxListeners = new Set();
let version = 0, dirty = false;
export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const getVersion = () => version;
export const onFx = (f) => { fxListeners.add(f); return () => fxListeners.delete(f); };
const changed = () => { version++; dirty = true; listeners.forEach((f) => f()); };
/** Presentation events: toasts, sounds and particles all listen here. */
const fx = (k, d = {}) => fxListeners.forEach((f) => f({ k, ...d }));
export const refresh = () => { version++; listeners.forEach((f) => f()); };

export function newGame() {
  const t = now(); let id = 1; const mk = (type, x, z, level, back = 0) => ({ id: id++, type, x, z, level, since: t - back * 60000, bank: 0 });
  const u = (type, level, slot) => ({ id: id++, type, level, slot });
  return {
    v: 1, id: 100, created: t, started: false, name: 'Commander', avatar: 'rook', level: 1, xp: 0, vip: 0, res: { gold: 1900, food: 1700, iron: 1300, oil: 700 }, diamonds: 120, energy: 100, energyAt: t,
    items: { speed5: 3, speed30: 0, can: 1, crate: 1 },
    buildings: [mk('hq', 7, 7, 3), mk('barracks', 7, 12, 2), mk('training', 9, 12, 1), mk('farm', 7, 14, 2, 14), mk('lab', 9, 14, 1), mk('tower', 7, 17, 1), mk('tower', 10, 17, 1), mk('gold', 12, 7, 2, 18), mk('iron', 14, 7, 2, 12), mk('oil', 16, 7, 1, 10), mk('warehouse', 12, 9, 1), mk('tank', 4, 12, 1)],
    plots: { '0,2': 1, '1,2': 1, '2,1': 1 },
    units: [u('infantry', 1, 7), u('infantry', 1, 8), u('infantry', 2, 13), u('infantry', 2, 14), u('tank', 1, 9), u('tank', 1, 15), u('assault', 1, 20), u('assault', 1, 21), u('tank', 2, 10)],
    train: {}, research: {}, study: null, marches: [], sites: {}, raid: { at: t + 90000, wave: 1 }, stats: {}, claimed: {}, daily: { day: dayKey(t), n: {}, claimed: {} }, login: { day: 0, last: null }, ally: null, log: [], tips: {},
    set: { sfx: false, music: false, shake: true, quality: 'high' },
  };
}
export let S = newGame();

// ---- save and load ----
export function load() { try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d?.v === 1) { const f = newGame(); S = { ...f, ...d, set: { ...f.set, ...d.set }, items: { ...f.items, ...d.items } }; } } } catch { /* storage unavailable: play without saving */ } const away = S.seen ? now() - S.seen : 0; tick(); return away; }
export function save(force) { if (!dirty && !force) return true; try { S.seen = now(); localStorage.setItem(KEY, JSON.stringify(S)); dirty = false; return true; } catch { return false; } }
export const exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function importSave(code) { try { const d = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (d?.v !== 1 || !Array.isArray(d.buildings) || !Array.isArray(d.units) || !d.res) return fail('That code is not a Steelgarrison save.'); S = { ...newGame(), ...d }; tick(); changed(); save(true); fx('reload'); return OK; } catch { return fail('That code is not a Steelgarrison save.'); } }
export function reset() { S = newGame(); changed(); save(true); fx('reload'); }
export const replace = (s) => { S = s; changed(); };

// ---- helpers ----
const OK = { ok: true };
const fail = (error, extra) => { fx('deny', { text: error, ...extra }); return { ok: false, error, ...extra }; };
const count = (k, n = 1) => { S.stats[k] = (S.stats[k] || 0) + n; S.daily.n[k] = (S.daily.n[k] || 0) + n; };
const names = (l) => l.map((k) => RES_NAME[k].toLowerCase()).join(' and ');
function pay(cost) { const m = R.missing(S, cost); if (m.length) return fail(`Not enough ${names(m)}.`, { short: m }); for (const [k, v] of Object.entries(cost)) { if (k === 'diamonds') S.diamonds -= v; else if (k === 'energy') { S.energy -= v; count('energy', v); } else S.res[k] -= v; } return OK; }
/** Rewards may exceed storage; only production is capped by it. */
export function give(r, quiet) {
  for (const [k, v] of Object.entries(r)) {
    if (RES.includes(k)) S.res[k] += v; else if (k === 'diamonds') S.diamonds += v; else if (k === 'energy') S.energy += v; else if (k === 'coins') { if (S.ally) S.ally.coins += v; }
    else if (k === 'vip') { const a = R.vipLevel(S); S.vip += v; const b = R.vipLevel(S); if (b > a) fx('toast', { tone: 'gold', icon: 'vip', title: `VIP ${b} reached`, text: 'New perks are active.' }); }
    else if (k === 'items') for (const [i, n] of Object.entries(v)) S.items[i] = (S.items[i] || 0) + n; else if (k === 'xp') addXp(v);
  }
  if (!quiet) fx('reward', { reward: r });
}
function addXp(n) { S.xp += n; while (S.xp >= xpFor(S.level)) { S.xp -= xpFor(S.level); S.level++; const d = 10 + S.level * 5; S.diamonds += d; S.energy = Math.max(S.energy, Math.min(R.energyMax(S), S.energy + 30)); fx('levelup', { level: S.level, diamonds: d }); } }
const bank = () => { const t = now(); for (const b of S.buildings) if (BUILDINGS[b.type].makes && b.level > 0) { b.bank = R.pending(S, b, t); b.since = t; } };
const building = (id) => S.buildings.find((b) => b.id === id);
const unit = (id) => S.units.find((u) => u.id === id);
export const isBusy = (u) => S.marches.some((m) => m.units.includes(u.id));
export const isReady = (u) => !u.heal && !isBusy(u);
const freeSlot = () => { const used = new Set(S.units.map((u) => u.slot)); for (let i = 0; i < R.fieldCap(S); i++) if (!used.has(i)) return i; return -1; };
const queued = () => Object.values(S.train).reduce((a, q) => a + q.n, 0);

// ---- base ----
export function collect(id) {
  const b = building(id); if (!b) return fail('Nothing to collect.'); const k = BUILDINGS[b.type].makes, t = now(), have = Math.floor(R.pending(S, b, t)); if (have < 1) return fail('Nothing to collect yet.');
  const room = Math.max(0, R.capacity(S) - S.res[k]); if (room < 1) return fail(`${RES_NAME[k]} storage is full. Upgrade a Warehouse or your Headquarters.`, { short: [k] });
  const n = Math.min(have, Math.floor(room)); S.res[k] += n; b.bank = have - n; b.since = t; count('collects'); count('haul', n); fx('collect', { id, res: k, n }); changed(); return { ok: true, n };
}
export function collectAll() { const l = S.buildings.filter((b) => BUILDINGS[b.type].makes && R.pending(S, b, now()) >= 1 && S.res[BUILDINGS[b.type].makes] < R.capacity(S)); if (!l.length) return fail('Nothing to collect yet.'); l.forEach((b) => collect(b.id)); return OK; }
export function upgrade(id) {
  const b = building(id), to = b.level + 1; if (b.end) return fail('This building is already being upgraded.'); if (to > MAX_LEVEL) return fail('Already at the highest level.');
  const need = R.upgradeNeeds(S, b).find((n) => !n.ok); if (need) return fail(`Requires ${need.text}.`, { need });
  if (S.train[b.id]) return fail('Wait for recruiting to finish first.'); if (b.type === 'lab' && S.study) return fail('Wait for the current research to finish first.');
  if (R.busyCrews(S) >= R.crews(S)) return fail('All construction crews are busy.', { crews: true });
  const p = pay(R.buildCost(S, b.type, to)); if (!p.ok) return p; const t = now(); b.start = t; b.end = t + R.buildTime(S, b.type, to) * 1000; count('upgrades'); fx('build', { id }); changed(); return OK;
}
export function construct(type, x, z) {
  const have = S.buildings.filter((b) => b.type === type).length; if (have >= R.buildLimit(S, type)) return fail(`Raise your Headquarters to build more of these.`);
  if (!R.canPlace(S, type, x, z)) return fail('That spot is taken.'); if (R.busyCrews(S) >= R.crews(S)) return fail('All construction crews are busy.', { crews: true });
  const p = pay(R.buildCost(S, type, 1)); if (!p.ok) return p; const t = now(), b = { id: S.id++, type, x, z, level: 0, since: t, bank: 0, start: t, end: t + R.buildTime(S, type, 1) * 1000 }; S.buildings.push(b); count('upgrades'); fx('build', { id: b.id }); changed(); return { ok: true, id: b.id };
}
export function move(id, x, z) { const b = building(id); if (!R.canPlace(S, b.type, x, z, id)) return fail('That spot is taken.'); b.x = x; b.z = z; fx('place', { id }); changed(); return OK; }
function finishBuild(b) { if (BUILDINGS[b.type].makes) { b.bank = R.pending(S, b, b.end); b.since = b.end; } b.level++; b.end = b.start = 0; count('built'); addXp(12 + b.level * 8); fx('built', { id: b.id, type: b.type, level: b.level }); }
export function clearPlot(k) { const p = PLOTS[k]; if (S.plots[k]) return OK; if (R.hq(S) < p.hq) return fail(`Requires Headquarters level ${p.hq}.`); const q = pay(p.cost); if (!q.ok) return q; S.plots[k] = 1; addXp(60); fx('plot', { plot: k, name: p.name }); changed(); return OK; }

// ---- timers: anything with an end can be sped up ----
const timer = (ref) => (ref.kind === 'build' ? building(ref.id) : ref.kind === 'train' ? S.train[ref.id] : ref.kind === 'study' ? S.study : ref.kind === 'heal' ? unit(ref.id) : ref.kind === 'march' ? S.marches.find((m) => m.id === ref.id) : null);
export function timeLeft(ref) { const o = timer(ref); if (!o) return 0; const e = ref.kind === 'heal' ? o.heal : ref.kind === 'march' ? (o.phase === 'ready' ? 0 : o.t1) : ref.kind === 'train' ? o.end + (o.n - 1) * o.each : o.end; return e ? Math.max(0, e - now()) : 0; }
function shift(ref, ms) { const o = timer(ref); if (ref.kind === 'heal') o.heal -= ms; else if (ref.kind === 'march') { o.t1 -= ms; o.t0 -= ms; } else { o.end -= ms; if (o.start) o.start -= ms; } }
export function skip(ref) { const left = timeLeft(ref); if (!left) return OK; const p = pay({ diamonds: R.skipCost(left) }); if (!p.ok) return p; shift(ref, left); fx('speed'); tick(); changed(); return OK; }
export function useSpeed(ref, item) { if (!S.items[item]) return fail('You have none of these left.'); if (!timeLeft(ref)) return OK; S.items[item]--; shift(ref, Math.min(timeLeft(ref), ITEMS[item].secs * 1000)); fx('speed'); tick(); changed(); return OK; }
export function useItem(id) {
  if (!S.items[id]) return fail('You have none of these left.');
  if (id === 'can') { if (S.energy >= R.energyMax(S)) return fail('Your energy is already full.'); S.items[id]--; give({ energy: ITEMS.can.energy }); }
  else if (id === 'crate') { S.items[id]--; const k = Math.pow(1.42, R.hq(S) - 1); give({ gold: Math.round(260 * k), food: Math.round(260 * k), iron: Math.round(190 * k), oil: Math.round(120 * k) }); } else return fail('Use this from any running timer.');
  changed(); return OK;
}

// ---- army ----
export function recruit(type, n = 1) {
  const u = UNITS[type], b = R.b1(S, u.from); if (!b) return fail(`Build a ${BUILDINGS[u.from].name} first.`); if (b.level < u.at) return fail(`Requires ${BUILDINGS[u.from].name} level ${u.at}.`); if (b.end) return fail(`${BUILDINGS[u.from].name} is being upgraded.`);
  const q = S.train[b.id]; if (q && q.type !== type) return fail(`Finish the current ${UNITS[q.type].name.toLowerCase()} order first.`); if ((q?.n || 0) + n > 10) return fail('A queue holds 10 units.');
  if (S.units.length + queued() + n > R.fieldCap(S)) return fail('The muster field is full. Merge units or upgrade the Training Grounds.', { full: true });
  const lv = q?.level || R.recruitLevel(b.level), c = R.recruitCost(S, type, lv), p = pay(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v * n]))); if (!p.ok) return p;
  if (q) q.n += n; else { const each = R.recruitTime(S, type, lv) * 1000, t = now(); S.train[b.id] = { type, level: lv, n, each, start: t, end: t + each }; } fx('enlist'); changed(); return OK;
}
export function moveUnit(id, slot) {
  const u = unit(id); if (!u || slot < 0 || slot >= R.fieldCap(S)) return { ok: false }; const o = S.units.find((q) => q.slot === slot && q.id !== id);
  if (!o) { u.slot = slot; fx('drop'); changed(); return OK; } if (o.type === u.type && o.level === u.level) return merge(id, o.id); const a = u.slot; u.slot = o.slot; o.slot = a; fx('drop'); changed(); return OK;
}
export function mergeCheck(a, b) { if (!a || !b || a.id === b.id) return 'Pick two units.'; if (a.type !== b.type) return 'Only units of the same type can merge.'; if (a.level !== b.level) return 'Both units must be the same level.'; if (a.level >= 10) return 'This unit is already at the highest level.'; if (a.level + 1 > R.unitCap(S)) return `Requires Headquarters level ${a.level - 1} to go past level ${a.level}.`; if (a.heal || b.heal) return 'Wounded units must recover first.'; if (isBusy(a) || isBusy(b)) return 'One of these units is away on a march.'; return null; }
/** Folds unit `from` into unit `into`, which gains a level. */
export function merge(from, into, quiet) { const a = unit(from), b = unit(into), e = mergeCheck(a, b); if (e) return fail(e); S.units = S.units.filter((u) => u.id !== from); b.level++; count('merges'); addXp(4 * b.level); fx('merge', { id: b.id, level: b.level, type: b.type, slot: b.slot, quiet }); changed(); return { ok: true, id: b.id }; }
export function mergeAll() { let n = 0; for (let again = true; again;) { again = false; const seen = {}; for (const u of [...S.units].sort((a, b) => a.level - b.level)) { if (!isReady(u)) continue; const k = u.type + u.level; if (seen[k] && !mergeCheck(u, seen[k])) { merge(u.id, seen[k].id, n > 4); n++; again = true; break; } seen[k] = u; } } return n ? { ok: true, n } : fail('No matching pairs to merge.'); }
export function promote(id) { const u = unit(id); if (u.level >= 10) return fail('This unit is already at the highest level.'); if (u.level + 1 > R.unitCap(S)) return fail(`Requires Headquarters level ${u.level - 1} to go past level ${u.level}.`); if (!isReady(u)) return fail('This unit is not at base and healthy.'); const p = pay(R.promoteCost(S, u.type, u.level)); if (!p.ok) return p; u.level++; addXp(4 * u.level); fx('merge', { id, level: u.level, type: u.type, slot: u.slot }); changed(); return OK; }
export function dismiss(id) { const u = unit(id); if (!u || isBusy(u)) return fail('This unit is away on a march.'); S.units = S.units.filter((q) => q.id !== id); const c = R.recruitCost(S, u.type, u.level); give(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v * 0.3)]))); changed(); return OK; }

// ---- research ----
export function study(id) {
  const r = RESEARCH.find((x) => x.id === id), to = (S.research[id] || 0) + 1; if (S.study) return fail('The laboratory is already busy.'); if (to > r.max) return fail('Already fully researched.');
  const n = R.techNeeds(S, r).find((x) => !x.ok); if (n) return fail(`Requires ${n.text}.`); if (R.b1(S, 'lab')?.end) return fail('The laboratory is being upgraded.');
  const p = pay(R.techCost(r, to)); if (!p.ok) return p; const t = now(); S.study = { id, start: t, end: t + R.techTime(r, to) * 1000 }; fx('study'); changed(); return OK;
}

// ---- world ----
export const siteState = (id) => S.sites[id] || {};
export const siteGone = (id) => (siteState(id).until || 0) > now();
export const marchSecs = (site) => Math.max(4, Math.round((siteDist(site) * 0.62) / (1 + R.bonus(S, 'march') / 100)));
export function sendMarch(siteId, units) {
  const site = siteById(siteId), gather = !['camp', 'base', 'tower'].includes(site.kind); if (site.kind === 'ally') return fail('This outpost is friendly.'); if (siteDist(site) > R.revealRadius(S)) return fail('This area is still under fog. Upgrade your Headquarters to scan further.');
  if (siteGone(siteId)) return fail('There is nothing here right now.'); if (siteState(siteId).held) return fail('You already hold this tower.'); if (S.marches.some((m) => m.site === siteId)) return fail('A march is already headed there.'); if (S.marches.length >= R.marchMax(S)) return fail('All your marches are out.');
  const list = units.map(unit).filter((u) => u && isReady(u)); if (!list.length) return fail('Choose at least one unit.'); if (list.length > R.squadMax(S)) return fail(`A march carries ${R.squadMax(S)} units.`);
  const p = pay({ energy: R.siteEnergy(site.kind) }); if (!p.ok) return p; const t = now(), ms = marchSecs(site) * 1000; S.marches.push({ id: S.id++, site: siteId, units: list.map((u) => u.id), kind: gather ? 'gather' : 'attack', phase: 'out', t0: t, t1: t + ms, ms }); fx('march'); changed(); return OK;
}
export function recall(id) { const m = S.marches.find((x) => x.id === id); if (!m || m.phase === 'back') return OK; const t = now(), done = m.phase === 'out' ? (t - m.t0) / m.ms : 1; m.phase = 'back'; m.loot = null; m.t0 = t - (1 - done) * m.ms; m.t1 = m.t0 + m.ms; fx('march'); changed(); return OK; }
/** Builds the battle for a march that has arrived, or for the raid on your base. */
export function openBattle(ref) {
  const seed = Math.floor(now() / 1000) + (ref.id || 0);
  if (ref.raid) { const lv = raidLevel(), mine = S.units.filter((u) => isReady(u)).sort((a, b) => R.unitPower(S, b.type, b.level) - R.unitPower(S, a.type, a.level)).slice(0, R.squadMax(S)); return { ref, title: 'Raid on your base', foe: 'Coastal raiders', level: lv, reward: raidReward(), sim: new Battle({ state: tb(), mine, foes: R.enemyArmy('camp', lv, 900 + S.raid.wave), seed, towers: S.buildings.filter((b) => b.type === 'tower' && b.level > 0).map((b) => b.level) }) }; }
  const m = S.marches.find((x) => x.id === ref.id), site = siteById(m.site); return { ref, title: site.name, foe: site.name, level: site.lv, kind: site.kind, reward: R.siteReward(site.kind, site.lv), sim: new Battle({ state: tb(), mine: m.units.map(unit).filter(Boolean), foes: R.enemyArmy(site.kind, site.lv, site.seed), seed }) };
}
const tb = () => Object.assign(Object.create(S), { towerBonus: R.bonus(S, 'tower') });
export const raidLevel = () => Math.max(1, Math.min(18, Math.round(R.hq(S) * 0.6 + S.raid.wave * 0.7 - 1)));
export const raidReward = () => { const l = raidLevel(), r = R.siteReward('camp', l + 1); return { ...r, diamonds: 10 + l * 2 }; };
export function settle(ref, res) {
  const t = now(), hurt = []; for (const id of res.down) { const u = unit(id); if (u) { u.heal = t + R.healSecs(S, u) * 1000; hurt.push({ type: u.type, level: u.level }); } }
  count('battles'); let reward = null, entry;
  if (ref.raid) { entry = { foe: 'Coastal raiders', level: raidLevel(), raid: true }; if (res.win) { reward = raidReward(); S.raid.wave++; count('raids'); count('wins'); } S.raid.at = t + (res.win ? 600000 : 240000); }
  else {
    const m = S.marches.find((x) => x.id === ref.id), site = siteById(m.site); entry = { foe: site.name, level: site.lv }; m.phase = 'back'; m.t0 = t; m.t1 = t + m.ms;
    if (res.win) { reward = R.siteReward(site.kind, site.lv); const o = (S.sites[site.id] ||= {}); count('wins'); if (site.kind === 'camp') { count('camps'); o.until = t + (150 + site.lv * 30) * 1000; } if (site.kind === 'base') { count('bases'); o.beaten = 1; o.until = t + 1800000; if (S.ally) reward.coins = 40; } if (site.kind === 'tower') o.held = 1; }
  }
  if (!res.win) reward = { xp: 8 }; give(reward, true); S.log.unshift({ t, win: res.win, ...entry, reward, hurt, killed: res.killed, foes: res.foes, left: res.left, dealt: res.dealt, time: res.time }); S.log.length = Math.min(S.log.length, 30); fx(res.win ? 'win' : 'lose'); changed(); save(); return { reward, hurt };
}

// ---- missions and rewards ----
export function claim(cat, id) { const q = missionList(S, cat).find((x) => x.id === id); if (!q?.done) return fail('This mission is not finished yet.'); if (cat === 'Daily') S.daily.claimed[id] = 1; else if (cat === 'Story') S.claimed[id] = 1; else S.claimed[id] = (S.claimed[id] || 0) + 1; give(q.reward); fx('claim'); changed(); return OK; }
export const story = () => { const q = missionList(S, 'Story')[0]; return q || null; };
export const storyIndex = () => STORY.findIndex((q) => !S.claimed[q.id]);
export const loginReady = () => S.login.last !== dayKey();
export function claimLogin() { if (!loginReady()) return fail('Come back tomorrow for the next reward.'); give(LOGIN[S.login.day % 7]); give({ vip: 10 }, true); S.login.day++; S.login.last = dayKey(); fx('claim'); changed(); return OK; }

// ---- alliance ----
const askers = () => { const l = []; for (let i = 0; i < 4; i++) { const n = ALLY_NAMES[Math.floor(Math.random() * ALLY_NAMES.length)]; const w = ['Headquarters', 'Barracks', 'Gold Mine', 'Hospital', 'Tank Factory', 'Farm'][Math.floor(Math.random() * 6)]; l.push({ id: S.id++, who: n, what: w, lv: 3 + Math.floor(Math.random() * 9), at: now() + (i < 2 ? 0 : i * 45000) }); } return l; };
export function joinAlliance(id) { if (S.ally) return fail('Leave your current alliance first.'); S.ally = { id, coins: 60, xp: 0, level: 1, asks: [], helpAt: 0, donated: 0 }; S.ally.asks = askers(); bank(); fx('toast', { tone: 'good', icon: 'alliance', title: `Welcome to ${R.alliance(S).name}`, text: R.alliance(S).perkText }); changed(); return OK; }
export function foundAlliance(name, tag) { name = name.trim(); tag = tag.trim().toUpperCase(); if (S.ally) return fail('Leave your current alliance first.'); if (name.length < 3 || name.length > 18) return fail('Use 3 to 18 characters for the name.'); if (!/^[A-Z0-9]{3}$/.test(tag)) return fail('The tag needs exactly 3 letters or numbers.'); const p = pay({ diamonds: 100 }); if (!p.ok) return p; const r = joinAlliance('own'); S.ally.name = name; S.ally.tag = tag; changed(); return r; }
export function leaveAlliance() { bank(); S.ally = null; changed(); return OK; }
export function helpAll() { const l = S.ally?.asks.filter((a) => a.at <= now()) || []; if (!l.length) return fail('Nobody needs help right now.'); S.ally.asks = S.ally.asks.filter((a) => a.at > now()); l.forEach(() => S.ally.asks.push({ ...askers()[0], at: now() + 40000 + Math.random() * 90000 })); count('helps', l.length); give({ coins: l.length * 8, xp: l.length * 3 }); allyXp(l.length * 5); changed(); return OK; }
export const helpTarget = () => { const b = S.buildings.filter((q) => q.end > now() && !q.helped).sort((a, c) => c.end - a.end)[0]; return b ? { kind: 'build', id: b.id } : S.study && !S.study.helped ? { kind: 'study' } : null; };
export function askHelp() { if (!S.ally) return fail('Join an alliance to ask for help.'); const ref = helpTarget(); if (!ref) return fail('You have no timer that needs help.'); const o = timer(ref); o.helped = 1; S.ally.help = { ref, n: 0, max: 5 + S.ally.level, next: now() + 1500, cut: Math.max(3000, Math.round(timeLeft(ref) * 0.04)) }; fx('toast', { tone: 'info', icon: 'alliance', title: 'Help requested', text: 'AI allies will chip in over the next few seconds.' }); changed(); return OK; }
export const donateCost = () => { const k = Math.pow(1.4, R.hq(S) - 1); return { gold: Math.round(12 * k) * 10, food: Math.round(12 * k) * 10 }; };
export function donate() { if (!S.ally) return fail('Join an alliance first.'); const day = dayKey(); if (S.ally.dday !== day) { S.ally.dday = day; S.ally.donated = 0; } if (S.ally.donated >= 10) return fail('You have reached today’s 10 donations.'); const p = pay(donateCost()); if (!p.ok) return p; S.ally.donated++; give({ coins: 20, xp: 6 }); allyXp(20); changed(); return OK; }
export const allyNeed = (l) => 100 * l * l;
function allyXp(n) { const a = S.ally; a.xp += n; while (a.level < 10 && a.xp >= allyNeed(a.level)) { a.xp -= allyNeed(a.level); bank(); a.level++; fx('toast', { tone: 'gold', icon: 'alliance', title: `Alliance level ${a.level}`, text: `+${a.level * 2}% resource production` }); } }
export function buy(shop, id) { const it = (shop === 'coins' ? COIN_SHOP : GEM_SHOP).find((x) => x.id === id); if (shop === 'coins') { if ((S.ally?.coins || 0) < it.cost) return fail('Not enough alliance coins.'); S.ally.coins -= it.cost; } else { const p = pay({ diamonds: it.cost }); if (!p.ok) return p; } give(it.give); changed(); return OK; }

// ---- settings and profile ----
export const setSetting = (k, v) => { S.set[k] = v; changed(); fx('setting', { key: k, value: v }); };
export const setProfile = (o) => { if (o.name !== undefined) { const n = o.name.trim(); if (n.length < 2 || n.length > 16) return fail('Use 2 to 16 characters.'); S.name = n; } if (o.avatar) S.avatar = o.avatar; changed(); return OK; };
export const start = () => { S.started = true; changed(); };
export const seeTip = (k) => { S.tips[k] = 1; changed(); };

/** Advances every timer to the current moment. Safe to call at any rate, including after days away. */
export function tick() {
  const t = now(); let hit = false;
  if (S.daily.day !== dayKey(t)) { S.daily = { day: dayKey(t), n: {}, claimed: {} }; hit = true; }
  const mx = R.energyMax(S); if (S.energy >= mx) S.energyAt = t; else { const n = Math.floor((t - S.energyAt) / R.ENERGY_MS); if (n > 0) { S.energy = Math.min(mx, S.energy + n); S.energyAt += n * R.ENERGY_MS; hit = true; } }
  for (const b of S.buildings) if (b.end && b.end <= t) { b.helped = 0; finishBuild(b); hit = true; }
  if (S.study && S.study.end <= t) { const r = RESEARCH.find((x) => x.id === S.study.id); bank(); S.research[r.id] = (S.research[r.id] || 0) + 1; S.study = null; count('researched'); addXp(20 + r.lab * 12); fx('learned', { name: r.name, level: S.research[r.id], cat: r.cat }); hit = true; }
  for (const [id, q] of Object.entries(S.train)) while (q.n > 0 && q.end <= t) { const slot = freeSlot(); if (slot < 0) { q.end = t + 5000; break; } const u = { id: S.id++, type: q.type, level: q.level, slot }; S.units.push(u); q.n--; q.start = q.end; q.end += q.each; count('recruits'); count(`recruits.${q.type}`); addXp(3 * q.level); fx('trained', { id: u.id, type: q.type, level: q.level, slot }); hit = true; if (!q.n) delete S.train[id]; }
  for (const u of S.units) if (u.heal && u.heal <= t) { u.heal = 0; fx('healed', { id: u.id }); hit = true; }
  for (const m of [...S.marches]) {
    if (m.phase === 'out' && m.t1 <= t) { hit = true; if (m.kind === 'gather') { m.phase = 'gather'; m.t0 = m.t1; m.t1 = m.t0 + 25000 + siteById(m.site).lv * 6000; } else { m.phase = 'ready'; fx('arrived', { id: m.id }); } }
    if (m.phase === 'gather' && m.t1 <= t) { const site = siteById(m.site); m.phase = 'back'; m.t0 = m.t1; m.t1 = m.t0 + m.ms; const n = R.gatherYield(site.lv); m.loot = site.kind === 'gem' ? { diamonds: 8 + site.lv * 4 } : { [site.kind]: n }; (S.sites[site.id] ||= {}).until = t + 240000; hit = true; }
    if (m.phase === 'back' && m.t1 <= t) { S.marches = S.marches.filter((x) => x !== m); if (m.loot) { count('gathers'); give({ ...m.loot, xp: 15 }); } fx('home', { loot: m.loot }); hit = true; }
  }
  const h = S.ally?.help; if (h && h.next <= t) { if (timeLeft(h.ref) && h.n < h.max) { shift(h.ref, h.cut); h.n++; h.next = t + 1800; fx('helped', { who: ALLY_NAMES[(h.n * 5 + S.level) % ALLY_NAMES.length] }); } else S.ally.help = null; hit = true; }
  if (hit) changed(); return hit;
}
export { SITES };
