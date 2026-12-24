import { clamp, fbm, noise, rng, smooth } from '../gfx/math.js';
import { RIVALS } from './config.js';

export const WORLD = { x0: -52, x1: 52, level: -0.22 };
export const HOME = { x: 6, z: 14 };
export const riverX = (z) => -9 + Math.sin(z * 0.085 + 0.6) * 9 + Math.sin(z * 0.21) * 2.2;
const ridge = (x, z) => { const a = smooth(17, 4, Math.abs((x + 26) - (z + 22) * 0.35)) * smooth(-50, -40, z) * smooth(26, 8, z), b = smooth(9, 2, Math.hypot(x - 30, (z + 24) * 0.7)), c = smooth(8, 2, Math.hypot((x - 34) * 0.7, z - 27)); return Math.max(a, b, c * 0.8); };

const flats = [];
/** Terrain height of the world map; sites press small level pads into it. */
export function worldHeight(x, z) {
  const r = Math.hypot(x, z * 1.05), edge = 44 + (fbm(x * 0.07, z * 0.07, 3, 3) - 0.5) * 26;
  let h = smooth(edge + 3, edge - 6, r) * 1.0 - 0.72; const land = smooth(-0.2, 0.25, h);
  h += land * (fbm(x * 0.11, z * 0.11, 21, 3) - 0.42) * 1.5;
  const m = ridge(x, z); if (m > 0) h += land * m * (1.2 + 5.6 * Math.pow(1 - Math.abs(fbm(x * 0.19, z * 0.19, 5, 4) * 2 - 1), 2.2));
  const d = Math.abs(x - riverX(z)); h = Math.min(h, -0.75 + smooth(0.9, 3.4, d) * 8) * (d < 6 ? 1 : 1);
  for (const f of flats) { const q = Math.hypot(x - f.x, z - f.z); if (q < f.r + 2) h = h + (f.y - h) * smooth(f.r + 2, f.r, q); }
  return h;
}

const KIND = { camp: 'Raider camp', base: 'Rival base', gold: 'Gold vein', iron: 'Iron seam', oil: 'Oil seep', food: 'Wild farmland', gem: 'Diamond crater', ally: 'Allied outpost', tower: 'Relay tower' };
export const SITES = (() => {
  const r = rng(77), out = [], dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const fits = (x, z, gap) => worldHeight(x, z) > 0.05 && worldHeight(x, z) < 1.5 && ridge(x, z) < 0.25 && Math.abs(x - riverX(z)) > 3.6 && dist(HOME, x, z) > 5.2 && Math.hypot(x, z) < 41 && out.every((s) => dist(s, x, z) > gap + (s.kind === 'base' ? 1.4 : 0));
  const put = (kind, n, lo, hi, gap) => { let c = 0; for (let i = 0; i < 6000 && c < n; i++) { const a = r() * 6.283, q = lo + (hi - lo) * Math.pow((c + r()) / n, 0.8), x = HOME.x + Math.cos(a) * q, z = HOME.z + Math.sin(a) * q; if (fits(x, z, gap)) { out.push({ kind, x, z, d: q }); c++; } } };
  put('base', 8, 13, 56, 5.2); put('ally', 3, 9, 34, 5); put('tower', 3, 16, 44, 4.5); put('camp', 26, 5.5, 58, 4);
  for (const k of ['gold', 'food', 'iron', 'oil']) put(k, 5, 5.5, 46, 3.3); put('gem', 3, 18, 50, 3.3);
  let b = 0, t = 0;
  return out.map((s, i) => {
    const lv = s.kind === 'base' ? clamp(Math.round(2 + s.d / 4.2), 4, 16) : s.kind === 'camp' ? clamp(Math.round((s.d - 3) / 3), 1, 18) : s.kind === 'tower' ? clamp(Math.round(s.d / 4), 4, 12) : clamp(Math.round(s.d / 7), 1, 7);
    return { ...s, id: `s${i}`, lv, hue: s.kind === 'base' ? b : 0, name: s.kind === 'base' ? RIVALS[b++ % RIVALS.length] : s.kind === 'tower' ? ['Relay Alpha', 'Relay Bravo', 'Relay Delta'][t++] : KIND[s.kind], label: KIND[s.kind], seed: 500 + i };
  });
})();
for (const s of [{ ...HOME, r: 2.6 }, ...SITES.map((s) => ({ x: s.x, z: s.z, r: s.kind === 'base' ? 2.1 : s.kind === 'ally' ? 1.9 : 1.3 }))]) flats.push({ ...s, y: clamp(worldHeight(s.x, s.z), 0.12, 0.9) });
for (const s of SITES) s.y = worldHeight(s.x, s.z);
HOME.y = worldHeight(HOME.x, HOME.z);
export const siteById = (id) => SITES.find((s) => s.id === id);
export const siteDist = (s) => Math.hypot(s.x - HOME.x, s.z - HOME.z);

/** Roads: each site links to the nearest site that is closer to home. */
export const ROADS_W = SITES.filter((s) => !['gem'].includes(s.kind)).map((s) => {
  let best = HOME, d = siteDist(s); for (const q of SITES) if (siteDist(q) < siteDist(s) - 1) { const e = Math.hypot(q.x - s.x, q.z - s.z); if (e < d) { d = e; best = q; } }
  const n = Math.max(6, Math.round(d * 2)), nx = -(best.z - s.z) / d, nz = (best.x - s.x) / d, k = (noise(s.x, s.z, 8) - 0.5) * d * 0.3;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = Math.sin(t * Math.PI) * k; return [s.x + (best.x - s.x) * t + nx * w, s.z + (best.z - s.z) * t + nz * w]; });
});
export const isRiver = (x, z) => Math.abs(x - riverX(z)) < 2.7;
