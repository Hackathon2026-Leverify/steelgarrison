import { apply, clamp, lookAt, mul, norm, ortho, perspective } from './math.js';
import { STRIDE } from './mesh.js';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c;
uniform mat4 uVP,uM,uL; out vec3 vN,vW; out vec4 vC; out vec4 vS;
void main(){ vec4 w=uM*vec4(p,1.); vW=w.xyz; vN=mat3(uM)*n; vC=c; vS=uL*w; gl_Position=uVP*w; }`;

const COMMON = `
precision highp float; precision highp sampler2DShadow;
uniform sampler2DShadow uSh; uniform float uShOn,uT; uniform vec3 uSun,uEye; uniform vec4 uFog;
in vec3 vW; in vec4 vS; out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float shadow(float b){ if(uShOn<.5) return 1.; vec3 q=vS.xyz/vS.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
 float s=0.; const float e=1./2048.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; s+=texture(uSh,vec3(q.xy+d*e*.9,q.z-b)); } s*=.25;
 vec2 m=abs(q.xy*2.-1.); return mix(s,1.,smoothstep(.85,1.,max(m.x,m.y))); }
vec3 haze(vec3 c){ if(uFog.w<=0.) return c; float d=length(vW.xz-uFog.xy)+(vn(vW.xz*.22+uT*.05)-.5)*7.; float k=smoothstep(uFog.z,uFog.z+uFog.w,d);
 vec3 f=mix(vec3(.62,.78,.86),vec3(.88,.94,.96),vn(vW.xz*.16-uT*.04)); return mix(c,f,k*.97); }
