// All balance numbers live here. Nothing in this file touches state or the screen.
export const RES = ['gold', 'food', 'iron', 'oil'];
export const RES_NAME = { gold: 'Gold', food: 'Food', iron: 'Iron', oil: 'Oil', diamonds: 'Diamonds', energy: 'Energy', xp: 'XP', vip: 'VIP points', coins: 'Alliance coins' };
export const MAX_LEVEL = 15;
export const MAX_UNIT_LEVEL = 10;

/** Building definitions. base = cost of level 1→2; time in seconds; count = how many the HQ level allows. */
export const BUILDINGS = {
  hq: { name: 'Headquarters', w: 4, unlock: 1, base: { gold: 420, iron: 300, food: 260 }, time: 14, desc: 'The heart of your base. Its level caps every other building and unlocks new ones, new land and longer marches.', count: () => 1 },
  barracks: { name: 'Barracks', w: 2, unlock: 1, base: { gold: 150, iron: 90 }, time: 7, desc: 'Recruits infantry and assault troops. Higher levels enlist soldiers who arrive already promoted.', count: () => 1, trains: ['infantry', 'assault'] },
  training: { name: 'Training Grounds', w: 2, unlock: 1, base: { gold: 140, food: 120 }, time: 7, desc: 'Opens more parking on the muster field, so you can hold and merge a larger army.', count: () => 1 },
  tank: { name: 'Tank Factory', w: 2, unlock: 2, base: { gold: 200, iron: 160 }, time: 9, desc: 'Builds tanks, artillery and heavy tanks.', count: () => 1, trains: ['tank', 'artillery', 'heavy'] },
  hangar: { name: 'Aircraft Hangar', w: 2, unlock: 4, base: { gold: 300, iron: 240, oil: 160 }, time: 14, desc: 'Assembles helicopters and fighter jets, the answer to enemy armour.', count: () => 1, trains: ['heli', 'jet'] },
  lab: { name: 'Research Laboratory', w: 2, unlock: 2, base: { gold: 210, iron: 110, oil: 60 }, time: 9, desc: 'Runs research across seven fields. Its level decides which technologies you can study.', count: () => 1 },
  gold: { name: 'Gold Mine', w: 2, unlock: 1, base: { gold: 90, iron: 90 }, time: 6, desc: 'Digs gold, which pays for nearly everything.', makes: 'gold', rate: 62, count: (h) => 1 + (h >= 4) + (h >= 8) },
  iron: { name: 'Iron Mine', w: 2, unlock: 1, base: { gold: 110, food: 60 }, time: 6, desc: 'Smelts iron for construction and armour.', makes: 'iron', rate: 48, count: (h) => 1 + (h >= 5) + (h >= 9) },
  oil: { name: 'Oil Refinery', w: 2, unlock: 1, base: { gold: 130, iron: 80 }, time: 6, desc: 'Refines oil for vehicles, aircraft and laboratories.', makes: 'oil', rate: 34, count: (h) => 1 + (h >= 6) + (h >= 10) },
  farm: { name: 'Farm', w: 2, unlock: 1, base: { gold: 90, iron: 60 }, time: 6, desc: 'Grows food to enlist and heal troops.', makes: 'food', rate: 66, count: (h) => 1 + (h >= 3) + (h >= 7) },
  hospital: { name: 'Hospital', w: 2, unlock: 3, base: { gold: 180, food: 160 }, time: 9, desc: 'Gets wounded units back into action faster after a battle.', count: () => 1 },
  warehouse: { name: 'Warehouse', w: 2, unlock: 2, base: { gold: 120, iron: 130 }, time: 7, desc: 'Raises how much gold, food, iron and oil you can store.', count: (h) => 1 + (h >= 7) },
  tower: { name: 'Defensive Tower', w: 1, unlock: 2, base: { gold: 100, iron: 110 }, time: 6, desc: 'Fires on raiders whenever your base is attacked.', count: (h) => Math.min(6, 1 + Math.floor(h / 2)) },
};
export const BUILD_ORDER = ['hq', 'barracks', 'training', 'tank', 'hangar', 'lab', 'gold', 'iron', 'oil', 'farm', 'hospital', 'warehouse', 'tower'];
/** What each HQ level asks for first. */
export const hqNeeds = (to) => ({ barracks: to - 1, ...(to >= 3 && { gold: to - 1 }), ...(to >= 4 && { lab: to - 2 }), ...(to >= 5 && { tank: to - 2 }), ...(to >= 6 && { hospital: to - 3 }), ...(to >= 7 && { hangar: to - 4 }) });

