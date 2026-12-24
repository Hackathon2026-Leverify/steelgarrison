import { BUILDINGS, FIELD, GRID, PLOTS, BLOCKS } from '../../game/config.js';
import * as R from '../../game/rules.js';
import * as G from '../../game/store.js';
import { clamp, fbm, lerp, place, rng, smooth } from '../math.js';
import { build, MAT } from '../mesh.js';
import { hitBox, onPlane, project, ray } from '../renderer.js';
import { heightMesh, paintLand, scatter, shoreField, GROUND } from '../terrain.js';
import { Particles } from '../particles.js';
import { buildingModel, scaffold } from '../models/buildings.js';
import { unitModel } from '../models/units.js';
import { bush, gull, jeep, oak, palm, pine, rock, ship, truck } from '../models/props.js';
import { crates, hazard, lamp, P, star, TEAM } from '../models/kit.js';
import { bar, bubble, clock, Floaters, icon, levelPill, short, text } from '../overlay.js';
import { partMatrix } from './anim.js';

export const TEAL = [0.09, 0.5, 0.58];
export const UNIT_TEAL = [0.14, 0.58, 0.66]; // units are small, so they wear a brighter coat
const H = GRID / 2, SEA = -0.3;
const edge = (x, z) => 13.4 + (fbm(x * 0.16 + 9, z * 0.16, 31, 3) - 0.5) * 4 + 9 * smooth(2, -17, (x + z) * 0.7);
/** Island height: a flat compound, soft beaches in front, wooded hills behind. */
export function baseHeight(x, z) {
  const q = Math.pow(x ** 4 + z ** 4, 0.25), e = edge(x, z); let h = smooth(e + 1.5, e - 2.4, q) * 0.86 - 0.88; const back = smooth(-8.5, -15, (x + z) * 0.72);
  if (q > 9.9) { h += smooth(9.9, 12.4, q) * smooth(e, e - 3, q) * (back * (0.6 + 4.6 * Math.pow(fbm(x * 0.2, z * 0.2, 6, 4), 1.35)) + (fbm(x * 0.5, z * 0.5, 12, 2) - 0.5) * 0.35); }
  return h;
}
let landCache;
function land() {
  if (landCache) return landCache; const paint = paintLand({ rockAt: 0.22, snow: 9 });
  const terrain = heightMesh({ h: baseHeight, x0: -28, x1: 28, step: 0.5, facet: 1.4, paint: (x, z, y, sl) => { const q = Math.max(Math.abs(x), Math.abs(z)), c = paint(x, z, y + (q < 10 ? 0.4 : 0), q < 10 ? 0 : sl); if (q < 9.4) { const k = fbm(x * 0.9, z * 0.9, 3, 2); return [lerp(0.52, 0.6, k), lerp(0.68, 0.74, k), lerp(0.32, 0.36, k)]; } return c; } });
  const props = build((m) => {
    // roads
    const asphalt = '#6d7678', line = '#e9e2cb', curb = '#c9c2b1';
    for (const s of [-2.5, 2.5]) { m.quad(s, 0.012, 0.3, 1, 19.4, asphalt); m.quad(0.3, 0.013, s, 19.4, 1, asphalt); }
    for (const s of [-2.5, 2.5]) for (let i = -9; i < 10; i += 0.8) { if (Math.abs(Math.abs(i) - 2.5) < 0.75) continue; m.quad(s, 0.02, i, 0.05, 0.42, line); m.quad(i, 0.02, s, 0.42, 0.05, line); }
    for (const a of [-2.5, 2.5]) for (const b of [-2.5, 2.5]) for (let k = 0; k < 5; k++) { const o = -0.36 + k * 0.18; m.quad(a + o, 0.021, b + 0.72, 0.09, 0.24, line); m.quad(a + o, 0.021, b - 0.72, 0.09, 0.24, line); m.quad(a + 0.72, 0.022, b + o, 0.24, 0.09, line); m.quad(a - 0.72, 0.022, b + o, 0.24, 0.09, line); }
    for (const [a0, a1] of BLOCKS) for (const [b0, b1] of BLOCKS) { const x0 = a0 - H, x1 = a1 + 1 - H, z0 = b0 - H, z1 = b1 + 1 - H, w = x1 - x0, d = z1 - z0; for (const z of [z0, z1]) m.box((x0 + x1) / 2, 0, z, w, 0.05, 0.07, curb, { bev: 0.012 }); for (const x of [x0, x1]) m.box(x, 0, (z0 + z1) / 2, 0.07, 0.05, d, curb, { bev: 0.012 }); }
    // perimeter wall with gates where the roads leave
    const W = 9.42; for (const [side, h] of [['n', 0.62], ['w', 0.62], ['s', 0.3], ['e', 0.3]]) { const seg = (a, b) => { const c = (a + b) / 2, l = b - a; const [x, z, w, d] = { n: [c, -W, l, 0.2], s: [c, W, l, 0.2], w: [-W, c, 0.2, l], e: [W, c, 0.2, l] }[side]; m.box(x, 0, z, w, h, d, P.cream, { top: P.conc }); m.box(x, h * 0.5, z, w + (w > d ? 0 : 0.03), h * 0.2, d + (w > d ? 0.03 : 0), P.T, { mat: TEAM, bev: 0 }); }; for (const [a, b] of [[-W, -3.1], [-1.9, 1.9], [3.1, W]]) { seg(a, b); } for (const g of [-3.1, -1.9, 1.9, 3.1]) { const [x, z] = { n: [g, -W], s: [g, W], w: [-W, g], e: [W, g] }[side]; m.box(x, 0, z, 0.32, h + 0.2, 0.32, P.creamD, { top: P.conc }); m.box(x, h + 0.2, z, 0.12, 0.08, 0.12, P.glow, { mat: MAT.glow }); } }
    for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) { m.cyl(x, 0, z, 0.42, 0.34, 1.05, P.cream, { n: 8 }); m.cyl(x, 1.05, z, 0.36, 0.5, 0.12, P.creamD, { n: 8 }); m.cyl(x, 1.17, z, 0.4, 0.38, 0.22, P.glass, { n: 8, mat: MAT.metal }); m.cyl(x, 1.39, z, 0.54, 0.05, 0.36, P.T, { n: 8, mat: TEAM }); }
    // muster field paving
    m.box(6, -0.02, 6, 5.86, 0.045, 5.86, '#bcb39f', { top: '#cdc4af', bev: 0.012 }); m.ring(6, 0.03, 6, 1.7, 1.78, '#b3a98f', { n: 40 }); star(m, 6, 0.03, 6, 1.5, '#bdb39a', 1, true);
    for (const [x, z] of [[3.08, 3.08], [8.92, 3.08], [3.08, 8.92], [8.92, 8.92], [-2, 2], [2, -2], [-3, 8.9], [-8.9, 3.1]]) lamp(m, x, 0, z, 0.75);
    // pier and quay on the east shore
    for (let i = 0; i < 16; i++) m.box(10.2 + i * 0.5, 0.0, 2.5, 0.46, 0.07, 1.3, i % 3 ? P.wood : '#b57f4a'); for (let i = 0; i < 8; i++) for (const z of [1.95, 3.05]) m.cyl(10.4 + i, -1.2, z, 0.08, 0.08, 1.4, P.woodD, { n: 6 }); m.box(16.8, 0.0, 3.2, 2.2, 0.08, 2.6, P.conc, { top: P.conc }); for (const [x, z] of [[16.1, 4.1], [17.4, 4.2], [17.5, 2.4]]) { crates(m, x, 0.08, z); } m.box(16.9, 0.08, 3.3, 0.6, 0.3, 0.28, P.red); m.box(16.9, 0.38, 3.3, 0.6, 0.3, 0.28, P.yellow); hazard(m, 16.8, 0.085, 1.98, 2.1, 0.12, 14); lamp(m, 15.8, 0.08, 4.4, 0.8);
    // woods, palms, rocks
    scatter(11, 900, (r, i) => { const x = -27 + r() * 54, z = -27 + r() * 54, q = Math.max(Math.abs(x), Math.abs(z)); if (q < 10.2) return; const h = baseHeight(x, z), k = fbm(x * 0.25, z * 0.25, 77, 2), hill = smooth(-8, -14, (x + z) * 0.72); if (h < -0.02 && h > -0.24) { if (i % 5 === 0) palm(m, x, h - 0.03, z, 0.85 + r() * 0.5, r() * 6); else if (i % 7 === 0) rock(m, x, h, z, 0.16 + r() * 0.2); return; } if (h < 0 || (Math.abs(z - 2.5) < 1.1 && x > 0) || (Math.abs(x - 2.5) < 0.9 && z > 0)) return; if (h < 3.4 && r() < 0.35 + k * 0.6 + hill * 0.3) (hill > 0.3 || k > 0.55 ? pine : oak)(m, x, h - 0.04, z, 0.75 + r() * 0.55, i); else if (i % 3 === 0) bush(m, x, h - 0.02, z, 1 + r()); else if (i % 11 === 0) rock(m, x, h, z, 0.2 + r() * 0.25); });
    for (const [x, z, r] of [[12.8, 9.5, 0.7], [-13.5, 10.5, 0.6], [9.6, 14.2, 0.55], [18.5, -4.5, 0.8]]) { const h = baseHeight(x, z); rock(m, x, Math.min(h, -0.2), z, r, '#968c80'); }
  });
  const field = shoreField(baseHeight, -30, 60, SEA, 6);
  landCache = { terrain, props, field, water: build((m) => m.quad(0, 0, 0, 260, 260, '#1c7f92')) }; return landCache;
}
/** Everything that depends on which plots are open and how many parking bays exist. */
function dynamicGround(s) {
  const cap = R.fieldCap(s);
  return build((m) => {
    for (let i = 0; i < 36; i++) { const [x, z] = R.slotPos(i), on = i < cap; if (on) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { m.quad(x + a * 0.36, 0.034, z + b * 0.43, 0.15, 0.03, '#f7f0da'); m.quad(x + a * 0.43, 0.034, z + b * 0.36, 0.03, 0.15, '#f7f0da'); } } else { m.quad(x, 0.031, z, 0.9, 0.9, '#b5ab95'); m.box(x, 0.03, z, 0.56, 0.13, 0.11, P.yellow); m.box(x, 0.032, z, 0.18, 0.135, 0.115, P.dark); } }
    for (const [k] of Object.entries(PLOTS)) {
      const [bx, bz] = k.split(',').map(Number), [x0, x1] = BLOCKS[bx], [z0, z1] = BLOCKS[bz], r = rng(bx * 7 + bz * 31 + 3);
      if (s.plots[k]) { m.quad((x0 + x1 + 1) / 2 - H, 0.016, (z0 + z1 + 1) / 2 - H, x1 - x0 + 0.9, z1 - z0 + 0.9, '#93b45c'); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { if ((x + z) % 2) m.quad(x - H + 0.5, 0.02, z - H + 0.5, 0.98, 0.98, '#9bbd62'); if (r() < 0.12 && !s.buildings.some((b) => { const w = BUILDINGS[b.type].w; return x >= b.x && x < b.x + w && z >= b.z && z < b.z + w; })) { const X = x - H + 0.2 + r() * 0.6, Z = z - H + 0.2 + r() * 0.6; bush(m, X, 0.01, Z, 0.5 + r() * 0.4, r() < 0.5 ? '#79a944' : '#a9c95d'); } } }
      else { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const X = x - H + 0.25 + r() * 0.5, Z = z - H + 0.25 + r() * 0.5, q = r(); if (q < 0.62) pine(m, X, 0, Z, 0.85 + r() * 0.5, Math.floor(r() * 3)); else if (q < 0.8) oak(m, X, 0, Z, 0.8 + r() * 0.4, Math.floor(r() * 3)); else if (q < 0.92) rock(m, X, 0, Z, 0.2 + r() * 0.2); else bush(m, X, 0, Z, 1.2); } }
    }
  });
}
const tile = build((m) => { for (const s of [-1, 1]) { m.quad(s * 0.46, 0, 0, 0.06, 0.98, '#ffffff', MAT.glow); m.quad(0, 0, s * 0.46, 0.98, 0.06, '#ffffff', MAT.glow); } });
const fill = build((m) => m.quad(0, 0, 0, 1, 1, '#ffffff', MAT.glow));
const ring = build((m) => m.ring(0, 0, 0, 0.8, 1, '#ffffff', { mat: MAT.glow, n: 36 }));
const RIDES = [ // looped patrols along the ring road and out to the pier
  { m: truck, v: 1.15, o: 0, p: [[-2.28, -2.28], [-2.28, 2.28], [2.28, 2.28], [2.28, -2.28]] }, { m: jeep, v: 1.6, o: 7, p: [[2.72, -2.72], [2.72, 2.72], [-2.72, 2.72], [-2.72, -2.72]] },
  { m: truck, v: 1.0, o: 3, p: [[15.6, 2.72], [9, 2.72], [2.72, 2.72], [2.72, 8.9], [2.28, 8.9], [2.28, 2.28], [9, 2.28], [15.6, 2.28]] }, { m: jeep, v: 1.4, o: 12, p: [[-8.9, 2.72], [-2.72, 2.72], [-2.72, 8.9], [-2.28, 8.9], [-2.28, 2.28], [-8.9, 2.28]] },
].map((r) => { let L = 0; const seg = r.p.map((a, i) => { const b = r.p[(i + 1) % r.p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = { a, b, l, at: L }; L += l; return s; }); return { ...r, seg, L }; });
const onRide = (r, t) => { let d = (t * r.v + r.o) % r.L; const s = r.seg.find((q) => d < q.at + q.l) || r.seg[0], k = (d - s.at) / s.l; const yaw = Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1]), n = r.seg[(r.seg.indexOf(s) + 1) % r.seg.length], y2 = Math.atan2(n.b[0] - n.a[0], n.b[1] - n.a[1]), left = s.l * (1 - k), q = clamp(1 - left / 0.45, 0, 1) * 0.5; let dy = Math.atan2(Math.sin(y2 - yaw), Math.cos(y2 - yaw)); const prev = r.seg[(r.seg.indexOf(s) + r.seg.length - 1) % r.seg.length], y0 = Math.atan2(prev.b[0] - prev.a[0], prev.b[1] - prev.a[1]), e = clamp(1 - (k * s.l) / 0.45, 0, 1) * 0.5, dp = Math.atan2(Math.sin(y0 - yaw), Math.cos(y0 - yaw)); return [lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k), yaw + dy * q + dp * e]; };

