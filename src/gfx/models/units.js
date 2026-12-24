import { GLOW, METAL, model, P, part, star, team, TEAM } from './kit.js';
const { T, TD, TL } = P;
const tm = (o) => ({ mat: TEAM, ...o });

function soldier(m, x, z, k, o = {}) {
  const { s = 1, heavy = 0, gun = 0 } = o;
  m.at(x, 0, z, () => m.size(s, () => {
    for (const lx of [-0.045, 0.045]) { m.box(lx, 0, 0.015, 0.07, 0.05, 0.095, P.dark); m.box(lx, 0.05, 0.01, 0.065, 0.09, 0.08, '#8f8a5c'); } m.box(0, 0.12, 0, 0.17, 0.05, 0.11, P.woodD);
    m.box(0, 0.16, 0, 0.18 + heavy * 0.05, 0.15, 0.12 + heavy * 0.04, T, tm({ tx: 1.08 })); m.box(0, 0.19, 0.07 + heavy * 0.015, 0.12, 0.1, 0.03, heavy ? P.steel : '#d8b878', heavy ? { mat: METAL } : {}); m.box(0, 0.17, -0.09, 0.13, 0.14, 0.07, heavy ? P.steelD : P.green);
    m.box(-0.12 - heavy * 0.02, 0.17, 0.02, 0.055 + heavy * 0.03, 0.13, 0.075 + heavy * 0.03, heavy ? TL : TD, tm()); m.box(0.12 + heavy * 0.02, 0.17, 0.02, 0.055 + heavy * 0.03, 0.13, 0.075 + heavy * 0.03, heavy ? TL : TD, tm());
    m.ball(0, 0.375, 0.005, 0.068, P.skin, { n: 8, rows: 6 }); m.ball(0, 0.385, -0.005, 0.088, k > 1 ? TL : T, { n: 10, rows: 4, from: 0.5, ...team }); m.cyl(0, 0.375, -0.003, 0.098, 0.092, 0.018, TD, { n: 10, ...team });
    if (heavy || k > 1) m.box(0, 0.365, 0.062, 0.1, 0.035, 0.03, heavy ? P.gold : P.glass, { mat: METAL, bev: 0 });
    m.tube(0.05, 0.235, 0.14, 0.015 + gun * 0.009, 0.26 + gun * 0.05, P.dark, { n: 6 }); m.box(0.05, 0.19, 0.08, 0.03 + gun * 0.02, 0.06, 0.08, P.rubber); if (gun) m.cyl(0.05, 0.16, 0.13, 0.04, 0.04, 0.05, P.steelD, { n: 8 });
  }));
}
const treads = (m, x, w, h, l, plates = 0) => { for (const s of [-1, 1]) { m.box(s * x, 0, 0, w, h, l, P.rubber, { tz: 1.0, bev: 0.03 }); for (let i = 0; i < 4; i++) m.tube(s * (x + w / 2), h * 0.42, -l * 0.33 + i * l * 0.22, h * 0.3, 0.02, P.steel, { dir: 'x', n: 8 }); m.box(s * x, h * 0.86, 0, w * 1.18, 0.035, l * 1.03, plates ? TL : TD, tm()); if (plates) m.box(s * (x + w * 0.62), h * 0.42, 0, 0.025, h * 0.5, l * 0.86, T, tm()); } };