/** Counter wheel: aircraft beat armour, armour beats foot, foot beat aircraft. */
export const CLASS = { foot: { name: 'Foot', beats: 'air' }, armour: { name: 'Armour', beats: 'foot' }, air: { name: 'Air', beats: 'armour' } };
export const UNITS = {
  infantry: { name: 'Infantry', cls: 'foot', from: 'barracks', at: 1, atk: 13, hp: 115, def: 8, range: 2.8, cd: 0.9, speed: 1.15, cost: { gold: 60, food: 110 }, time: 5, desc: 'Cheap and quick to enlist. Their shoulder rockets are the best answer to aircraft.' },
  assault: { name: 'Assault Troops', cls: 'foot', from: 'barracks', at: 3, atk: 24, hp: 175, def: 16, range: 2.1, cd: 0.9, speed: 1.35, cost: { gold: 130, food: 190, iron: 40 }, time: 9, desc: 'Armoured breachers with heavy guns. They charge in and hit hard up close.' },
  tank: { name: 'Tank', cls: 'armour', from: 'tank', at: 1, atk: 32, hp: 250, def: 26, range: 3.4, cd: 1.5, speed: 1.05, cost: { gold: 150, iron: 150, oil: 50 }, time: 10, desc: 'A dependable front line that rolls over foot soldiers.' },
  artillery: { name: 'Artillery', cls: 'armour', from: 'tank', at: 3, atk: 62, hp: 120, def: 8, range: 8, cd: 2.8, speed: 0.8, splash: 1.3, cost: { gold: 200, iron: 170, oil: 80 }, time: 13, desc: 'Shells land anywhere on the field and hit everyone nearby. Keep it behind your tanks.' },
  heavy: { name: 'Heavy Tank', cls: 'armour', from: 'tank', at: 5, atk: 58, hp: 460, def: 44, range: 3.2, cd: 1.9, speed: 0.75, cost: { gold: 300, iron: 340, oil: 130 }, time: 18, desc: 'Slow, thick-skinned and very hard to stop.' },
  heli: { name: 'Helicopter', cls: 'air', from: 'hangar', at: 1, atk: 33, hp: 190, def: 12, range: 3.3, cd: 1.1, speed: 1.7, cost: { gold: 230, iron: 140, oil: 150 }, time: 14, desc: 'Fast gunship that hunts tanks and artillery.' },
  jet: { name: 'Fighter Jet', cls: 'air', from: 'hangar', at: 4, atk: 78, hp: 175, def: 10, range: 4.6, cd: 1.9, speed: 2.5, cost: { gold: 340, iron: 200, oil: 280 }, time: 20, desc: 'The hardest hitter in the air. Lethal to armour, fragile against massed infantry.' },
};
export const UNIT_ORDER = ['infantry', 'assault', 'tank', 'artillery', 'heavy', 'heli', 'jet'];
export const RANKS = ['Recruit', 'Regular', 'Veteran', 'Elite', 'Vanguard', 'Ironclad', 'Champion', 'Warlord', 'Legend', 'Immortal'];

