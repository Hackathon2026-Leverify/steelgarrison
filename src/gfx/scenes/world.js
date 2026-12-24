import * as R from '../../game/rules.js';
import * as G from '../../game/store.js';
import { HOME, isRiver, ROADS_W, siteById, SITES, WORLD, worldHeight } from '../../game/world.js';
import { clamp, fbm, lerp, place } from '../math.js';
import { build, hex, MAT } from '../mesh.js';
import { onPlane, project, ray } from '../renderer.js';
import { heightMesh, paintLand, ribbon, scatter, shoreField } from '../terrain.js';
import { Particles } from '../particles.js';
import { carrier, oak, palm, pine, rock, ship, site } from '../models/props.js';
import { P } from '../models/kit.js';
import { bar, bubble, clock, Floaters, icon, levelPill, text } from '../overlay.js';
import { partMatrix } from './anim.js';
import { TEAL } from './base.js';

export const RAIDER = hex('#b3343f');
export const RIVAL = ['#c0392f', '#7a3fb0', '#c46a14', '#3d4a9c', '#a5264f', '#8a6a18', '#4b4f57', '#a43f8f'].map(hex);
let cache;
function land() {
  if (cache) return cache; const paint = paintLand({ snow: 4.1, rockAt: 0.3, beach: 0.0 });
  const terrain = heightMesh({ h: worldHeight, x0: WORLD.x0, x1: WORLD.x1, step: 0.72, facet: 1.5, paint });
  const props = build((m) => {
    for (const r of ROADS_W) { let run = []; const flush = () => { if (run.length > 1) { ribbon(m, run, 0.52, '#a58a62', worldHeight, 0.05); ribbon(m, run, 0.34, '#d9c08c', worldHeight, 0.075); } run = []; }; const dense = r.flatMap((p, i) => (i ? [[(p[0] + r[i - 1][0]) / 2, (p[1] + r[i - 1][1]) / 2], p] : [p])); for (const p of dense) { if (worldHeight(...p) > -0.12) run.push(p); else flush(); } flush(); const wet = dense.filter((p) => isRiver(...p) && worldHeight(...p) <= -0.05); if (wet.length > 1) { const a = wet[0], b = wet.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) + 1.6; m.at((a[0] + b[0]) / 2, 0.02, (a[1] + b[1]) / 2, () => m.yaw(Math.atan2(b[0] - a[0], b[1] - a[1]), () => { m.box(0, 0, 0, 0.62, 0.09, l, P.wood); for (const x of [-0.31, 0.31]) m.box(x, 0.09, 0, 0.05, 0.16, l, P.cream, { bev: 0 }); for (let i = -1; i < 2; i++) for (const x of [-0.25, 0.25]) m.box(x, -0.9, i * l * 0.28, 0.12, 0.95, 0.12, P.concD, { bev: 0 }); })); } }
    const clear = (x, z) => SITES.every((s) => Math.hypot(s.x - x, s.z - z) > (s.kind === 'base' ? 2.4 : s.kind === 'ally' ? 2.1 : 1.5)) && Math.hypot(x - HOME.x, z - HOME.z) > 2.8 && ROADS_W.every((r) => r.every((p) => Math.hypot(p[0] - x, p[1] - z) > 0.55));
    scatter(5, 7000, (r, i) => { const x = -48 + r() * 96, z = -48 + r() * 96, h = worldHeight(x, z); if (h < -0.12 || h > 3.4) return; const k = fbm(x * 0.16, z * 0.16, 55, 3); if (h < 0.02) { if (i % 9 === 0 && clear(x, z)) palm(m, x, h, z, 0.95, r() * 6); return; } if (k < 0.5 && r() > 0.1) { if (i % 23 === 0 && clear(x, z)) rock(m, x, h, z, 0.15 + r() * 0.25); return; } if (r() > (k - 0.42) * 4.2 || !clear(x, z)) return; const s = 0.75 + r() * 0.6; if (h > 1.1 || k > 0.6) pine(m, x, h - 0.05, z, s, i); else oak(m, x, h - 0.05, z, s, i); });
  });
  cache = { terrain, props, field: shoreField(worldHeight, -56, 112, WORLD.level, 7, 384), water: build((m) => m.quad(0, 0, 0, 420, 420, '#1c7f92')) }; return cache;
}
const ring = build((m) => m.ring(0, 0, 0, 0.86, 1, '#ffffff', { mat: MAT.glow, n: 44, dash: 4 }));

