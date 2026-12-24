import { barrels, crates, door, flagPole, GLOW, hazard, lamp, METAL, model, P, pad, part, sandbags, star, team, TEAM, windows } from './kit.js';

const { T, TD, TL } = P;
const tm = (o) => ({ mat: TEAM, ...o });

const defs = {
  hq(m, out, s) {
    pad(m, 4, 4, '#ddd5c4'); const H = 0.62 + s * 0.12;
    m.box(0, 0.07, 0, 3.3, 0.16, 3.3, P.concD, { top: P.conc });
    for (const [x, z] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) { // corner bastions
      m.cyl(x, 0.07, z, 0.42, 0.36, H * 0.95, P.creamD, { n: 8, a0: Math.PI / 8, top: P.conc }); m.cyl(x, 0.07 + H * 0.95, z, 0.4, 0.4, 0.09, T, { n: 8, a0: Math.PI / 8, ...team });
      if (s > 1) { m.cyl(x, 0.16 + H * 0.95, z, 0.17, 0.14, 0.14, P.steelD, { n: 8 }); m.at(x, 0.24 + H * 0.95, z, () => m.yaw(x > 0 ? 0.8 : -0.4, () => m.tube(0.05, 0.02, 0.2, 0.03, 0.4, P.steel, { n: 6 }))); } else lamp(m, x, 0.16 + H * 0.95, z, 0.2);
    }
    for (const x of [-1.62, 1.62]) m.box(x * 0.92, 0.07, 0, 0.16, 0.42, 2, P.creamD, { top: P.conc });
    m.box(0, 0.07, -1.5, 2, 0.42, 0.16, P.creamD);
    // main block
    m.box(0, 0.23, -0.1, 2.3, H, 2, P.cream, { top: P.conc, tx: 0.95, tz: 0.95 });
    m.box(0, 0.23, -0.1, 2.36, 0.12, 2.06, TD, tm()); m.box(0, 0.2 + H, -0.1, 2.3, 0.1, 2.0, T, tm());
    windows(m, 0, 0.23 + H * 0.5, 0.88, 2.0, 7, { h: 0.2 }); windows(m, 1.12, 0.23 + H * 0.5, -0.1, 1.7, 6, { h: 0.2, face: 'x' });
    // entrance
    m.box(0, 0.23, 1.0, 0.95, 0.5, 0.4, P.white, { top: P.conc }); m.box(0, 0.7, 1.05, 1.1, 0.07, 0.55, T, tm()); door(m, 0, 0.23, 1.2, 0.5, 0.36, { rows: 3 });
    for (let i = 0; i < 3; i++) m.box(0, 0.07, 1.36 + i * 0.09, 0.9, 0.13 - i * 0.045, 0.12, P.white, { bev: 0.01 });
    star(m, 0, 0.61, 1.215, 0.09, P.gold, 1, false, GLOW);
    // command tier
    const y = 0.3 + H, W = 1.45, h2 = 0.42 + s * 0.1; m.box(-0.1, y, -0.25, W, h2, 1.2, P.white, { top: P.conc, tx: 0.92, tz: 0.9 });
    m.box(-0.1, y + h2 * 0.36, -0.25, W * 1.0, h2 * 0.36, 1.21, P.glass, { mat: METAL, tx: 0.97, tz: 0.97 }); m.box(-0.1, y + h2, -0.25, W * 1.04, 0.1, 1.24, T, tm({ tx: 0.94, tz: 0.94 }));
    // tower
    const ty = y + h2 + 0.1, th = 0.35 + s * 0.28; m.cyl(-0.35, ty, -0.4, 0.3, 0.25, th, P.cream, { n: 8 }); m.cyl(-0.35, ty + th, -0.4, 0.27, 0.42, 0.12, TD, { n: 8, ...team });
    m.cyl(-0.35, ty + th + 0.12, -0.4, 0.4, 0.38, 0.18, P.glass, { n: 8, mat: METAL }); m.cyl(-0.35, ty + th + 0.3, -0.4, 0.46, 0.3, 0.12, T, { n: 8, ...team });
    m.cyl(-0.35, ty + th + 0.42, -0.4, 0.025, 0.01, 0.55, P.steel, { n: 5 }); m.ball(-0.35, ty + th + 0.97, -0.4, 0.035, P.red, { n: 6, rows: 4, mat: GLOW });
    part(out, [0.35, ty + 0.12, -0.4], 'spin', (d) => { d.cyl(0, 0, 0, 0.05, 0.04, 0.16, P.steel, { n: 6 }); d.at(0, 0.24, 0, () => d.pitch(-1.05, () => { d.cyl(0, 0, 0, 0.06, 0.28, 0.12, P.white, { n: 12, cap: false }); d.cyl(0, 0.115, 0, 0.0, 0.275, 0.004, TL, { n: 12, ...team }); d.cyl(0, 0, 0, 0.012, 0.012, 0.26, P.red, { n: 5 }); })); }, { speed: 0.5 });
    // helipad wing
    m.cyl(0.75, 0.3 + H, 0.48, 0.46, 0.46, 0.05, P.steelD, { n: 16, top: '#56666e' }); m.ring(0.75, 0.355 + H, 0.48, 0.33, 0.39, P.yellow, { n: 20 }); star(m, 0.75, 0.357 + H, 0.48, 0.2, P.white, 1, true);
    flagPole(m, out, -0.75, 0.3 + H, 0.62, 0.95); flagPole(m, out, 1.0, 0.07, 1.72, 1.0); flagPole(m, out, -1.0, 0.07, 1.72, 1.0);
    if (s > 2) { m.box(-0.1, y, 0.42, 0.9, 0.2, 0.3, P.gold, { mat: METAL }); for (const x of [-0.75, 0.55]) { m.cyl(x, y + h2 + 0.1, 0.1, 0.13, 0.1, 0.3, P.cream, { n: 8 }); m.cyl(x, y + h2 + 0.4, 0.1, 0.15, 0, 0.24, T, { n: 8, ...team }); } }
    for (const [x, z] of [[-1.8, 1.8], [1.8, 1.8], [1.8, -1.8]]) lamp(m, x, 0.07, z, 0.5);
    out.h = ty + th + 0.6;
  },
  barracks(m, out, s) {
    pad(m, 2, 2); const n = s > 1 ? 2 : 1;
    for (let i = 0; i < 2; i++) { // Nissen huts
      const x = -0.42 + i * 0.84; if (i && n < 1) break;
      m.box(x, 0.07, -0.2, 0.74, 0.16, 1.3, P.creamD); m.vault(x, 0.22, -0.2, 0.36, 1.36, T, { mat: TEAM, end: P.cream, sq: 1.05 + s * 0.06 });
      for (let k = 0; k < 4; k++) m.vault(x, 0.22, -0.72 + k * 0.35, 0.375, 0.05, TD, { mat: TEAM, sq: 1.05 + s * 0.06 });
      door(m, x, 0.1, 0.48, 0.24, 0.28, { rows: 2, color: P.woodD }); m.box(x, 0.44, 0.49, 0.18, 0.08, 0.03, P.glass, { mat: METAL });
      windows(m, 0.79, 0.27, -0.2, 0.9, 3, { face: 'x', h: 0.1 });
    }
    if (s > 1) { m.box(0, 0.07, -0.75, 0.36, 0.85, 0.36, P.cream); m.box(0, 0.92, -0.75, 0.46, 0.06, 0.46, TD, tm()); m.box(0, 0.98, -0.75, 0.36, 0.16, 0.36, P.glass, { mat: METAL }); m.cyl(0, 1.14, -0.75, 0.36, 0.02, 0.2, T, { n: 4, a0: Math.PI / 4, ...team }); }
    if (s > 2) star(m, 0, 0.7, -0.565, 0.13, P.gold, 1, false, GLOW);
    sandbags(m, -0.35, 0.86, 0.9, 6); flagPole(m, out, 0.75, 0.07, 0.72, 0.9); crates(m, 0.18, 0.07, 0.72); lamp(m, -0.88, 0.07, 0.6, 0.45); out.h = 1.1;
  },
  training(m, out, s) {
    pad(m, 2, 2, '#d8bd86'); m.quad(0, 0.075, 0.1, 1.7, 1.4, '#c9a86c');
    m.ring(0, 0.08, 0.15, 0.56, 0.6, P.white, { n: 24 });
    for (let i = 0; i < 3 + s; i++) { const x = -0.72 + i * (1.44 / (2 + s)); m.box(x, 0.07, -0.72, 0.03, 0.34, 0.03, P.woodD); m.at(x, 0.42, -0.7, () => m.pitch(Math.PI / 2, () => { m.cyl(0, 0, 0, 0.12, 0.12, 0.025, P.white, { n: 10 }); m.cyl(0, 0.025, 0, 0.08, 0.08, 0.005, P.red, { n: 10 }); m.cyl(0, 0.03, 0, 0.035, 0.035, 0.005, P.white, { n: 8 }); })); }
    m.box(0.62, 0.07, -0.1, 0.06, 0.62, 0.06, P.wood); m.box(0.62, 0.07, 0.4, 0.06, 0.62, 0.06, P.wood); m.box(0.62, 0.66, 0.15, 0.06, 0.05, 0.62, P.wood); // climbing frame
    for (let i = 0; i < 4; i++) m.box(0.62, 0.17 + i * 0.13, 0.15, 0.03, 0.03, 0.5, P.crate);
    m.gable(-0.55, 0.36, 0.05, 0.62, 0.24, 0.62, T, { mat: TEAM, end: P.cream }); m.box(-0.55, 0.07, 0.05, 0.54, 0.3, 0.5, P.cream); door(m, -0.55, 0.07, 0.3, 0.2, 0.22, { rows: 2 }); windows(m, -0.27, 0.18, 0.05, 0.4, 2, { face: 'x' });
    for (let i = 0; i < 3; i++) m.tube(0.05 + i * 0.16, 0.12, 0.62, 0.05, 0.36, P.wood, { dir: 'x', n: 7 });
    if (s > 1) { m.box(-0.75, 0.07, 0.75, 0.2, 0.9, 0.2, P.steel, { tx: 0.8, tz: 0.8 }); m.box(-0.75, 0.97, 0.75, 0.32, 0.16, 0.32, T, tm()); }
    if (s > 2) { m.box(0.1, 0.07, -0.45, 0.5, 0.2, 0.2, P.green); }
    flagPole(m, out, 0.85, 0.07, 0.82, 0.95); sandbags(m, 0.2, 0.86, 0.8, 5); out.h = 0.9;
  },
  tank(m, out, s) {
    pad(m, 2, 2); const h = 0.62 + s * 0.08;
    m.box(-0.12, 0.07, -0.22, 1.5, h, 1.25, P.cream, { top: P.conc }); m.box(-0.12, 0.07, -0.22, 1.54, 0.1, 1.29, TD, tm());
    for (let i = 0; i < 3; i++) m.at(-0.12, 0.07 + h, -0.63 + i * 0.41, () => { m.poly([[-0.76, 0, 0.2], [0.76, 0, 0.2], [0.76, 0.26, -0.16], [-0.76, 0.26, -0.16]], T, TEAM); m.poly([[0.76, 0, -0.2], [-0.76, 0, -0.2], [-0.76, 0.26, -0.16], [0.76, 0.26, -0.16]], P.glass, METAL); m.poly([[0.76, 0, 0.2], [0.76, 0, -0.2], [0.76, 0.26, -0.16]], P.cream); m.poly([[-0.76, 0, -0.2], [-0.76, 0, 0.2], [-0.76, 0.26, -0.16]], P.cream); }); // sawtooth roof
    door(m, -0.42, 0.07, 0.41, 0.6, 0.44, { color: P.steel, rows: 6 }); hazard(m, -0.42, 0.08, 0.62, 0.7, 0.1); windows(m, 0.34, 0.36, 0.41, 0.5, 2, { h: 0.18 }); windows(m, 0.64, 0.34, -0.22, 1, 4, { face: 'x', h: 0.2 });
    m.cyl(0.78, 0.07, -0.72, 0.11, 0.085, 1.05 + s * 0.12, P.brick, { n: 10 }); m.cyl(0.78, 0.95 + s * 0.12, -0.72, 0.105, 0.1, 0.1, P.white, { n: 10 }); out.smoke.push([0.78, 1.2 + s * 0.12, -0.72]);
    if (s > 1) { m.cyl(0.78, 0.07, -0.44, 0.1, 0.08, 1.0, P.brick, { n: 10 }); out.smoke.push([0.78, 1.1, -0.44]); }
    m.at(0.45, 0.07, 0.66, () => m.yaw(0.5, () => { m.box(0, 0.02, 0, 0.3, 0.12, 0.44, T, tm()); for (const x of [-0.17, 0.17]) m.box(x, 0, 0, 0.09, 0.12, 0.48, P.rubber); m.box(0, 0.14, -0.02, 0.22, 0.09, 0.24, TL, tm()); m.tube(0, 0.19, 0.25, 0.022, 0.34, P.steelD, { n: 6 }); }));
    m.box(-0.75, 0.07, 0.75, 0.16, 0.12, 0.3, P.steel); barrels(m, 0.82, 0.07, 0.15); lamp(m, -0.88, 0.07, 0.5, 0.45); if (s > 2) star(m, -0.42, 0.68, 0.42, 0.11, P.gold, 1, false, GLOW); out.h = 1.05;
  },
  hangar(m, out, s) {
    pad(m, 2, 2, '#9aa3a5'); m.box(-0.3, 0.07, -0.28, 1.2, 0.14, 1.2, P.creamD); m.vault(-0.3, 0.2, -0.28, 0.58, 1.24, T, { mat: TEAM, end: P.cream, n: 10, sq: 0.95 });
    for (let k = 0; k < 4; k++) m.vault(-0.3, 0.2, -0.78 + k * 0.33, 0.6, 0.05, P.white, { n: 10, sq: 0.95 });
    m.box(-0.3, 0.07, 0.35, 0.84, 0.46, 0.03, P.dark, { bev: 0 }); for (const x of [-0.78, 0.18]) m.box(x, 0.07, 0.38, 0.18, 0.46, 0.05, P.steel);
    m.at(-0.3, 0.1, 0.42, () => m.size(0.8, () => { m.tube(0, 0.14, 0, 0.09, 0.62, P.white, { r1: 0.05, mat: METAL }); m.box(0, 0.12, -0.02, 0.72, 0.025, 0.2, T, tm()); m.box(0, 0.18, -0.24, 0.02, 0.16, 0.12, T, tm()); }));
    m.cyl(0.62, 0.07, 0.55, 0.34, 0.34, 0.03, P.steelD, { n: 16, top: '#4f5d64' }); m.ring(0.62, 0.105, 0.55, 0.25, 0.29, P.yellow, { n: 18 }); m.box(0.55, 0.1, 0.55, 0.04, 0.008, 0.24, P.white, { bev: 0 }); m.box(0.69, 0.1, 0.55, 0.04, 0.008, 0.24, P.white, { bev: 0 }); m.box(0.62, 0.1, 0.55, 0.12, 0.008, 0.04, P.white, { bev: 0 });
    const th = 0.8 + s * 0.14; m.box(0.62, 0.07, -0.55, 0.34, th, 0.34, P.cream, { tx: 0.85, tz: 0.85 }); m.cyl(0.62, 0.07 + th, -0.55, 0.2, 0.3, 0.2, P.glass, { n: 8, mat: METAL }); m.cyl(0.62, 0.27 + th, -0.55, 0.32, 0.22, 0.08, T, { n: 8, ...team });
    m.cyl(0.62, 0.35 + th, -0.55, 0.015, 0.01, 0.3, P.steel, { n: 5 }); m.ball(0.62, 0.65 + th, -0.55, 0.03, P.red, { n: 6, rows: 4, mat: GLOW });
    part(out, [-0.88, 0.07, 0.8], 'flag', (f) => { f.cyl(0, 0, 0, 0.012, 0.012, 0.5, P.white, { n: 5 }); f.at(0, 0.45, 0, () => f.roll(-Math.PI / 2 - 0.2, () => { f.cyl(0, 0, 0, 0.06, 0.045, 0.12, P.red, { n: 7, cap: false }); f.cyl(0, 0.12, 0, 0.045, 0.03, 0.12, P.white, { n: 7 }); })); });
    if (s > 1) m.box(0.62, 0.07, -0.05, 0.4, 0.34, 0.4, P.creamD, { top: P.conc }); if (s > 2) star(m, -0.3, 0.62, 0.36, 0.1, P.gold, 1, false, GLOW); hazard(m, -0.3, 0.08, 0.86, 0.9, 0.08, 9); out.h = 1.1;
  },
  lab(m, out, s) {
    pad(m, 2, 2, '#e4e0d6'); m.cyl(-0.12, 0.07, -0.15, 0.72, 0.68, 0.42, P.white, { n: 12, top: P.conc }); m.cyl(-0.12, 0.2, -0.15, 0.725, 0.71, 0.14, P.glass, { n: 12, mat: METAL }); m.cyl(-0.12, 0.49, -0.15, 0.72, 0.66, 0.07, T, { n: 12, ...team });
    m.ball(-0.12, 0.54, -0.15, 0.5 + s * 0.03, P.glass, { n: 12, rows: 5, from: 0.5, mat: METAL, sy: 0.95 }); for (let i = 0; i < 6; i++) m.at(-0.12, 0.54, -0.15, () => m.yaw(i * Math.PI / 6 * 2, () => { for (let k = 0; k < 5; k++) { const a = k * 0.3, r = 0.51 + s * 0.03; m.at(0, Math.sin(a) * r * 0.95, Math.cos(a) * r, () => m.pitch(-a - 0.15 + Math.PI / 2 * 0, () => m.box(0, 0, 0, 0.035, 0.155, 0.03, P.white, { bev: 0 }))); } }));
    part(out, [-0.12, 1.08 + s * 0.03, -0.15], 'spin', (d) => { d.cyl(0, 0, 0, 0.03, 0.03, 0.12, P.steel, { n: 6 }); d.ring(0, 0.16, 0, 0.2, 0.25, P.gold, { n: 20, mat: METAL }); d.at(0, 0.15, 0, () => d.pitch(Math.PI, () => d.ring(0, 0, 0, 0.2, 0.25, P.gold, { n: 20, mat: METAL }))); d.ball(0, 0.16, 0, 0.09, '#8ff0ff', { n: 8, rows: 6, mat: GLOW }); }, { speed: 1.4 });
    m.box(0.55, 0.07, 0.55, 0.62, 0.36, 0.56, P.cream, { top: P.conc }); m.box(0.55, 0.43, 0.55, 0.66, 0.06, 0.6, TD, tm()); door(m, 0.55, 0.07, 0.83, 0.2, 0.24, { rows: 2 }); windows(m, 0.86, 0.2, 0.55, 0.4, 2, { face: 'x' });
    for (let i = 0; i < 1 + s; i++) { m.cyl(-0.72 + i * 0.26, 0.07, 0.72, 0.09, 0.09, 0.28 + (i % 2) * 0.1, i % 2 ? '#7ce0c0' : '#ffd36b', { n: 8, mat: METAL, top: P.steel }); } 
    m.box(0.72, 0.07, -0.7, 0.05, 0.5, 0.05, P.steel); m.at(0.72, 0.56, -0.7, () => m.pitch(0.6, () => m.box(0, 0, 0, 0.44, 0.03, 0.34, '#2b5f9e', { mat: METAL }))); out.h = 1.3;
  },
  gold(m, out, s) {
    pad(m, 2, 2, '#c9ad7c');
    for (const [x, z, r, h] of [[-0.45, -0.45, 0.62, 0.85], [0.3, -0.6, 0.46, 0.62], [-0.72, 0.15, 0.34, 0.42]]) { m.cyl(x, 0.05, z, r, r * 0.42, h, '#a08a70', { n: 7, a0: x, top: '#b9a185' }); }
    for (const [x, y, z, r] of [[-0.12, 0.42, -0.08, 0.1], [0.42, 0.38, -0.2, 0.09], [-0.5, 0.86, -0.36, 0.13], [-0.76, 0.4, 0.3, 0.08], [0.1, 0.5, -0.42, 0.09]]) m.cyl(x, y, z, r, r * 0.3, r * 1.7, P.gold, { n: 5, mat: METAL });
    m.box(-0.3, 0.07, 0.16, 0.52, 0.5, 0.2, P.woodD); m.box(-0.3, 0.07, 0.27, 0.34, 0.38, 0.03, '#1c1712', { bev: 0 }); for (const x of [-0.52, -0.08]) m.box(x, 0.07, 0.29, 0.08, 0.5, 0.08, P.wood); m.box(-0.3, 0.55, 0.29, 0.6, 0.09, 0.1, P.wood);
    for (const x of [-0.39, -0.21]) m.box(x, 0.07, 0.62, 0.025, 0.03, 0.66, P.steel, { bev: 0 }); for (let i = 0; i < 5; i++) m.box(-0.3, 0.065, 0.36 + i * 0.13, 0.3, 0.02, 0.05, P.woodD, { bev: 0 });
    m.box(-0.3, 0.12, 0.66, 0.28, 0.16, 0.32, P.steelD); m.ball(-0.3, 0.26, 0.66, 0.15, P.gold, { n: 7, rows: 3, from: 0.5, mat: METAL });
    m.box(0.52, 0.07, 0.42, 0.62, 0.42, 0.6, P.cream); m.gable(0.52, 0.49, 0.42, 0.74, 0.26, 0.72, T, { mat: TEAM, end: P.cream }); door(m, 0.52, 0.07, 0.72, 0.2, 0.26, { rows: 2 }); windows(m, 0.83, 0.22, 0.42, 0.45, 2, { face: 'x' });
    part(out, [0.62, 0.95, -0.35], 'wheel', (d) => { for (let i = 0; i < 8; i++) d.roll(i * Math.PI / 4, () => d.box(0, 0, 0, 0.025, 0.24, 0.03, P.woodD, { bev: 0 })); for (let i = 0; i < 12; i++) d.roll(i * Math.PI / 6, () => d.box(0, 0.22, 0, 0.13, 0.035, 0.05, P.red, { bev: 0 })); });
    m.box(0.45, 0.07, -0.42, 0.06, 0.92, 0.06, P.wood); m.box(0.79, 0.07, -0.42, 0.06, 0.92, 0.06, P.wood); if (s > 1) for (let i = 0; i < 3; i++) m.box(0.1 + i * 0.13, 0.07, 0.86, 0.11, 0.07, 0.07, P.gold, { mat: METAL, tx: 0.7, tz: 0.7 }); if (s > 2) m.box(0.23, 0.14, 0.86, 0.22, 0.07, 0.07, P.gold, { mat: METAL, tx: 0.8, tz: 0.7 }); out.h = 1.1;
  },
  iron(m, out, s) {
    pad(m, 2, 2, '#b8a797'); for (const [x, z, r, h] of [[-0.55, -0.55, 0.5, 0.6], [0.0, -0.68, 0.36, 0.42]]) m.cyl(x, 0.05, z, r, r * 0.35, h, P.ore, { n: 7, a0: z, top: '#cf7450' });
    m.box(0.45, 0.07, -0.3, 0.7, 0.62, 0.7, P.creamD, { top: P.conc }); m.box(0.45, 0.69, -0.3, 0.74, 0.07, 0.74, T, tm()); m.cyl(0.32, 0.76, -0.36, 0.2, 0.15, 0.36 + s * 0.08, P.steelD, { n: 10 }); m.cyl(0.62, 0.76, -0.36, 0.1, 0.08, 0.6 + s * 0.08, P.brick, { n: 8 }); out.smoke.push([0.62, 1.42 + s * 0.08, -0.36]);
    m.box(0.45, 0.14, 0.06, 0.34, 0.24, 0.03, '#ff8a2e', { mat: GLOW, bev: 0 }); m.box(0.45, 0.36, 0.08, 0.44, 0.07, 0.08, P.steelD); windows(m, 0.81, 0.36, -0.3, 0.5, 3, { face: 'x', h: 0.14 });
    m.at(-0.5, 0.1, 0.05, () => m.yaw(1.1, () => m.pitch(-0.32, () => { m.box(0, 0, 0.35, 0.2, 0.05, 1.0, P.steelD); m.box(0, 0.05, 0.35, 0.14, 0.02, 1.0, P.rubber); for (let i = 0; i < 4; i++) m.ball(0, 0.09, 0.0 + i * 0.24, 0.055, P.ore, { n: 5, rows: 3 }); })));
    for (let r = 0; r < 1 + Math.min(2, s); r++) for (let i = 0; i < 4 - r; i++) m.box(-0.5 + i * 0.2 + r * 0.1, 0.07 + r * 0.09, 0.7, 0.18, 0.09, 0.34, P.steel, { mat: METAL, tx: 0.8, tz: 0.92 });
    m.box(0.6, 0.07, 0.62, 0.3, 0.2, 0.42, T, tm()); m.box(0.6, 0.27, 0.72, 0.28, 0.16, 0.2, P.glass, { mat: METAL }); m.box(0.6, 0.27, 0.5, 0.26, 0.08, 0.2, P.ore); for (const [x, z] of [[0.45, 0.48], [0.75, 0.48], [0.45, 0.76], [0.75, 0.76]]) m.tube(x, 0.11, z, 0.06, 0.06, P.rubber, { dir: 'x', n: 8 }); out.h = 1.2;
  },
  oil(m, out, s) {
    pad(m, 2, 2, '#b9b8ae');
    for (const [x, z, r, h] of [[-0.52, -0.5, 0.36, 0.55], [0.3, -0.58, 0.3, 0.75]]) { m.cyl(x, 0.07, z, r, r, h, P.white, { n: 14, top: P.creamD }); m.cyl(x, 0.07 + h * 0.55, z, r * 1.015, r * 1.015, h * 0.2, T, { n: 14, ...team }); m.cyl(x, 0.07 + h, z, r, r * 0.25, 0.09, P.creamD, { n: 14 }); for (let i = 0; i < 6; i++) m.box(x + r + 0.02, 0.12 + i * h / 6.4, z + 0.05, 0.015, 0.02, 0.12, P.steelD, { bev: 0 }); }
    m.tube(-0.1, 0.24, -0.5, 0.04, 0.5, P.red, { dir: 'x' }); m.tube(0.3, 0.2, -0.05, 0.04, 0.6, P.red); m.tube(0.62, 0.36, -0.55, 0.035, 0.5, P.yellow, { dir: 'x' }); m.cyl(0.82, 0.07, -0.55, 0.05, 0.05, 0.9 + s * 0.12, P.steel, { n: 8 });
    part(out, [0.82, 0.97 + s * 0.12, -0.55], 'flame', (d) => { d.cyl(0, 0, 0, 0.07, 0.09, 0.1, '#ffb52e', { n: 7, mat: GLOW, cap: false }); d.cyl(0, 0.1, 0, 0.09, 0, 0.24, '#ff7d22', { n: 7, mat: GLOW }); });
    // pump jack
    m.box(-0.3, 0.07, 0.5, 0.95, 0.08, 0.3, P.steelD); for (const z of [0.4, 0.6]) { m.at(-0.28, 0.12, z, () => { m.roll(0.24, () => m.box(0, 0, 0, 0.05, 0.6, 0.04, TD, tm())); m.roll(-0.24, () => m.box(0, 0, 0, 0.05, 0.6, 0.04, TD, tm())); }); }
    part(out, [-0.28, 0.7, 0.5], 'pump', (d) => { d.box(0.02, 0, 0, 0.92, 0.09, 0.1, T, tm()); d.box(-0.45, -0.14, 0, 0.12, 0.34, 0.12, P.yellow); d.box(0.42, -0.14, 0, 0.16, 0.24, 0.16, P.steelD); });
    m.cyl(-0.72, 0.07, 0.5, 0.05, 0.05, 0.3, P.steel, { n: 8 }); m.box(0.6, 0.07, 0.55, 0.42, 0.34, 0.4, P.cream); m.box(0.6, 0.41, 0.55, 0.47, 0.06, 0.45, T, tm()); door(m, 0.6, 0.07, 0.75, 0.15, 0.22, { rows: 2 }); barrels(m, 0.14, 0.07, 0.75, P.yellow, 4); if (s > 1) { m.cyl(-0.05, 0.07, 0.02, 0.17, 0.17, 0.36, P.white, { n: 10 }); m.ball(-0.05, 0.43, 0.02, 0.17, T, { n: 10, rows: 3, from: 0.5, ...team }); } if (s > 2) m.tube(-0.55, 0.3, 0.02, 0.14, 0.6, P.white, { dir: 'x' }); out.h = 1.0;
  },
  farm(m, out, s) {
    m.box(0, 0, 0, 1.9, 0.06, 1.9, P.soil, { top: '#9a6d47' });
    const cols = ['#e8c13f', '#7cb543', '#e8c13f', '#8fc04a']; for (let i = 0; i < 4; i++) { const z = 0.82 - i * 0.2; m.box(-0.3, 0.06, z, 1.2, 0.04, 0.13, '#7a5236'); for (let k = 0; k < 9; k++) m.cyl(-0.84 + k * 0.135, 0.09, z, 0.055, 0.02, 0.11 + ((k * 7 + i) % 3) * 0.02, cols[i], { n: 5 }); }
    m.box(-0.4, 0.06, -0.48, 0.86, 0.42, 0.66, P.red); m.box(-0.4, 0.06, -0.48, 0.9, 0.06, 0.7, P.white); m.poly([[-0.02 + 0.05, 0.48, -0.15], [0.03, 0.48, -0.81], [0.03, 0.75, -0.7], [0.03, 0.88, -0.48], [0.03, 0.75, -0.26]], P.red);
    for (const k of [1, -1]) { const z = (v) => -0.48 + v * k, q = (a, b) => (k > 0 ? a : [...a].reverse()); m.poly(q([[-0.88, 0.46, z(0.38)], [0.08, 0.46, z(0.38)], [0.08, 0.75, z(0.24)], [-0.88, 0.75, z(0.24)]]), T, TEAM); m.poly(q([[-0.88, 0.75, z(0.24)], [0.08, 0.75, z(0.24)], [0.08, 0.9, z(0)], [-0.88, 0.9, z(0)]]), TL, TEAM); }
    door(m, -0.4, 0.06, -0.15, 0.3, 0.3, { color: P.white, rows: 2 }); m.box(0.035, 0.52, -0.48, 0.02, 0.14, 0.16, P.white, { bev: 0 });
    m.cyl(0.62, 0.06, -0.6, 0.24, 0.24, 0.75 + s * 0.08, P.white, { n: 12 }); m.cyl(0.62, 0.3, -0.6, 0.245, 0.245, 0.06, P.steel, { n: 12 }); m.ball(0.62, 0.81 + s * 0.08, -0.6, 0.24, T, { n: 12, rows: 4, from: 0.5, ...team });
    if (s > 1) { m.cyl(0.26, 0.06, -0.72, 0.17, 0.17, 0.6, P.white, { n: 10 }); m.ball(0.26, 0.66, -0.72, 0.17, T, { n: 10, rows: 3, from: 0.5, ...team }); }
    for (const [a, b] of [[0.55, 0], [0.75, 0.05], [0.63, 0.2]]) m.tube(a, 0.14, b, 0.09, 0.14, '#e9c96a', { dir: 'x', n: 8 });
    m.box(0.66, 0.06, 0.62, 0.05, 0.5, 0.05, P.wood, {}); part(out, [0.66, 0.58, 0.68], 'wheel', (d) => { for (let i = 0; i < 6; i++) d.roll(i * Math.PI / 3, () => d.box(0, 0.03, 0, 0.09, 0.24, 0.015, P.white, { bev: 0 })); d.ball(0, 0, 0, 0.04, P.red, { n: 6, rows: 4 }); }, { speed: 1.6 });
    for (let i = 0; i < 8; i++) { m.box(0.92, 0.04, -0.85 + i * 0.24, 0.035, 0.18, 0.035, P.white, { bev: 0 }); } m.box(0.92, 0.14, 0, 0.02, 0.03, 1.8, P.white, { bev: 0 }); out.h = 1.05;
  },
  hospital(m, out, s) {
    pad(m, 2, 2, '#e6e4dc'); const h = 0.55 + s * 0.1; m.box(-0.1, 0.07, -0.25, 1.5, h, 1.1, P.white, { top: P.conc }); m.box(-0.1, 0.07 + h, -0.25, 1.54, 0.07, 1.14, T, tm()); m.box(-0.1, 0.07, -0.25, 1.53, 0.08, 1.13, TD, tm());
    m.box(-0.3, 0.14 + h, -0.35, 0.8, 0.3, 0.7, P.white, { top: P.conc }); m.box(-0.3, 0.44 + h, -0.35, 0.84, 0.05, 0.74, T, tm()); windows(m, 0.11, 0.2 + h, -0.35, 0.5, 2, { face: 'x', h: 0.14 }); windows(m, -0.1, 0.32, 0.31, 1.35, 6, { h: 0.18 }); windows(m, 0.66, 0.32, -0.25, 0.9, 4, { face: 'x', h: 0.18 });
    m.at(-0.3, 0.27 + h, 0.015, () => { m.box(0, -0.1, 0, 0.07, 0.24, 0.03, P.red, { mat: GLOW, bev: 0 }); m.box(0, -0.015, 0, 0.24, 0.07, 0.03, P.red, { mat: GLOW, bev: 0 }); });
    m.box(-0.1, 0.07, 0.45, 0.5, 0.36, 0.3, P.cream); m.box(-0.1, 0.43, 0.5, 0.6, 0.05, 0.46, P.red); door(m, -0.1, 0.07, 0.6, 0.26, 0.26, { rows: 1, color: P.glass });
    m.at(0.58, 0.07, 0.66, () => { m.box(0, 0.05, 0, 0.26, 0.24, 0.5, P.white); m.box(0, 0.05, 0.2, 0.27, 0.07, 0.12, P.red); m.box(0, 0.17, 0.26, 0.22, 0.1, 0.03, P.glass, { mat: METAL }); m.box(0.133, 0.13, -0.05, 0.01, 0.12, 0.04, P.red, { bev: 0 }); m.box(0.133, 0.17, -0.05, 0.01, 0.04, 0.12, P.red, { bev: 0 }); m.box(0, 0.29, 0.1, 0.12, 0.04, 0.05, '#5bb7ff', { mat: GLOW }); for (const [x, z] of [[-0.12, -0.15], [0.12, -0.15], [-0.12, 0.16], [0.12, 0.16]]) m.tube(x, 0.05, z, 0.05, 0.05, P.rubber, { dir: 'x', n: 8 }); });
    if (s > 1) { m.cyl(0.42, 0.14 + h, -0.42, 0.25, 0.25, 0.04, P.red, { n: 14 }); m.box(0.42, 0.18 + h, -0.42, 0.06, 0.006, 0.3, P.white, { bev: 0 }); m.box(0.42, 0.18 + h, -0.42, 0.3, 0.007, 0.06, P.white, { bev: 0 }); }
    m.gable(-0.68, 0.07, 0.68, 0.4, 0.3, 0.4, P.white, { end: P.red }); lamp(m, 0.88, 0.07, -0.85, 0.5); out.h = 1.1;
  },
  warehouse(m, out, s) {
    pad(m, 2, 2); const h = 0.5 + s * 0.08; m.box(-0.1, 0.07, -0.3, 1.5, h, 1.1, P.creamD); m.gable(-0.1, 0.07 + h, -0.3, 1.62, 0.34, 1.24, T, { mat: TEAM, end: P.cream }); for (let i = 0; i < 2; i++) door(m, -0.48 + i * 0.68, 0.07, 0.25, 0.46, 0.38, { color: i ? P.steel : P.yellow, rows: 5 }); windows(m, 0.66, 0.36, -0.3, 0.9, 3, { face: 'x', h: 0.12 });
    const c = [P.red, P.yellow, '#3f8fb0', P.green]; for (let i = 0; i < 2 + s; i++) m.box(-0.62 + (i % 3) * 0.5, 0.07 + Math.floor(i / 3) * 0.2, 0.72, 0.45, 0.2, 0.22, c[i % 4], { bev: 0.012 });
    m.at(0.72, 0.07, 0.5, () => { m.box(0, 0.04, 0, 0.2, 0.14, 0.26, P.yellow); m.box(0, 0.18, -0.04, 0.17, 0.16, 0.14, P.dark); m.box(0, 0.02, 0.24, 0.16, 0.02, 0.2, P.steel); m.box(0, 0.02, 0.15, 0.16, 0.36, 0.02, P.steel); }); if (s > 1) m.cyl(-0.45, 0.35 + h, -0.3, 0.1, 0.1, 0.16, P.steel, { n: 8 }); out.h = 1.0;
  },
  tower(m, out, s) {
    m.cyl(0, 0, 0, 0.46, 0.44, 0.1, P.concD, { n: 8, a0: Math.PI / 8, top: P.conc }); m.cyl(0, 0.1, 0, 0.36, 0.28, 0.5 + s * 0.12, P.cream, { n: 8, a0: Math.PI / 8 }); m.cyl(0, 0.24, 0, 0.35, 0.335, 0.1, T, { n: 8, a0: Math.PI / 8, ...team });
    const y = 0.6 + s * 0.12; m.cyl(0, y, 0, 0.3, 0.42, 0.12, P.creamD, { n: 8, a0: Math.PI / 8, top: P.conc }); for (let i = 0; i < 8; i++) m.at(0, y + 0.12, 0, () => m.yaw(i * Math.PI / 4, () => m.box(0, 0, 0.36, 0.16, 0.09, 0.07, P.creamD)));
    part(out, [0, y + 0.12, 0], 'turret', (d) => { d.cyl(0, 0, 0, 0.16, 0.14, 0.07, P.steelD, { n: 10 }); d.box(0, 0.07, -0.02, 0.28, 0.2, 0.32, T, tm({ tx: 0.8, tz: 0.8 })); const g = s > 1 ? [-0.07, 0.07] : [0]; for (const x of g) { d.tube(x, 0.17, 0.32, 0.03 + s * 0.004, 0.42, P.steelD, { n: 8 }); d.tube(x, 0.17, 0.52, 0.045, 0.08, P.dark, { n: 8 }); } if (s > 2) d.box(0, 0.27, -0.05, 0.1, 0.08, 0.12, P.red, { mat: GLOW }); }); out.turretY = y + 0.29; out.h = 1.1;
  },
};
export const buildingModel = (type, level) => { const s = level >= 10 ? 3 : level >= 5 ? 2 : 1; return model(`b:${type}:${s}`, (m, out) => { defs[type](m, out, s); }); };