/** Research: per = effect per level. Keys in `gives` are read by bonus(). */
const t = (id, cat, name, desc, gives, per, max, lab, base, time, req, unit = '%') => ({ id, cat, name, desc, gives, per, max, lab, base, time, req, unit });
export const RESEARCH_CATS = { attack: 'Attack', defense: 'Defense', health: 'Troop health', production: 'Production', construction: 'Construction', training: 'Training', marching: 'Marching' };
export const RESEARCH = [
  t('ballistics', 'attack', 'Ballistics', 'Better barrels for every unit.', ['atk'], 4, 10, 1, { gold: 220, iron: 140 }, 14, null),
  t('footAtk', 'attack', 'Close combat', 'Foot units deal more damage.', ['atk.foot'], 6, 5, 2, { gold: 300, food: 260 }, 20, 'ballistics'),
  t('armourAtk', 'attack', 'Piercing shells', 'Tanks and artillery deal more damage.', ['atk.armour'], 6, 5, 4, { gold: 460, iron: 420 }, 34, 'footAtk'),
  t('airAtk', 'attack', 'Guided missiles', 'Aircraft deal more damage.', ['atk.air'], 6, 5, 6, { gold: 900, oil: 700 }, 60, 'armourAtk'),
  t('plating', 'defense', 'Composite plating', 'Every unit takes less damage.', ['def'], 6, 10, 1, { gold: 200, iron: 200 }, 14, null),
  t('towers', 'defense', 'Tower gunnery', 'Defensive towers hit harder and last longer.', ['tower'], 12, 5, 2, { gold: 260, iron: 260 }, 20, 'plating'),
  t('rations', 'health', 'Field rations', 'Every unit has more health.', ['hp'], 4, 10, 1, { gold: 180, food: 240 }, 14, null),
  t('medics', 'health', 'Combat medics', 'Wounded units recover faster.', ['heal'], 8, 5, 2, { gold: 240, food: 320 }, 20, 'rations'),
  t('mining', 'production', 'Deep mining', 'Gold and iron mines produce more.', ['make.gold', 'make.iron'], 6, 10, 1, { gold: 180, iron: 120 }, 12, null),
  t('agronomy', 'production', 'Crop rotation', 'Farms produce more.', ['make.food'], 8, 5, 1, { gold: 160, food: 160 }, 12, 'mining'),
  t('drilling', 'production', 'Offshore drilling', 'Refineries produce more.', ['make.oil'], 8, 5, 2, { gold: 280, oil: 120 }, 20, 'agronomy'),
  t('engineering', 'construction', 'Engineering corps', 'Buildings finish sooner.', ['build'], 5, 10, 1, { gold: 220, iron: 180 }, 14, null),
  t('prefab', 'construction', 'Prefab parts', 'Buildings cost less.', ['buildCost'], 3, 5, 3, { gold: 420, iron: 360 }, 30, 'engineering'),
  t('drills', 'training', 'Drill sergeants', 'Units train faster.', ['train'], 6, 10, 1, { gold: 200, food: 200 }, 14, null),
  t('supply', 'training', 'Supply contracts', 'Units cost less to recruit.', ['trainCost'], 4, 5, 3, { gold: 420, food: 360 }, 30, 'drills'),
  t('hold', 'marching', 'Larger holds', 'Send one more unit on every march.', ['squad'], 1, 3, 2, { gold: 500, oil: 220 }, 30, null, ' unit'),
  t('turbines', 'marching', 'Turbine tuning', 'Marches travel faster.', ['march'], 10, 5, 3, { gold: 420, oil: 320 }, 30, 'hold'),
];

/** Land. The base is an 18×18 grid cut by roads into nine blocks. */
export const GRID = 18, ROADS = [6, 11];
export const BLOCKS = [[0, 5], [7, 10], [12, 17]];
export const PLOTS = {
  '0,2': { name: 'West meadow', hq: 1, cost: {} }, '1,2': { name: 'South gate', hq: 1, cost: {} }, '2,1': { name: 'East works', hq: 1, cost: {} },
  '2,0': { name: 'Lookout rise', hq: 4, cost: { gold: 2200, food: 1500 } }, '0,1': { name: 'Pine row', hq: 5, cost: { gold: 4200, food: 2800 } },
  '1,0': { name: 'North ridge', hq: 7, cost: { gold: 9500, food: 7000 } }, '0,0': { name: 'Old forest', hq: 9, cost: { gold: 21000, food: 16000 } },
};
export const FIELD = { x: 12, z: 12, n: 6 };

