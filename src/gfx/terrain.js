import { fbm, norm, rng, smooth } from './math.js';
import { hex, Mesh, MAT } from './mesh.js';

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Heightfield mesh. h(x,z) gives height, paint(x,z,y,slope) gives rgb. facet: above this height faces are flat-shaded. */
export function heightMesh({ h, paint, x0, x1, step, cut = -0.75, facet = 1.1 }) {
  const n = Math.round((x1 - x0) / step) + 1, H = new Float32Array(n * n), C = new Array(n * n), N = new Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = h(x0 + i * step, x0 + j * step);
  const g = (i, j) => H[Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const nr = norm([g(i - 1, j) - g(i + 1, j), step * 2, g(i, j - 1) - g(i, j + 1)]);
    N[j * n + i] = nr; C[j * n + i] = paint(x0 + i * step, x0 + j * step, H[j * n + i], 1 - nr[1]);
  }
  const m = new Mesh();
  const tri = (a, b, c) => {
    if (a[1] < cut && b[1] < cut && c[1] < cut) return;
    const flat = Math.max(a[1], b[1], c[1]) > facet;
    let f; if (flat) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; f = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); }
    for (const p of [a, b, c]) m.vert(p, f || N[p[3]], C[p[3]], MAT.ground);
  };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const P = (a, b) => [x0 + a * step, H[b * n + a], x0 + b * step, b * n + a], a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    if ((i + j) & 1) { tri(a, d, b); tri(b, d, c); } else { tri(a, d, c); tri(a, c, b); }
  }
  return m.data();
}

/** Distance to the waterline, used for foam bands and depth colour. */
export function shoreField(h, x0, size, level, deep = 6, n = 256) {
  const D = new Float32Array(n * n), s = size / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) D[j * n + i] = h(x0 + (i + 0.5) * s, x0 + (j + 0.5) * s) > level ? 0 : 1e6;
  const r2 = s * Math.SQRT2, v = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 1e6 : D[j * n + i]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) D[j * n + i] = Math.min(D[j * n + i], v(i - 1, j) + s, v(i, j - 1) + s, v(i - 1, j - 1) + r2, v(i + 1, j - 1) + r2);
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) D[j * n + i] = Math.min(D[j * n + i], v(i + 1, j) + s, v(i, j + 1) + s, v(i + 1, j + 1) + r2, v(i - 1, j + 1) + r2);
  return { data: Uint8Array.from(D, (d) => Math.min(255, (d / deep) * 255)), n, x0, size, deep };
}

const G = { sand: hex('#ecd6a0'), wet: hex('#c9ad77'), grass: hex('#7fb04a'), lush: hex('#5a9640'), dry: hex('#b4bd5c'), rock: hex('#a39a8c'), dark: hex('#7c766f'), snow: hex('#f2f6f7'), dirt: hex('#bd9a68') };
export const GROUND = G;

/** Shared painter: sand at the waterline, grass with patches, rock on slopes, snow on peaks. */
export function paintLand(o = {}) {
  const { snow = 5, rockAt = 0.2, beach = 0.02 } = o;
  return (x, z, y, sl) => {
    const n = fbm(x * 0.35, z * 0.35, 9, 3), k = fbm(x * 1.4, z * 1.4, 4, 2);
    let c = mix(G.grass, n > 0.5 ? G.lush : G.dry, Math.min(1, Math.abs(n - 0.5) * 3.2));
    c = mix(c, G.dirt, smooth(0.62, 0.74, k) * 0.35);
    c = mix(c, mix(G.rock, G.dark, k), smooth(rockAt, rockAt + 0.13, sl));
    c = mix(c, G.snow, smooth(snow - 0.5, snow + 0.5, y + k) * (1 - smooth(0.42, 0.6, sl)));
    c = mix(mix(G.wet, G.sand, smooth(-0.5, -0.12, y)), c, smooth(beach - 0.22, beach + 0.06, y + (k - 0.5) * 0.14));
    return c;
  };
}

/** A strip of road laid over terrain along points [[x,z],...]. */
export function ribbon(m, pts, w, color, h, lift = 0.05) {
  const L = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l * w / 2, nz = -dx / l * w / 2, y = h(p[0], p[1]) + lift; return [[p[0] + nx, y, p[1] + nz], [p[0] - nx, y, p[1] - nz]]; });
  for (let i = 0; i < L.length - 1; i++) m.poly([L[i][0], L[i][1], L[i + 1][1], L[i + 1][0]], color);
}
export const scatter = (seed, n, fn) => { const r = rng(seed); for (let i = 0; i < n; i++) fn(r, i); };