export const warmWorld = () => { land(); };
export class WorldScene {
  constructor(ui) { this.ui = ui; this.cam = { target: [HOME.x, 0, HOME.z], yaw: Math.PI / 4, pitch: 0.86, fov: 0.5, dist: 40 }; this.min = 16; this.max = 105; this.t = 0; this.part = new Particles(); this.float = new Floaters(); this.sel = null; this.off = G.onFx((e) => { if (e.k === 'home' && e.loot) for (const [k, v] of Object.entries(e.loot)) this.float.add({ x: HOME.x, y: 2.5, z: HOME.z, text: `+${v}`, icon: k, size: 18, life: 1.6 }); if (e.k === 'win') this.boom = 1; }); }
  dispose() { this.off(); }
  enter(w, h) { if (!this.fit) { const a = w / h; this.cam.dist = this.home = clamp((a < 0.8 ? 15 : 34) / (2 * Math.tan(0.25) * a), 30, 66); this.fit = true; } }
  focus(x, z, d) { this.fly = { x, z, d: d || this.cam.dist, t: 0, from: [...this.cam.target, this.cam.dist] }; }
  goHome() { this.focus(HOME.x, HOME.z, this.home); }
  marchPos(m) { const s = siteById(m.site), k = clamp((G.now() - m.t0) / (m.t1 - m.t0), 0, 1), q = m.phase === 'out' ? k : m.phase === 'back' ? 1 - k : 1; return { x: lerp(HOME.x, s.x, q), z: lerp(HOME.z, s.z, q), q, s, yaw: Math.atan2(s.x - HOME.x, s.z - HOME.z) + (m.phase === 'back' ? Math.PI : 0) }; }
  frame(dt, t, w, h) {
    this.t += dt; this.w = w; this.h = h; const L = land(), s = G.S, items = [], cam = this.cam; if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / 0.55); const k = 1 - Math.pow(1 - f.t, 3); cam.target[0] = lerp(f.from[0], f.x, k); cam.target[2] = lerp(f.from[2], f.z, k); cam.dist = lerp(f.from[3], f.d, k); if (f.t >= 1) this.fly = null; } cam.target[0] = clamp(cam.target[0], -42, 42); cam.target[2] = clamp(cam.target[2], -42, 42);
    items.push({ mesh: L.terrain, m: place(0, 0, 0) }, { mesh: L.props, m: place(0, 0, 0) }); const add = (md, x, y, z, yaw, k, o = {}) => { items.push({ mesh: md.body, m: place(x, y, z, yaw, k), ...o }); for (const p of md.parts) items.push({ mesh: p.mesh, m: partMatrix(p, x, y, z, yaw, k, this.t, o), ...o }); };
    const see = R.revealRadius(s), al = R.alliance(s), ac = al ? hex(al.color) : [0.3, 0.55, 0.75]; add(site('home'), HOME.x, HOME.y, HOME.z, 0.5, 0.92, { tint: TEAL });
    const zones = [{ x: HOME.x, z: HOME.z, r: 5.4, wob: 1.5, color: [0.1, 0.72, 0.78, 1] }];
    for (const q of SITES) {
      const st = s.sites[q.id] || {}, gone = G.siteGone(q.id), shown = Math.hypot(q.x - HOME.x, q.z - HOME.z) < see + 5; if (!shown) continue; const tint = q.kind === 'ally' ? ac : st.held ? TEAL : q.kind === 'base' ? RIVAL[q.hue] : RAIDER;
      if (q.kind === 'base') zones.push({ x: q.x, z: q.z, r: 4.2, wob: 1.4, color: [...tint, gone ? 0.3 : 1] }); if (q.kind === 'ally') zones.push({ x: q.x, z: q.z, r: 3.9, wob: 1.2, color: [...ac, 1] }); if (q.kind === 'tower' && st.held) zones.push({ x: q.x, z: q.z, r: 3, wob: 0.8, color: [0.1, 0.72, 0.78, 1] });
      if (gone && q.kind !== 'base') { if (Math.random() < dt * 0.8) this.part.smoke(q.x + (Math.random() - 0.5), q.y + 0.1, q.z, 0.18, '#8d8781', 0.4); continue; } const md = site(q.kind, q.lv > 6 ? 2 : 1), yaw = q.seed * 0.9, big = q.kind === 'base' ? 0.86 : q.kind === 'ally' ? 0.9 : 1; add(md, q.x, q.y, q.z, yaw, big, { tint, flash: gone ? [0.15, 0.14, 0.14, 0.6] : this.sel === q.id ? [1, 1, 0.8, 0.07 + 0.05 * Math.sin(this.t * 5)] : undefined });
      if (this.sel === q.id) items.push({ mesh: ring, m: place(q.x, q.y + 0.14, q.z, this.t * 0.7, q.kind === 'base' || q.kind === 'ally' ? 2.5 : 1.7), alpha: 0.95, flash: [1, 0.85, 0.3, 1], noShadow: true });
      if ((md.smoke.length || gone) && Math.random() < dt * 1.3) this.part.smoke(q.x, q.y + 1.2, q.z, 0.2, '#a29c95', 0.5);
    }
    for (const m of s.marches) { const p = this.marchPos(m), y = 2.4 * Math.min(1, Math.sin(Math.min(1, Math.max(0.001, p.q)) * Math.PI) * 2.2) + Math.max(0.6, worldHeight(p.x, p.z) + 0.7) + (m.phase === 'ready' || m.phase === 'gather' ? 0.35 : 0) + Math.sin(this.t * 2 + m.id) * 0.06, off = m.phase === 'ready' || m.phase === 'gather' ? 1.7 : 0; add(carrier(), p.x + off, y, p.z + off, p.yaw, 0.62, { tint: TEAL }); if (Math.random() < dt * 9 && !off) this.part.add({ x: p.x, y: y, z: p.z, c: '#ffffff', a0: 0.35, s: 0.1, grow: 0.12, life: 0.9 }); }
    for (let i = 0; i < 3; i++) { const a = this.t * 0.02 + i * 2.1; add(ship(), Math.cos(a) * 50, WORLD.level + 0.12, Math.sin(a) * 50, -a, 1, { tint: TEAL }); }
    this.part.step(dt); return { cam, items, water: { mesh: L.water, m: place(0, WORLD.level, 0), field: L.field }, particles: this.part.list, zones, time: this.t, shadowSize: clamp(cam.dist * 0.5, 14, 44), fog: [HOME.x, HOME.z, see + 1.5, 7] };
  }
  overlay(c, dt, w, h) {
    const s = G.S, see = R.revealRadius(s), pr = (p) => project(this.cam, p, w, h), k = clamp(this.home / this.cam.dist, 0.62, 1.2), now = G.now(); this.hot = [];
    for (const m of s.marches) { const p = this.marchPos(m), a = pr([HOME.x, HOME.y + 0.3, HOME.z]), b = pr([p.s.x, p.s.y + 0.3, p.s.z]); c.save(); c.setLineDash([9, 8]); c.lineDashOffset = (m.phase === 'back' ? 1 : -1) * this.t * 30; c.lineWidth = 6; c.strokeStyle = '#0f2f3b99'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.lineWidth = 3.4; c.strokeStyle = m.phase === 'back' ? '#bff0ff' : m.kind === 'attack' ? '#ff8266' : '#ffe27a'; c.stroke(); c.restore(); }
    const lv = (q, y) => levelPill(c, y.x, y.y, q.lv, 0.95 * k, q.kind === 'base' || q.kind === 'camp' || q.kind === 'tower' ? '#b3343f' : '#2f8a4a');
    for (const q of SITES) {
      const d = Math.hypot(q.x - HOME.x, q.z - HOME.z); if (d > see + 2) continue; const big = q.kind === 'base' || q.kind === 'ally' || q.kind === 'tower', p = pr([q.x, q.y, q.z]); if (p.x < -40 || p.x > w + 40 || p.y < -40 || p.y > h + 40) continue; const f = pr([q.x + 0.9, q.y, q.z + 0.9]), top = pr([q.x, q.y + (big ? 2.4 : 1.4), q.z]), gone = G.siteGone(q.id), st = s.sites[q.id] || {}; this.hot.push({ id: q.id, x: p.x, y: (p.y + top.y) / 2 + 6, r: (big ? 38 : 26) * Math.max(0.8, k) });
      if (gone) { icon(c, 'clock', p.x - 20 * k, p.y, 14 * k); text(c, clock(s.sites[q.id].until - now), p.x + 8 * k, p.y, { size: 11 * k }); continue; } if (q.kind !== 'ally') lv(q, f);
      if (big && k > 0.62) { const nm = q.kind === 'ally' ? (R.alliance(s) ? `[${R.alliance(s).tag}] outpost` : 'Neutral outpost') : st.held ? `${q.name} (yours)` : q.name; text(c, nm, f.x, f.y + 17 * k, { size: 12.5 * k, color: q.kind === 'ally' ? '#cfeaff' : st.held ? '#c7fbff' : '#ffd9cf' }); }
      if (['gold', 'iron', 'oil', 'food', 'gem'].includes(q.kind)) icon(c, q.kind === 'gem' ? 'diamonds' : q.kind, top.x, top.y + 3, 21 * k);
    }
    for (const m of s.marches) { const p = this.marchPos(m); if (m.phase === 'ready') { const q = pr([p.s.x, p.s.y + 2.7, p.s.z]); bubble(c, q.x, q.y - 8 + Math.sin(this.t * 5) * 4, 'power', 1.15, '#ffe9a8'); this.hot.unshift({ march: m.id, x: q.x, y: q.y - 8, r: 32 }); } else { const q = pr([p.x, 3.4, p.z]), z = m.phase === 'gather' ? pr([p.s.x, p.s.y + 2.2, p.s.z]) : q; if (m.phase === 'gather') bar(c, z.x, z.y, 50 * k, 7 * k, (now - m.t0) / (m.t1 - m.t0), '#ffc02e'); text(c, clock(m.t1 - now), z.x, z.y - 13 * k, { size: 12 * k }); } }
    const hq = pr([HOME.x + 1.6, HOME.y, HOME.z + 1.6]); levelPill(c, hq.x, hq.y, R.hq(s), 1.15 * k); text(c, (R.alliance(s) ? `[${R.alliance(s).tag}] ` : '') + s.name, hq.x, hq.y + 20 * k, { size: 14 * k, color: '#c7fbff' }); this.float.draw(c, dt, pr);
    const dx = hq.x - w / 2, dy = hq.y - h / 2; this.away = hq.x < -30 || hq.x > w + 30 || hq.y < 60 || hq.y > h - 60; if (this.away) { const a = Math.atan2(dy, dx), R0 = Math.min(w, h) * 0.38, x = w / 2 + Math.cos(a) * R0, y = h / 2 + Math.sin(a) * R0; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#ffc02e'; c.strokeStyle = '#0f2f3b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(29, 0); c.lineTo(17, -9); c.lineTo(17, 9); c.closePath(); c.stroke(); c.fill(); c.restore(); icon(c, 'base', x, y, 28); this.hot.unshift({ home: 1, x, y, r: 26 }); }
  }
  down() { this.fly = null; return false; } move() {} up() {}
  tap(x, y) { let b = null, bd = 1e9; for (const q of this.hot || []) { const d = Math.hypot(q.x - x, q.y - y); if (d < q.r) { if (q.home) { this.goHome(); return; } if (q.march) { this.ui.fight(q.march); return; } if (d < bd) { bd = d; b = q; } } } if (b) { this.ui.site(b.id); return; } const p = onPlane(ray(this.cam, x, y, this.w, this.h)); if (Math.hypot(p[0] - HOME.x, p[2] - HOME.z) < 2.2) this.ui.homeSite(); else this.ui.ground(); }
}
