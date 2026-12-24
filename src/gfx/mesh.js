import { apply, cross, ident, mul, norm, rotX, rotY, rotZ, scale, sub, translate } from './math.js';

// Surface kinds, stored per vertex and read by the fragment shader.
export const MAT = { plain: 0, team: 1, glow: 2, metal: 3, ground: 4 };
export const STRIDE = 10;

const cache = {};
export const hex = (c) => cache[c] || (cache[c] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));

/** Builds flat-shaded low-poly geometry from convex pieces. y is up; pieces sit on their base. */
export class Mesh {
  constructor() { this.d = []; this.stack = []; this.m = ident(); }
  save() { this.stack.push(this.m); return this; }
  restore() { this.m = this.stack.pop(); return this; }
  at(x, y, z, fn) { return this.with(translate(x, y, z), fn); }
  yaw(a, fn) { return this.with(rotY(a), fn); }
  pitch(a, fn) { return this.with(rotX(a), fn); }
  roll(a, fn) { return this.with(rotZ(a), fn); }
  size(s, fn) { return this.with(scale(s), fn); }
  with(t, fn) { this.save(); this.m = mul(this.m, t); fn(this); return this.restore(); }

  vert(p, n, c, mat) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], mat); }
  poly(pts, color, mat = 0) {
    const q = pts.map((p) => apply(this.m, p)), c = hex(color);
    const n = norm(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    for (let i = 1; i < q.length - 1; i++) { this.vert(q[0], n, c, mat); this.vert(q[i], n, c, mat); this.vert(q[i + 1], n, c, mat); }
    return this;
  }
  /** Box centred on x,z with its base at y. tx/tz taper the top; bev chamfers the top edge so it catches light. */
  box(x, y, z, w, h, d, color, o = {}) {
    const { tx = 1, tz = 1, mat = 0, top = color, topMat = mat, bev = Math.min(0.03, w * 0.12, h * 0.2, d * 0.12) } = o;
    const ring = (yy, ww, dd) => [[x - ww / 2, yy, z + dd / 2], [x + ww / 2, yy, z + dd / 2], [x + ww / 2, yy, z - dd / 2], [x - ww / 2, yy, z - dd / 2]];
    const a = ring(y, w, d), b = ring(y + h - bev, w * tx, d * tz), c = ring(y + h, w * tx - bev * 2, d * tz - bev * 2);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.poly([a[i], a[j], b[j], b[i]], color, mat);
      if (bev > 0.001) this.poly([b[i], b[j], c[j], c[i]], top, topMat);
    }
    return this.poly(c, top, topMat);
  }
  /** Vertical cylinder or cone. */
  cyl(x, y, z, r0, r1, h, color, o = {}) {
    const { n = 12, mat = 0, top = color, cap = true, a0 = 0 } = o, A = [], B = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2; A.push([x + Math.sin(a) * r0, y, z + Math.cos(a) * r0]); B.push([x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1]); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (r1 < 0.001) this.poly([A[i], A[j], B[j]], color, mat);
      else if (r0 < 0.001) this.poly([A[i], B[j], B[i]], color, mat);
      else this.poly([A[i], A[j], B[j], B[i]], color, mat);
    }
    if (cap && r1 > 0.001) this.poly(B, top, mat);
    if (cap === 2) this.poly([...A].reverse(), color, mat);
    return this;
  }
  /** Cylinder lying along z (dir 'z') or x (dir 'x'), centred. */
  tube(x, y, z, r, len, color, o = {}) {
    const { dir = 'z', r1 = r } = o;
    return this.at(x, y, z, () => {
      const go = () => this.cyl(0, -len / 2, 0, r, r1, len, color, { n: 10, cap: 2, ...o });
      if (dir === 'z') this.pitch(Math.PI / 2, go); else this.roll(-Math.PI / 2, go);
    });
  }
  /** Gable roof: ridge along x. */
  gable(x, y, z, w, h, d, color, o = {}) {
    const { mat = 0, end = color, endMat = mat, over = 0 } = o, W = w / 2, D = d / 2;
    const l = [x - W, y, z + D], r = [x + W, y, z + D], l2 = [x - W, y, z - D], r2 = [x + W, y, z - D], t = [x - W + over, y + h, z], u = [x + W - over, y + h, z];
    this.poly([l, r, u, t], color, mat); this.poly([r2, l2, t, u], color, mat);
    this.poly([r, r2, u], end, endMat); return this.poly([l2, l, t], end, endMat);
  }
  /** Half-barrel vault, axis along z. */
  vault(x, y, z, r, len, color, o = {}) {
    const { n = 8, mat = 0, end = color, endMat = 0, sq = 1 } = o, F = [], B = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; F.push([x + Math.cos(a) * r, y + Math.sin(a) * r * sq, z + len / 2]); B.push([x + Math.cos(a) * r, y + Math.sin(a) * r * sq, z - len / 2]); }
    for (let i = 0; i < n; i++) this.poly([F[i], B[i], B[i + 1], F[i + 1]], color, mat);
    this.poly(F, end, endMat); return this.poly([...B].reverse(), end, endMat);
  }
  /** Sphere, squashed by sy; from = 0.5 keeps only the upper half. */
  ball(x, y, z, r, color, o = {}) {
    const { sy = 1, n = 10, rows = 6, from = 0, mat = 0, sx = 1, sz = 1 } = o;
    const P = (i, j) => { const t = Math.PI * (from ? (j / rows) * 0.5 : j / rows), a = (i / n) * Math.PI * 2; return [x + Math.sin(a) * Math.sin(t) * r * sx, y + Math.cos(t) * r * sy, z + Math.cos(a) * Math.sin(t) * r * sz]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
      if (j === 0) this.poly([a, b, c], color, mat); else if (j === rows - 1 && !from) this.poly([a, b, d], color, mat); else this.poly([a, b, c, d], color, mat);
    }
    return this;
  }
  /** Flat quad on the ground. */
  quad(x, y, z, w, d, color, mat = 0) {
    return this.poly([[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]], color, mat);
  }
  /** Flat ring on the ground. */
  ring(x, y, z, r0, r1, color, o = {}) {
    const { n = 40, mat = 0, dash = 0 } = o;
    for (let i = 0; i < n; i++) {
      if (dash && i % dash === dash - 1) continue;
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, p = (t, r) => [x + Math.sin(t) * r, y, z + Math.cos(t) * r];
      this.poly([p(a, r1), p(b, r1), p(b, r0), p(a, r0)], color, mat);
    }
    return this;
  }
  data() { return new Float32Array(this.d); }
}
export const build = (fn) => { const m = new Mesh(); fn(m); return m.data(); };
