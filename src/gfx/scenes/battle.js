import { clamp, fbm, lerp, place, smooth } from '../math.js';
import { build, hex, MAT } from '../mesh.js';
import { project } from '../renderer.js';
import { heightMesh, paintLand, scatter, shoreField } from '../terrain.js';
import { Particles } from '../particles.js';
import { unitModel } from '../models/units.js';
import { buildingModel } from '../models/buildings.js';
import { bush, jeep, oak, pine, rock, site } from '../models/props.js';
import { crates, P, sandbags } from '../models/kit.js';
import { bar, Floaters, levelPill, text } from '../overlay.js';
import { partMatrix } from './anim.js';
import { TEAL, UNIT_TEAL } from './base.js';
import { RAIDER } from './world.js';

const river = (z) => -11.5 + Math.sin(z * 0.3) * 1.2;
const height = (x, z) => { const q = Math.max(Math.abs(x) - 5.6, (Math.abs(z) - 13.5) * 0.8, 0); let h = (fbm(x * 0.4, z * 0.4, 8, 3) - 0.5) * 0.14 + 0.03 + smooth(0, 7, q) * (0.3 + fbm(x * 0.17, z * 0.17, 19, 4) * 4.4); return Math.min(h, -0.8 + smooth(1, 4, Math.abs(x - river(z))) * 7); };
let cache;
function land() {
  if (cache) return cache; const paint = paintLand({ snow: 4.6, rockAt: 0.3, beach: -0.1 });
  const terrain = heightMesh({ h: height, x0: -24, x1: 24, step: 0.42, facet: 1.2, paint: (x, z, y, s) => { const c = paint(x, z, y + 0.3, s), road = smooth(1.5, 0.8, Math.abs(x - Math.sin(z * 0.35) * 0.5)) * 0.75 * smooth(18, 14, Math.abs(z)); return [lerp(c[0], 0.78, road), lerp(c[1], 0.66, road), lerp(c[2], 0.44, road)]; } });
  const props = build((m) => { scatter(9, 1500, (r, i) => { const x = -23 + r() * 46, z = -23 + r() * 46, h = height(x, z); if (h < -0.05 || (Math.abs(x) < 6 && Math.abs(z) < 14)) { if (Math.abs(x) > 4.8 && Math.abs(x) < 6 && h > 0 && i % 4 === 0) (i % 8 ? bush : rock)(m, x, h, z, 0.25 + r() * 0.3 + (i % 8 ? 0.6 : 0)); return; } if (h > 3.6 || r() > 0.62) return; (fbm(x * 0.3, z * 0.3, 3, 2) > 0.5 ? pine : oak)(m, x, h - 0.05, z, 0.8 + r() * 0.6, i); }); for (const [x, z] of [[-3.6, 7.6], [3.6, 7.6]]) { m.at(x, 0.03, z, () => sandbags(m, 0, 0, 1.3, 7)); } 
    // what is left of earlier fights: craters, tank traps, a wreck, broken walls
    for (const [x, z, r] of [[-2.6, 0.6, 0.7], [2.9, 1.9, 0.55], [1.4, -2.2, 0.62], [-3.9, -3.4, 0.5], [4.2, -1.2, 0.45], [-1.2, 4.6, 0.4]]) { const y = height(x, z); m.cyl(x, y - 0.01, z, r, r * 0.8, 0.09, '#a08458', { n: 11, top: '#6f5a3e' }); m.cyl(x, y + 0.081, z, r * 0.55, r * 0.55, 0.004, '#4e4030', { n: 9 }); }
    for (const [x, z] of [[-4.6, 1.8], [-4.9, 0.7], [4.9, 0.4], [4.6, -2.6], [-4.7, -1.6], [5.4, 3.2]]) m.at(x, height(x, z) + 0.2, z, () => m.yaw(x * 3, () => { for (const a of [0.62, -0.62]) m.roll(a, () => m.box(0, -0.33, 0, 0.09, 0.72, 0.09, P.steelD)); m.pitch(1.0, () => m.box(0, -0.33, 0, 0.09, 0.72, 0.09, P.steel)); }));
    m.at(-4.2, height(-4.2, 3.6), 3.6, () => m.yaw(0.9, () => { m.box(0, 0, 0, 0.62, 0.22, 0.95, '#4b4440'); m.roll(0.16, () => { m.box(0.05, 0.2, -0.05, 0.42, 0.17, 0.42, '#5a504a'); m.tube(0.05, 0.27, 0.4, 0.035, 0.5, '#39332f'); }); }));
    for (const [x, z, w] of [[5.6, 7.6, 1.1], [-4.8, -5.2, 1.5], [3.9, -4.6, 0.9]]) m.at(x, height(x, z) - 0.03, z, () => m.yaw(x * 0.7, () => { m.box(0, 0, 0, w, 0.5, 0.16, P.cream, { top: P.conc }); m.box(w * 0.62, 0, 0, w * 0.3, 0.28, 0.16, P.creamD); m.box(w * 0.9, 0, 0.12, 0.2, 0.14, 0.18, P.concD); }));
    crates(m, -4.5, 0.05, 8.2); crates(m, 4.3, 0.05, 8.4); for (const [x, z] of [[-3.4, -7.4], [3.4, -7.6]]) m.at(x, 0.03, z, () => sandbags(m, 0, 0, 1.3, 7)); });
  cache = { terrain, props, field: shoreField(height, -26, 52, -0.28, 5), water: build((m) => m.quad(0, 0, 0, 120, 120, '#1c7f92')) }; return cache;
}
const strikeRing = build((m) => { m.ring(0, 0, 0, 0.9, 1, '#ffffff', { mat: MAT.glow, n: 40 }); m.ring(0, 0, 0, 0.4, 0.46, '#ffffff', { mat: MAT.glow, n: 24 }); });
const bomber = () => unitModel('jet', 8);

