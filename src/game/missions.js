import { hq, lvl, marchMax } from './rules.js';
import { UNITS } from './config.js';
/** Every mission reads its progress straight from state, so progress can never drift from reality. */
const m = (id, title, desc, goal, get, reward, go) => ({ id, title, desc, goal, get, reward, go });
const b = (type) => ({ screen: 'base', building: type }), st = (k) => (s) => s.stats[k] || 0;
const top = (s) => s.units.reduce((a, u) => Math.max(a, u.level), 0);

export const STORY = [
  m('m1', 'Restart the works', 'Collect from any resource building. Look for the bubble above it.', 1, st('collects'), { gold: 300, xp: 40 }, b('gold')),
  m('m2', 'Two become one', 'Drag one unit onto its twin on the muster field to merge them.', 1, st('merges'), { food: 400, xp: 50, items: { speed5: 1 } }, { screen: 'field' }),
  m('m3', 'Deeper veins', 'Raise a Gold Mine to level 3.', 3, (s) => lvl(s, 'gold'), { iron: 350, xp: 60 }, b('gold')),
  m('m4', 'Call for volunteers', 'Recruit 3 units.', 3, st('recruits'), { food: 500, xp: 60 }, b('barracks')),
  m('m5', 'First strike', 'Win a battle on the world map.', 1, st('wins'), { gold: 600, diamonds: 20, xp: 80 }, { screen: 'world', find: 'camp' }),
  m('m6', 'Medics on base', 'Build a Hospital.', 1, (s) => lvl(s, 'hospital'), { food: 700, iron: 300, xp: 80 }, { screen: 'base', build: 'hospital' }),
  m('m7', 'Study the enemy', 'Finish 1 research.', 1, st('researched'), { gold: 700, oil: 300, xp: 90 }, { screen: 'research' }),
  m('m8', 'Living off the land', 'Gather from a resource site on the world map.', 1, st('gathers'), { items: { crate: 1 }, xp: 90 }, { screen: 'world', find: 'gold' }),
  m('m9', 'Not alone', 'Join or found an alliance.', 1, (s) => (s.ally ? 1 : 0), { diamonds: 50, xp: 100 }, { screen: 'alliance' }),
  m('m10', 'A bigger table', 'Upgrade your Headquarters to level 4.', 4, hq, { diamonds: 60, gold: 1200, xp: 160 }, b('hq')),
  m('m11', 'Hold the shore', 'Repel a raid on your base.', 1, st('raids'), { iron: 900, items: { speed5: 2 }, xp: 140 }, { screen: 'raid' }),
  m('m12', 'Wings', 'Build an Aircraft Hangar.', 1, (s) => lvl(s, 'hangar'), { oil: 900, xp: 160 }, { screen: 'base', build: 'hangar' }),
  m('m13', 'Forged in pairs', 'Own a level 4 unit.', 4, top, { gold: 1500, xp: 180 }, { screen: 'army' }),
  m('m14', 'Eyes on the skies', 'Recruit a helicopter.', 1, st('recruits.heli'), { oil: 1200, xp: 180 }, b('hangar')),
  m('m15', 'Clear the roads', 'Destroy 6 raider camps.', 6, st('camps'), { gold: 2200, diamonds: 40, xp: 220 }, { screen: 'world', find: 'camp' }),
  m('m16', 'Break new ground', 'Clear a new plot of land.', 4, (s) => Object.keys(s.plots).length, { food: 2500, xp: 200 }, { screen: 'base', plot: 1 }),
  m('m17', 'Full command', 'Upgrade your Headquarters to level 6.', 6, hq, { diamonds: 120, items: { speed30: 2 }, xp: 320 }, b('hq')),
  m('m18', 'Many fronts', 'Unlock a third march.', 3, marchMax, { items: { can: 2 }, xp: 200 }, b('hq')),
  m('m19', 'Topple a rival', 'Defeat a rival base.', 1, st('bases'), { gold: 5000, diamonds: 80, xp: 400 }, { screen: 'world', find: 'base' }),
  m('m20', 'Heavy metal', 'Recruit a heavy tank.', 1, st('recruits.heavy'), { iron: 5000, xp: 320 }, b('tank')),
  m('m21', 'Take the high ground', 'Capture a relay tower.', 1, (s) => Object.values(s.sites).filter((x) => x.held).length, { diamonds: 100, xp: 400 }, { screen: 'world', find: 'tower' }),
  m('m22', 'Air superiority', 'Recruit a fighter jet.', 1, st('recruits.jet'), { oil: 6000, xp: 400 }, b('hangar')),
  m('m23', 'Warlord', 'Own a level 8 unit.', 8, top, { diamonds: 200, xp: 700 }, { screen: 'army' }),
  m('m24', 'The free coast', 'Defeat all 8 rival bases.', 8, (s) => Object.values(s.sites).filter((x) => x.beaten).length, { diamonds: 500, vip: 200, xp: 2000 }, { screen: 'world', find: 'base' }),
];
export const DAILY = [
  m('d1', 'Morning rounds', 'Collect resources 10 times.', 10, 'collects', { gold: 500, xp: 30, vip: 5 }, b('gold')),
  m('d2', 'Hammer and nail', 'Start 3 upgrades.', 3, 'upgrades', { iron: 500, xp: 30, vip: 5 }, { screen: 'base' }),
  m('d3', 'Fresh boots', 'Recruit 8 units.', 8, 'recruits', { food: 700, xp: 30, vip: 5 }, b('barracks')),
  m('d4', 'Join forces', 'Merge units 6 times.', 6, 'merges', { items: { speed5: 1 }, xp: 30, vip: 5 }, { screen: 'army' }),
  m('d5', 'On patrol', 'Win 3 battles.', 3, 'wins', { diamonds: 15, xp: 50, vip: 10 }, { screen: 'world', find: 'camp' }),
  m('d6', 'Good neighbour', 'Help alliance members 5 times.', 5, 'helps', { items: { crate: 1 }, xp: 30, vip: 5 }, { screen: 'alliance' }),
  m('d7', 'Spend it well', 'Use 40 energy.', 40, 'energy', { items: { can: 1 }, xp: 40, vip: 10 }, { screen: 'world', find: 'camp' }),
];
/** Standing orders repeat with a higher target each time they are claimed. */
const tier = (id, cat, title, desc, steps, get, reward, go) => ({ id, cat, title, desc, steps, get, reward, go });
export const STANDING = [
  tier('b1', 'Building', 'Master builder', (n) => `Complete ${n} upgrades.`, [5, 15, 30, 60, 100], st('built'), (i) => ({ iron: 600 * 3 ** i, diamonds: 20 + 15 * i, xp: 80 * (i + 1) }), { screen: 'base' }),
  tier('b2', 'Building', 'Seat of power', (n) => `Headquarters at level ${n}.`, [5, 7, 9, 11, 13, 15], hq, (i) => ({ gold: 2500 * 2 ** i, diamonds: 40 + 20 * i, vip: 20 }), b('hq')),
  tier('a1', 'Army', 'Standing army', (n) => `Recruit ${n} units.`, [10, 40, 100, 250], st('recruits'), (i) => ({ food: 1000 * 3 ** i, diamonds: 15 + 15 * i, xp: 80 * (i + 1) }), b('barracks')),
  tier('a2', 'Army', 'Stronger together', (n) => `Merge units ${n} times.`, [10, 30, 80, 200], st('merges'), (i) => ({ items: { speed5: 2 + i }, diamonds: 15 + 15 * i }), { screen: 'army' }),
  tier('c1', 'Combat', 'Battle-tested', (n) => `Win ${n} battles.`, [5, 15, 40, 100], st('wins'), (i) => ({ gold: 1200 * 3 ** i, diamonds: 20 + 20 * i, vip: 10 }), { screen: 'world', find: 'camp' }),
  tier('c2', 'Combat', 'Shore guard', (n) => `Repel ${n} raids.`, [3, 8, 20], st('raids'), (i) => ({ iron: 1500 * 3 ** i, items: { crate: 1 + i } }), { screen: 'raid' }),
  tier('r1', 'Resource', 'Quartermaster', (n) => `Collect ${n.toLocaleString('en')} resources from your base.`, [5000, 40000, 250000, 1500000], st('haul'), (i) => ({ diamonds: 20 + 20 * i, items: { crate: 1 + i } }), b('gold')),
  tier('r2', 'Resource', 'Far-ranging', (n) => `Gather from ${n} world sites.`, [3, 10, 30], st('gathers'), (i) => ({ oil: 1200 * 3 ** i, items: { can: 1 + i } }), { screen: 'world', find: 'food' }),
];
export const CATS = ['Story', 'Daily', 'Building', 'Army', 'Combat', 'Resource'];
export const trainsText = (t) => UNITS[t].name;

/** The visible list for one category: {id,title,desc,goal,have,reward,done,claimed,go}. */
export function missionList(s, cat) {
  if (cat === 'Story') { const i = STORY.findIndex((q) => !s.claimed[q.id]); return (i < 0 ? [] : STORY.slice(i, i + 4)).map((q, k) => row(q, q.get(s), false, k > 0)); }
  if (cat === 'Daily') return DAILY.map((q) => row(q, s.daily.n[q.get] || 0, !!s.daily.claimed[q.id]));
  return STANDING.filter((q) => q.cat === cat).map((q) => { const i = Math.min(s.claimed[q.id] || 0, q.steps.length - 1), all = (s.claimed[q.id] || 0) >= q.steps.length; return { ...row({ id: q.id, title: q.title, desc: q.desc(q.steps[i]), goal: q.steps[i], reward: q.reward(i), go: q.go }, q.get(s), all), tier: i + 1, tiers: q.steps.length }; });
}
const row = (q, have, claimed, locked = false) => ({ ...q, get: undefined, have: Math.min(have, q.goal), done: !claimed && !locked && have >= q.goal, claimed, locked });
export const claimable = (s, cat) => missionList(s, cat).filter((q) => q.done).length;
