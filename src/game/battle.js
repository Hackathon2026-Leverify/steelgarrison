import { UNITS } from './config.js';
import { GUNNER, unitStats } from './rules.js';
import { rng } from '../gfx/math.js';

export const SKILLS = {
  strike: { name: 'Air strike', desc: 'Bombs the thickest enemy group', charge: 9, each: 16 },
  repair: { name: 'Field repair', desc: 'Restores 25% health to every unit', charge: 12, each: 20 },
  rally: { name: 'Rally', desc: 'Your units fire 60% faster for 6 seconds', charge: 6, each: 18 },
};
const FIELD_X = 4.6, START_Z = 6.6;

/** Fixed-step battle. The same seed and the same skill timing always give the same result. */
export class Battle {
  constructor({ state, mine, foes, seed = 1, towers = [] }) {
    this.r = rng(seed); this.t = 0; this.events = []; this.shots = []; this.over = null; this.rallyT = 0;
    this.cool = { strike: SKILLS.strike.charge, repair: SKILLS.repair.charge, rally: SKILLS.rally.charge };
    this.units = [...this.deploy(mine, 0, state), ...this.deploy(foes, 1, null)];
    towers.forEach((l, i) => { const k = Math.pow(1.46, l - 1) * (1 + (state ? state.towerBonus || 0 : 0) / 100); this.units.push(this.ent({ type: 'gunner', level: l }, 0, i % 2 ? 3.9 + (i >> 1) * 0.2 : -3.9 - (i >> 1) * 0.2, 5.4 - (i >> 1) * 1.5, { atk: GUNNER.atk * k, hp: GUNNER.hp * k, def: GUNNER.def })); });
    this.units.forEach((u, i) => { u.i = i; });
    this.max = [0, 1].map((k) => this.units.filter((u) => u.side === k).reduce((a, u) => a + u.maxHp, 0));
  }
  ent(u, side, x, z, st) { const d = UNITS[u.type] || GUNNER; return { ref: u.id ?? null, type: u.type, level: u.level, side, x, z, yaw: side ? 0 : Math.PI, hp: st.hp, maxHp: st.hp, atk: st.atk, def: st.def, cls: d.cls, range: d.range, cd: d.cd, speed: d.speed, splash: d.splash || 0, wait: this.r() * d.cd, dead: 0, dealt: 0 }; }
  deploy(list, side, state) {
    const row = (u) => ({ gunner: 0, heavy: 0, tank: 0, assault: 0, infantry: 1, heli: 2, jet: 2, artillery: 2 }[u.type]), rows = [[], [], []]; list.forEach((u) => rows[row(u)].push(u));
    const out = []; rows.forEach((q, k) => q.forEach((u, i) => {
      const gap = Math.min(1.7, (FIELD_X * 2) / Math.max(1, q.length)), x = (i - (q.length - 1) / 2) * gap, z = START_Z - 2.0 + k * 1.15;
      const st = u.type === 'gunner' ? { atk: GUNNER.atk * Math.pow(1.46, u.level - 1), hp: GUNNER.hp * Math.pow(1.46, u.level - 1), def: GUNNER.def } : unitStats(state, u.type, u.level);
      out.push(this.ent(u, side, x + (this.r() - 0.5) * 0.15, side ? -z : z, st));
    })); return out;
  }
  alive(side) { return this.units.filter((u) => u.side === side && u.hp > 0); }
  share(side) { return this.alive(side).reduce((a, u) => a + u.hp, 0) / this.max[side]; }
  mult(a, b) { return { foot: 'air', armour: 'foot', air: 'armour' }[a] === b ? 1.45 : { foot: 'air', armour: 'foot', air: 'armour' }[b] === a ? 0.72 : 1; }
  hurt(src, u, dmg, x, z) {
    if (u.hp <= 0) return; const m = src.cls ? this.mult(src.cls, u.cls) : 1, d = Math.max(1, Math.round(dmg * m * (100 / (100 + u.def)) * (0.9 + this.r() * 0.2)));
    u.hp -= d; src.dealt = (src.dealt || 0) + d; this.events.push({ k: 'hit', u, d, m, x: x ?? u.x, z: z ?? u.z });
    if (u.hp <= 0) { u.hp = 0; u.dead = this.t || 0.001; this.events.push({ k: 'die', u }); }
  }
  cast(id) {
    if (this.over || this.cool[id] > 0) return false; this.cool[id] = SKILLS[id].each; const me = this.alive(0), en = this.alive(1);
    if (id === 'rally') this.rallyT = 6;
    if (id === 'repair') me.forEach((u) => { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.25); });
    if (id === 'strike' && en.length) { const c = en.reduce((b, u) => { const n = en.filter((q) => Math.hypot(q.x - u.x, q.z - u.z) < 2).length; return n > b.n ? { n, u } : b; }, { n: 0, u: en[0] }).u, avg = this.units.filter((u) => u.side === 0).reduce((a, u) => a + u.atk, 0) / Math.max(1, this.units.filter((u) => u.side === 0).length); this.strike = { x: c.x, z: c.z, at: this.t + 0.7, dmg: avg * 3.2 }; }
    this.events.push({ k: 'cast', id, at: this.strike }); return true;
  }
  step(dt) {
    if (this.over) return; this.t += dt; this.rallyT = Math.max(0, this.rallyT - dt); for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - dt);
    if (this.strike && this.t >= this.strike.at) { const s = this.strike; this.strike = null; this.events.push({ k: 'boom', x: s.x, z: s.z, big: 1 }); for (const u of this.alive(1)) if (Math.hypot(u.x - s.x, u.z - s.z) < 2.1) this.hurt((this.air ||= { dealt: 0 }), u, s.dmg); }
    for (const p of this.shots) { p.t += dt; if (p.t >= p.d) { p.done = 1; const { u, src } = p; if (src.splash) { this.events.push({ k: 'boom', x: p.tx, z: p.tz }); for (const q of this.alive(1 - src.side)) if (Math.hypot(q.x - p.tx, q.z - p.tz) < src.splash) this.hurt(src, q, src.atk * (q === u ? 1 : 0.55)); } else this.hurt(src, u, src.atk); } }
    this.shots = this.shots.filter((p) => !p.done);
    for (const u of this.units) {
      if (u.hp <= 0) continue; const foes = this.alive(1 - u.side); if (!foes.length) break;
      let best = null, bs = 1e9; for (const f of foes) { const s = Math.hypot(f.x - u.x, f.z - u.z) - (this.mult(u.cls, f.cls) > 1 ? 1.3 : 0) - (u.target === f ? 0.8 : 0); if (s < bs) { bs = s; best = f; } }
      u.target = best; const dx = best.x - u.x, dz = best.z - u.z, d = Math.hypot(dx, dz) || 0.01, want = Math.atan2(dx, dz); let a = want - u.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); u.yaw += Math.max(-4 * dt, Math.min(4 * dt, a)); u.moving = false;
      if (d > u.range) { const sp = u.speed * dt; u.x += (dx / d) * sp; u.z += (dz / d) * sp; u.moving = u.speed > 0; } else { u.wait -= dt * (u.side === 0 && this.rallyT > 0 ? 1.6 : 1); if (u.wait <= 0) { u.wait = u.cd; const fly = u.splash ? 0.9 : Math.max(0.09, d / 13); this.shots.push({ src: u, u: best, x: u.x, z: u.z, tx: best.x, tz: best.z, t: 0, d: fly }); this.events.push({ k: 'fire', u, to: best }); } }
      for (const o of this.units) if (o !== u && o.hp > 0 && (o.cls === 'air') === (u.cls === 'air')) { const ex = u.x - o.x, ez = u.z - o.z, e = Math.hypot(ex, ez); if (e < 0.72 && e > 0.001 && u.speed) { u.x += (ex / e) * (0.72 - e) * 0.3; u.z += (ez / e) * (0.72 - e) * 0.3; } }
      u.x = Math.max(-5.2, Math.min(5.2, u.x)); u.z = Math.max(-7.5, Math.min(7.5, u.z));
    }
    if (!this.alive(1).length) this.end(true); else if (!this.alive(0).length || this.t > 90) this.end(false);
  }
  end(win) { this.over = { win, time: this.t, left: this.share(0), down: this.units.filter((u) => u.side === 0 && u.ref != null && u.hp <= 0).map((u) => u.ref), killed: this.units.filter((u) => u.side === 1 && u.hp <= 0).length, foes: this.units.filter((u) => u.side === 1).length, dealt: Math.round(this.units.filter((u) => u.side === 0).reduce((a, u) => a + u.dealt, this.air?.dealt || 0)) }; }
  /** Plays to the end at once, casting skills as they charge. */
  finish() { while (!this.over) { for (const k of ['rally', 'strike']) if (this.cool[k] <= 0) this.cast(k); if (this.cool.repair <= 0 && this.share(0) < 0.75) this.cast('repair'); this.step(0.05); this.events.length = 0; } return this.over; }
}