export class BaseScene {
  constructor(ui) {
    this.ui = ui; this.cam = { target: [2.4, 0, 2.7], yaw: Math.PI / 4, pitch: 0.83, fov: 0.45, dist: 50 }; this.fit = false; this.min = 14; this.max = 78;
    this.part = new Particles(); this.float = new Floaters(); this.flights = []; this.t = 0; this.sel = null; this.pop = {}; this.drag = null; this.placing = null; this.vis = {};
    this.off = G.onFx((e) => this.fx(e));
  }
  dispose() { this.off(); }
  enter(w, h) { if (!this.fit) { const a = w / h; this.cam.dist = this.home = clamp((a < 0.8 ? 11.4 : a < 1.3 ? 17 : 27) / (2 * Math.tan(0.225) * a), 26, 62); this.max = this.home * 1.55; this.fit = true; } }
  bounds() { const t = this.cam.target; t[0] = clamp(t[0], -9, 14); t[2] = clamp(t[2], -9, 14); }
  focus(x, z, dist) { this.fly = { x, z, d: dist || Math.min(this.cam.dist, this.home * 0.72), t: 0, from: [...this.cam.target, this.cam.dist] }; }
  focusBuilding(id) { const b = G.S.buildings.find((q) => q.id === id); if (!b) return; const [x, z] = R.cell(b.x, b.z, BUILDINGS[b.type].w), low = 0.06 * this.home; this.focus(x + low * 0.7, z + low * 0.7); }
  posOf(id) { const b = G.S.buildings.find((q) => q.id === id); if (!b) return [0, 0]; return R.cell(b.x, b.z, BUILDINGS[b.type].w); }
  fx(e) {
    const P2 = this.part, rnd = () => Math.random();
    if (e.k === 'collect') { const [x, z] = this.posOf(e.id); this.pop[e.id] = 0.35; P2.shine(x, 0.4, z, { gold: '#ffd54a', food: '#b7e36a', iron: '#cfe3ee', oil: '#ff9a78' }[e.res], 16, 0.5); this.float.add({ x, y: 1.5, z, text: `+${short(e.n)}`, icon: e.res, color: '#fff7d6', size: 17 }); for (let i = 0; i < 6; i++) this.flights.push({ x, z, res: e.res, t: -i * 0.05, dx: (rnd() - 0.5) * 60, dy: (rnd() - 0.5) * 40 }); }
    if (e.k === 'build' || e.k === 'place') { const [x, z] = this.posOf(e.id), b = G.S.buildings.find((q) => q.id === e.id); P2.dust(x, 0, z, BUILDINGS[b.type].w * 0.55); this.pop[e.id] = 0.35; }
    if (e.k === 'built') { const [x, z] = this.posOf(e.id), w = BUILDINGS[e.type].w; this.pop[e.id] = 0.6; P2.shine(x, 0.2, z, '#ffe27a', 34, w * 0.5); P2.dust(x, 0, z, w * 0.6, 18); this.float.add({ x, y: 2, z, text: `Level ${e.level}`, icon: 'up', color: '#d9ffb0', size: 19, life: 1.6 }); }
    if (e.k === 'merge') { const [x, z] = R.slotPos(e.slot); this.pop['u' + e.id] = 0.55; if (!e.quiet) P2.shine(x, 0.1, z, '#ffd94a', 26, 0.4); this.ringFx = { x, z, t: 0 }; this.float.add({ x, y: 1.1, z, text: `Level ${e.level}`, color: '#ffe680', size: 18, life: 1.3 }); }
    if (e.k === 'trained') { const [x, z] = R.slotPos(e.slot); this.pop['u' + e.id] = 0.45; P2.dust(x, 0, z, 0.35, 9); }
    if (e.k === 'drop') this.part.list.length < 700 && this.dropAt && P2.dust(this.dropAt[0], 0, this.dropAt[1], 0.3, 7);
    if (e.k === 'healed') { const u = G.S.units.find((q) => q.id === e.id); if (u) { const [x, z] = R.slotPos(u.slot); P2.shine(x, 0.1, z, '#8df0a0', 12, 0.3); } }
    if (e.k === 'plot') { const [bx, bz] = e.plot.split(',').map(Number); for (let i = 0; i < 18; i++) P2.dust(BLOCKS[bx][0] + rnd() * 5 - H, 0, BLOCKS[bz][0] + rnd() * 5 - H, 0.5, 5); }
    if (e.k === 'reload') this.key = null;
  }
  frame(dt, t, w, h) {
    this.t += dt; const s = G.S, L = land(), items = [], now = G.now(), cam = this.cam; this.w = w; this.h = h;
    if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / 0.45); const k = 1 - Math.pow(1 - f.t, 3); cam.target[0] = lerp(f.from[0], f.x, k); cam.target[2] = lerp(f.from[2], f.z, k); cam.dist = lerp(f.from[3], f.d, k); if (f.t >= 1) this.fly = null; } this.bounds();
    const key = Object.keys(s.plots).join() + R.fieldCap(s) + s.buildings.map((b) => b.x + '.' + b.z).join(); if (key !== this.key) { this.key = key; if (this.ground) this.gl?.free(this.ground); this.ground = dynamicGround(s); }
    items.push({ mesh: L.terrain, m: place(0, 0, 0) }, { mesh: L.props, m: place(0, 0, 0), tint: TEAL }, { mesh: this.ground, m: place(0, 0, 0) });
    const add = (md, x, y, z, yaw, k, o = {}) => { items.push({ mesh: md.body, m: place(x, y, z, yaw, k), tint: TEAL, ...o }); for (const p of md.parts) items.push({ mesh: p.mesh, m: partMatrix(p, x, y, z, yaw, k, this.t, o), tint: TEAL, ...o }); };
    for (const b of s.buildings) {
      if (this.placing?.id === b.id) continue; const bw = BUILDINGS[b.type].w, [x, z] = R.cell(b.x, b.z, bw), pop = this.pop[b.id] || 0; let k = 1; if (pop > 0) { this.pop[b.id] = pop - dt; k = 1 + Math.sin(pop * 18) * pop * 0.13; }
      const flash = this.sel === b.id ? [1, 0.95, 0.6, 0.14 + 0.09 * Math.sin(this.t * 5)] : undefined;
      if (b.level > 0) { const md = buildingModel(b.type, b.level); add(md, x, 0, z, 0, k, { flash, aim: this.t * 0.35 + b.id, live: true }); if (!b.end) for (const q of md.smoke) if (Math.random() < dt * 2.2) this.part.smoke(x + q[0], q[1], z + q[2], 0.13); }
      if (b.end) { add(scaffold(bw), x, 0.02, z, 0, 1); if (Math.random() < dt * 5) this.part.sparks(x + (Math.random() - 0.5) * bw * 0.8, 0.4 + Math.random() * 0.7, z + bw * 0.45, 3); if (Math.random() < dt * 2) this.part.dust(x + (Math.random() - 0.5) * bw, 0, z + bw * 0.4, 0.15, 3); }
      if (this.sel === b.id) items.push({ mesh: tile, m: [bw * 1.02, 0, 0, 0, 0, 1, 0, 0, 0, 0, bw * 1.02, 0, x, 0.06, z, 1], alpha: 0.95, flash: [1, 0.82, 0.25, 1], noShadow: true });
    }
    const dr = this.drag, match = dr ? s.units.find((u) => u.id === dr.id) : s.units.find((u) => u.id === this.selUnit);
    for (const u of s.units) {
      if (G.isBusy(u)) continue; let [x, z] = R.slotPos(u.slot), y = 0.035, k = 1; const pop = this.pop['u' + u.id] || 0; if (pop > 0) { this.pop['u' + u.id] = pop - dt; k = 1 + Math.sin(pop * 16) * pop * 0.5; } const v = (this.vis[u.id] ||= { x, z, y }); const lift = dr?.id === u.id;
      if (lift) { x = dr.x; z = dr.z; y = 0.42; } const e = 1 - Math.exp(-dt * (lift ? 26 : 14)); v.x += (x - v.x) * e; v.z += (z - v.z) * e; v.y += (y - v.y) * e;
      const twin = match && match.id !== u.id && match.type === u.type && match.level === u.level && !u.heal; if (twin) { k *= 1.04 + 0.05 * Math.sin(this.t * 7); items.push({ mesh: ring, m: place(v.x, 0.05, v.z, 0, 0.47), alpha: 0.85, flash: [1, 0.85, 0.25, 1], noShadow: true }); }
      if (this.selUnit === u.id && !lift) items.push({ mesh: ring, m: place(v.x, 0.052, v.z, 0, 0.49), alpha: 0.95, flash: [1, 1, 1, 1], noShadow: true });
      add(unitModel(u.type, u.level), v.x, v.y, v.z, 0.35, k * 1.12, { tint: UNIT_TEAL, aim: 0.0, slow: true, flash: u.heal ? [0.35, 0.3, 0.3, 0.42] : undefined }); if (u.heal && Math.random() < dt * 0.9) this.part.smoke(v.x, 0.4, v.z, 0.07, '#8a8580', 0.4);
    }
    if (dr) { const sl = this.slotAt(dr.x, dr.z); if (sl >= 0) { const [x, z] = R.slotPos(sl); const o = s.units.find((q) => q.slot === sl && q.id !== dr.id && !G.isBusy(q)); items.push({ mesh: fill, m: place(x, 0.045, z, 0, 0.9), alpha: 0.45, flash: o ? (G.mergeCheck(match, o) ? [0.4, 0.75, 1, 1] : [1, 0.85, 0.2, 1]) : [1, 1, 1, 1], noShadow: true }); } }
    if (this.ringFx) { const r = this.ringFx; r.t += dt; if (r.t > 0.5) this.ringFx = null; else items.push({ mesh: ring, m: place(r.x, 0.08, r.z, 0, 0.3 + r.t * 2.6), alpha: 0.9 - r.t * 1.8, flash: [1, 0.88, 0.35, 1], noShadow: true }); }
    if (this.placing) { const p = this.placing, bw = BUILDINGS[p.type].w, ok = R.canPlace(s, p.type, p.x, p.z, p.id), [x, z] = R.cell(p.x, p.z, bw); p.vx = lerp(p.vx ?? x, x, 1 - Math.exp(-dt * 20)); p.vz = lerp(p.vz ?? z, z, 1 - Math.exp(-dt * 20)); p.ok = ok; items.push({ mesh: fill, m: place(x, 0.05, z, 0, bw), alpha: 0.5, flash: ok ? [0.3, 0.95, 0.35, 1] : [1, 0.25, 0.2, 1], noShadow: true }); add(buildingModel(p.type, p.level || 1), p.vx, 0.16 + 0.05 * Math.sin(this.t * 4), p.vz, 0, 1, { flash: ok ? [0.6, 1, 0.6, 0.18] : [1, 0.2, 0.15, 0.5] });
      for (const k of Object.keys(s.plots)) { const [bx, bz] = k.split(',').map(Number); for (let a = BLOCKS[bx][0]; a <= BLOCKS[bx][1]; a++) for (let c = BLOCKS[bz][0]; c <= BLOCKS[bz][1]; c++) items.push({ mesh: tile, m: place(a - H + 0.5, 0.045, c - H + 0.5, 0, 0.96), alpha: 0.22, flash: [1, 1, 1, 1], noShadow: true }); } }
    for (const r of RIDES) { const [x, z, yaw] = onRide(r, this.t); add(r.m(), x, 0.02, z, yaw, 0.92); }
    add(ship(), 19.3, SEA + 0.12 + Math.sin(this.t * 1.1) * 0.035, 3.3 + Math.sin(this.t * 0.4) * 0.05, Math.PI + Math.sin(this.t * 0.7) * 0.015, 1.15); { const a = this.t * 0.035; add(ship(), 4 + Math.cos(a) * 24, SEA + 0.1 + Math.sin(this.t * 1.3) * 0.04, 6 + Math.sin(a) * 21, -a, 0.95); }
    for (let i = 0; i < 6; i++) { const a = this.t * (0.16 + i * 0.012) + i * 1.05, r = 6.5 + (i % 3) * 2.2; items.push({ mesh: gull().body, m: place(8 + Math.cos(a) * r, 4.2 + Math.sin(this.t * 0.9 + i) * 0.5 + i * 0.2, 6 + Math.sin(a) * r, -a, 0.95 + 0.12 * Math.sin(this.t * 8 + i * 2)), noShadow: false }); }
    this.part.step(dt); this.items = items;
    return { cam, items, water: { mesh: L.water, m: place(0, SEA, 0), field: L.field }, particles: this.part.list, time: this.t, shadowSize: clamp(cam.dist * 0.36, 9, 19), fog: [2, 2, 34, 26] };
  }
  overlay(c, dt, w, h) {
    if (this.bare) return; const s = G.S, now = G.now(), pr = (p) => project(this.cam, p, w, h), k = clamp(this.home / this.cam.dist, 0.72, 1.35), bob = Math.sin(this.t * 3) * 2.2, on = (p) => p.x > -60 && p.x < w + 60 && p.y > -40 && p.y < h + 60; this.hot = [];
    if (this.placing) { this.float.draw(c, dt, pr); return; }
    for (const u of s.units) { if (G.isBusy(u)) continue; const v = this.vis[u.id]; if (!v) continue; const p = pr([v.x + 0.34, v.y + 0.02, v.z + 0.34]); if (!on(p)) continue; if (u.heal) { const q = pr([v.x, v.y + 0.85, v.z]); icon(c, 'repair', q.x, q.y, 15 * k); text(c, clock(u.heal - now), q.x, q.y + 13 * k, { size: 10 * k }); } levelPill(c, p.x, p.y - 2, u.level, 0.78 * k, u.level >= 7 ? '#c93a26' : u.level >= 4 ? '#d98a12' : '#17697a'); }
    const list = s.buildings.map((b) => { const bw = BUILDINGS[b.type].w, [x, z] = R.cell(b.x, b.z, bw); return { b, bw, x, z }; }).sort((a, b) => a.x + a.z - b.x - b.z);
    for (const { b, bw, x, z } of list) {
      const f = pr([x + bw * 0.42, 0.02, z + bw * 0.42]); if (!on(f)) continue; const top = pr([x, b.type === 'hq' ? 3.0 : b.type === 'tower' ? 1.35 : 1.45, z]), d = BUILDINGS[b.type]; if (b.level > 0) levelPill(c, f.x, f.y - 3, b.level, (b.type === 'hq' ? 1.15 : 0.92) * k);
      if (b.end) { const v = (now - b.start) / (b.end - b.start); icon(c, 'build', top.x - 31 * k, top.y + 6, 20 * k); bar(c, top.x + 4, top.y + 6, 50 * k, 8 * k, v, '#ffc02e'); text(c, clock(b.end - now), top.x + 4, top.y - 7 * k, { size: 11.5 * k }); continue; }
      const q = s.train[b.id]; if (q) { bar(c, top.x, top.y + 4, 44 * k, 7 * k, (now - q.start) / (q.end - q.start), '#6fd3e8'); text(c, `${q.n} in training`, top.x, top.y - 8 * k, { size: 10.5 * k }); continue; } if (b.type === 'lab' && s.study) { bar(c, top.x, top.y + 4, 44 * k, 7 * k, (now - s.study.start) / (s.study.end - s.study.start), '#7df0d0'); text(c, clock(s.study.end - now), top.x, top.y - 8 * k, { size: 10.5 * k }); continue; }
      if (d.makes && R.pending(s, b, now) > R.rateAt(s, b.type, b.level) * 1.5) { bubble(c, top.x, top.y - 2 + bob, d.makes, k); this.hot.push({ x: top.x, y: top.y, r: 25 * k, id: b.id }); }
      else if (b.level < 15 && R.upgradeNeeds(s, b).every((n) => n.ok) && R.canPay(s, R.buildCost(s, b.type, b.level + 1)) && R.busyCrews(s) < R.crews(s)) icon(c, 'up', f.x + 17 * k, f.y - 5 + bob * 0.5, 15 * k);
    }
    for (const [key, p] of Object.entries(PLOTS)) { if (s.plots[key]) continue; const [bx, bz] = key.split(',').map(Number), x = (BLOCKS[bx][0] + BLOCKS[bx][1] + 1) / 2 - H, z = (BLOCKS[bz][0] + BLOCKS[bz][1] + 1) / 2 - H, q = pr([x, 0.9, z]), ok = R.hq(s) >= p.hq; if (!on(q)) continue; icon(c, ok ? 'land' : 'lock', q.x, q.y + (ok ? bob : 0), (ok ? 32 : 22) * k); text(c, ok ? 'Clear land' : `HQ ${p.hq}`, q.x, q.y + 23 * k, { size: 11.5 * k }); }
    if (G.story()?.id === 'm2' && !G.story().done && !this.drag) { // first merge: show the gesture on a real pair
      const l = s.units.filter(G.isReady), a = l.find((u) => l.some((q) => q.id !== u.id && !G.mergeCheck(u, q))), b2 = a && l.find((q) => q.id !== a.id && !G.mergeCheck(a, q)), va = a && this.vis[a.id], vb = b2 && this.vis[b2.id];
      if (va && vb) { const p = pr([va.x, 0.6, va.z]), q = pr([vb.x, 0.6, vb.z]), e = (this.t * 0.55) % 1, u = clamp(e * 1.5, 0, 1), m = u * u * (3 - 2 * u), x = lerp(p.x, q.x, m), y = lerp(p.y, q.y, m) - Math.sin(m * Math.PI) * 18; c.save(); c.lineCap = 'round'; c.setLineDash([1, 9]); c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 - 36, q.x, q.y); c.stroke(); c.restore(); icon(c, 'merge', x, y - 6, 36, e > 0.9 ? (1 - e) * 10 : 1); text(c, 'Drag to merge', (p.x + q.x) / 2, Math.min(p.y, q.y) - 48, { size: 15, color: '#ffe27a' }); }
    }
    this.float.draw(c, dt, pr);
    for (const f of this.flights) { f.t += dt * 1.5; if (f.t < 0) continue; if (!f.to) { const e = document.querySelector(`[data-res="${f.res}"]`)?.getBoundingClientRect(), o = c.canvas.getBoundingClientRect(); f.to = e ? [e.left - o.left + 14, e.top - o.top + e.height / 2] : [w / 2, 0]; const q = pr([f.x, 1.1, f.z]); f.a = [q.x, q.y]; } const e = Math.min(1, f.t), u = e * e * (3 - 2 * e), mx = f.a[0] + f.dx, my = f.a[1] + f.dy - 50, X = (1 - u) ** 2 * f.a[0] + 2 * (1 - u) * u * mx + u * u * f.to[0], Y = (1 - u) ** 2 * f.a[1] + 2 * (1 - u) * u * my + u * u * f.to[1]; icon(c, f.res, X, Y, 24 - u * 6); } this.flights = this.flights.filter((f) => f.t < 1);
  }
  slotAt(x, z) { const i = Math.floor(x + H) - FIELD.x, j = Math.floor(z + H) - FIELD.z; if (i < 0 || j < 0 || i >= FIELD.n || j >= FIELD.n) return -1; const s = j * FIELD.n + i; return s < R.fieldCap(G.S) ? s : -1; }
  unitAt(r) { let best = null, bt = 1e9; for (const u of G.S.units) { if (G.isBusy(u)) continue; const [x, z] = R.slotPos(u.slot), t = hitBox(r, [x - 0.4, 0, z - 0.4], [x + 0.4, 0.75, z + 0.4]); if (t && t < bt) { bt = t; best = u; } } return best; }
  pick(sx, sy) {
    for (const q of this.hot || []) if (Math.hypot(q.x - sx, q.y - sy) < q.r) return { bubble: q.id }; const r = ray(this.cam, sx, sy, this.w, this.h); const u = this.unitAt(r); if (u) return { unit: u.id };
    let best = null, bt = 1e9; for (const b of G.S.buildings) { const w = BUILDINGS[b.type].w, [x, z] = R.cell(b.x, b.z, w), q = w / 2 - 0.08, t = hitBox(r, [x - q, 0, z - q], [x + q, w === 4 ? 1.7 : w === 1 ? 1.1 : 0.85, z + q]); if (t && t < bt) { bt = t; best = b; } } if (best) return { building: best.id };
    const p = onPlane(r, 0), k = R.blockOf(Math.floor(p[0] + H), Math.floor(p[2] + H)); if (k && PLOTS[k] && !G.S.plots[k]) return { plot: k }; return {};
  }
  // Pointer protocol, driven by the stage: down returns true to claim the drag from the camera.
  down(x, y) { this.fly = null; if (this.placing) { const p = onPlane(ray(this.cam, x, y, this.w, this.h)), bw = BUILDINGS[this.placing.type].w, g = [p[0] + H - bw / 2, p[2] + H - bw / 2]; if (Math.abs(g[0] - this.placing.x) < bw * 0.8 && Math.abs(g[1] - this.placing.z) < bw * 0.8) { this.grab = [g[0] - this.placing.x, g[1] - this.placing.z]; return true; } return false; } const q = this.pick(x, y); if (q.unit) { const u = G.S.units.find((v) => v.id === q.unit); if (!u.heal) { this.cand = u.id; return true; } } return false; }
  move(x, y) { const p = onPlane(ray(this.cam, x, y, this.w, this.h)); if (this.placing && this.grab) { const bw = BUILDINGS[this.placing.type].w; this.placing.x = Math.round(p[0] + H - bw / 2 - this.grab[0]); this.placing.z = Math.round(p[2] + H - bw / 2 - this.grab[1]); this.ui.placed?.(); return; } if (this.cand) { if (!this.drag) { this.selUnit = null; this.ui.dragging?.(true); } this.drag = { id: this.cand, x: p[0], z: p[2] }; } }
  up(moved) { if (this.drag) { const d = this.drag, sl = this.slotAt(d.x, d.z); this.drag = null; this.ui.dragging?.(false); if (sl >= 0) { this.dropAt = R.slotPos(sl); const u = G.S.units.find((q) => q.id === d.id), o = G.S.units.find((q) => q.slot === sl && q.id !== d.id); if (o && u && o.type === u.type && o.level === u.level) { const r = G.merge(u.id, o.id); if (!r.ok) return; } else if (o && G.isBusy(o)) return; else G.moveUnit(d.id, sl); } } this.cand = null; this.grab = null; }
  tap(x, y) { this.cand = null; if (this.placing) { const p = onPlane(ray(this.cam, x, y, this.w, this.h)), bw = BUILDINGS[this.placing.type].w; this.placing.x = Math.round(p[0] + H - bw / 2); this.placing.z = Math.round(p[2] + H - bw / 2); this.ui.placed?.(); return; } const q = this.pick(x, y); if (q.bubble) { this.ui.collect(q.bubble); return; } if (q.unit) { const a = G.S.units.find((u) => u.id === this.selUnit), b = G.S.units.find((u) => u.id === q.unit); if (a && b && a.id !== b.id && a.type === b.type && a.level === b.level) { this.selUnit = null; G.merge(a.id, b.id); this.ui.unit(null); return; } this.selUnit = q.unit; this.ui.unit(q.unit); if (y > this.h * 0.42) { const [ux, uz] = R.slotPos(b.slot), d = this.cam.dist * 0.105; this.focus(ux + d, uz + d, this.cam.dist); } return; } this.selUnit = null; if (q.building) this.ui.building(q.building); else if (q.plot) this.ui.plot(q.plot); else this.ui.ground(); }
}