/** Bamboo-and-plank scaffold shown while a building is under construction. */
export const scaffold = (w, h) => model(`sc:${w}`, (m) => {
  const r = w / 2 - 0.08, H = w > 3 ? 1.5 : w > 1 ? 1.0 : 0.95; const n = w > 3 ? 4 : w > 1 ? 2 : 1;
  for (let i = 0; i <= n; i++) for (const [a, b] of [[1, 0], [0, 1]]) { const p = -r + (2 * r / n) * i; m.box(a ? p : r, 0, a ? r : p, 0.045, H, 0.045, P.wood, { bev: 0 }); }
  for (const y of [H * 0.45, H * 0.92]) { m.box(0, y, r, w - 0.1, 0.03, 0.12, P.crate); m.box(r, y, 0, 0.12, 0.03, w - 0.1, P.crate); }
  for (let i = 0; i < n; i++) { const p = -r + (2 * r / n) * (i + 0.5); m.at(p, 0, r + 0.02, () => m.roll(0.5, () => m.box(0, -0.02, 0, 0.03, H * 0.52, 0.02, P.woodD, { bev: 0 }))); m.at(r + 0.02, 0, p, () => m.pitch(0.5, () => m.box(0, -0.02, 0, 0.02, H * 0.52, 0.03, P.woodD, { bev: 0 }))); }
  hazard(m, 0, 0.09, r + 0.0, w - 0.3, 0.06, w * 5);
});