export const ITEMS = {
  speed5: { name: '5 min speed-up', secs: 300, desc: 'Cuts five minutes from a timer.' }, speed30: { name: '30 min speed-up', secs: 1800, desc: 'Cuts thirty minutes from a timer.' },
  can: { name: 'Energy can', energy: 30, desc: 'Restores 30 energy.' }, crate: { name: 'Supply crate', desc: 'Opens into gold, food, iron and oil that scale with your headquarters.' },
};
export const VIP_AT = [0, 60, 180, 400, 800, 1500, 2600, 4200, 6500, 10000];
export const VIP_PERKS = [[1, '+5% resource production per VIP level'], [1, '+5 maximum energy per VIP level'], [2, '−2% construction time per VIP level'], [3, 'A third construction crew']];
export const xpFor = (lv) => Math.round(90 * Math.pow(lv, 1.55));

export const RIVALS = ['Baron Kestrel', 'Marshal Voss', 'Iron Magda', 'Colonel Drake', 'The Tallyman', 'Red Osprey', 'General Sable', 'Captain Thorne'];
export const AVATARS = ['rook', 'vale', 'halloran', 'finch', 'okoro', 'reyes'];

/** Alliances are run by AI commanders; the player can join one or found their own. */
export const ALLIANCES = [
  { id: 'gulls', tag: 'GUL', name: 'Storm Gulls', color: '#3aa0d8', motto: 'First over the water.', perk: ['march', 10], perkText: '+10% march speed', power: 184000 },
  { id: 'anvil', tag: 'ANV', name: 'Anvil Pact', color: '#d9862f', motto: 'Hit us. See what breaks.', perk: ['def', 8], perkText: '+8% unit defense', power: 221000 },
  { id: 'harvest', tag: 'HRV', name: 'Harvest League', color: '#5daa45', motto: 'Full stores win wars.', perk: ['make', 10], perkText: '+10% resource production', power: 156000 },
  { id: 'lantern', tag: 'LAN', name: 'Lantern Watch', color: '#a25bc4', motto: 'Someone is always awake.', perk: ['build', 8], perkText: '−8% construction time', power: 173000 },
];
export const ALLY_NAMES = ['Sorrel', 'Kofi_77', 'NightHeron', 'Petra M', 'Bulldozer', 'Yuki', 'OldSalt', 'Marisol', 'Tundra', 'Dekker', 'Priya V', 'Gravel'];
export const COIN_SHOP = [
  { id: 'speed5', cost: 40, give: { items: { speed5: 1 } } }, { id: 'speed30', cost: 180, give: { items: { speed30: 1 } } }, { id: 'can', cost: 90, give: { items: { can: 1 } } }, { id: 'crate', cost: 120, give: { items: { crate: 1 } } }, { id: 'gems', cost: 240, give: { diamonds: 40 } },
];
export const GEM_SHOP = [
  { id: 'energy', cost: 30, give: { energy: 50 }, name: '50 energy' }, { id: 'speed5', cost: 15, give: { items: { speed5: 1 } } }, { id: 'speed30', cost: 70, give: { items: { speed30: 1 } } }, { id: 'crate', cost: 40, give: { items: { crate: 1 } } },
];
export const LOGIN = [{ gold: 600, food: 600 }, { items: { speed5: 3 } }, { diamonds: 40 }, { items: { crate: 2 } }, { iron: 1500, oil: 900 }, { items: { speed30: 2, can: 1 } }, { diamonds: 120, vip: 40 }];
