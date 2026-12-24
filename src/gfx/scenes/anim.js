import { mul, place, rotX, rotY, rotZ, scale, translate } from '../math.js';
/** Matrix for a moving part: turrets track, rotors spin, flags sway, pump jacks nod. */
export function partMatrix(p, x, y, z, yaw, k, t, o = {}) {
  const base = mul(place(x, y, z, yaw, k), translate(...p.at)); let a;
  switch (p.anim) {
    case 'spin': a = rotY(t * (p.speed || 1)); break;
    case 'rotor': a = rotY(t * (o.slow ? 2.4 : 26)); break;
    case 'tailrotor': a = rotX(t * (o.slow ? 3 : 24)); break;
    case 'wheel': a = rotZ(t * (p.speed || 0.7)); break;
    case 'flag': a = mul(rotY(-0.55 + Math.sin(t * 2.6 + (p.phase || 0)) * 0.24), scale(1, 1 + Math.sin(t * 5 + (p.phase || 0)) * 0.03, 1)); break;
    case 'flame': a = scale(1 + Math.sin(t * 17) * 0.1, 1 + Math.sin(t * 23 + 1) * 0.22, 1 + Math.cos(t * 19) * 0.1); break;
    case 'pump': a = rotZ(Math.sin(t * 1.7) * 0.24); break;
    case 'turret': a = mul(rotY(o.live ? Math.sin(o.aim) * 1.4 + 0.6 : o.aim || 0), translate(0, 0, -(o.kick || 0))); break;
    default: return base;
  }
  return mul(base, a);
}