const defs = {
  infantry(m, out, k) { const p = [[-0.2, 0.12], [0.2, 0.12], [0, -0.18], [-0.26, -0.24], [0.26, -0.24]]; for (let i = 0; i < 2 + k; i++) soldier(m, p[i][0], p[i][1], k); if (k > 2) { m.cyl(0, 0, -0.34, 0.012, 0.012, 0.62, P.white, { n: 5 }); m.box(0.1, 0.44, -0.34, 0.2, 0.15, 0.012, T, tm({ bev: 0 })); } out.muzzle = [[0.2, 0.24, 0.4]]; },
  assault(m, out, k) { soldier(m, -0.15, 0.08, k, { s: 1.22, heavy: 1, gun: 1 }); soldier(m, 0.2, -0.08, k, { s: 1.22, heavy: 1, gun: 1 }); if (k > 1) soldier(m, 0, -0.3, k, { s: 1.22, heavy: 1, gun: 1 }); if (k > 2) for (const x of [-0.15, 0.2]) m.box(x, 0.36, -0.14, 0.05, 0.26, 0.05, P.red, { mat: GLOW }); out.muzzle = [[-0.08, 0.28, 0.45]]; },
  tank(m, out, k) {
    treads(m, 0.21, 0.12, 0.17, 0.66); m.box(0, 0.07, 0, 0.36, 0.15, 0.62, T, tm({ tz: 0.86 })); m.box(0, 0.14, 0.29, 0.28, 0.05, 0.05, P.steelD); for (const x of [-0.13, 0.13]) m.box(x, 0.17, 0.27, 0.05, 0.04, 0.03, P.glow, { mat: GLOW, bev: 0 }); m.box(0, 0.21, -0.25, 0.26, 0.05, 0.1, P.steelD); m.box(-0.1, 0.22, 0.16, 0.12, 0.05, 0.08, '#c9a86a'); if (k > 1) m.box(0, 0.12, 0.33, 0.34, 0.1, 0.05, TL, tm());
    part(out, [0, 0.22, -0.02], 'turret', (d) => { d.cyl(0, 0, 0, 0.17, 0.13, 0.13, T, { n: 8, ...team, top: TL }); d.box(0, 0.02, -0.17, 0.2, 0.09, 0.1, TD, tm()); d.tube(0, 0.075, 0.28, 0.027 + k * 0.004, 0.36, P.steelD); d.tube(0, 0.075, 0.45, 0.042 + k * 0.004, 0.07, P.dark); d.cyl(-0.05, 0.13, -0.03, 0.05, 0.05, 0.03, P.white, { n: 8 }); if (k > 1) { d.box(0.08, 0.13, 0.02, 0.05, 0.06, 0.08, P.dark); } if (k > 2) { star(d, 0, 0.136, -0.02, 0.07, P.gold, 1, true); for (const x of [-0.17, 0.17]) d.box(x, 0.02, 0.02, 0.06, 0.09, 0.2, P.steelD); } }); out.muzzle = [[0, 0.3, 0.5]];
  },
  heavy(m, out, k) {
    treads(m, 0.28, 0.17, 0.22, 0.84, 1); m.box(0, 0.09, 0, 0.44, 0.2, 0.78, T, tm({ tz: 0.88 })); m.box(0, 0.14, 0.38, 0.4, 0.12, 0.08, TL, tm()); for (const x of [-0.16, 0.16]) m.box(x, 0.2, 0.42, 0.06, 0.05, 0.03, P.glow, { mat: GLOW, bev: 0 }); for (const x of [-0.12, 0.12]) m.tube(x, 0.27, -0.42, 0.035, 0.16, P.steelD);
    part(out, [0, 0.28, -0.04], 'turret', (d) => { d.box(0, 0, -0.03, 0.46, 0.19, 0.46, T, tm({ tx: 0.72, tz: 0.74, top: TL })); d.box(0, 0.03, 0.18, 0.34, 0.13, 0.1, TD, tm()); const g = k > 1 ? [-0.075, 0.075] : [0]; for (const x of g) { d.tube(x, 0.1, 0.42, 0.036, 0.44, P.steelD); d.tube(x, 0.1, 0.62, 0.055, 0.1, P.dark); } d.cyl(0.08, 0.19, -0.08, 0.07, 0.06, 0.05, TD, { n: 8, ...team }); d.box(-0.09, 0.19, -0.05, 0.04, 0.06, 0.04, P.dark); d.tube(-0.09, 0.26, 0.02, 0.018, 0.2, P.dark, { n: 6 }); if (k > 2) { star(d, 0, 0.197, 0.02, 0.09, P.gold, 1, true); for (const x of [-0.25, 0.25]) d.box(x, 0.04, 0.02, 0.08, 0.12, 0.26, P.red); } }); out.muzzle = [[0, 0.38, 0.66]];
  },
  artillery(m, out, k) {
    treads(m, 0.2, 0.11, 0.15, 0.6); m.box(0, 0.07, -0.02, 0.34, 0.12, 0.58, T, tm()); m.box(0, 0.19, 0.2, 0.3, 0.13, 0.16, TL, tm({ tz: 0.7 })); m.box(0, 0.24, 0.27, 0.24, 0.05, 0.03, P.glass, { mat: METAL, bev: 0 });
    part(out, [0, 0.19, -0.12], 'turret', (d) => { d.cyl(0, 0, 0, 0.14, 0.14, 0.05, P.steelD, { n: 10 }); if (k < 3) { d.box(0, 0.05, -0.04, 0.24, 0.13, 0.18, T, tm()); d.at(0, 0.14, 0.02, () => d.pitch(-0.62, () => { d.tube(0, 0, 0.3, 0.036 + k * 0.006, 0.66, P.steelD, { n: 8 }); d.tube(0, 0, 0.62, 0.058, 0.09, P.dark, { n: 8 }); d.box(0, -0.06, 0.05, 0.1, 0.05, 0.24, P.yellow); })); } else d.at(0, 0.1, 0, () => d.pitch(-0.55, () => { d.box(0, 0, 0.06, 0.36, 0.24, 0.42, T, tm()); for (let i = 0; i < 6; i++) d.tube(-0.11 + (i % 3) * 0.11, 0.06 + Math.floor(i / 3) * 0.11, 0.28, 0.042, 0.05, P.red, { n: 7 }); })); }); out.muzzle = [[0, 0.75, 0.4]];
  },
  heli(m, out, k) {
    m.ball(0, 0.5, 0.06, 0.17, T, { n: 10, rows: 6, sz: 1.5, ...team }); m.ball(0, 0.53, 0.2, 0.125, P.glass, { n: 8, rows: 5, mat: METAL, sz: 1.1 }); m.tube(0, 0.54, -0.36, 0.055, 0.46, TD, { r1: 0.03, ...team }); m.at(0, 0.54, -0.36, () => {}); m.box(0, 0.52, -0.6, 0.025, 0.2, 0.1, TL, tm()); m.box(0, 0.6, -0.58, 0.2, 0.02, 0.07, TL, tm());
    m.box(0, 0.64, 0, 0.14, 0.08, 0.24, P.steelD); for (const x of [-0.13, 0.13]) { m.tube(x, 0.3, 0.05, 0.013, 0.44, P.dark, { n: 5 }); m.box(x, 0.3, 0.13, 0.015, 0.1, 0.015, P.dark, { bev: 0 }); m.box(x, 0.3, -0.05, 0.015, 0.1, 0.015, P.dark, { bev: 0 }); }
    m.box(0, 0.46, 0, 0.56, 0.025, 0.12, TD, tm()); for (const x of k > 1 ? [-0.2, 0.2, -0.28, 0.28] : [-0.24, 0.24]) { m.tube(x, 0.42, 0.04, 0.035, 0.24, P.dark, { n: 7 }); m.tube(x, 0.42, 0.17, 0.028, 0.03, P.red, { n: 7 }); } if (k > 2) m.box(0, 0.36, 0.26, 0.05, 0.05, 0.16, P.gold, { mat: METAL });
    part(out, [0, 0.74, 0], 'rotor', (d) => { d.cyl(0, 0, 0, 0.03, 0.03, 0.05, P.dark, { n: 6 }); for (let i = 0; i < (k > 1 ? 4 : 3); i++) d.yaw(i * Math.PI * 2 / (k > 1 ? 4 : 3), () => { d.box(0, 0.03, 0.29, 0.06, 0.012, 0.52, P.dark, { bev: 0 }); d.box(0, 0.031, 0.52, 0.061, 0.013, 0.07, P.yellow, { bev: 0 }); }); });
    part(out, [0.03, 0.62, -0.6], 'tailrotor', (d) => { for (let i = 0; i < 3; i++) d.pitch(i * 2.09, () => d.box(0, 0, 0, 0.01, 0.12, 0.03, P.dark, { bev: 0 })); }); out.fly = 1; out.muzzle = [[0.2, 0.42, 0.3]];
  },
  jet(m, out, k) {
    m.tube(0, 0.52, 0.02, 0.085, 0.6, T, { n: 8, ...team }); m.at(0, 0.52, 0.32, () => m.pitch(Math.PI / 2, () => m.cyl(0, 0, 0, 0.085, 0, 0.26, TL, { n: 8, ...team }))); m.ball(0, 0.57, 0.18, 0.07, P.glass, { n: 8, rows: 5, sz: 1.9, mat: METAL });
    const wing = (s, y, z0, z1, x, zt, c) => { const a = [[0, y, z0], [0, y, z1], [s * x, y, zt - 0.06], [s * x, y, zt + 0.05]], u = a.map((p) => [p[0], p[1] + 0.02, p[2]]); m.poly(s > 0 ? [u[0], u[3], u[2], u[1]] : u, c, TEAM); m.poly(s > 0 ? a : [a[0], a[3], a[2], a[1]], TD, TEAM); m.poly(s > 0 ? [a[0], a[3], u[3], u[0]] : [u[0], u[3], a[3], a[0]], c, TEAM); };
    for (const s of [-1, 1]) { wing(s, 0.5, 0.2, -0.24, 0.44, -0.2, T); wing(s, 0.52, -0.22, -0.36, 0.22, -0.37, TL); m.box(s * (k > 1 ? 0.08 : 0), 0.58, -0.28, 0.02, 0.18, 0.13, TL, tm({ tz: 0.6 })); m.box(s * 0.1, 0.45, 0.1, 0.07, 0.09, 0.22, P.steelD); m.tube(s * 0.26, 0.46, -0.05, 0.022, 0.26, P.white, { n: 6 }); m.tube(s * 0.26, 0.46, 0.1, 0.02, 0.05, P.red, { n: 6 }); if (k > 2) { m.tube(s * 0.36, 0.46, -0.1, 0.022, 0.24, P.white, { n: 6 }); } }
    for (const x of k > 1 ? [-0.05, 0.05] : [0]) { m.tube(x, 0.52, -0.33, 0.055, 0.1, P.dark, { n: 8 }); m.tube(x, 0.52, -0.4, 0.04, 0.07, '#ff9a3c', { n: 7, mat: GLOW }); } if (k > 2) star(m, -0.24, 0.525, -0.08, 0.07, P.gold, 1, true); out.fly = 1; out.muzzle = [[0, 0.5, 0.6]];
  },
  gunner(m, out) { m.cyl(0, 0, 0, 0.42, 0.36, 0.3, '#8d8375', { n: 8 }); m.cyl(0, 0.3, 0, 0.37, 0.37, 0.05, T, { n: 8, ...team }); part(out, [0, 0.35, 0], 'turret', (d) => { d.box(0, 0, 0, 0.36, 0.24, 0.4, T, tm({ tx: 0.8, tz: 0.8 })); for (const x of [-0.08, 0.08]) { d.tube(x, 0.13, 0.4, 0.04, 0.5, P.steelD); d.tube(x, 0.13, 0.62, 0.06, 0.1, P.dark); } }); out.muzzle = [[0, 0.48, 0.65]]; },
};
export const unitStage = (lv) => (lv >= 7 ? 3 : lv >= 4 ? 2 : 1);
export const unitModel = (type, level) => { const k = unitStage(level); return model(`u:${type}:${k}`, (m, out) => m.size(0.9 + k * 0.08, () => defs[type](m, out, k))); };