export const warmBattle = () => { land(); };
export class BattleScene {
  constructor(ui, sfx) { this.ui = ui; this.sfx = sfx; this.cam = { target: [0, 0, 0.3], yaw: 0.3, pitch: 0.84, fov: 0.55, dist: 30 }; this.min = 15; this.max = 46; }
  /** b: {sim, kind, title}. The fight starts after a short countdown the HUD shows. */
  start(b) { this.b = b; this.sim = b.sim; this.t = 0; this.speed = 1; this.intro = 1.9; this.acc = 0; this.part = new Particles(); this.float = new Floaters(); this.vis = new Map(); this.shake = 0; this.done = 0; this.told = false; this.fly = null; this.runs = []; this.user = false; this.fit = false; }
  enter(w, h) { const a = w / h; this.cam.dist = this.home = clamp((a < 0.8 ? 9.3 : 21) / (2 * Math.tan(0.275) * a), 17, 40); this.cam.target = [0, 0, a < 0.8 ? 0.4 : 0.8]; }
  dispose() {}
  height(u) { return u.cls === 'air' ? 1.15 : 0; }
  frame(dt, t, w, h) {
    const L = land(), items = [], sim = this.sim; this.t += dt; this.w = w; this.h = h; if (this.intro > 0) this.intro -= dt; else if (!sim.over) { this.acc += dt * this.speed; while (this.acc > 1 / 60) { this.acc -= 1 / 60; sim.step(1 / 60); this.events(sim.events.splice(0)); if (sim.over) break; } } else { this.done += dt; if (this.done > 1.5 && !this.told) { this.told = true; this.ui.finished(sim.over); } }
    items.push({ mesh: L.terrain, m: place(0, 0, 0) }, { mesh: L.props, m: place(0, 0, 0) }); const add = (md, x, y, z, yaw, k, o = {}) => { items.push({ mesh: md.body, m: place(x, y, z, yaw, k), ...o }); for (const p of md.parts) items.push({ mesh: p.mesh, m: partMatrix(p, x, y, z, yaw, k, this.t, o), ...o }); };
    const raid = this.b.ref.raid, foe = this.b.tint || RAIDER; add(site(raid ? 'camp' : this.b.kind === 'base' ? 'base' : this.b.kind === 'tower' ? 'tower' : 'camp', 2), 0, height(0, -11.2) + 0.12, -11.2, 0, this.b.kind === 'base' ? 1.5 : 1.35, { tint: foe }); if (raid) { add(buildingModel('hq', 5), 0, 0, 11.8, 0, 1, { tint: TEAL }); } else { add(jeep(), -2.6, 0.03, 9.6, 2.8, 1, { tint: TEAL }); add(jeep(), 2.8, 0.03, 9.3, 3.4, 1, { tint: TEAL }); }
    const slide = smooth(0, 1.3, 1.9 - Math.max(0, this.intro));
    for (const u of sim.units) {
      const v = this.vis.get(u.i) || { kick: 0, hit: 0, shown: u.hp }; this.vis.set(u.i, v); v.kick *= Math.exp(-dt * 9); v.hit = Math.max(0, v.hit - dt * 5); v.shown += (u.hp - v.shown) * (1 - Math.exp(-dt * 7)); const dead = u.dead ? sim.t - u.dead + (sim.over ? this.done : 0) : 0; if (dead > 3.2) continue; const z = u.z + (1 - slide) * (u.side ? -5 : 5) * (u.type === 'gunner' ? 0 : 1), fly = this.height(u); let y = 0.06 + fly * 0.9 - (dead > 1.6 ? (dead - 1.6) * 0.4 : 0); if (u.dead && fly) y = Math.max(0, fly - dead * dead * 3); if (u.moving && u.cls === 'foot') y += Math.abs(Math.sin(this.t * 11 + u.i)) * 0.05;
      const md = unitModel(u.type, u.level), body = u.target && !u.moving ? u.yaw : u.yaw; add(md, u.x, y + 0.03, z, body + (u.dead ? 0.3 : 0), u.type === 'gunner' ? 1 : 1.3, { tint: u.side ? foe.map((v) => v * 0.85 + 0.12) : UNIT_TEAL, kick: v.kick * 0.12, aim: 0, flash: u.dead ? [0.09, 0.08, 0.08, 0.8] : v.hit > 0 ? [1, 1, 1, v.hit * 0.55] : undefined }); if (u.dead && dead < 2 && Math.random() < dt * 9) this.part.smoke(u.x, 0.3, u.z, 0.17, '#4a4643', 0.6); if (u.moving && u.cls === 'armour' && Math.random() < dt * 4) this.part.add({ x: u.x, y: 0.1, z: u.z, c: '#d9c08c', a0: 0.35, s: 0.12, grow: 0.25, vy: 0.2, life: 0.7 }); if (!u.dead && u.side === 0 && sim.rallyT > 0 && Math.random() < dt * 6) this.part.add({ x: u.x + (Math.random() - 0.5) * 0.6, y: 0.1 + fly, z: u.z + (Math.random() - 0.5) * 0.6, vy: 1.4, c: '#ffd23f', add: true, s: 0.08, life: 0.6 });
    }
    for (const s of sim.shots) { const k = s.t / s.d, x = lerp(s.x, s.u.x, k), z = lerp(s.z, s.u.z, k), a0 = this.height(s.src) + 0.42, b0 = this.height(s.u) + 0.35, arc = s.src.splash ? 3.4 : ['heli', 'jet'].includes(s.src.type) || s.src.type === 'infantry' && s.u.cls === 'air' ? 0.25 : 0, y = lerp(a0, b0, k) + Math.sin(k * Math.PI) * arc, big = s.src.splash ? 0.2 : ['tank', 'heavy', 'gunner', 'jet'].includes(s.src.type) ? 0.17 : 0.1; this.part.add({ x, y, z, c: s.src.side ? '#ff9a5c' : '#ffe27a', add: true, s: big * 1.5, life: 0.07 }); if (arc && Math.random() < 0.8) this.part.add({ x, y, z, c: '#e9e4da', a0: 0.4, s: 0.07, grow: 0.2, life: 0.5 }); }
    for (const r of this.runs) { r.t += dt * this.speed; const k = r.t / 1.4, z = 11 - k * 26; add(bomber(), r.x + (k - 0.5) * 1.2, 3.1, z, Math.PI, 2, { tint: TEAL }); } this.runs = this.runs.filter((r) => r.t < 1.4); if (sim.strike) items.push({ mesh: strikeRing, m: place(sim.strike.x, 0.12, sim.strike.z, 0, 2.1), alpha: 0.8, flash: [1, 0.35, 0.15, 1], noShadow: true });
    { // camera drifts with the fighting and leans in as the lines meet
      const l = sim.units.filter((u) => u.hp > 0); if (l.length && this.intro <= 0 && !this.user) { const zs = l.map((u) => u.z), xs = l.map((u) => u.x), lo = Math.min(...zs), hi = Math.max(...zs), e = 1 - Math.exp(-dt * 1.3), want = this.home * clamp(0.62 + (hi - lo) * 0.036, 0.74, 1); this.cam.target[2] += ((lo + hi) / 2 + 0.5 - this.cam.target[2]) * e; this.cam.target[0] += ((Math.min(...xs) + Math.max(...xs)) / 2 * 0.6 - this.cam.target[0]) * e; this.cam.dist += (want - this.cam.dist) * e; }
    }
    this.part.step(dt * Math.min(2, this.speed)); this.shake *= Math.exp(-dt * 7); const c = this.cam, sh = this.b.shake === false ? 0 : this.shake; const cam = { ...c, target: [c.target[0] + (Math.random() - 0.5) * sh, c.target[1], c.target[2] + (Math.random() - 0.5) * sh], dist: c.dist * (1 + Math.max(0, this.intro) * 0.09) }; c.view = null; const out = { cam, items, water: { mesh: L.water, m: place(0, -0.28, 0), field: L.field }, particles: this.part.list, time: this.t, shadowSize: 15 }; this.rc = cam; return out;
  }
  events(l) { for (const e of l) { if (e.k === 'fire') { const v = this.vis.get(e.u.i); if (v) v.kick = 1; const m = unitModel(e.u.type, e.u.level).muzzle[0] || [0, 0.3, 0.4], c = Math.cos(e.u.yaw), s = Math.sin(e.u.yaw), x = e.u.x + m[0] * c + m[2] * s, z = e.u.z - m[0] * s + m[2] * c, y = m[1] + this.height(e.u) * 0.9, big = e.u.cls === 'armour' ? 0.42 : 0.24; this.part.add({ x, y, z, c: '#fff0b0', add: true, s: big, life: 0.09 }); if (e.u.cls === 'armour') this.part.smoke(x, y, z, 0.08, '#d8d2c6', 0.4); this.sfx?.(e.u.cls === 'armour' ? 'cannon' : 'shot'); }
    if (e.k === 'hit') { const v = this.vis.get(e.u.i); if (v) v.hit = 1; const y = this.height(e.u) + 0.35; this.part.sparks(e.x, y, e.z, 4, '#ffc46b'); const n = this.vis.get(e.u.i); if (!n.last || this.t - n.last > 0.16) { n.last = this.t; this.float.add({ x: e.u.x, y: y + 0.6, z: e.u.z, dx: (Math.random() - 0.5) * 26, text: String(e.d), size: e.m > 1 ? 17 : 13, color: e.m > 1 ? '#ffe14f' : e.u.side ? '#fff' : '#ffb3a3', life: 0.75, rise: 26 }); } }
    if (e.k === 'die') { this.part.burst(e.u.x, 0.35 + this.height(e.u) * 0.5, e.u.z, 1); this.shake = Math.min(0.5, this.shake + 0.16); this.sfx?.('boom'); } if (e.k === 'boom') { this.part.burst(e.x, 0.25, e.z, e.big ? 1.9 : 0.85); this.shake = Math.min(0.7, this.shake + (e.big ? 0.5 : 0.08)); this.sfx?.(e.big ? 'boom' : 'cannon'); }
    if (e.k === 'cast') { if (e.id === 'strike') this.runs.push({ x: this.sim.strike?.x || 0, t: 0 }); if (e.id === 'repair') for (const u of this.sim.alive(0)) this.part.shine(u.x, this.height(u) + 0.1, u.z, '#7df59a', 10, 0.35); if (e.id === 'rally') for (const u of this.sim.alive(0)) this.part.shine(u.x, this.height(u) + 0.1, u.z, '#ffd23f', 8, 0.35); this.sfx?.('skill'); } } }
  overlay(c, dt, w, h) { const cam = this.rc; if (!cam?.vp) return; const pr = (p) => project(cam, p, w, h), k = clamp(this.home / this.cam.dist, 0.8, 1.25); for (const u of this.sim.units) { if (u.dead) continue; const v = this.vis.get(u.i), p = pr([u.x, this.height(u) + (u.type === 'gunner' ? 1.2 : 0.95), u.z]); if (this.intro > 1.2) continue; bar(c, p.x + 5, p.y, 32 * k, 5.5 * k, v.shown / u.maxHp, u.side ? '#f0583c' : '#62d66b'); levelPill(c, p.x - 17 * k, p.y, u.level, 0.62 * k, u.side ? '#8d2430' : '#17697a'); } this.float.draw(c, dt, pr); if (this.intro > 0) { const s = this.intro > 0.5 ? 'Ready' : 'Fight!'; text(c, s, w / 2, h * 0.42, { size: 46 + (this.intro % 0.5) * 14, color: '#ffd23f', w: 9, a: clamp(this.intro * 3, 0, 1) }); } }
  down() { this.user = true; return false; } move() {} up() {} tap() {}
  bounds() { const t = this.cam.target; t[0] = clamp(t[0], -4, 4); t[2] = clamp(t[2], -5, 5); }
}
