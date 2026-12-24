import { build, MAT } from '../mesh.js';
// Steelgarrison paint box. Team-coloured surfaces use the greys T/TD/TL and are tinted at draw time.
export const P = {
  T: '#9f9f9f', TD: '#6f6f6f', TL: '#c4c4c4', cream: '#f3e7cd', creamD: '#dcc9a4', conc: '#cfc7b6', concD: '#a89f8f', steel: '#7d8b93', steelD: '#4a5961', dark: '#2c3a42',
  glass: '#69c4d8', glow: '#ffdf86', red: '#e4492f', yellow: '#ffc02e', wood: '#a8713f', woodD: '#7c5130', crate: '#c99a58', green: '#6d8a45', greenD: '#4d6635', soil: '#8a6040', skin: '#e2a878', white: '#fbf7ec', rubber: '#33363a', gold: '#ffc934', ore: '#b4583a', brick: '#c96f4a',
};
export const TEAM = MAT.team, GLOW = MAT.glow, METAL = MAT.metal;
export const team = { mat: TEAM };

/** Wraps a model function into geometry: a static body plus animated parts, cached per variant. */
const memo = new Map();
export function model(key, fn) {
  if (!memo.has(key)) {
    const out = { parts: [], smoke: [], muzzle: [], lamps: [] };
    out.body = build((m) => fn(m, out)); memo.set(key, out);
  }
  return memo.get(key);
}
export const part = (out, at, anim, fn, o = {}) => out.parts.push({ mesh: build(fn), at, anim, ...o });

export function windows(m, x, y, z, w, n, o = {}) {
  const { h = 0.13, face = 'z', gw = 0.6, color = P.glass, mat = METAL } = o, s = w / n;
  for (let i = 0; i < n; i++) { const p = -w / 2 + s * (i + 0.5); if (face === 'z') m.box(x + p, y, z, s * gw, h, 0.03, color, { mat, bev: 0 }); else m.box(x, y, z + p, 0.03, h, s * gw, color, { mat, bev: 0 }); }
}
export function door(m, x, y, z, w, h, o = {}) {
  const { face = 'z', color = P.dark, rows = 4 } = o;
  const f = (a, b, c, d, e, g, col, q) => (face === 'z' ? m.box(a, b, c, d, e, g, col, q) : m.box(c, b, -a, g, e, d, col, q));
  m.at(x, y, z, () => { f(0, 0, 0, w + 0.1, h + 0.06, 0.05, P.steelD); f(0, 0, 0.02, w, h, 0.05, color); for (let i = 1; i < rows; i++) f(0, (h / rows) * i, 0.03, w, 0.015, 0.05, P.steel, { bev: 0 }); });
}
export function hazard(m, x, y, z, w, d, n = 6) { for (let i = 0; i < n; i++) m.quad(x - w / 2 + (w / n) * (i + 0.5), y, z, w / n, d, i % 2 ? P.dark : P.yellow); }
export function flagPole(m, out, x, y, z, h = 1.1) {
  m.cyl(x, y, z, 0.022, 0.015, h, P.white, { n: 6 }); m.ball(x, y + h, z, 0.035, P.gold, { n: 6, rows: 4, mat: METAL });
  part(out, [x, y + h - 0.3, z], 'flag', (f) => { f.poly([[0, 0, 0.01], [0.42, 0.03, 0.01], [0.42, 0.25, 0.01], [0, 0.27, 0.01]], P.T, TEAM); f.poly([[0, 0.27, -0.01], [0.42, 0.25, -0.01], [0.42, 0.03, -0.01], [0, 0, -0.01]], P.T, TEAM); star(f, 0.2, 0.14, 0.016, 0.085, P.white); star(f, 0.2, 0.14, -0.016, 0.085, P.white, -1); }, { phase: x * 3 + z });
}
/** Five-point star, upright (facing z) or lying flat. */
export function star(m, x, y, z, r, color, dir = 1, flat = false, mat = 0) {
  const p = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? r * 0.42 : r; p.push([Math.sin(a) * q, Math.cos(a) * q]); }
  for (let i = 0; i < 10; i++) { const a = p[i], b = p[(i + 1) % 10]; if (flat) m.poly([[x, y, z], [x + b[0], y, z - b[1]], [x + a[0], y, z - a[1]]], color, mat); else if (dir > 0) m.poly([[x, y, z], [x + b[0], y + b[1], z], [x + a[0], y + a[1], z]], color, mat); else m.poly([[x, y, z], [x + a[0], y + a[1], z], [x + b[0], y + b[1], z]], color, mat); }
}
export function lamp(m, x, y, z, h = 0.5) { m.cyl(x, y, z, 0.02, 0.015, h, P.steelD, { n: 6 }); m.box(x, y + h, z, 0.08, 0.05, 0.08, P.glow, { mat: GLOW }); }
export function crates(m, x, y, z) { m.box(x, y, z, 0.2, 0.18, 0.2, P.crate, { top: '#dcb272' }); m.box(x + 0.21, y, z + 0.03, 0.16, 0.14, 0.16, P.green, { top: '#86a558' }); m.yaw(0, () => m.box(x + 0.05, y + 0.18, z, 0.15, 0.13, 0.15, P.crate, { top: '#dcb272' })); }
export function barrels(m, x, y, z, c = P.red, n = 3) { for (let i = 0; i < n; i++) m.cyl(x + (i % 2) * 0.13, y, z + Math.floor(i / 2) * 0.13, 0.055, 0.055, 0.17, c, { n: 8, top: P.steel }); }
export function sandbags(m, x, z, w, n = 6, face = 'z') { for (let r = 0; r < 2; r++) for (let i = 0; i < n - r; i++) { const p = -w / 2 + (w / n) * (i + 0.5 + r * 0.5); if (face === 'z') m.box(x + p, r * 0.075, z, w / n * 0.95, 0.085, 0.13, r ? '#d9c391' : '#c9b280'); else m.box(x, r * 0.075, z + p, 0.13, 0.085, w / n * 0.95, r ? '#d9c391' : '#c9b280'); } }
export function pad(m, w, d, color = P.conc) { m.box(0, 0, 0, w - 0.1, 0.07, d - 0.1, P.concD, { top: color, bev: 0.025 }); }
