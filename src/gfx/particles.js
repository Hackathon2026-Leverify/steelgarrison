import { hex } from './mesh.js';
/** Small CPU particle pool shared by all scenes. */
export class Particles {
  constructor() { this.list = []; }
  add(o) { if (this.list.length < 850) this.list.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, grow: 0, a0: 1, life: 1, t: 0, s: 0.1, add: false, ...o, c: typeof o.c === 'string' ? hex(o.c) : o.c, a: o.a0 ?? 1 }); }
  step(dt) {
    for (const p of this.list) {
      p.t += dt; const k = p.t / p.life, d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.grow * dt; p.a = p.a0 * (k < 0.12 && !p.add ? k / 0.12 : 1 - Math.max(0, (k - 0.3) / 0.7));
      if (p.g && p.y < 0.02) { p.y = 0.02; p.vy *= -0.35; }
    }
    this.list = this.list.filter((p) => p.t < p.life);
  }
  smoke(x, y, z, s = 0.16, c = '#e9e6dc', a0 = 0.5) { this.add({ x, y, z, c, a0, s, vy: 0.42, vx: 0.13 + Math.random() * 0.06, vz: -0.08, grow: s * 0.8, life: 2.4 }); }
  burst(x, y, z, k = 1) {
    this.add({ x, y, z, c: '#fff1b8', add: true, s: 0.55 * k, life: 0.16, grow: 2 * k });
    for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, v = (0.5 + Math.random() * 1.6) * k; this.add({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: Math.random() * 2 * k, drag: 3, c: ['#ffd257', '#ff8a2b', '#f2552a'][i % 3], add: true, s: (0.12 + Math.random() * 0.16) * k, life: 0.32 + Math.random() * 0.3 }); }
    for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; this.add({ x, y, z, vx: Math.cos(a) * 0.5 * k, vz: Math.sin(a) * 0.5 * k, vy: 0.6 + Math.random() * 0.5, drag: 1.4, c: i % 2 ? '#4d4a48' : '#75706a', a0: 0.6, s: 0.16 * k, grow: 0.28 * k, life: 1 + Math.random() * 0.6 }); }
  }
  sparks(x, y, z, n = 6, c = '#ffe08a') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 0.8 + Math.random() * 1.4; this.add({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + Math.random() * 1.6, g: 6, c, add: true, s: 0.05 + Math.random() * 0.04, life: 0.45 + Math.random() * 0.3 }); } }
  dust(x, y, z, r = 0.8, n = 14) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; this.add({ x: x + Math.cos(a) * r * 0.7, y: y + 0.05, z: z + Math.sin(a) * r * 0.7, vx: Math.cos(a) * 1.1, vz: Math.sin(a) * 1.1, vy: 0.35, drag: 2.4, c: '#e6d6b4', a0: 0.65, s: 0.17, grow: 0.25, life: 0.8 }); } }
  shine(x, y, z, c = '#ffe27a', n = 22, r = 0.6) {
    this.add({ x, y: y + 0.4, z, c: '#fff6cf', add: true, s: r * 1.7, life: 0.3, grow: 1.4 });
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * r; this.add({ x: x + Math.cos(a) * q, y: y + 0.1, z: z + Math.sin(a) * q, vy: 1.1 + Math.random() * 1.7, drag: 0.8, c, add: true, s: 0.06 + Math.random() * 0.07, life: 0.6 + Math.random() * 0.6 }); }
  }
}