vec3 tone(vec3 c){ c=c*(1.+c*.12)/(1.+c*.38); return pow(clamp(c*1.12,0.,1.),vec3(1./2.2)); }`;

const FS = `#version 300 es
${COMMON}
in vec3 vN; in vec4 vC; uniform vec3 uTint; uniform float uAlpha; uniform vec4 uFlash; uniform vec4 uZ[12]; uniform vec4 uZc[12]; uniform float uAmb;
void main(){
 vec3 N=normalize(vN),V=normalize(uEye-vW); float m=vC.a; vec3 c=vC.rgb;
 if(m>.5&&m<1.5) c=uTint*(dot(c,vec3(.333))*1.6);
 vec3 a=pow(c,vec3(2.2));
 if(m>3.5){ float k=vn(vW.xz*2.3)*.5+vn(vW.xz*7.)*.5; a*=.86+.28*k;
  for(int i=0;i<12;i++){ vec4 z=uZ[i]; if(z.z<=0.) continue; float d=length(vW.xz-z.xy); float an=atan(vW.z-z.y,vW.x-z.x);
   float r=z.z+(z.w>0.?(vn(vec2(an*2.5+7.,z.z))-.5)*z.w:0.); vec3 zc=pow(uZc[i].rgb,vec3(2.2)); float al=uZc[i].a;
   a=mix(a,zc,al*.24*(1.-smoothstep(r-.05,r,d))); a=mix(a,zc*1.25,al*(1.-smoothstep(.05,.13,abs(d-r))));
   a=mix(a,zc,al*.4*(1.-smoothstep(0.,.9,r-d))*step(d,r)); } }
 float nl=max(dot(N,uSun),0.); float s=nl>0.?shadow(.0011+.0022*(1.-nl)):0.;
 vec3 amb=mix(vec3(.30,.31,.34),vec3(.47,.60,.74),N.y*.5+.5)*(.72+.28*smoothstep(0.,.5,vW.y+(m>3.5?.6:.08)))*uAmb;
 vec3 l=amb+vec3(1.62,1.42,1.12)*nl*s;
 vec3 r=a*l;
 if(m>2.5&&m<3.5){ vec3 H=normalize(uSun+V); r+=vec3(1.,.95,.85)*pow(max(dot(N,H),0.),38.)*.7*s; r+=vec3(.5,.65,.75)*pow(1.-max(dot(N,V),0.),3.)*.22; }
 if(m<3.5) r+=vec3(.75,.85,.95)*pow(1.-max(dot(N,V),0.),3.)*.07;
 if(m>1.5&&m<2.5) r=a*1.75;
 r=mix(r,pow(uFlash.rgb,vec3(2.2))*1.4,uFlash.a);
 o=vec4(tone(haze(r)),1.)*uAlpha; }`;

const WFS = `#version 300 es
${COMMON}
in vec3 vN; in vec4 vC; uniform sampler2D uD; uniform vec4 uB; uniform float uDeep;
void main(){
 vec2 uv=(vW.xz-uB.xy)/uB.zw; float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
 float d=mix(1.,texture(uD,clamp(uv,0.,1.)).r,inb)*uDeep;
 vec2 p=vW.xz; float n1=vn(p*.9+vec2(uT*.25,uT*.1)),n2=vn(p*2.1-vec2(uT*.3,-uT*.2));
 vec3 c=mix(vec3(.30,.78,.70),vec3(.055,.47,.56),smoothstep(0.,1.6,d)); c=mix(c,vec3(.018,.23,.37),smoothstep(1.2,uDeep*.95,d));
 c*=.9+.2*n1; float w=d+(n1-.5)*.55;
 float f=smoothstep(.17,.05,abs(w-.18-.09*sin(uT*.9)));
 float ph=fract(w*.8-uT*.13); f=max(f,smoothstep(.13,.0,abs(ph-.5))*smoothstep(2.6,.35,w)*smoothstep(.35,.62,n2)*.8);
 float cr=smoothstep(.64,.7,vn(p*vec2(1.2,3.1)+vec2(uT*.35,0.)))*smoothstep(.5,.75,vn(p*.35+3.))*.24; 
 vec3 N=normalize(vec3((n1-.5)*.34,1.,(n2-.5)*.34)),V=normalize(uEye-vW),H=normalize(uSun+V);
 float s=shadow(.002); float sp=pow(max(dot(N,H),0.),160.)*1.1*s;
 vec3 r=c*(vec3(.52,.62,.7)+vec3(.8,.72,.58)*s*max(N.y,0.))+vec3(.9,.97,.95)*(max(f,cr)*(.6+.4*s))+sp;
 r+=vec3(.35,.5,.6)*pow(1.-max(dot(N,V),0.),4.)*.4;
 o=vec4(tone(haze(r)),1.); }`;

const SVS = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uVP,uM; void main(){ gl_Position=uVP*uM*vec4(p,1.); }`;
const SFS = `#version 300 es
precision mediump float; void main(){}`;

const PVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 q; layout(location=2) in vec4 c; layout(location=3) in vec2 k;
uniform mat4 uVP; uniform vec3 uR,uU; out vec2 vQ; out vec4 vC; out float vA;
void main(){ vQ=q; vC=c; vA=k.y; gl_Position=uVP*vec4(p+(uR*q.x+uU*q.y)*k.x,1.); }`;
const PFS = `#version 300 es
precision mediump float; in vec2 vQ; in vec4 vC; in float vA; out vec4 o;
void main(){ float d=length(vQ); if(d>1.) discard; float a=vC.a*(vA>.5?pow(1.-d,1.6):smoothstep(1.,.45,d)); vec3 c=vC.rgb*(vA>.5?1.:.82+.26*vQ.y); o=vec4(c*a,a*(1.-vA*.92)); }`;

const compile = (gl, vs, fs) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.linkProgram(p);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, a.name); }
  return { p, u };
};

const SM = 2048;
export class Renderer {
  constructor(canvas, { transparent = false } = {}) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: transparent, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.gl = gl; this.canvas = canvas; this.transparent = transparent;
    this.main = compile(gl, VS, FS); this.sh = compile(gl, SVS, SFS);
    if (!transparent) { this.water = compile(gl, VS, WFS); this.part = compile(gl, PVS, PFS); this.pbuf = this.makeParticles(); }
    this.meshes = new WeakMap();
    this.shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    const size = transparent ? 512 : SM; this.sm = size;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    this.sun = norm([-0.42, 0.86, 0.6]);
  }
  makeParticles() {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(), MAX = 900;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, MAX * 6 * 11 * 4, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 2, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o); });
    gl.bindVertexArray(null);
    return { vao, b, MAX, data: new Float32Array(MAX * 6 * 11) };
  }
  /** Uploads geometry once per context and reuses it. */
  upload(data) {
    let e = this.meshes.get(data); if (e) return e;
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE * 4, o); });
    gl.bindVertexArray(null);
    e = { vao, b, n: data.length / STRIDE }; this.meshes.set(data, e); return e;
  }
  free(data) { const e = this.meshes.get(data); if (e) { this.gl.deleteBuffer(e.b); this.gl.deleteVertexArray(e.vao); this.meshes.delete(data); } }
  /** Shore-distance field (Uint8, 255 = far) as a texture for the water shader. */
  field(f) {
    if (f.tex && f.gl === this.gl) return f.tex;
    const gl = this.gl; f.gl = gl; f.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, f.n, f.n, 0, gl.RED, gl.UNSIGNED_BYTE, f.data);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return f.tex;
  }
  resize(w, h, dpr) { const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }

  /** scene: {cam, items, water, particles, zones, fog, time, shadowSize} */
  render(s) {
    const gl = this.gl, { canvas } = this; if (gl.isContextLost()) return;
    const c = s.cam; cameraMatrices(c, canvas.width / canvas.height);
    const R = s.shadowSize || clamp(c.dist * 0.62, 6, 46), t = c.target, S = this.sun;
    const snap = (R * 2) / this.sm * 8, tx = Math.round(t[0] / snap) * snap, tz = Math.round(t[2] / snap) * snap;
    const L = mul(ortho(-R, R, -R, R, 1, 160), lookAt([tx + S[0] * 80, S[1] * 80, tz + S[2] * 80], [tx, 0, tz]));
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.sm, this.sm); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.useProgram(this.sh.p); gl.uniformMatrix4fv(this.sh.u.uVP, false, L); gl.cullFace(gl.FRONT);
    for (const i of s.items) { if (i.noShadow || (i.alpha ?? 1) < 1) continue; const e = this.upload(i.mesh); gl.uniformMatrix4fv(this.sh.u.uM, false, i.m); gl.bindVertexArray(e.vao); gl.drawArrays(gl.TRIANGLES, 0, e.n); }
    gl.cullFace(gl.BACK);
    // main pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    if (this.transparent) gl.clearColor(0, 0, 0, 0); else gl.clearColor(0.72, 0.86, 0.92, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    const common = (P) => { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, c.vp); gl.uniformMatrix4fv(u.uL, false, L); gl.uniform1i(u.uSh, 0); gl.uniform1f(u.uShOn, 1); gl.uniform1f(u.uT, s.time || 0); gl.uniform3fv(u.uSun, S); gl.uniform3fv(u.uEye, c.eye); gl.uniform4fv(u.uFog, s.fog || [0, 0, 0, 0]); };
    const u = this.main.u; common(this.main);
    const Z = new Float32Array(48), ZC = new Float32Array(48); (s.zones || []).slice(0, 12).forEach((z, i) => { Z.set([z.x, z.z, z.r, z.wob || 0], i * 4); ZC.set(z.color, i * 4); });
    gl.uniform4fv(u.uZ, Z); gl.uniform4fv(u.uZc, ZC); gl.uniform1f(u.uAmb, s.amb ?? 1);
    const draw = (i) => {
      const e = this.upload(i.mesh); gl.uniformMatrix4fv(u.uM, false, i.m); gl.uniform3fv(u.uTint, i.tint || [0.1, 0.5, 0.58]);
      gl.uniform1f(u.uAlpha, i.alpha ?? 1); gl.uniform4fv(u.uFlash, i.flash || [0, 0, 0, 0]); gl.bindVertexArray(e.vao); gl.drawArrays(gl.TRIANGLES, 0, e.n);
    };
    for (const i of s.items) if ((i.alpha ?? 1) >= 1) draw(i);
    if (s.water) {
      const w = this.water; common(w); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.field(s.water.field)); gl.uniform1i(w.u.uD, 1); gl.activeTexture(gl.TEXTURE0);
      const f = s.water.field; gl.uniform4f(w.u.uB, f.x0, f.x0, f.size, f.size); gl.uniform1f(w.u.uDeep, f.deep);
      const e = this.upload(s.water.mesh); gl.uniformMatrix4fv(w.u.uM, false, s.water.m); gl.bindVertexArray(e.vao); gl.drawArrays(gl.TRIANGLES, 0, e.n);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(this.main.p);
    for (const i of s.items) if ((i.alpha ?? 1) < 1) draw(i);
    if (s.particles?.length) this.drawParticles(s.particles, c);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  drawParticles(list, c) {
    const gl = this.gl, { vao, b, MAX, data } = this.pbuf, n = Math.min(list.length, MAX); let k = 0;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { data[k++] = p.x; data[k++] = p.y; data[k++] = p.z; data[k++] = x; data[k++] = y; data[k++] = p.c[0]; data[k++] = p.c[1]; data[k++] = p.c[2]; data[k++] = p.a; data[k++] = p.s; data[k++] = p.add ? 1 : 0; }
    }
    gl.useProgram(this.part.p); gl.uniformMatrix4fv(this.part.u.uVP, false, c.vp);
    gl.uniform3f(this.part.u.uR, c.view[0], c.view[4], c.view[8]); gl.uniform3f(this.part.u.uU, c.view[1], c.view[5], c.view[9]);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, k); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, n * 6); gl.enable(gl.CULL_FACE);
  }
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

export function cameraMatrices(c, aspect) {
  const cp = Math.cos(c.pitch), t = c.target;
  c.eye = [t[0] + Math.sin(c.yaw) * cp * c.dist, t[1] + Math.sin(c.pitch) * c.dist, t[2] + Math.cos(c.yaw) * cp * c.dist];
  c.aspect = aspect; c.view = lookAt(c.eye, t); c.proj = perspective(c.fov, aspect, Math.max(0.5, c.dist * 0.15), c.dist * 4 + 60); c.vp = mul(c.proj, c.view); return c;
}
/** World point to CSS pixels. */
export function project(c, p, w, h) {
  const m = c.vp, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], q = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return { x: (x / q * 0.5 + 0.5) * w, y: (0.5 - y / q * 0.5) * h, w: q };
}
export function ray(c, sx, sy, w, h) {
  const t = Math.tan(c.fov / 2), nx = (sx / w * 2 - 1) * t * c.aspect, ny = (1 - sy / h * 2) * t, v = c.view;
  const d = norm([0, 1, 2].map((i) => v[i * 4] * nx + v[i * 4 + 1] * ny - v[i * 4 + 2])); return { o: c.eye, d };
}
export function onPlane(r, y = 0) { const t = (y - r.o[1]) / r.d[1]; return [r.o[0] + r.d[0] * t, y, r.o[2] + r.d[2] * t]; }
export function hitBox(r, lo, hi) {
  let a = 0, b = 1e9;
  for (let i = 0; i < 3; i++) { const q = (lo[i] - r.o[i]) / r.d[i], w = (hi[i] - r.o[i]) / r.d[i]; a = Math.max(a, Math.min(q, w)); b = Math.min(b, Math.max(q, w)); }
  return a <= b ? a : null;
}
export { apply };
