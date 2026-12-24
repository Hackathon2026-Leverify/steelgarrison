import { clamp } from './math.js';
import { onPlane, ray, Renderer } from './renderer.js';
/** Owns the canvases, the frame loop and touch/mouse input, and hands both to whichever scene is active. */
export class Stage {
  constructor(gl, over, { quality = 'high' } = {}) {
    this.r = new Renderer(gl); this.over = over; this.ctx = over.getContext('2d'); this.el = over; this.quality = quality; this.ptr = new Map(); this.last = 0; this.dead = false; this.vel = [0, 0];
    this.listen(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }
  use(scene) { if (this.scene === scene) return; this.scene = scene; scene.gl = this.r; this.ptr.clear(); this.vel = [0, 0]; const b = this.over.getBoundingClientRect(); if (b.width) scene.enter(b.width, b.height); this.fresh = true; }
  loop(ts) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.min(0.05, (ts - this.last) / 1000 || 0.016); this.last = ts; this.draw(dt);
  }
  draw(dt) {
    const s = this.scene, w = this.over.clientWidth, h = this.over.clientHeight; if (!s || !w || !h || (document.hidden && !this.force)) return; if (w !== this.w || h !== this.h) { this.w = w; this.h = h; s.fit = false; s.enter(w, h); }
    const dpr = Math.min(devicePixelRatio || 1, this.quality === 'high' ? 2 : 1); this.r.resize(w, h, dpr); const od = Math.min(devicePixelRatio || 1, 2); if (this.over.width !== Math.round(w * od) || this.over.height !== Math.round(h * od)) { this.over.width = Math.round(w * od); this.over.height = Math.round(h * od); }
    if (!this.ptr.size && (Math.abs(this.vel[0]) > 3 || Math.abs(this.vel[1]) > 3)) { this.pan(this.vel[0] * dt, this.vel[1] * dt); const f = Math.exp(-dt * 6); this.vel[0] *= f; this.vel[1] *= f; }
    this.r.render(s.frame(dt, this.last / 1000, w, h)); const c = this.ctx; c.setTransform(od, 0, 0, od, 0, 0); c.clearRect(0, 0, w, h); s.overlay(c, dt, w, h); this.onframe?.();
  }
  pan(dx, dy) { const s = this.scene, c = s.cam; if (!c.view) return; const a = onPlane(ray(c, this.w / 2, this.h / 2, this.w, this.h)), b = onPlane(ray(c, this.w / 2 - dx, this.h / 2 - dy, this.w, this.h)); c.target[0] += b[0] - a[0]; c.target[2] += b[2] - a[2]; s.fly = null; s.bounds?.(); }
  zoom(f) { const s = this.scene, c = s.cam; c.dist = clamp(c.dist * f, s.min, s.max); s.fly = null; }
  listen() {
    const el = this.el, at = (e) => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; const on = (n, f, o) => { el.addEventListener(n, f, o); (this.offs ||= []).push(() => el.removeEventListener(n, f, o)); };
    on('pointerdown', (e) => { if (!this.scene) return; el.setPointerCapture?.(e.pointerId); const [x, y] = at(e); this.ptr.set(e.pointerId, { x, y }); this.vel = [0, 0]; if (this.ptr.size === 1) { this.g = { x, y, moved: false, held: this.scene.down(x, y) }; } else if (this.ptr.size === 2) { if (this.g?.held) this.scene.up(); const [a, b] = [...this.ptr.values()]; this.g = { pinch: Math.hypot(a.x - b.x, a.y - b.y), moved: true, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; } });
    on('pointermove', (e) => { const p = this.ptr.get(e.pointerId); if (!p || !this.g) return; const [x, y] = at(e), dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; if (this.ptr.size === 2 && this.g.pinch) { const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (d > 8) this.zoom(this.g.pinch / d); this.g.pinch = d; this.pan(mx - this.g.mx, my - this.g.my); this.g.mx = mx; this.g.my = my; return; } if (!this.g.moved && Math.hypot(x - this.g.x, y - this.g.y) > 7) { this.g.moved = true; } if (!this.g.moved) return; if (this.g.held) this.scene.move(x, y); else { this.pan(dx, dy); const t = performance.now(), q = Math.max(8, t - (this.g.t || t - 16)) / 1000; this.g.t = t; this.vel = [this.vel[0] * 0.6 + (dx / q) * 0.4, this.vel[1] * 0.6 + (dy / q) * 0.4]; } });
    const end = (e) => { if (!this.ptr.delete(e.pointerId) || !this.g) return; const g = this.g; if (this.ptr.size) { const [p] = this.ptr.values(); this.g = { x: p.x, y: p.y, moved: true }; return; } this.g = null; if (g.moved) { if (g.held) this.scene.up(true); if (g.t && performance.now() - g.t > 80) this.vel = [0, 0]; } else if (e.type === 'pointerup') { this.scene.tap(g.x, g.y); this.scene.up?.(); } else this.scene.up?.(); }; on('pointerup', end); on('pointercancel', end);
    on('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false }); on('contextmenu', (e) => e.preventDefault());
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.offs.forEach((f) => f()); }
}
