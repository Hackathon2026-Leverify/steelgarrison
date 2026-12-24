import { Renderer } from './renderer.js';
import { place } from './math.js';
import { buildingModel } from './models/buildings.js';
import { unitModel, unitStage } from './models/units.js';
import { site } from './models/props.js';
import { partMatrix } from './scenes/anim.js';
// Portraits of units and buildings are photographs of the real 3D models, so the UI always matches the world.
let R0, canvas; const cache = new Map();
function shoot(key, md, { h, r, yaw = 0, tint = [0.09, 0.5, 0.58], y = 0, pitch = 0.5 }) {
  if (cache.has(key)) return cache.get(key);
  try { if (!R0) { canvas = document.createElement('canvas'); canvas.width = canvas.height = 288; R0 = new Renderer(canvas, { transparent: true }); }
    const items = [{ mesh: md.body, m: place(0, y, 0, yaw), tint }, ...md.parts.map((p) => ({ mesh: p.mesh, m: partMatrix(p, 0, y, 0, yaw, 1, 0.3, { aim: 0 }), tint }))];
    R0.render({ cam: { target: [0, h, 0], yaw: Math.PI / 4, pitch, fov: 0.4, dist: r / Math.tan(0.2) }, items, time: 0, shadowSize: r * 1.6 }); const u = canvas.toDataURL('image/png'); cache.set(key, u); return u; } catch { return ''; }
}
export const buildingThumb = (type, level = 1) => { const s = level >= 10 ? 10 : level >= 5 ? 5 : 1; const [h, r] = type === 'hq' ? [0.95, 2.75] : type === 'tower' ? [0.52, 0.78] : [0.38, 1.42]; return shoot(`b${type}${s}`, buildingModel(type, s), { h, r, pitch: 0.62 }); };
export const unitThumb = (type, level = 1, foe) => { const [h, r] = { infantry: [0.22, 0.48], assault: [0.24, 0.5], tank: [0.17, 0.56], heavy: [0.2, 0.68], artillery: [0.3, 0.62], heli: [0.5, 0.64], jet: [0.52, 0.56], gunner: [0.3, 0.75] }[type]; return shoot(`u${type}${unitStage(level)}${foe ? 1 : 0}`, unitModel(type, level), { h, r: r * (0.9 + unitStage(level) * 0.08), yaw: 0.15, tint: foe ? [0.8, 0.26, 0.3] : [0.14, 0.58, 0.66] }); };
export const siteThumb = (kind, tint) => shoot(`s${kind}${tint || ''}`, site(kind, 2), { h: kind === 'tower' ? 1.1 : 0.5, r: { home: 2.7, base: 2.3, ally: 2, tower: 1.75 }[kind] || 1.35, tint: tint || [0.7, 0.2, 0.25], pitch: 0.6 });
