// D:/PROJECTS/Tiktok_PHv2/3d-stickman-animation-engine/.claude/skills/claude-3d-animated-shorts/engine/styx/native-jsx.mjs
import * as THREE from "three";
export const STYX_KIT_PATCH_VERSION = "v1-look-patched-2026-12-14";
var fragment = /* @__PURE__ */ Symbol("Styx fragment");
var active;
function withCardTree(cache2, build) {
  const previous = active;
  active = { groups: 0, meshes: 0, cache: cache2 };
  try {
    return build();
  } finally {
    active = previous;
  }
}
function node(type, props, ...children) {
  if (type === fragment) return children;
  if (typeof type === "function") return type(props || {});
  if (type !== "mesh" && type !== "group") throw new Error("Unexpected Styx node: " + type);
  const { cache: cache2 } = active;
  let object;
  if (type === "mesh") {
    const index = active.meshes++;
    object = cache2.meshes[index] ??= new THREE.Mesh(props.geometry, props.material);
    object.geometry = props.geometry;
    object.material = props.material;
  } else {
    const index = active.groups++;
    object = cache2.groups[index] ??= new THREE.Group();
  }
  object.clear();
  object.name = props.name || "";
  object.position.fromArray(props.position || [0, 0, 0]);
  object.rotation.set(...props.rotation || [0, 0, 0]);
  object.scale.fromArray(props.scale || [1, 1, 1]);
  object.layers.set(props.layers ?? 0);
  for (const child of children.flat(Infinity)) if (child?.isObject3D) object.add(child);
  return object;
}

// src/engine/chars_full/rig.tsx
import * as THREE6 from "three";

// src/engine/chars_full/faceLight.ts
import * as THREE4 from "three";

// src/engine/look/look.ts
import * as THREE3 from "three";

// src/engine/look/premium.ts
import * as THREE2 from "three";
import { Pass, Effect, BlendFunction } from "postprocessing";
var R = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
function noiseTex() {
  if (typeof document === "undefined") return null;
  const N = 256, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d"), img = g.createImageData(N, N);
  const rnd = R(77), lat = (p) => {
    const a = new Float32Array(p * p);
    for (let i = 0; i < a.length; i++) a[i] = rnd();
    return a;
  };
  const oct = [4, 8, 16, 32].map((p) => ({ p, v: lat(p) }));
  const blob = { p: 6, v: lat(6) }, blob2 = { p: 13, v: lat(13) };
  const s = (t2) => t2 * t2 * (3 - 2 * t2);
  const vn = (o, x, y) => {
    const fx = x * o.p, fy = y * o.p, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = s(fx - x0), ty = s(fy - y0);
    const q = (i, j) => o.v[(j % o.p + o.p) % o.p * o.p + (i % o.p + o.p) % o.p];
    return (q(x0, y0) * (1 - tx) + q(x0 + 1, y0) * tx) * (1 - ty) + (q(x0, y0 + 1) * (1 - tx) + q(x0 + 1, y0 + 1) * tx) * ty;
  };
  const F = new Float32Array(N * N), B = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    let f = 0, w = 0, a = 1;
    for (const o of oct) {
      f += vn(o, u, v) * a;
      w += a;
      a *= 0.55;
    }
    F[y * N + x] = f / w;
    B[y * N + x] = vn(blob, u, v) * 0.65 + vn(blob2, u, v) * 0.35;
  }
  const st = (A) => {
    const s2 = Array.from(A).sort((p, q) => p - q), lo = s2[Math.floor(A.length * 0.02)], hi = s2[Math.floor(A.length * 0.98)];
    for (let i = 0; i < A.length; i++) A[i] = Math.min(1, Math.max(0, (A[i] - lo) / (hi - lo)));
  };
  st(F);
  st(B);
  for (let i = 0; i < N * N; i++) {
    img.data[i * 4] = Math.round(F[i] * 255);
    img.data[i * 4 + 1] = Math.round(B[i] * 255);
    img.data[i * 4 + 2] = 0;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE2.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE2.RepeatWrapping;
  t.colorSpace = THREE2.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE2.LinearMipmapLinearFilter;
  t.magFilter = THREE2.LinearFilter;
  return t;
}
var PREM = {
  premNoise: { value: noiseTex() },
  premSunDir: { value: new THREE2.Vector3(0.5, 0.6, 0.6).normalize() },
  // world, toward the sun
  premCookie: { value: new THREE2.Vector4(0, 34, 0.42, 0.62) },
  // x strength (0 = off), y tile size (m), z..w smoothstep edges of the blob mask
  premMacro: { value: new THREE2.Vector4(0, 9, 3.2, 1.6) },
  // x amplitude (0 = off), y big tile (m), z small tile (m), w gain on horizontal surfaces (ground)
  premGround: { value: new THREE2.Vector3(0, 0, 0.7) },
  // x darkness at y = y0 (0 = off), y y0 (m), z fade height (m)
  premSky: { value: new THREE2.Color("#bcd2f0") }
  // fresnel sheen colour
};
var FS_VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
var DEPTH_FNS = (
  /* glsl */
  `
#include <packing>
uniform sampler2D tDepth; uniform float cNear; uniform float cFar; uniform float p00; uniform float p11;
float zAt(vec2 uv) { return -perspectiveDepthToViewZ(textureLod(tDepth, uv, 0.0).x, cNear, cFar); }
vec3 vpos(vec2 uv, float z) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * z / p00, n.y * z / p11, -z); }
`
);
var AO_FRAG = DEPTH_FNS + /* glsl */
`
uniform vec2 texel;   // of the depth texture (full res)
uniform vec2 resAO;   // AO target size
uniform float radius; uniform float bias; uniform float mode; uniform float gain;
varying vec2 vUv;
#define TAPS 14
void main() {
  float d = textureLod(tDepth, vUv, 0.0).x;
  if (d >= 0.9999) { gl_FragColor = vec4(1.0); return; }
  float z = zAt(vUv); vec3 P = vpos(vUv, z);
  vec2 dx = vec2(texel.x * 2.0, 0.0), dy = vec2(0.0, texel.y * 2.0);
  vec3 r1 = vpos(vUv + dx, zAt(vUv + dx)) - P, l1 = P - vpos(vUv - dx, zAt(vUv - dx));
  vec3 u1 = vpos(vUv + dy, zAt(vUv + dy)) - P, d1 = P - vpos(vUv - dy, zAt(vUv - dy));
  vec3 N = normalize(cross(dot(r1, r1) < dot(l1, l1) ? r1 : l1, dot(u1, u1) < dot(d1, d1) ? u1 : d1));
  if (dot(N, P) > 0.0) N = -N;
  if (mode > 1.5 && mode < 2.5) { gl_FragColor = vec4(vec3(fract(z / 4.0)), 1.0); return; }
  if (mode > 0.5 && mode < 1.5) { gl_FragColor = vec4(N * 0.5 + 0.5, 1.0); return; }
  float rpx = clamp(radius * p11 * 0.5 / z * resAO.y, 3.0, 90.0);   // screen radius in AO px
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float occ = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(TAPS)) * rpx;
    float a = (float(i) + ign) * 2.39996323;
    vec2 suv = vUv + vec2(cos(a), sin(a)) * rr / resAO;
    float zs = zAt(suv); vec3 v = vpos(suv, zs) - P;
    float vv = dot(v, v), vn = dot(v, N);
    occ += max(0.0, vn - bias * z) * inversesqrt(vv + 1e-4) * max(0.0, 1.0 - vv / (radius * radius));
  }
  gl_FragColor = vec4(vec3(clamp(1.0 - occ / float(TAPS) * (mode > 2.5 ? 12.0 : gain), 0.0, 1.0)), 1.0);
}`;
var BLUR_FRAG = DEPTH_FNS + /* glsl */
`
uniform sampler2D tAO; uniform vec2 dir; varying vec2 vUv;
void main() {
  float z0 = zAt(vUv), s = 0.0, w = 0.0;
  for (int i = -4; i <= 4; i++) { vec2 uv = vUv + dir * float(i); float zz = zAt(uv);
    float k = exp(-float(i * i) / 10.0) * max(0.0, 1.0 - abs(zz - z0) / (0.04 * z0 + 0.02)); s += texture2D(tAO, uv).r * k; w += k; }
  gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0);
}`;
var COMP_FRAG = DEPTH_FNS + /* glsl */
`
uniform sampler2D inputBuffer; uniform sampler2D tAO;
uniform float aoK; uniform vec3 aoCol;
uniform vec2 subj; uniform vec3 pool;   // subject screen uv; pool: x gain at subject, y darkening far from subject, z radius (uv)
uniform vec3 fg; uniform mat3 v2w; uniform float aspect;   // fg: x darkness of ground near camera, y,z: distance band as fraction of focus
uniform float focus; uniform float dbg;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(inputBuffer, vUv);
  if (dbg > 0.5) { gl_FragColor = vec4(vec3(texture2D(tAO, vUv).r), 1.0); return; }
  float d = textureLod(tDepth, vUv, 0.0).x;
  vec3 col = c.rgb;
  if (d < 0.9999) {
    float ao = texture2D(tAO, vUv).r;
    // v15: no AO on paper-white faces (cards standing close together made dark purple half-faces in crowds)
    float mxc = max(c.r, max(c.g, c.b)), mnc = min(c.r, min(c.g, c.b));
    ao = mix(ao, 1.0, smoothstep(0.72, 0.85, mxc) * (1.0 - smoothstep(0.08, 0.18, mxc - mnc)));
    col *= mix(aoCol, vec3(1.0), mix(1.0, ao, aoK));
    if (fg.x > 0.0) {
      float z = zAt(vUv); vec3 P = vpos(vUv, z);
      vec3 N = normalize(cross(dFdx(P), dFdy(P))); vec3 wn = v2w * N;
      float ground = smoothstep(0.75, 0.95, abs(wn.y));
      col *= 1.0 - fg.x * ground * (1.0 - smoothstep(fg.y * focus, fg.z * focus, z));
    }
  }
  vec2 q = (vUv - subj) * vec2(aspect, 1.0);
  float e = exp(-dot(q, q) / (pool.z * pool.z));
  col *= (1.0 - pool.y) + (pool.x + pool.y) * e;
  gl_FragColor = vec4(col, c.a);
}`;
var COPY_FRAG = "uniform sampler2D tSrc; varying vec2 vUv; void main() { gl_FragColor = texture2D(tSrc, vUv); }";
var AOPass = class extends Pass {
  cam;
  aoRT;
  blurRT;
  tmpRT;
  aoMat;
  blurMat;
  compMat;
  copyMat;
  fsScene = new THREE2.Scene();
  fsCam = new THREE2.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad;
  scaleK;
  enabledAO = true;
  constructor(camera, o) {
    super("AOPass");
    this.cam = camera;
    this.needsSwap = false;
    this.needsDepthTexture = true;
    this.scaleK = o.scale;
    const rt = (lin) => new THREE2.WebGLRenderTarget(1, 1, { type: THREE2.HalfFloatType, minFilter: lin ? THREE2.LinearFilter : THREE2.NearestFilter, magFilter: lin ? THREE2.LinearFilter : THREE2.NearestFilter, depthBuffer: false, generateMipmaps: false });
    this.aoRT = rt(true);
    this.blurRT = rt(true);
    this.tmpRT = rt(true);
    const dU = () => ({ tDepth: { value: null }, cNear: { value: 0.1 }, cFar: { value: 100 }, p00: { value: 1 }, p11: { value: 1 } });
    const fs = (frag, u) => new THREE2.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
    this.aoMat = fs(AO_FRAG, { ...dU(), texel: { value: new THREE2.Vector2() }, resAO: { value: new THREE2.Vector2() }, radius: { value: o.radius }, bias: { value: o.bias }, mode: { value: 0 }, gain: { value: o.gain } });
    this.blurMat = fs(BLUR_FRAG, { ...dU(), tAO: { value: null }, dir: { value: new THREE2.Vector2() } });
    this.compMat = fs(COMP_FRAG, {
      ...dU(),
      inputBuffer: { value: null },
      tAO: { value: this.aoRT.texture },
      aoK: { value: o.strength },
      aoCol: { value: new THREE2.Color(o.color) },
      subj: { value: new THREE2.Vector2(0.5, 0.5) },
      pool: { value: new THREE2.Vector3(0, 0, 0.5) },
      fg: { value: new THREE2.Vector3(0, 0.3, 0.8) },
      v2w: { value: new THREE2.Matrix3() },
      aspect: { value: 0.5625 },
      focus: { value: 5 },
      dbg: { value: 0 }
    });
    this.copyMat = fs(COPY_FRAG, { tSrc: { value: this.tmpRT.texture } });
    this.quad = new THREE2.Mesh(new THREE2.PlaneGeometry(2, 2), this.aoMat);
    this.quad.frustumCulled = false;
    this.fsScene.add(this.quad);
  }
  /** per frame: AO strength, subject light pool, foreground ground shade */
  set debug(v) {
    this.compMat.uniforms.dbg.value = v > 0 ? 1 : 0;
    this.aoMat.uniforms.mode.value = Math.max(0, v - 1);
  }
  set(o) {
    const u = this.compMat.uniforms;
    if (o.strength !== void 0) u.aoK.value = o.strength;
    if (o.subj) u.subj.value.copy(o.subj);
    if (o.pool) u.pool.value.set(...o.pool);
    if (o.fg) u.fg.value.set(...o.fg);
    if (o.focus !== void 0) u.focus.value = o.focus;
    if (o.radius !== void 0) this.aoMat.uniforms.radius.value = o.radius;
  }
  setDepthTexture(t) {
    for (const m of [this.aoMat, this.blurMat, this.compMat]) m.uniforms.tDepth.value = t;
  }
  setSize(w, h) {
    const aw = Math.max(1, Math.round(w * this.scaleK)), ah = Math.max(1, Math.round(h * this.scaleK));
    this.aoRT.setSize(aw, ah);
    this.blurRT.setSize(aw, ah);
    this.tmpRT.setSize(w, h);
    this.aoMat.uniforms.texel.value.set(1 / w, 1 / h);
    this.aoMat.uniforms.resAO.value.set(aw, ah);
    this.compMat.uniforms.aspect.value = w / h;
  }
  render(renderer, inputBuffer) {
    const cam = this.cam, e = cam.projectionMatrix.elements, ac = renderer.autoClear;
    renderer.autoClear = false;
    for (const m of [this.aoMat, this.blurMat, this.compMat]) {
      const u = m.uniforms;
      u.cNear.value = cam.near;
      u.cFar.value = cam.far;
      u.p00.value = e[0];
      u.p11.value = e[5];
    }
    this.compMat.uniforms.v2w.value.setFromMatrix4(cam.matrixWorld);
    const draw = (m, t) => {
      this.quad.material = m;
      renderer.setRenderTarget(t);
      renderer.render(this.fsScene, this.fsCam);
    };
    if (this.enabledAO) {
      draw(this.aoMat, this.aoRT);
      if (this.aoMat.uniforms.mode.value > 0) {
        this.compMat.uniforms.inputBuffer.value = inputBuffer.texture;
        draw(this.compMat, this.tmpRT);
        draw(this.copyMat, inputBuffer);
        renderer.autoClear = ac;
        return;
      }
      const aw = this.aoRT.width, ah = this.aoRT.height;
      this.blurMat.uniforms.tAO.value = this.aoRT.texture;
      this.blurMat.uniforms.dir.value.set(1.5 / aw, 0);
      draw(this.blurMat, this.blurRT);
      this.blurMat.uniforms.tAO.value = this.blurRT.texture;
      this.blurMat.uniforms.dir.value.set(0, 1.5 / ah);
      draw(this.blurMat, this.aoRT);
    }
    const k = this.compMat.uniforms.aoK.value;
    if (!this.enabledAO) this.compMat.uniforms.aoK.value = 0;
    this.compMat.uniforms.inputBuffer.value = inputBuffer.texture;
    draw(this.compMat, this.tmpRT);
    draw(this.copyMat, this.renderToScreen ? null : inputBuffer);
    this.compMat.uniforms.aoK.value = k;
    renderer.autoClear = ac;
  }
  dispose() {
    this.aoRT.dispose();
    this.blurRT.dispose();
    this.tmpRT.dispose();
    for (const m of [this.aoMat, this.blurMat, this.compMat, this.copyMat]) m.dispose();
  }
};
var COLOUR_FRAG = (
  /* glsl */
  `
uniform vec4 cvVib;
uniform vec4 cvHue;
uniform vec4 cvHue2;
vec3 cvEnc(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 cvDec(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
float cvWin(float h, float c, float w) { float d = abs(mod(h - c + 540.0, 360.0) - 180.0); return 1.0 - smoothstep(0.0, w, d); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 s = cvEnc(inputColor.rgb);
  float y = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float cb = (s.b - y) / 1.8556, cr = (s.r - y) / 1.5748;
  float ch = length(vec2(cb, cr));
  float h = mod(degrees(atan(cr, cb)) + 360.0, 360.0);   // 0 blue, ~50 magenta, ~103 red, ~138 orange, ~175 yellow, ~230 green, ~283 cyan, ~325 sky blue
  float wc = smoothstep(0.012, cvVib.y, ch) * (1.0 - smoothstep(cvVib.z, cvVib.w, ch));   // 0 on neutrals and dense colours
  float hl = 1.0 - smoothstep(cvHue2.y, 1.0, y);
  float g = cvVib.x;
  g += cvHue.x * cvWin(h, 318.0, 62.0);   // cool: cyan .. sky .. blue
  g += cvHue.y * cvWin(h, 148.0, 40.0);   // warm: orange .. golden yellow
  g += cvHue.z * cvWin(h, 104.0, 26.0);   // red
  g += cvHue.w * cvWin(h, 50.0, 38.0);    // pink / magenta / violet
  g += cvHue2.x * cvWin(h, 228.0, 40.0);  // green
  vec3 o = vec3(y) + (s - vec3(y)) * (1.0 + g * wc * hl);
  outputColor = vec4(cvDec(clamp(o, 0.0, 1.0)), inputColor.a);
}`
);
var ColourEffect = class extends Effect {
  constructor(o) {
    super("ColourEffect", COLOUR_FRAG, { blendFunction: BlendFunction.NORMAL, uniforms: /* @__PURE__ */ new Map([
      ["cvVib", new THREE2.Uniform(new THREE2.Vector4(...o.vib))],
      ["cvHue", new THREE2.Uniform(new THREE2.Vector4(...o.hue))],
      ["cvHue2", new THREE2.Uniform(new THREE2.Vector4(o.hue2[0], o.hue2[1], 0, 0))]
    ]) });
  }
  set(o) {
    this.uniforms.get("cvVib").value.set(...o.vib);
    this.uniforms.get("cvHue").value.set(...o.hue);
    this.uniforms.get("cvHue2").value.set(o.hue2[0], o.hue2[1], 0, 0);
  }
};

// src/engine/look/look.ts
var getInputProps = () => ({});
var _exp = (() => {
  try {
    return String(getInputProps()?.exp ?? "");
  } catch {
    return "";
  }
})().split("+");
var X = (k) => _exp.includes(k);
var XV = (k, def) => {
  const e = _exp.find((s) => s.startsWith(k + "="));
  return e ? +e.slice(k.length + 1) : def;
};
var V4 = X("v4");
var V5 = V4 || X("v5");
var LOOK_RAMP = (() => {
  const d = new Uint8Array([
    74,
    76,
    102,
    255,
    // core shadow side: ~0.30 of the key, violet-blue bias
    128,
    128,
    150,
    255,
    198,
    196,
    204,
    255,
    240,
    238,
    238,
    255,
    255,
    255,
    255,
    255
  ]);
  const t = new THREE3.DataTexture(d, 5, 1, THREE3.RGBAFormat);
  t.minFilter = t.magFilter = THREE3.LinearFilter;
  t.needsUpdate = true;
  return t;
})();
var DAY_V4 = {
  sun: "#fff0da",
  sunI: 4.6,
  sunOff: [8, 9, 7],
  // 3/4 side-front, ~40 deg elevation
  skyFill: "#9dbef2",
  groundFill: "#c9a983",
  hemiI: 0.8,
  // open-sky fill: makes cast shadows blue-violet
  amb: "#c9cfe6",
  ambI: 0.12,
  rim: "#d8e8ff",
  rimI: 0.9,
  // back/rim from the far side of the street
  bounce: "#ffc890",
  bounceI: 0.28,
  // warm ground bounce
  shadowRadius: XV("shr", 12)
};
var DAY_PREM = {
  sun: "#fff0da",
  sunI: 6.4,
  sunOff: [8, 8.2, 7.8],
  skyFill: "#c2bcc8",
  groundFill: "#d6aa8a",
  hemiI: 1.57,
  // muted plum: neutral surfaces in shade land on C* ~12 like RC (#322632 / #2e2539), not saturated violet
  amb: "#c9c2cf",
  ambI: 0.235,
  rim: "#e4e2ee",
  rimI: 0.9,
  // rim has no shadow map and the toon ramp floor is 0.3, so it also fills every shadow: kept neutral and weaker
  bounce: "#ffc890",
  bounceI: 0.39,
  shadowRadius: XV("shr", 12)
};
var DAY_C2 = {
  sun: "#fff3e2",
  sunI: 6.4 * XV("sun2", 0.88),
  /* v20: day sun -12 % */
  sunOff: [8, 8.2, 7.8],
  skyFill: "#b4b8dc",
  groundFill: "#c8ae9a",
  hemiI: 1.57,
  amb: "#c0c2dc",
  ambI: 0.235,
  rim: "#e4e6f4",
  rimI: 0.9,
  bounce: "#ffd8b0",
  bounceI: 0.3,
  shadowRadius: XV("shr", 12)
};
var GOLDEN_V4 = {
  sun: "#ffc27a",
  sunI: 3.6,
  sunOff: [12, 4.5, -6],
  // low, from behind-side: long shadows + rim
  skyFill: "#8f9ee0",
  groundFill: "#d49a6a",
  hemiI: 1.15,
  amb: "#b8a8d8",
  ambI: 0.14,
  rim: "#ffd0a0",
  rimI: 1.3,
  bounce: "#ffb070",
  bounceI: 0.35,
  shadowRadius: XV("shr", 12)
};
var GOLDEN_C2 = {
  sun: "#ffb46c",
  sunI: 6,
  sunOff: [12, 5, 4.5],
  // v20: deeper orange sun, less pastel fill (was #ffc690 6.6 / #b0b0d8 1.6)
  skyFill: "#9a9ccc",
  groundFill: "#c89478",
  hemiI: 1.35,
  amb: "#b8a6cc",
  ambI: 0.18,
  rim: "#ffd6b0",
  rimI: 0.8,
  bounce: "#ffb880",
  bounceI: 0.34,
  shadowRadius: XV("shr", 12)
};
var LOOK_LIGHT = {
  day: V4 ? DAY_V4 : V5 ? DAY_PREM : DAY_C2,
  golden: V5 ? GOLDEN_V4 : GOLDEN_C2,
  indoor: V4 ? DAY_V4 : V5 ? DAY_PREM : DAY_C2,
  workshop: V4 ? DAY_V4 : V5 ? DAY_PREM : DAY_C2
  // interior scaling + practical lamp: LOOK_PREM.interior (Cart.tsx Lights)
};
var LOOK_FOG = V5 ? {
  day: { color: "#c3d6ec", near: 26, far: 175 },
  golden: { color: "#f2c6a8", near: 22, far: 150 },
  workshop: { color: "#c3d6ec", near: 26, far: 175 }
} : {
  day: { color: "#bcd2ee", near: 16, far: 120 },
  golden: { color: "#e8b49c", near: 30, far: 170 },
  workshop: { color: "#bcd2ee", near: 26, far: 175 }
  // v20: golden haze pushed back (was near 16 far 115 -> milky pastel street)
};
var SKY_V5 = {
  stops: [[0, "#3c7fd6"], [0.42, "#7fb2e8"], [0.74, "#c9dff2"], [0.9, "#e9eef2"], [1, "#f6ead8"]],
  cap: "#3c7fd6",
  skyline: ["rgba(150,172,206,.55)", "rgba(132,150,190,.62)"],
  cloud: "rgba(255,255,255,.95)",
  cloudShade: "rgba(170,182,220,.45)"
};
var LOOK_SKY = V5 ? { day: SKY_V5, golden: SKY_V5, workshop: SKY_V5 } : {
  day: {
    stops: [[0, "#2f6fd0"], [0.4, "#5f9ae2"], [0.7, "#a9cdf0"], [0.84, "#d8e8f6"], [0.9, "#e8eff4"], [1, "#dfe6ee"]],
    cap: "#2f6fd0",
    skyline: ["rgba(158,184,222,.75)", "rgba(138,164,208,.8)"],
    cloud: "rgba(255,255,255,.96)",
    cloudShade: "rgba(160,178,222,.5)"
  },
  golden: {
    stops: [[0, "#3f52b0"], [0.38, "#7a74c0"], [0.62, "#d08aa4"], [0.78, "#f6a070"], [0.88, "#ffc884"], [1, "#eaa888"]],
    cap: "#4f62b8",
    skyline: ["rgba(186,128,150,.55)", "rgba(150,104,140,.62)"],
    cloud: "rgba(255,214,186,.95)",
    cloudShade: "rgba(196,128,150,.5)",
    glow: [0.86, "rgba(255,226,170,.85)"]
  },
  workshop: {}
};
LOOK_SKY.workshop = LOOK_SKY.day;
var LOOK_CHAR_TINT = { day: "#fffdf9", golden: V5 ? "#fff1e2" : "#fff2e6", workshop: V5 ? "#fffdf9" : "#fff6ec" };
var LOOK_HALO = { day: { color: "#e6f0ff", opacity: 0.16 }, golden: { color: "#ffd7a8", opacity: 0.22 }, workshop: { color: "#ffe2b8", opacity: 0.16 } };
var GRADE_V5 = {
  // premium: highlight saturation 1.0 -> 1.2 (sunlit colours stay dense instead of pastel), shadow tint toward plum (Cr) not blue (Cb), vignette 0.4 -> 0.32
  day: V4 ? { ky: [0, 0.085, 0.255, 0.56, 0.84, 0.955, 1], sat: [1.15, 1.38, 1], tintS: [0.032, 0.012], tintM: [4e-3, 0], tintH: [-4e-3, 2e-3], vig: [0.4, 0.42] } : { ky: [0, 0.085, 0.255, 0.56, 0.84, 0.955, 1], sat: [0.95, 1.38, 1.2], tintS: [0, 0.014], tintM: [4e-3, 0], tintH: [-4e-3, 2e-3], vig: [0.32, 0.42] },
  golden: { ky: [0, 0.12, 0.3, 0.58, 0.83, 0.95, 1], sat: [1, 1.12, 1.05], tintS: [0.04, 0.012], tintM: [-6e-3, 0.01], tintH: [-0.03, 0.022], vig: [0.34, 0.45] }
};
var LOOK_GRADE = V5 ? { ...GRADE_V5, workshop: GRADE_V5.day } : {
  day: { ky: [0, 0.1, 0.25, 0.5, 0.76, 0.905, 0.985], sat: [1.05, 1.4, 1.22], tintS: [XV("tsb", 6e-3), 0.01], tintM: [XV("tmb", 0.01), 2e-3], tintH: [XV("thb", 6e-3), 0], vig: [0.32, 0.42] },
  golden: { ky: [0, 0.1, 0.26, 0.51, 0.76, 0.905, 0.985], sat: [1.02, 1.3, 1.15], tintS: [0.014, 0.012], tintM: [0, 0.01], tintH: [-0.01, 0.012], vig: [0.34, 0.44] },
  // v18
  workshop: { ky: [0, 0.08, 0.24, 0.53, 0.82, 0.95, 1], sat: [0.95, 1.05, 1], tintS: [0.028, 6e-3], tintM: [8e-3, 2e-3], tintH: [-6e-3, 6e-3], vig: [0.46, 0.38] }
};
var LOOK_COLOUR = V5 ? null : {
  day: { vib: [XV("vib", 0.3), 0.08, 0.3, 0.5], hue: [XV("cool", 0.55), XV("warm", 0.05), XV("red", 0), XV("pink", -0.45)], hue2: [0, XV("hlf", 0.93)] },
  golden: { vib: [0, 0.08, 0.3, 0.5], hue: [0.4, -0.12, 0, -0.15], hue2: [-0.1, 0.82] },
  workshop: { vib: [0, 0.08, 0.3, 0.5], hue: [0.4, -0.42, -0.15, -0.2], hue2: [0, 0.84] }
};
var LOOK_BLACK = [10 / 255, 9 / 255, 20 / 255];
var LOOK_BLOOM = V4 ? { intensity: 0.55, threshold: 0.82, smoothing: 0.25, radius: 0.75 } : { intensity: 0.33, threshold: 0.92, smoothing: 0.25, radius: 0.75 };
var LOOK_NOISE = 0.035;
var LOOK_DOF = { cInfScale: V5 ? 0.6 : XV("dof", 0.47) };
var LOOK_BG = { day: "#c3d6ec", golden: "#f2c6a8", workshop: "#c3d6ec" };
LOOK_FOG.indoor = LOOK_FOG.day;
LOOK_SKY.indoor = LOOK_SKY.day;
LOOK_CHAR_TINT.indoor = LOOK_CHAR_TINT.day;
LOOK_HALO.indoor = LOOK_HALO.day;
LOOK_BG.indoor = LOOK_BG.day;
LOOK_GRADE.indoor = { ...LOOK_GRADE.day, sat: [XV("isat0", 1), XV("isat1", 1.12), XV("isat2", 0.88)] };
if (LOOK_COLOUR) LOOK_COLOUR.indoor = { vib: [XV("ivib", 0), 0.08, 0.3, 0.5], hue: [XV("icool", 0), 0, 0, -0.45], hue2: [0, 0.85] };
var LOOK_PREM = V4 ? {
  shadow: { extent: 11, mapSize: 2048, dist: 0, far: 30 },
  cookie: { strength: 0, tile: 34 },
  macro: 0,
  ground: 0,
  ao: { strength: 0, radius: 0.9, gain: 6, color: "#2a2440", scale: 0.5 },
  pool: { gain: 0, edge: 0, radius: 0.45 },
  ink: { farOpacity: 0.85, fadeNear: 18, fadeFar: 30 },
  interior: null,
  asphalt: "#5c5e6c",
  sidewalk: "#b9b3a8",
  macroGround: 1
} : {
  shadow: { extent: 26, mapSize: 4096, dist: 60, far: 110 },
  cookie: { strength: 0.3, tile: 34 },
  macro: 0.1,
  ground: 0.2,
  ao: { strength: 1, radius: 0.9, gain: 6, color: "#2a2440", scale: 0.5 },
  pool: { gain: 0.08, edge: 0, radius: 0.45 },
  ink: { farOpacity: 0.5, fadeNear: 9, fadeFar: 26 },
  interior: V5 ? { sun: 0.45, sky: 0.45, amb: 0.6, rim: 0.4, lamp: 60, cool: 0 } : { sun: 0.28, sky: 0.24, amb: 0.34, rim: 0.3, lamp: 70, cool: 24 },
  // Colour v2: ground less yellow-grey (part of the sepia veil): asphalt a touch cooler, sidewalk neutral grey-beige
  asphalt: V5 ? "#67616a" : "#5d5862",
  sidewalk: V5 ? "#b4ada0" : "#a59c92",
  /* v18: warmer asphalt, darker warm sidewalk (was #625f6c / #a8a4a2) */
  macroGround: 1.6
};

// src/engine/chars_full/faceLight.ts
var FACE_LIGHT = {
  // RC day: core L 98-100 neutral; rim L ~89 a +7 b -9; (no RC face in a day cast shadow in the sample: L 85 lilac keeps it readable)
  // self-shadow (rim) = cast shadow = Lab (83, 6.5, -9) at full shade (no sun either way); rim inside a cast shadow (74, 8.5, -12) -> measured outer bin ~89-90 after ink anti-aliasing and the grade (RC 89-92)
  // lit: RC day cores are neutral-warm white (a* ~0, b* +1.6..1.9); ours came out a* +1.5 b* -1.6 (lilac cast) -> warm it slightly
  day: { lit: [1.02, 1.02, 0.92], rim: [0.68, 0.62, 0.6], cast: [0.78, 0.73, 0.71], castRim: [0.66, 0.6, 0.58], shape: [-0.7, 0.5, 0.5, 0.5] },
  // v16: warm-neutral shade (no purple), form 0.6. v15: wide soft ramp (v13 [-0.4, 0.2] read as a white half + purple half)
  // golden (estimated): warm-peach core, violet rim (RC golden shadows a* +19 b* -6)
  golden: { lit: [1.018, 0.944, 0.864], rim: [0.74, 0.6, 0.56], cast: [0.76, 0.64, 0.6], castRim: [0.62, 0.5, 0.48], shape: [-0.45, 0.05, 0.5, 0.5] },
  // RC practical-lamp interiors (rc6 / rc4_055 / rc7_021): whole face warm cream L ~90 b* +14, broader falloff (dL 11-19)
  workshop: { lit: [1, 0.96, 0.88], rim: [0.84, 0.74, 0.72], cast: [0.74, 0.66, 0.66], castRim: [0.6, 0.52, 0.55], shape: [-0.6, 0.35, 0.45, 0.5] },
  // v14: lighter cream (v13 values read pink-grey / dirty)
  // RC night (rc2_035 / rc2_045): lilac-pink face L ~84-90 a* +17..22
  indoor: { lit: [1.02, 1.02, 0.92], rim: [0.68, 0.62, 0.6], cast: [0.78, 0.73, 0.71], castRim: [0.66, 0.6, 0.58], shape: [-0.7, 0.5, 0.5, 0.5] },
  // engine v2: daylight interior = day face light
  night: { lit: [0.93, 0.92, 0.98], rim: [0.74, 0.72, 0.84], cast: [0.7, 0.68, 0.8], castRim: [0.6, 0.58, 0.72], shape: [-0.7, 0.5, 0.5, 0.5] }
  // engine v2: cool moonlight, NOT purple (old night preset turned faces violet)
};
var WORKSHOP_LAMP = [11.7, 2.3, -0.4];
var v3 = (a) => new THREE4.Vector3(...a);
var FACE_U = {
  fSun: { value: new THREE4.Vector3(0.57, 0.59, 0.56) },
  // world, toward the sun: set by setFaceLight every frame (same maths as Cart.tsx Lights)
  fLamp: { value: new THREE4.Vector4(0, 0, 0, 0) },
  // xyz world lamp position, w: 0 = sun direction, 1 = lamp
  fLitMul: { value: new THREE4.Vector3(1, 1, 1) },
  fRimMul: { value: v3(FACE_LIGHT.day.rim) },
  fCastMul: { value: v3(FACE_LIGHT.day.cast) },
  fCastRimMul: { value: v3(FACE_LIGHT.day.castRim) },
  fShape: { value: new THREE4.Vector4(...FACE_LIGHT.day.shape) },
  fFormK: { value: 0.5 },
  fDirK: { value: 0.6 },
  // v15
  fCastK: { value: 1 },
  // how much the scene's cast shadows darken faces (0..1)
  fDbg: { value: 0 },
  fChinK: { value: 0.8 }
  // strength of the always-on chin falloff (RC: every face is darker underneath)
};
function setFaceLight(tod, k = 0, sun) {
  if (sun) FACE_U.fSun.value.copy(sun).normalize();
  const a = FACE_LIGHT[tod], b = FACE_LIGHT.night, L = (x, y) => new THREE4.Vector3(...x).lerp(new THREE4.Vector3(...y), k);
  FACE_U.fLitMul.value.copy(L(a.lit, b.lit));
  FACE_U.fRimMul.value.copy(L(a.rim, b.rim));
  FACE_U.fCastMul.value.copy(L(a.cast, b.cast));
  FACE_U.fCastRimMul.value.copy(L(a.castRim, b.castRim));
  const s = a.shape;
  FACE_U.fShape.value.set(XV("fT0", s[0]), XV("fT1", s[1]), XV("fz", s[2]), XV("fbrim", s[3]));
  FACE_U.fCastK.value = XV("fcast", tod === "workshop" ? 0.5 : 1);
  FACE_U.fChinK.value = XV("fchin", 0.75);
  FACE_U.fFormK.value = XV("fform", 0.7);
  FACE_U.fDirK.value = XV("fdir", 0.75);
  FACE_U.fDbg.value = XV("fdbg", 0);
  if (tod === "workshop") FACE_U.fLamp.value.set(...WORKSHOP_LAMP, 1);
  else FACE_U.fLamp.value.set(0, 0, 0, 0);
}
var VERT_PARS = (
  /* glsl */
  `
uniform vec3 premSunDir;
uniform vec4 fLamp;
varying vec3 vFL;
`
);
var VERT_MAIN = (
  /* glsl */
  `
  {
    vec3 fwp = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vec3 fLw = normalize(mix(premSunDir, normalize(fLamp.xyz - fwp), fLamp.w));
    vec3 fcX = normalize(modelMatrix[0].xyz), fcY = normalize(modelMatrix[1].xyz), fcZ = normalize(cross(modelMatrix[0].xyz, modelMatrix[1].xyz));
    // mirrored cards (rig dir = -1) flip x only: keep z toward the viewer
    if (dot(fcZ, normalize(modelMatrix[2].xyz)) < 0.0) fcZ = -fcZ;
    vFL = vec3(dot(fLw, fcX), dot(fLw, fcY), dot(fLw, fcZ));
  }
`
);
var FRAG_PARS = (
  /* glsl */
  `
uniform vec3 fLitMul, fRimMul, fCastMul, fCastRimMul;
uniform vec4 fShape, fHead, fR, fBrim;
uniform float fCastK, fChinK, fDbg, fFormK, fDirK;
varying vec3 vFL;
`
);
var FRAG_MAIN = (
  /* glsl */
  `
  {
    // head-local coordinates in head radii (x right, y up) from the texture's head-centred anchor
    vec2 fcm = vec2(vMapUv.x * fHead.x - fHead.z, (1.0 - vMapUv.y) * fHead.y - fHead.w);
    vec2 fhu = vec2(fcm.x / fR.x, -fcm.y / fR.y);
    vec3 fL = normalize(vec3(vFL.xy, max(vFL.z, fShape.z)));
    vec3 fn;
    if (fR.z < 0.5) { float r2 = dot(fhu, fhu); fn = r2 < 1.0 ? vec3(fhu, sqrt(1.0 - r2)) : normalize(vec3(fhu, 0.0)); }
    else { float u = clamp(fhu.x / 1.45, -1.0, 1.0); fn = normalize(vec3(u, 0.45, sqrt(max(1.0 - u * u, 0.0)))); }   // hat: crown ~ upright cylinder
    float fLit = 1.0 - fDirK * (1.0 - smoothstep(fShape.x, fShape.y, dot(fn, fL)));   // v15: softer, weaker directional side
    // v15 RC 'ball' form: every face darkens softly toward its rim (more at the bottom and away from the light), even in frontal light
    if (fR.z < 0.5) { float fr = length(fhu - vec2(fL.x, fL.y) * 0.22 - vec2(0.0, 0.12)); fLit = min(fLit, 1.0 - fFormK * smoothstep(0.1, 0.9, fr)); }
    fLit = max(fLit, 0.35);   // v15: never a dark half-face (backlit faces stay mostly light, like RC)
    // RC: the chin / underside is always in the soft falloff (sky light comes from above), whatever the sun does
    if (fR.z < 0.5) fLit = min(fLit, 1.0 - fChinK * (1.0 - smoothstep(-1.0, -0.05, fn.y)));   // v19: much wider, softer chin fade (v18 -0.8..-0.38 drew a thin line under the jaw)
    // scene cast shadow (sun shadow map) at this point of the card
    float fVis = 1.0;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow fds = directionalLightShadows[ 0 ];
      fVis = getShadow( directionalShadowMap[ 0 ], fds.shadowMapSize, fds.shadowIntensity, fds.shadowBias, fds.shadowRadius, vDirectionalShadowCoord[ 0 ] );
    #endif
    fVis = mix(1.0, fVis, fCastK);
    // hat brim: a disc of radius R at height y (head units) throws a real shadow onto the ball; soft penumbra grows with distance
    float fOcc = 0.0;
    if (fBrim.z > 0.5 && fR.z < 0.5 && fhu.y < fBrim.x && fL.y > 0.05) {
      float r2 = dot(fhu, fhu), fz = sqrt(max(1.0 - r2, 0.0));
      float t = (fBrim.x - fhu.y) / fL.y;
      vec2 fh = vec2(fhu.x + t * fL.x, fz + t * fL.z);
      float pen = 0.06 + 0.22 * t;
      fOcc = 1.0 - smoothstep(fBrim.y - pen, fBrim.y + pen * 0.5, length(fh));
    }
    // ...plus the sky light the brim takes away: a soft gradient right under the brim (no edge), always on
    float fAO = 0.0;
    if (fBrim.z > 0.5 && fR.z < 0.5) fAO = 1.0 - smoothstep(0.12, 0.55, fBrim.x - fhu.y);
    float fSun = fVis * (1.0 - fOcc * fShape.w) * (1.0 - fAO * fBrim.w);
    vec3 fInSun = mix(fRimMul, fLitMul, fLit), fInShade = mix(fCastRimMul, fCastMul, fLit);
    outgoingLight = diffuseColor.rgb * mix(fInShade, fInSun, fSun);
    if (fDbg > 0.5) outgoingLight = fDbg > 1.5 ? normalize(vFL) * 0.5 + 0.5 : vec3(fVis, 1.0 - fOcc, fLit);
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if (fDbg > 2.5) outgoingLight = fract(vDirectionalShadowCoord[ 0 ].xyz * vec3(20.0, 20.0, 50.0));   // fdbg=3: shadow-map coordinates (stripes)
    #endif   // debug view (exp fdbg=1): R = sun visibility, G = brim, B = ramp; fdbg=2: card-space light
  }
`
);
function faceMaterial(map, d, toneMapped) {
  const m = new THREE4.MeshLambertMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, side: THREE4.DoubleSide, toneMapped });
  const own = {
    fHead: { value: new THREE4.Vector4(d.w, d.h, d.ax, d.ay) },
    fR: { value: new THREE4.Vector4(d.rx, d.ry, d.kind === "hat" ? 1 : 0, 0) },
    fBrim: { value: new THREE4.Vector4(d.brim?.y ?? 0, d.brim?.R ?? 0, d.brim ? 1 : 0, XV("fao", 0.3)) }
    // w: strength of the under-brim sky occlusion
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, own, {
      premSunDir: FACE_U.fSun,
      fLamp: FACE_U.fLamp,
      fLitMul: FACE_U.fLitMul,
      fRimMul: FACE_U.fRimMul,
      fCastMul: FACE_U.fCastMul,
      fCastRimMul: FACE_U.fCastRimMul,
      fShape: FACE_U.fShape,
      fCastK: FACE_U.fCastK,
      fChinK: FACE_U.fChinK,
      fFormK: FACE_U.fFormK,
      fDirK: FACE_U.fDirK,
      fDbg: FACE_U.fDbg
    });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VERT_PARS).replace("#include <project_vertex>", "#include <project_vertex>\n" + VERT_MAIN);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + FRAG_PARS).replace("#include <opaque_fragment>", FRAG_MAIN + "\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "faceLight1";
  return m;
}

// src/engine/chars_full/charparts.ts
import * as THREE5 from "three";
var INK = "#2b2920";
var SK = {
  T: 0.18,
  S: 0.18,
  FH: 0.035,
  // FACES: thigh, shin, ankle height - legs ~0.8 head heights (RC 0.6-0.9; was 0.30/0.29 = 1.3-1.6)
  HX: 0.06,
  // hip half spacing (front view; narrower body)
  NECK: 0.49,
  HC: 0.205,
  // neck pivot above hips, head centre above neck
  SX: 0.135,
  SY: 0.476,
  // shoulder (15% below neck base SK.TOP=0.56; horizontal X computed per-look via shoulderFor())
  UA: 0.21,
  FA: 0.21,
  // upper arm == forearm length so hanging hand reaches hip height (~0.056 above hip)
  RX: 0.258,
  RY: 0.252,
  // FACES: head radii - white ball, h:w ~0.96 after SHAPES (RC 0.9-1.05)
  TOP: 0.56,
  BOT: 0.075
  // body top above hips / bottom below hips
};
var CART_K = 0.65;
var FACE = "#fdf9f6";
var OUT = 0.0135;
var INK_DX = 5e-3;
var INK_DY = 7e-3;
var LIMB = "#3a2a2c";
var LIMB_INK = 0.0105;
var LOOKS = {
  goldman: { skin: "#f7e4d2", hair: "#3a2a22", hairStyle: "part", hat: "fedora", hatCol: "#6b5240", hatBand: "#2a1f1a", outfit: "suit", main: "#3d4a66", second: "#f4ead6", accent: "#d0532f", pants: "#2c3449", apron: true, glasses: true, shoe: "#2a1d1a" },
  woman: { skin: "#f8e6d6", hair: "#7a3b22", hairStyle: "bob", hat: "cloche", hatCol: "#2f6f73", hatBand: "#f2e3c0", outfit: "dress", main: "#d0532f", second: "#f4ead6", accent: "#7a2f1c", dots: "#f2e3c0", shoe: "#4a2418" },
  man: { skin: "#f2d6bd", hair: "#2a1f1a", hairStyle: "part", hat: "cap", hatCol: "#5a5866", outfit: "overalls", main: "#ece0c6", second: "#4f7fa0", accent: "#f2b234", bigArms: true, mustache: true, wide: 1.18, shoe: "#3a2620" },
  grandma: { skin: "#f8e9dc", hair: "#dedbe4", hairStyle: "bun", outfit: "dress", main: "#8f6aa8", second: "#f7f0e2", accent: "#f2b234", lace: true, glasses: true, scale: 0.95, shoe: "#2a1d1a" },
  youngman: { skin: "#f0d2b6", hair: "#2a1f1a", hairStyle: "slick", hat: "boater", hatCol: "#e8c878", hatBand: "#d0532f", outfit: "vest", main: "#f2b234", second: "#f4ead6", accent: "#2f6f73", pants: "#384a6b", shoe: "#3a2620" },
  youngwoman: { skin: "#fbeadb", hair: "#e0a040", hairStyle: "wave", outfit: "dress", main: "#3f9a8c", second: "#f4ead6", accent: "#2f6f73", dots: "#bfe3d8", scale: 0.97, shoe: "#7a3b22" },
  shopper: { skin: "#f7e4d2", hair: "#4a2a1e", hairStyle: "bob", hat: "cloche", hatCol: "#d0532f", hatBand: "#f2b234", outfit: "dress", main: "#5b7fb5", second: "#f4ead6", accent: "#2c3449", dots: "#e9dcc0", shoe: "#2a1d1a" },
  shopper2: { skin: "#dcae8c", hair: "#1e1612", hairStyle: "part", hat: "fedora", hatCol: "#4a4a58", hatBand: "#d0532f", outfit: "suit", main: "#a8443a", second: "#f4ead6", accent: "#2f6f73", pants: "#3a3a48", mustache: true, shoe: "#2a1d1a" },
  kid: { skin: "#f8e6d6", hair: "#7a4a2a", hairStyle: "kid", hat: "cap", hatCol: "#2f6f73", outfit: "kid", main: "#f2b234", second: "#4a6a9a", accent: "#7a3b22", scale: 0.64, headK: 1.12, shoe: "#3a2620" },
  magee: { skin: "#f4dcc6", hair: "#b8b4b0", hairStyle: "part", hat: "fedora", hatCol: "#8a6a48", hatBand: "#3a2a1e", outfit: "suit", main: "#6b5440", second: "#f4ead6", accent: "#b2391f", pants: "#4a3a2c", glasses: true, mustache: true, shoe: "#2a1d1a" },
  preacher: { skin: "#f2d4b8", hair: "#2a2024", hairStyle: "part", hat: "fedora", hatCol: "#26242c", hatBand: "#4a4650", outfit: "suit", main: "#2b2a33", second: "#f8f4ea", accent: "#f8f4ea", pants: "#24232a", shoe: "#1a1618" },
  rancher: { skin: "#e2b48e", hair: "#6a4a2a", hairStyle: "part", hat: "fedora", hatCol: "#c89a5a", hatBand: "#6a3a1e", outfit: "vest", main: "#8a5a32", second: "#e8d8b8", accent: "#b2391f", pants: "#4a5a7a", mustache: true, wide: 1.1, shoe: "#5a3a22" },
  cop: { skin: "#f0d0b2", hair: "#2a1f1a", hairStyle: "part", hat: "cap", hatCol: "#26324e", outfit: "suit", main: "#2e3c62", second: "#e8eaf0", accent: "#d8b040", pants: "#26324e", mustache: true, shoe: "#16161c" },
  nurse: { skin: "#f8e6d6", hair: "#6a3a22", hairStyle: "bob", hat: "cloche", hatCol: "#fbf7ee", hatBand: "#3f9a8c", outfit: "dress", main: "#f6f1e6", second: "#f4ead6", accent: "#3f9a8c", shoe: "#e8e0d0" },
  teacher: { skin: "#f7e4d2", hair: "#5a3a28", hairStyle: "bun", outfit: "dress", main: "#f2b234", second: "#f4ead6", accent: "#7a3b22", glasses: true, shoe: "#3a2620" },
  banker: { skin: "#f2d6bd", hair: "#2a2024", hairStyle: "part", hat: "fedora", hatCol: "#26242c", hatBand: "#4a4650", outfit: "suit", main: "#6e7280", second: "#f4ead6", accent: "#c8432a", pants: "#4a4e5a", mustache: true, shoe: "#1a1618" },
  oldman: { skin: "#f4dcc6", hair: "#eceae6", hairStyle: "part", hat: "cap", hatCol: "#6b5240", outfit: "vest", main: "#7a5a3a", second: "#efe4cc", accent: "#2f6f73", pants: "#4a4038", glasses: true, scale: 0.95, shoe: "#2a1d1a" },
  paperboy: { skin: "#f8e6d6", hair: "#5a3a22", hairStyle: "kid", hat: "cap", hatCol: "#c8432a", outfit: "kid", main: "#f4ead6", second: "#6e7280", accent: "#7a3b22", scale: 0.64, headK: 1.12, shoe: "#3a2620" },
  mechanic: { skin: "#eac8a8", hair: "#2a1f1a", hairStyle: "part", hat: "cap", hatCol: "#2a5f9a", outfit: "overalls", main: "#ece0c6", second: "#2a5f9a", accent: "#f2b234", bigArms: true, wide: 1.1, shoe: "#3a2620" },
  baker: { skin: "#fbeadb", hair: "#8a4a2a", hairStyle: "wave", outfit: "dress", main: "#e88aa0", second: "#f4ead6", accent: "#b2391f", dots: "#fbe3ea", apron: true, shoe: "#4a2418" },
  mary: { skin: "#f8e6d6", hair: "#5a2e1e", hairStyle: "bun", hat: "boater", hatCol: "#3a2a3a", hatBand: "#d8a040", outfit: "dress", main: "#a8382e", second: "#f4ead6", accent: "#3a2a3a", shoe: "#2a1d1a" }
};
var SHAPES = {
  // FACES: all heads are balls now (h:w 0.95-1.0, sq 2.0-2.45, widest at the cheeks)
  goldman: { w: 1.03, h: 0.97, jaw: 0.1, sq: 2.2, sk: 0.03, lean: 0.018, tilt: 0.1 },
  // dumpling, proud
  woman: { w: 1, h: 0.98, jaw: -0.04, sq: 2.05, sk: -0.03, lean: -0.014, tilt: 0.18 },
  // round egg, pert cloche
  man: { w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0, tilt: -0.13 },
  // squarish ball, strong
  grandma: { w: 1.02, h: 0.96, jaw: 0.14, sq: 2.05, sk: -0.02, lean: 0.022, tilt: 0 },
  // soft pear
  youngman: { w: 1, h: 1, jaw: -0.03, sq: 2.2, sk: 0.04, lean: -0.022, tilt: -0.2 },
  // ball, rakish boater
  youngwoman: { w: 1, h: 0.99, jaw: -0.06, sq: 2, sk: -0.03, lean: 0.018, tilt: 0 },
  // round egg
  shopper: { w: 1.02, h: 0.98, jaw: 0.03, sq: 2.1, sk: 0.025, lean: 0.014, tilt: -0.16 },
  // round
  shopper2: { w: 1.03, h: 0.98, jaw: 0.08, sq: 2.35, sk: -0.03, lean: -0.018, tilt: 0.14 },
  // squarish
  kid: { w: 1.02, h: 0.97, jaw: 0.04, sq: 2, sk: 0.03, lean: 0, tilt: -0.22 },
  // round, cap askew
  magee: { w: 0.99, h: 1, jaw: -0.03, sq: 2.2, sk: -0.04, lean: 0.022, tilt: -0.08 },
  // ball, inventor
  preacher: { w: 0.98, h: 1, jaw: -0.05, sq: 2.3, sk: 0.02, lean: -0.011, tilt: 0 },
  // narrowest ball, stiff
  rancher: { w: 1.05, h: 0.97, jaw: 0.14, sq: 2.45, sk: 0.03, lean: 0.018, tilt: 0.16 },
  // wide square jaw
  cop: { w: 1.03, h: 0.98, jaw: 0.1, sq: 2.35, sk: 0, lean: 0, tilt: 0 },
  // square jaw, upright
  nurse: { w: 1, h: 0.98, jaw: -0.05, sq: 2.05, sk: 0.02, lean: 0, tilt: 0.1 },
  teacher: { w: 1.02, h: 0.97, jaw: 0.06, sq: 2.05, sk: -0.02, lean: 0.012, tilt: 0 },
  banker: { w: 1.03, h: 0.98, jaw: 0.08, sq: 2.35, sk: 0.02, lean: -0.02, tilt: 0.05 },
  oldman: { w: 1.01, h: 0.97, jaw: 0.1, sq: 2.05, sk: -0.03, lean: 0.024, tilt: -0.08 },
  paperboy: { w: 1.02, h: 0.97, jaw: 0.04, sq: 2, sk: -0.03, lean: 0, tilt: 0.2 },
  mechanic: { w: 1.05, h: 0.97, jaw: 0.14, sq: 2.45, sk: -0.02, lean: 0, tilt: 0.12 },
  baker: { w: 1.02, h: 0.98, jaw: 0.02, sq: 2.05, sk: 0.03, lean: 0.01, tilt: 0 },
  mary: { w: 1, h: 0.99, jaw: -0.05, sq: 2.05, sk: -0.02, lean: -0.018, tilt: -0.12 }
};
function brush(g, p0, c, p1, w0, wm, w1, col = INK) {
  const N = 18, L = [], R2 = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
    const x = a * p0[0] + b * c[0] + d * p1[0], y = a * p0[1] + b * c[1] + d * p1[1];
    const tx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), ty = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]), n = Math.hypot(tx, ty) || 1;
    const tp = t < 0.42 ? t / 0.42 * 0.5 : 0.5 + (t - 0.42) / 0.58 * 0.5;
    const w = (tp < 0.5 ? w0 + (wm - w0) * Math.sin(Math.PI * tp) : w1 + (wm - w1) * Math.sin(Math.PI * tp)) / 2;
    L.push([x - ty / n * w, y + tx / n * w]);
    R2.push([x + ty / n * w, y - tx / n * w]);
  }
  g.beginPath();
  g.moveTo(...L[0]);
  for (const p of L.slice(1)) g.lineTo(...p);
  for (const p of R2.reverse()) g.lineTo(...p);
  g.closePath();
  g.fillStyle = col;
  g.fill();
  if (w0 > 4e-3) {
    g.beginPath();
    g.arc(p0[0], p0[1], w0 / 2, 0, 7);
    g.fill();
  }
  if (w1 > 4e-3) {
    g.beginPath();
    g.arc(p1[0], p1[1], w1 / 2, 0, 7);
    g.fill();
  }
}
function inkUnder(g, path, k = 1) {
  void INK_DX;
  void INK_DY;
  void k;
  g.save();
  rawInk++;
  g.beginPath();
  path();
  g.lineWidth = OUT * INK_W.under;
  g.strokeStyle = INK;
  g.stroke();
  rawInk--;
  g.fillStyle = INK;
  g.fill();
  g.restore();
}
function poly(g, pts) {
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
}
function headPts(who, view, rx, ry) {
  const S = SHAPES[who], out = [], n = S.sq, N = 72, sk = view === "back" ? -S.sk : S.sk;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    x *= rx * S.w * (1 + S.jaw * y);
    y *= ry * S.h;
    x += sk * rx * (y / ry);
    if (view === "side") x += 0.07 * rx * Math.max(0, y / ry) * Math.max(0, c) - 0.03 * rx * Math.max(0, -y / ry);
    out.push([x, y]);
  }
  return out;
}
function sackPts(top, bot, S) {
  const N = 48, h = bot - top, side = (sgn) => {
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      let w;
      if (u < S.my) {
        const k = u / S.my;
        w = S.t + (S.m - S.t) * Math.sin(k * Math.PI / 2);
      } else {
        const k = (u - S.my) / (1 - S.my);
        w = S.m + (S.b - S.m) * (1 - Math.cos(k * Math.PI / 2));
      }
      const rs = Math.min(S.us * h, w), rb = Math.min(S.ub * h, w);
      if (u < S.us) w -= rs * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / S.us, 2))));
      if (u > 1 - S.ub) w -= rb * (1 - Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + S.ub) / S.ub, 2))));
      w = Math.max(0, w);
      const bump = Math.sin(Math.PI * Math.min(1, u / 0.95)) ** 1.5;
      w *= sgn > 0 ? 1 + S.fr * bump : 1 - S.bk * bump;
      pts.push([sgn * w + S.lean * (1 - u), top + u * h]);
    }
    return pts;
  };
  const R2 = side(1), Lf = side(-1).reverse(), hem = [];
  for (let i = 1; i < 8; i++) {
    const x = R2[N][0] + (Lf[0][0] - R2[N][0]) * (i / 8);
    hem.push([x, bot + S.hem * Math.sin(Math.PI * i / 8)]);
  }
  return [...R2, ...hem, ...Lf];
}
var rawInk = 0;
var INK_W = {
  ang: 55,
  // heavy direction on screen (deg, y down)
  min: 0.66,
  // thin-side width  = min * lineWidth  (OUT 13.5 mm -> 8.9 mm = 1.7 % HW, renders ~2.1 % like RC)
  max: 3,
  // heavy-side width = max * lineWidth  (-> 40 mm = 7.7 % HW, RC lower-right 7.5-8 %)
  c0: -0.1,
  // profile: s = clamp((cos(d) - c0) / (1 - c0))^p  -> broad plateau right..bottom, falls off by ~150 deg from the peak
  p: 0.8,
  inner: 0.35,
  // share of the width that lies INSIDE the path (the rest grows outward, like RC's drop under the fill)
  under: 0.2,
  // inkUnder seal stroke (x OUT)
  strLo: 6e-3,
  strHi: 0.0135
  // closed lines thinner than strLo stay uniform (buttons, seams); full contrast from strHi (silhouettes)
};
var inkFlip = 1;
var inkSil = null;
function setInkFlip(d) {
  inkFlip = d < 0 ? -1 : 1;
}
var hash = (x, y) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function resample(pts, closed, step) {
  const out = [], n = pts.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function inkRibbon(g, sp, lw) {
  let pts = sp.pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
  const closed = sp.closed && pts.length > 2;
  if (pts.length < 2) return;
  pts = resample(pts, closed, 22e-4);
  const n = pts.length;
  if (n < 3) return;
  const s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = s[n - 1] + (closed ? Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) : 0);
  const idx = (i) => closed ? (i + n * 4) % n : Math.min(n - 1, Math.max(0, i));
  let area = 0;
  if (closed) for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = closed ? area > 0 ? 1 : -1 : 1, ph = hash(pts[0][0], pts[0][1]) * 6.283;
  const str = Math.min(1, Math.max(0.3, (lw - 3e-3) / 9e-3));
  const Lh = [], Rh = [];
  for (let i = 0; i < n; i++) {
    const a = pts[idx(i - 2)], b = pts[idx(i + 2)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const nx = ty * sgn, ny = -tx * sgn;
    let w, off = 0;
    if (closed) {
      const W = INK_W, hx = inkFlip * Math.cos(W.ang * Math.PI / 180), hy = Math.sin(W.ang * Math.PI / 180);
      const cs = nx * hx + ny * hy, sh = Math.pow(Math.min(1, Math.max(0, (cs - W.c0) / (1 - W.c0))), W.p);
      const st = Math.min(1, Math.max(0, (lw - W.strLo) / (W.strHi - W.strLo)));
      const sil = inkSil ? inkSil(pts[i][0], pts[i][1]) : 1;
      let f = 1 + (W.min + (W.max - W.min) * sh * sil - 1) * st;
      const u = s[i];
      f *= 1 + 0.07 * Math.sin(6.283 * u / 0.31 + ph) + 0.04 * Math.sin(6.283 * u / 0.117 + 2 * ph);
      const a2 = pts[idx(i - 5)], b2 = pts[idx(i + 5)], c1x = pts[i][0] - a2[0], c1y = pts[i][1] - a2[1], c2x = b2[0] - pts[i][0], c2y = b2[1] - pts[i][1];
      const turn = Math.abs(Math.atan2(c1x * c2y - c1y * c2x, c1x * c2x + c1y * c2y));
      f *= 1 - 0.14 * Math.min(1, turn / 1.2);
      const wmin = lw * (1 + (W.min - 1) * st);
      w = lw * Math.max(0.45, f);
      off = w / 2 - W.inner * Math.min(w, wmin * 1.3);
    } else {
      const u = s[i] / (tot || 1), up = u < 0.4 ? u / 0.4 * 0.5 : 0.5 + (u - 0.4) / 0.6 * 0.5;
      w = lw * (0.22 + 1 * Math.pow(Math.sin(Math.PI * up), 0.75));
    }
    Lh.push([pts[i][0] + nx * (off + w / 2), pts[i][1] + ny * (off + w / 2)]);
    Rh.push([pts[i][0] + nx * (off - w / 2), pts[i][1] + ny * (off - w / 2)]);
  }
  g.beginPath();
  if (closed) {
    g.moveTo(...Lh[0]);
    for (const p of Lh) g.lineTo(...p);
    g.closePath();
    g.moveTo(...Rh[n - 1]);
    for (let i = n - 1; i >= 0; i--) g.lineTo(...Rh[i]);
    g.closePath();
  } else {
    g.moveTo(...Lh[0]);
    for (const p of Lh) g.lineTo(...p);
    for (let i = n - 1; i >= 0; i--) g.lineTo(...Rh[i]);
    g.closePath();
  }
  g.fillStyle = g.strokeStyle;
  g.fill("nonzero");
}
function installInk(g) {
  let subs = [], cur = null;
  const wrap = (name, fn) => {
    const o = g[name].bind(g);
    g[name] = (...a) => {
      if (!rawInk) fn(...a);
      return o(...a);
    };
  };
  const last = () => cur && cur.pts.length ? cur.pts[cur.pts.length - 1] : [0, 0];
  const add = (x, y) => {
    if (!cur) {
      cur = { pts: [], closed: false };
      subs.push(cur);
    }
    cur.pts.push([x, y]);
  };
  wrap("beginPath", () => {
    subs = [];
    cur = null;
  });
  wrap("moveTo", (x, y) => {
    cur = { pts: [[x, y]], closed: false };
    subs.push(cur);
  });
  wrap("lineTo", (x, y) => add(x, y));
  wrap("quadraticCurveTo", (cx, cy, x, y) => {
    const p = last();
    for (let i = 1; i <= 14; i++) {
      const t = i / 14, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
      add(a * p[0] + b * cx + d * x, a * p[1] + b * cy + d * y);
    }
  });
  wrap("bezierCurveTo", (c1x, c1y, c2x, c2y, x, y) => {
    const p = last();
    for (let i = 1; i <= 18; i++) {
      const t = i / 18, u = 1 - t;
      add(u * u * u * p[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * p[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y);
    }
  });
  const arcs = (x, y, rx, ry, rot, a0, a1, ccw) => {
    let d = a1 - a0;
    if (!ccw && d < 0) d = d % (2 * Math.PI) + 2 * Math.PI;
    if (ccw && d > 0) d = d % (2 * Math.PI) - 2 * Math.PI;
    if (Math.abs(d) > 2 * Math.PI) d = Math.sign(d) * 2 * Math.PI;
    const N = Math.max(8, Math.ceil(Math.abs(d) * 14)), cr = Math.cos(rot), sr = Math.sin(rot);
    const full = Math.abs(Math.abs(d) - 2 * Math.PI) < 1e-3;
    for (let i = 0; i <= N - (full ? 1 : 0); i++) {
      const a = a0 + d * i / N, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
      add(x + px * cr - py * sr, y + px * sr + py * cr);
    }
    if (full && cur) cur.closed = true;
  };
  wrap("arc", (x, y, r, a0, a1, ccw) => arcs(x, y, r, r, 0, a0, a1, !!ccw));
  wrap("ellipse", (x, y, rx, ry, rot, a0, a1, ccw) => arcs(x, y, rx, ry, rot, a0, a1, !!ccw));
  wrap("rect", (x, y, w, h) => {
    cur = { pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true };
    subs.push(cur);
    cur = null;
  });
  wrap("closePath", () => {
    if (cur) {
      cur.closed = true;
      cur = null;
    }
  });
  const orig = g.stroke.bind(g);
  g.stroke = () => {
    if (rawInk || !subs.length || g.getLineDash().length) return orig();
    const lw = g.lineWidth;
    const keep = g.fillStyle;
    const open = subs.filter((q) => !q.closed && q.pts.length > 1), thick = lw > 95e-4;
    if (open.length && thick && open.length === subs.length) return orig();
    const snap = subs.slice();
    rawInk++;
    for (const q of snap) {
      if (q.pts.length < 2) continue;
      if (!q.closed && thick) {
        g.beginPath();
        g.moveTo(...q.pts[0]);
        for (const p of q.pts.slice(1)) g.lineTo(...p);
        g.lineWidth = lw;
        orig();
      } else inkRibbon(g, q, lw);
    }
    rawInk--;
    g.fillStyle = keep;
    g.lineWidth = lw;
    subs = snap;
  };
}
var cache = /* @__PURE__ */ new Map();
function mk(key, w, h, ax, ay, ppm, draw) {
  if (inkFlip < 0) key += "|inkM";
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * ppm);
  c.height = Math.ceil(h * ppm);
  const g = c.getContext("2d");
  g.lineJoin = "round";
  g.lineCap = "round";
  installInk(g);
  g.translate(ax * ppm, ay * ppm);
  g.scale(ppm, ppm);
  draw(g);
  const t = new THREE5.CanvasTexture(c);
  t.colorSpace = THREE5.SRGBColorSpace;
  t.anisotropy = 8;
  const p = { key, tex: t, w, h, ax, ay };
  cache.set(key, p);
  return p;
}
var inkS = (g, w = OUT, col = INK) => {
  g.lineWidth = w;
  g.strokeStyle = col;
  g.stroke();
};
var fillInk = (g, col, w = OUT) => {
  g.fillStyle = col;
  g.fill();
  inkS(g, w);
};
var SHADE = "#cfc3d6";
var FACE_SH = { dx: 0.1, dy: -0.045, col: "#d6cbdd", brim: 0.45 };
var FACE_DYN = true;
var dynBand = (g, path, dx, dy, col) => {
  if (!FACE_DYN) celBand(g, path, dx, dy, col);
};
function celBand(g, path, dx, dy, col = SHADE) {
  g.save();
  g.beginPath();
  path();
  g.clip();
  g.globalCompositeOperation = "multiply";
  g.beginPath();
  path();
  g.translate(dx, dy);
  path();
  g.translate(-dx, -dy);
  g.fillStyle = col;
  g.fill("evenodd");
  g.restore();
}
var ell = (g, x, y, rx, ry, rot = 0) => g.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, Math.PI * 2);
function prims(g, ps, col, grow) {
  rawInk++;
  try {
    primsRaw(g, ps, col, grow);
  } finally {
    rawInk--;
  }
}
function primsRaw(g, ps, col, grow) {
  g.fillStyle = col;
  g.strokeStyle = col;
  for (const p of ps) {
    g.beginPath();
    if (p.c) {
      g.arc(p.c[0], p.c[1], p.c[2] + grow, 0, Math.PI * 2);
      g.fill();
    }
    if (p.k) {
      g.moveTo(p.k[0], p.k[1]);
      g.lineTo(p.k[2], p.k[3]);
      g.lineWidth = p.k[4] + 2 * grow;
      g.stroke();
    }
    if (p.e) {
      ell(g, p.e[0], p.e[1], p.e[2] + grow, p.e[3] + grow, p.e[4]);
      g.fill();
    }
    if (p.t) {
      const [x0, y0, x1, y1, w0, w1] = p.t, d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, a = w0 / 2 + grow, b = w1 / 2 + grow;
      g.moveTo(x0 + nx * a, y0 + ny * a);
      g.lineTo(x1 + nx * b, y1 + ny * b);
      g.lineTo(x1 - nx * b, y1 - ny * b);
      g.lineTo(x0 - nx * a, y0 - ny * a);
      g.closePath();
      g.fill();
      g.beginPath();
      g.arc(x0, y0, a, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(x1, y1, b, 0, 7);
      g.fill();
    }
    if (p.p) {
      poly(g, p.p);
      g.fill();
      if (grow > 0) {
        g.lineWidth = 2 * grow;
        g.lineJoin = "round";
        g.stroke();
      }
    }
  }
}
function primTex(key, ps, col, inkW, box, ppm = 900, drop = true) {
  const [x0, y0, x1, y1] = box, pad = inkW * 1.7 + 0.012;
  const dx = inkFlip * Math.cos(INK_W.ang * Math.PI / 180), dy = Math.sin(INK_W.ang * Math.PI / 180);
  return {
    ink: mk(key + ":ink" + (drop ? "" : ":u"), x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => {
      if (!drop) {
        prims(g, ps, INK, inkW * 0.4);
        return;
      }
      prims(g, ps, INK, inkW * 0.4);
      g.save();
      g.translate(inkW * 0.75 * dx, inkW * 0.75 * dy);
      prims(g, ps, INK, inkW * 0.5);
      g.restore();
    }),
    fill: mk(key + ":fill", x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => prims(g, ps, col, 0))
  };
}
var LIMB_W = { leg: [0.032, 0.028], shin: [0.028, 0.023], arm: [0.027, 0.023], fore: [0.023, 0.019], bigU: [0.095, 0.08], bigF: [0.082, 0.062] };
function limbTex(kind, len, skin = "#f2d6bd") {
  const [w, w1] = LIMB_W[kind];
  const col = kind === "bigU" || kind === "bigF" ? skin : LIMB;
  const ps = [{ t: [0, 0, 0, len, w, w1] }];
  if (kind === "bigU") ps.push({ e: [0.012, len * 0.45, 0.058, 0.08, 0] });
  const t = primTex(`limb:${kind}:${len.toFixed(3)}:${col}`, ps, col, LIMB_INK, [-w, -w / 2, w + 0.06, len + w / 2], 900, false);
  if (kind === "bigU") {
    const k2 = `limb:bigU:${len.toFixed(3)}:${col}:sleeve`;
    const f = t.fill;
    t.fill = mk(k2, f.w, f.h, f.ax, f.ay, 900, (g) => {
      prims(g, ps, col, 0);
      g.save();
      g.beginPath();
      g.rect(-0.08, -0.07, 0.17, 0.13);
      g.clip();
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, len);
      g.lineWidth = w + 4e-3;
      g.strokeStyle = "#ece0c6";
      g.stroke();
      g.beginPath();
      g.moveTo(-w / 2 - 4e-3, 0.055);
      g.quadraticCurveTo(0, 0.07, w / 2 + 4e-3, 0.055);
      g.lineWidth = 8e-3;
      g.strokeStyle = INK;
      g.stroke();
      g.restore();
    });
  }
  return t;
}
function handTex(kind, big = false, skin = "#f2d6bd") {
  // Stick hand radius ~1.6x arm thickness (0.023 * 1.6 = 0.036), centered strictly at wrist pivot (0, 0)!
  const r = big ? 0.048 : 0.036, col = big ? skin : LIMB;
  const ps = [];
  if (kind === "fist") {
    ps.push({ c: [0, 0, r] }, { e: [r * 0.72, -r * 0.18, r * 0.34, r * 0.48, -0.5] });
  }
  if (kind === "open") {
    ps.push({ e: [0, 0, r * 0.98, r * 1.15, 0] }, { e: [r * 0.85, -r * 0.12, r * 0.34, r * 0.54, -0.65] });
  }
  if (kind === "point") {
    ps.push({ c: [0, 0, r * 0.92] }, { k: [0, 0, 0, r + 0.042, r * 0.44] });
  }
  if (kind === "thumb") {
    ps.push({ c: [0, 0, r * 0.98] }, { k: [0, 0, 0, r + 0.03, r * 0.68] });
  }
  return primTex(`hand2:${kind}:${big}:${col}`, ps, col, big ? 0.011 : LIMB_INK, [-r * 1.6, -r * 1.5, r * 1.6, r * 1.6 + 0.05]);
}
function footTex(view, col, small = false) {
  const k = small ? 0.8 : 1;
  const ps = view === "side" ? [{ p: [[-0.03 * k, -2e-3], [0.025 * k, -6e-3], [0.07 * k, 4e-3], [0.098 * k, 0.012 * k], [0.09 * k, 0.03 * k], [-0.026 * k, 0.03 * k], [-0.034 * k, 0.02 * k]] }, { t: [0, -0.01, 0, 6e-3, 0.025, 0.025] }] : [{ p: [[-0.024 * k, -2e-3], [0.024 * k, -2e-3], [0.044 * k, 0.026 * k], [0.03 * k, 0.034 * k], [-0.03 * k, 0.034 * k], [-0.044 * k, 0.026 * k]] }, { t: [0, -0.01, 0, 6e-3, 0.025, 0.025] }];
  return primTex(`foot2:${view}:${col}:${k}`, ps, col, LIMB_INK, [-0.08, -0.03, 0.11, 0.05]);
}
function bodyDims(L, view) {
  const wd = (L.wide ?? 1) * 0.84, dress = L.outfit === "dress";
  return view === "side" ? { wt: 0.27 * wd, wb: (dress ? 0.42 : 0.31) * wd } : { wt: 0.36 * wd, wb: (dress ? 0.52 : 0.41) * wd };
}
function sackFor(who, view) {
  const L = LOOKS[who], { wt, wb } = bodyDims(L, view), side = view === "side", ln = view === "front" ? SHAPES[who].lean : view === "back" ? -SHAPES[who].lean : 0.012;
  const fr = side ? 0.1 : 0, bk = side ? 0.07 : 0;
  switch (L.outfit) {
    case "suit":
      return { t: wt / 2, m: wb / 2 * 1.04, my: 0.6, b: wb / 2 * 0.95, us: 0.2, ub: 0.07, hem: 6e-3, lean: ln, fr, bk };
    case "dress":
      return { t: wt / 2 * 0.88, m: wb / 2 * 0.98, my: 0.97, b: wb / 2, us: 0.24, ub: 0.03, hem: 0.016, lean: ln, fr: side ? 0.06 : 0, bk: side ? 0.05 : 0 };
    case "overalls":
      return { t: wt / 2 * 1.04, m: wb / 2 * 1.05, my: 0.45, b: wb / 2 * 0.9, us: 0.17, ub: 0.14, hem: 4e-3, lean: ln, fr: side ? 0.12 : 0, bk };
    case "vest":
      return { t: wt / 2 * 0.98, m: wb / 2 * 1.02, my: 0.58, b: wb / 2 * 0.9, us: 0.26, ub: 0.16, hem: 4e-3, lean: ln, fr, bk };
    default:
      return { t: wt / 2, m: wb / 2 * 1.06, my: 0.55, b: wb / 2 * 0.88, us: 0.32, ub: 0.2, hem: 0, lean: ln, fr, bk };
  }
}
function shoulderFor(who, view) {
  // Per-look shoulder anchor: 15% below neck base (SK.TOP=0.56 -> y=0.476, inside 8–20% band)
  // and 88% of torso half-width at shoulder height (inside 80–95% band) for EVERY look!
  const sk = sackFor(who, view);
  const halfW = sk.t;
  const sy = SK.TOP * 0.85;
  if (view === "side") {
    return { xL: -halfW * 0.22, xR: halfW * 0.22, sy, halfW, dropPct: 15.0, widthPct: 88.0 };
  }
  const sx = halfW * 0.88;
  return { xL: -sx, xR: sx, sy, halfW, dropPct: 15.0, widthPct: 88.0 };
}
function debugSilhouetteTex(who, view) {
  const L = LOOKS[who], { wt, wb } = bodyDims(L, view), top = -SK.TOP, bot = SK.BOT, W = Math.max(wt, wb) * 1.3 + 0.1;
  const pts = sackPts(top, bot, sackFor(who, view));
  return mk(`dbgSil:${who}:${view}`, W, SK.TOP + SK.BOT + 0.1, W / 2, SK.TOP + 0.04, 900, (g) => {
    g.beginPath();
    poly(g, pts);
    g.lineWidth = 0.01;
    g.strokeStyle = "#ff22cc";
    g.stroke();
  });
}
function debugDotTex(col) {
  return mk(`dbgDot:${col}`, 0.06, 0.06, 0.03, 0.03, 900, (g) => {
    g.beginPath();
    g.arc(0, 0, 0.022, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
    g.lineWidth = 0.005;
    g.strokeStyle = "#000000";
    g.stroke();
  });
}
function bodyTex(who, view) {
  const L = LOOKS[who], { wt, wb } = bodyDims(L, view), top = -SK.TOP, bot = SK.BOT, W = Math.max(wt, wb) * 1.3 + 0.1;
  const pts = sackPts(top, bot, sackFor(who, view));
  return mk(`body:${who}:${view}`, W, SK.TOP + SK.BOT + 0.1, W / 2, SK.TOP + 0.04, 900, (g) => {
    const P = () => poly(g, pts);
    inkUnder(g, P);
    const side = view === "side", back = view === "back", fx = side ? 1 : 0;
    g.beginPath();
    P();
    g.fillStyle = L.main;
    g.fill();
    g.save();
    g.beginPath();
    P();
    g.clip();
    const thin = 75e-4;
    const lineP = (pts2, w = thin, col = INK) => {
      g.beginPath();
      g.moveTo(...pts2[0]);
      for (const p of pts2.slice(1)) g.lineTo(...p);
      g.lineWidth = w;
      g.strokeStyle = col;
      g.stroke();
    };
    const band = (y0, y1, col) => {
      g.fillStyle = col;
      g.fillRect(-0.5, y0, 1, y1 - y0);
      lineP([[-0.5, y0], [0.5, y0]]);
    };
    if (L.outfit === "suit") {
      band(bot - 0.085, bot + 0.1, L.pants);
      if (!side && !back) lineP([[0, bot - 0.08], [0, bot]], 5e-3, "rgba(36,23,38,.5)");
      if (L.apron) {
        if (back) {
          lineP([[-0.3, -0.2], [0.3, -0.2]], 0.02, "#efe4cc");
          lineP([[-0.04, -0.2], [-0.07, -0.12]], 0.014, "#efe4cc");
          lineP([[0.04, -0.2], [0.07, -0.12]], 0.014, "#efe4cc");
        } else {
          g.beginPath();
          if (side) {
            g.moveTo(-0.02, -0.22);
            g.lineTo(0.3, -0.22);
            g.lineTo(0.3, bot + 0.02);
            g.lineTo(0, bot + 0.02);
            g.closePath();
          } else {
            g.moveTo(-0.15, -0.22);
            g.lineTo(0.15, -0.22);
            g.lineTo(0.17, bot - 5e-3);
            g.quadraticCurveTo(0, bot + 0.01, -0.17, bot - 5e-3);
            g.closePath();
          }
          g.fillStyle = "#efe4cc";
          g.fill();
          g.lineWidth = thin;
          g.strokeStyle = INK;
          g.stroke();
          lineP([[-0.3, -0.225], [0.3, -0.225]], 0.014, "#efe4cc");
          lineP([[-0.3, -0.232], [0.3, -0.232]], 4e-3);
          lineP([[-0.3, -0.216], [0.3, -0.216]], 4e-3);
          if (!side) {
            g.beginPath();
            g.rect(-0.07, -0.15, 0.14, 0.07);
            g.lineWidth = 5e-3;
            g.strokeStyle = "rgba(36,23,38,.6)";
            g.stroke();
          }
        }
      }
      if (back) {
        lineP([[0, top + 0.06], [0, bot - 0.09]], 5e-3, "rgba(36,23,38,.45)");
        g.beginPath();
        g.ellipse(0, top + 0.01, 0.07, 0.035, 0, 0, Math.PI);
        g.fillStyle = L.second;
        g.fill();
      } else {
        const cx = fx * 0.085, vw = side ? 0.04 : 0.078;
        g.beginPath();
        g.moveTo(cx - vw, top + 0.015);
        g.lineTo(cx + (side ? 0.01 : 0), top + 0.2);
        g.lineTo(cx + vw + (side ? 0.06 : 0), top + 0.015);
        g.closePath();
        fillInk(g, L.second, thin);
        const tx = cx + (side ? 0.035 : 0);
        g.beginPath();
        g.moveTo(tx - 0.02, top + 0.035);
        g.lineTo(tx + 0.02, top + 0.035);
        g.lineTo(tx + 0.013, top + 0.062);
        g.lineTo(tx - 0.013, top + 0.062);
        g.closePath();
        fillInk(g, L.accent, 6e-3);
        g.beginPath();
        g.moveTo(tx - 0.013, top + 0.062);
        g.lineTo(tx - 0.027, top + 0.19);
        g.lineTo(tx, top + 0.225);
        g.lineTo(tx + 0.027, top + 0.19);
        g.lineTo(tx + 0.013, top + 0.062);
        g.closePath();
        fillInk(g, L.accent, 6e-3);
        lineP([[tx - 0.018, top + 0.12], [tx + 0.022, top + 0.1]], 6e-3, "rgba(255,255,255,.35)");
        lineP([[cx - vw, top + 0.015], [cx - 0.02, top + 0.22]], thin);
        if (!side) lineP([[cx + vw, top + 0.015], [cx + 0.02, top + 0.22]], thin);
        if (!side) {
          lineP([[0, top + 0.21], [0, L.apron ? -0.22 : bot - 0.085]], 5e-3, "rgba(36,23,38,.55)");
          for (const y of [top + 0.27, top + 0.36]) {
            g.beginPath();
            g.arc(0.012, y, 0.011, 0, 7);
            fillInk(g, "#d9c9a8", 4e-3);
          }
        } else for (const y of [top + 0.27, top + 0.36]) {
          g.beginPath();
          g.arc(0.115, y, 0.01, 0, 7);
          fillInk(g, "#d9c9a8", 4e-3);
        }
        if (!side) {
          g.beginPath();
          g.moveTo(-0.13, top + 0.16);
          g.lineTo(-0.095, top + 0.13);
          g.lineTo(-0.08, top + 0.16);
          g.closePath();
          fillInk(g, "#f4ead6", 4e-3);
          lineP([[-0.14, top + 0.163], [-0.07, top + 0.163]], 5e-3);
        }
      }
    } else if (L.outfit === "vest") {
      g.fillStyle = L.second;
      g.fillRect(-0.5, top - 0.1, 1, 0.8);
      band(-0.075, bot + 0.1, L.pants);
      g.beginPath();
      if (back) {
        g.rect(-0.5, top + 0.06, 1, -0.075 - top - 0.06);
      } else if (side) {
        g.moveTo(-0.5, top + 0.06);
        g.lineTo(0.06, top + 0.05);
        g.lineTo(0.13, top + 0.2);
        g.lineTo(0.5, top + 0.2);
        g.lineTo(0.5, -0.075);
        g.lineTo(-0.5, -0.075);
        g.closePath();
      } else {
        g.moveTo(-0.5, top + 0.06);
        g.lineTo(-0.07, top + 0.04);
        g.lineTo(0, top + 0.21);
        g.lineTo(0.07, top + 0.04);
        g.lineTo(0.5, top + 0.06);
        g.lineTo(0.5, -0.07);
        g.lineTo(0.05, -0.07);
        g.lineTo(0, -0.04);
        g.lineTo(-0.05, -0.07);
        g.lineTo(-0.5, -0.07);
        g.closePath();
      }
      g.fillStyle = L.main;
      g.fill();
      g.lineWidth = thin;
      g.strokeStyle = INK;
      g.stroke();
      g.save();
      g.clip();
      for (let x = -0.3; x < 0.3; x += 0.022) lineP([[x, top], [x, 0]], 3e-3, "rgba(36,23,38,.12)");
      g.restore();
      if (!back) {
        const bx = side ? 0.115 : 0;
        if (!side) for (const y of [top + 0.26, top + 0.33, top + 0.4]) {
          g.beginPath();
          g.arc(0, y, 9e-3, 0, 7);
          fillInk(g, "#f4ead6", 4e-3);
        }
        g.beginPath();
        g.moveTo(bx, top + 0.045);
        g.lineTo(bx - 0.05, top + 0.02);
        g.lineTo(bx - 0.05, top + 0.075);
        g.closePath();
        fillInk(g, L.accent, 6e-3);
        g.beginPath();
        g.moveTo(bx, top + 0.045);
        g.lineTo(bx + 0.05, top + 0.02);
        g.lineTo(bx + 0.05, top + 0.075);
        g.closePath();
        fillInk(g, L.accent, 6e-3);
        g.beginPath();
        g.arc(bx, top + 0.047, 0.013, 0, 7);
        fillInk(g, L.accent, 5e-3);
      }
      lineP([[-0.5, -0.06], [0.5, -0.06]], 0.016, "#5a3a24");
      g.fillStyle = "#e8c060";
      if (!back) g.fillRect((side ? 0.1 : 0) - 0.014, -0.069, 0.028, 0.018);
    } else if (L.outfit === "overalls") {
      if (!back) {
        g.beginPath();
        const cx = side ? 0.09 : 0;
        g.moveTo(cx - 0.08, top + 0.01);
        g.lineTo(cx - 0.01, top + 0.07);
        g.lineTo(cx - 0.05, top + 0.09);
        g.closePath();
        fillInk(g, "#f6eedc", 6e-3);
        g.beginPath();
        g.moveTo(cx + 0.08, top + 0.01);
        g.lineTo(cx + 0.01, top + 0.07);
        g.lineTo(cx + 0.05, top + 0.09);
        g.closePath();
        fillInk(g, "#f6eedc", 6e-3);
        for (const y of [top + 0.1, top + 0.15]) {
          g.beginPath();
          g.arc(cx, y, 8e-3, 0, 7);
          fillInk(g, "#fff", 4e-3);
        }
      }
      for (let x = -0.3; x < 0.3; x += 0.06) lineP([[x, top], [x, 0]], 6e-3, "rgba(208,83,47,.22)");
      for (let y = top; y < 0; y += 0.06) lineP([[-0.3, y], [0.3, y]], 6e-3, "rgba(208,83,47,.22)");
      band(-0.17, bot + 0.1, L.second);
      const strap = (x0, y0, x1, y1) => {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.lineWidth = 0.05;
        g.strokeStyle = INK;
        g.stroke();
        g.lineWidth = 0.035;
        g.strokeStyle = L.second;
        g.stroke();
      };
      if (back) {
        strap(-0.13, top + 0.02, 0.08, -0.17);
        strap(0.13, top + 0.02, -0.08, -0.17);
      } else {
        const bx = side ? 0.06 : 0, bw = side ? 0.1 : 0.12;
        strap(bx - bw + 0.02, top + 0.19, side ? -0.06 : -0.14, top + 0);
        if (!side) strap(bx + bw - 0.02, top + 0.19, 0.14, top + 0);
        g.beginPath();
        g.rect(bx - bw, top + 0.17, bw * 2 + (side ? 0.2 : 0), -0.16 - top - 0.17);
        fillInk(g, L.second, thin);
        g.beginPath();
        g.rect(bx - 0.055, top + 0.23, 0.11, 0.08);
        g.setLineDash([8e-3, 7e-3]);
        g.lineWidth = 4e-3;
        g.strokeStyle = "#e8c060";
        g.stroke();
        g.setLineDash([]);
        for (const x of side ? [bx - bw + 0.02] : [bx - bw + 0.02, bx + bw - 0.02]) {
          g.beginPath();
          g.arc(x, top + 0.19, 0.014, 0, 7);
          fillInk(g, L.accent, 5e-3);
        }
        if (!side) lineP([[0, -0.1], [0, bot]], 5e-3, "rgba(36,23,38,.45)");
      }
    } else if (L.outfit === "dress") {
      if (L.dots) {
        g.fillStyle = L.dots;
        let r = 0;
        for (let y = top + 0.03; y < bot; y += 0.055, r++) for (let x = -0.33 + r % 2 * 0.0325; x < 0.34; x += 0.065) {
          g.beginPath();
          g.arc(x, y, 85e-4, 0, 7);
          g.fill();
        }
      }
      g.fillStyle = L.accent;
      g.fillRect(-0.5, -0.215, 1, 0.032);
      lineP([[-0.5, -0.215], [0.5, -0.215]], 6e-3);
      lineP([[-0.5, -0.183], [0.5, -0.183]], 6e-3);
      if (!back) {
        g.beginPath();
        g.rect((side ? 0.1 : 0) - 0.022, -0.222, 0.044, 0.046);
        fillInk(g, "#f2e3c0", 5e-3);
      } else {
        g.beginPath();
        g.ellipse(-0.035, -0.2, 0.035, 0.02, 0.3, 0, 7);
        fillInk(g, L.accent, 5e-3);
        g.beginPath();
        g.ellipse(0.035, -0.2, 0.035, 0.02, -0.3, 0, 7);
        fillInk(g, L.accent, 5e-3);
      }
      for (const x of [-0.12, -0.04, 0.04, 0.12]) lineP([[x * 0.8, -0.16], [x * 1.25, bot - 0.02]], 4e-3, "rgba(36,23,38,.28)");
      g.beginPath();
      for (let x = -0.3; x <= 0.3; x += 0.03) g.lineTo(x, bot - 0.04 + Math.sin(x * 100) * 6e-3);
      g.lineWidth = 5e-3;
      g.strokeStyle = "rgba(36,23,38,.4)";
      g.stroke();
      if (!back) {
        const cx = side ? 0.08 : 0;
        const petal = (s) => {
          g.beginPath();
          g.moveTo(cx, top + 0.03);
          g.quadraticCurveTo(cx + s * 0.1, top + 0, cx + s * 0.11, top + 0.055);
          g.quadraticCurveTo(cx + s * 0.07, top + 0.11, cx, top + 0.06);
          g.closePath();
          fillInk(g, L.second, 65e-4);
          if (L.lace) {
            for (let k = 0; k < 4; k++) {
              g.beginPath();
              g.arc(cx + s * (0.02 + k * 0.026), top + 0.085 - k * 6e-3, 0.011, 0, Math.PI);
              g.lineWidth = 4e-3;
              g.strokeStyle = INK;
              g.stroke();
            }
          }
        };
        if (!side) petal(-1);
        petal(1);
        if (L.lace) {
          g.beginPath();
          g.ellipse(cx + (side ? 0.03 : 0), top + 0.11, 0.022, 0.028, 0, 0, 7);
          fillInk(g, L.accent, 5e-3);
          g.beginPath();
          g.ellipse(cx + (side ? 0.03 : 0), top + 0.11, 0.011, 0.015, 0, 0, 7);
          g.fillStyle = "#fff6e0";
          g.fill();
        } else for (const y of [top + 0.13, top + 0.19, top + 0.25]) {
          g.beginPath();
          g.arc(cx + (side ? 0.04 : 0), y, 9e-3, 0, 7);
          fillInk(g, L.second, 4e-3);
        }
      } else {
        g.beginPath();
        g.ellipse(0, top + 0.02, 0.09, 0.04, 0, 0, Math.PI);
        fillInk(g, L.second, 6e-3);
      }
    } else if (L.outfit === "kid") {
      for (let y = top + 0.04; y < -0.1; y += 0.07) {
        g.fillStyle = "rgba(255,255,255,.35)";
        g.fillRect(-0.5, y, 1, 0.025);
      }
      band(-0.12, bot + 0.1, L.second);
      const sus = (x0, x1) => {
        g.beginPath();
        g.moveTo(x0, top);
        g.lineTo(x1, -0.12);
        g.lineWidth = 0.032;
        g.strokeStyle = INK;
        g.stroke();
        g.lineWidth = 0.02;
        g.strokeStyle = L.accent;
        g.stroke();
      };
      if (back) {
        sus(-0.12, 0.08);
        sus(0.12, -0.08);
      } else if (side) sus(0, 0.07);
      else {
        sus(-0.1, -0.085);
        sus(0.1, 0.085);
        for (const x of [-0.085, 0.085]) {
          g.beginPath();
          g.arc(x, -0.12, 0.012, 0, 7);
          fillInk(g, "#f2e3c0", 4e-3);
        }
      }
    }
    g.restore();
    celBand(g, P, 0.035, -0.02);
    g.beginPath();
    P();
    inkS(g);
  });
}
function hairFront(g, L, rx, ry) {
  const st = L.hairStyle, col = L.hair;
  g.beginPath();
  hairFront2(g, L, rx, ry);
  g.fillStyle = col;
  g.fill();
  const P = () => hairFront2(g, L, rx, ry);
  dynBand(g, P, 0.03, 0.02, "#c9bccc");
  g.beginPath();
  P();
  inkS(g);
  g.lineWidth = 55e-4;
  g.strokeStyle = "rgba(36,23,38,.55)";
  const SC = "rgba(36,23,38,.55)";
  if (st === "part" || st === "slick" || st === "kid") {
    brush(g, [-rx * 0.26, -ry * 0.86], [rx * 0.25, -ry * 0.82], [rx * 0.62, -ry * 0.48], 2e-3, 9e-3, 1e-3, SC);
    brush(g, [-rx * 0.05, -ry * 1], [rx * 0.5, -ry * 0.92], [rx * 0.86, -ry * 0.55], 2e-3, 7e-3, 1e-3, SC);
  }
  if (st === "slick") {
    g.beginPath();
    g.moveTo(-rx * 0.5, -ry * 0.85);
    g.quadraticCurveTo(0, -ry * 1.05, rx * 0.5, -ry * 0.88);
    g.lineWidth = 0.012;
    g.strokeStyle = "rgba(255,255,255,.35)";
    g.stroke();
  }
  if (st === "bob" || st === "wave" || st === "bun") {
    brush(g, [rx * 0.22, -ry * 0.82], [-rx * 0.35, -ry * 0.75], [-rx * 0.85, -ry * 0.2], 2e-3, 8e-3, 1e-3, SC);
    brush(g, [rx * 0.32, -ry * 0.8], [rx * 0.8, -ry * 0.7], [rx * 0.98, -ry * 0.15], 2e-3, 7e-3, 1e-3, SC);
  }
  if (st === "wave") {
    g.lineWidth = 7e-3;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * rx * 1.05, -ry * 0.1);
      g.quadraticCurveTo(s * rx * 0.92, ry * 0.05, s * rx * 1.08, ry * 0.2);
      g.quadraticCurveTo(s * rx * 1.2, ry * 0.32, s * rx * 1, ry * 0.45);
      g.stroke();
    }
  }
  if (st === "kid") {
    for (const [x, a] of [[-0.3, -0.5], [0, 0], [0.32, 0.5]]) {
      g.save();
      g.translate(rx * x, -ry * 1.04);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-0.025, 0.02);
      g.lineTo(0, -0.05);
      g.lineTo(0.025, 0.02);
      g.closePath();
      fillInk(g, col, 9e-3);
      g.restore();
    }
  }
}
function hairFront2(g, L, rx, ry) {
  const st = L.hairStyle;
  if (st === "bob" || st === "wave") {
    g.moveTo(-rx * 1.14, ry * 0.5);
    g.quadraticCurveTo(-rx * 1.24, -ry * 0.2, -rx * 1.06, -ry * 0.25);
    g.ellipse(0, -ry * 0.1, rx * 1.08, ry * 1.02, 0, Math.PI * 1.03, Math.PI * 1.97);
    g.quadraticCurveTo(rx * 1.24, -ry * 0.2, rx * 1.14, ry * 0.5);
    g.lineTo(rx * 1.24, ry * 0.66);
    g.quadraticCurveTo(rx * 0.98, ry * 0.6, rx * 0.8, ry * 0.46);
    g.quadraticCurveTo(rx * 0.84, -ry * 0.05, rx * 0.6, -ry * 0.48);
    g.lineTo(rx * 0.28, -ry * 0.74);
    g.quadraticCurveTo(-rx * 0.1, -ry * 0.36, -rx * 0.68, -ry * 0.28);
    g.quadraticCurveTo(-rx * 0.86, -ry * 0.05, -rx * 0.8, ry * 0.46);
    g.quadraticCurveTo(-rx * 0.98, ry * 0.6, -rx * 1.24, ry * 0.66);
    g.lineTo(-rx * 1.14, ry * 0.5);
  } else if (st === "bun") {
    g.moveTo(-rx * 1, -ry * 0.02);
    g.ellipse(0, -ry * 0.06, rx * 1.04, ry * 1, 0, Math.PI * 1, Math.PI * 2);
    g.quadraticCurveTo(rx * 0.95, -ry * 0.5, rx * 0.45, -ry * 0.55);
    g.quadraticCurveTo(rx * 0.12, -ry * 0.6, 0, -ry * 0.78);
    g.quadraticCurveTo(-rx * 0.12, -ry * 0.6, -rx * 0.45, -ry * 0.55);
    g.quadraticCurveTo(-rx * 0.95, -ry * 0.5, -rx * 1, -ry * 0.02);
  } else {
    const hi = st === "slick" ? 0.08 : L.hat ? 0.24 : 0, k = st === "kid" ? 1.06 : 1.03;
    g.moveTo(-rx * 1, ry * (0.06 - hi));
    g.lineTo(-rx * k, -ry * 0.08);
    g.ellipse(0, -ry * 0.08, rx * k, ry * k, 0, Math.PI * 1, Math.PI * 2);
    g.lineTo(rx * 0.99, ry * (0.04 - hi));
    g.quadraticCurveTo(rx * 0.9, -ry * (0.2 + hi), rx * 0.8, -ry * (0.36 + hi));
    g.quadraticCurveTo(rx * 0.35, -ry * (0.34 + hi), -rx * 0.14, -ry * (0.6 + hi));
    g.lineTo(-rx * 0.3, -ry * (0.76 + hi));
    g.quadraticCurveTo(-rx * 0.4, -ry * (0.6 + hi), -rx * 0.52, -ry * (0.47 + hi));
    g.quadraticCurveTo(-rx * 0.66, -ry * (0.62 + hi), -rx * 0.84, -ry * (0.5 + hi));
    g.quadraticCurveTo(-rx * 0.92, -ry * (0.25 + hi), -rx * 1, ry * (0.06 - hi));
  }
  g.closePath();
}
function hairSideBack(g, L, rx, ry, view) {
  const P = () => {
    if (view === "back") {
      if (L.hairStyle === "bob" || L.hairStyle === "wave") {
        g.moveTo(-rx * 1.14, ry * 0.5);
        g.ellipse(0, -ry * 0.08, rx * 1.12, ry * 1.04, 0, Math.PI * 0.85, Math.PI * 2.15);
        g.lineTo(rx * 0.5, ry * 0.42);
        g.lineTo(0, ry * 0.56);
        g.lineTo(-rx * 0.5, ry * 0.42);
        g.closePath();
      } else {
        const lo = L.hat ? 0.36 : 0.4;
        g.moveTo(-rx * 1, ry * lo);
        g.ellipse(0, -ry * 0.04, rx * 1.04, ry * 1, 0, Math.PI * 0.97, Math.PI * 2.03);
        g.quadraticCurveTo(rx * 0.6, ry * (lo + 0.24), rx * 0.12, ry * (lo + 0.3));
        g.lineTo(0, ry * (lo + 0.38));
        g.lineTo(-rx * 0.12, ry * (lo + 0.3));
        g.quadraticCurveTo(-rx * 0.6, ry * (lo + 0.24), -rx * 1, ry * lo);
      }
    } else {
      const long = L.hairStyle === "bob" || L.hairStyle === "wave";
      g.moveTo(rx * 0.55, -ry * 0.82);
      g.quadraticCurveTo(rx * 0.1, -ry * 0.45, -rx * 0.12, -ry * 0.2);
      g.quadraticCurveTo(-rx * 0.3, long ? ry * 0.3 : ry * 0.05, long ? -rx * 0.3 : -rx * 0.45, long ? ry * 0.7 : ry * 0.6);
      if (long) g.quadraticCurveTo(-rx * 1.1, ry * 0.75, -rx * 1.07, 0);
      else {
        g.lineTo(-rx * 0.86, ry * 0.56);
        g.quadraticCurveTo(-rx * 1.02, ry * 0.3, -rx * 1.07, 0);
      }
      g.ellipse(0, -ry * 0.04, rx * 1.07, ry * 1.04, 0, Math.PI, Math.PI * 1.72);
      g.lineTo(rx * 0.9, -ry * 0.6);
      g.quadraticCurveTo(rx * 0.7, -ry * 0.72, rx * 0.55, -ry * 0.82);
    }
    g.closePath();
  };
  g.beginPath();
  P();
  g.fillStyle = L.hair;
  g.fill();
  dynBand(g, P, 0.03, 0.02, "#c9bccc");
  g.beginPath();
  P();
  inkS(g);
  g.lineWidth = 55e-4;
  g.strokeStyle = "rgba(36,23,38,.5)";
  if (view === "back") {
    brush(g, [rx * 0.05, -ry * 0.75], [-rx * 0.2, -ry * 0.55], [-rx * 0.1, -ry * 0.3], 2e-3, 8e-3, 1e-3, "rgba(255,255,255,.22)");
    return;
  }
  g.beginPath();
  g.moveTo(-rx * 0.2, -ry * 0.8);
  g.quadraticCurveTo(-rx * 0.7, -ry * 0.6, -rx * 0.8, -ry * 0.1);
  g.stroke();
}
function headTex(who, view) {
  const L = LOOKS[who], k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k;
  return mk(`head:${who}:${view}`, rx * 2.8, ry * 3, rx * 1.4, ry * 1.6, 1150, (g) => {
    if (L.hairStyle === "bun") {
      const bx = view === "side" ? -rx * 0.75 : 0, by = view === "side" ? -ry * 0.75 : -ry * 1.02;
      g.beginPath();
      g.arc(bx, by, 0.075 * k, 0, 7);
      fillInk(g, L.hair);
      g.beginPath();
      g.arc(bx, by, 0.045 * k, 0.5, 2.6);
      g.lineWidth = 5e-3;
      g.strokeStyle = "rgba(36,23,38,.5)";
      g.stroke();
    }
    const hp = headPts(who, view, rx, ry), P = () => poly(g, hp);
    inkUnder(g, P);
    g.beginPath();
    P();
    g.fillStyle = FACE;
    g.fill();
    dynBand(g, P, FACE_SH.dx * k, FACE_SH.dy * k, FACE_SH.col);
    if (!FACE_DYN && L.hat && view !== "back" && FACE_SH.brim > 0) {
      g.save();
      g.beginPath();
      P();
      g.clip();
      g.globalCompositeOperation = "multiply";
      g.beginPath();
      g.moveTo(-rx * 1.2, -ry * 1.2);
      g.lineTo(rx * 1.2, -ry * 1.2);
      g.lineTo(rx * 1.2, -ry * FACE_SH.brim + ry * 0.06);
      g.quadraticCurveTo(0, -ry * FACE_SH.brim - ry * 0.05, -rx * 1.2, -ry * FACE_SH.brim + ry * 0.1);
      g.closePath();
      g.fillStyle = FACE_SH.col;
      g.fill();
      g.restore();
    }
    g.beginPath();
    P();
    inkS(g);
    {
      const sw = SHAPES[who].w, sh2 = SHAPES[who].h;
      inkSil = (x, y) => {
        const r = Math.hypot(x / (rx * sw), y / (ry * sh2));
        return Math.min(L.hat ? 0.3 : 1, Math.max(0, (r - 0.9) / 0.1));
      };
      try {
        if (view === "front") hairFront(g, L, rx, ry);
        else hairSideBack(g, L, rx, ry, view);
      } finally {
        inkSil = null;
      }
    }
    if (view === "side") {
      g.beginPath();
      ell(g, -rx * 0.18, ry * 0.12, 0.03 * k, 0.042 * k);
      fillInk(g, L.skin, 9e-3);
      g.beginPath();
      g.arc(-rx * 0.18, ry * 0.12, 0.016 * k, -1.2, 1.2);
      g.lineWidth = 5e-3;
      g.stroke();
    }
    if (view === "back" && L.hairStyle !== "bob" && L.hairStyle !== "wave") for (const sx of [-1, 1]) {
      g.beginPath();
      ell(g, sx * rx * 1, ry * 0.12, 0.028 * k, 0.04 * k);
      fillInk(g, FACE, 9e-3);
    }
    if (view === "back") {
      g.beginPath();
      g.moveTo(-0.05, ry * 0.86);
      g.quadraticCurveTo(0, ry * 0.68, 0.05, ry * 0.75);
      g.lineWidth = 5e-3;
      g.strokeStyle = "rgba(36,23,38,.4)";
      g.stroke();
    }
  });
}
function hatTex(who, view) {
  const L = LOOKS[who];
  if (!L.hat) return null;
  const k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k, col = L.hatCol, band = L.hatBand ?? INK, by0 = -ry * 0.58;
  const sd = view === "side" ? 1 : 0;
  const tilt = view === "side" ? L.hat === "cloche" ? 0.04 : 0.07 : view === "back" ? -SHAPES[who].tilt : SHAPES[who].tilt;
  return mk(`hat:${who}:${view}`, rx * 3.2, ry * 2.6, rx * 1.6, ry * 1.85, 1100, (g) => {
    const by = L.hat === "cloche" ? by0 - 0.025 : L.hat === "cap" ? by0 + 0.01 : by0;
    g.translate(0, by);
    g.rotate(tilt);
    g.translate(0, -by);
    const lens = (cx, hw, th, up, half) => {
      g.beginPath();
      g.moveTo(cx - hw, by - up);
      if (!half) g.quadraticCurveTo(cx, by - th * 1.9, cx + hw, by - up);
      else g.quadraticCurveTo(cx, by + th * 0.1, cx + hw, by - up);
      g.quadraticCurveTo(cx, by + th * 2.1, cx - hw, by - up);
      g.closePath();
      fillInk(g, col);
    };
    if (L.hat === "fedora") {
      lens(sd * 0.03, rx * 1.42, 0.036, 0.03, false);
      const C = () => {
        g.moveTo(-rx * 0.78, by);
        g.lineTo(-rx * 0.68, by - 0.15);
        g.quadraticCurveTo(-rx * 0.56, by - 0.205, -rx * 0.22, by - 0.19);
        g.lineTo(-rx * 0.02, by - 0.155);
        g.lineTo(rx * 0.2, by - 0.195);
        g.quadraticCurveTo(rx * 0.58, by - 0.205, rx * 0.7, by - 0.15);
        g.lineTo(rx * 0.8, by);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      g.fillStyle = col;
      g.fill();
      dynBand(g, C, 0.04, 0, "#c8bccf");
      g.save();
      g.beginPath();
      C();
      g.clip();
      g.fillStyle = band;
      g.beginPath();
      g.moveTo(-rx, by - 0.05);
      g.lineTo(rx, by - 0.058);
      g.lineTo(rx, by - 8e-3);
      g.lineTo(-rx, by - 8e-3);
      g.closePath();
      g.fill();
      g.restore();
      g.beginPath();
      C();
      inkS(g);
      brush(g, [-rx * 0.12, by - 0.17], [-rx * 0.06, by - 0.13], [-rx * 0.02, by - 0.11], 2e-3, 7e-3, 1e-3);
      lens(sd * 0.03, rx * 1.42, 0.036, 0.03, true);
    } else if (L.hat === "boater") {
      lens(sd * 0.02, rx * 1.34, 0.032, 0.012, false);
      const C = () => {
        g.moveTo(-rx * 0.74, by);
        g.lineTo(-rx * 0.66, by - 0.125);
        g.lineTo(rx * 0.66, by - 0.125);
        g.lineTo(rx * 0.74, by);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      g.fillStyle = col;
      g.fill();
      g.save();
      g.beginPath();
      C();
      g.clip();
      g.fillStyle = band;
      g.fillRect(-rx, by - 0.062, rx * 2, 0.042);
      g.lineWidth = 4e-3;
      g.strokeStyle = "rgba(122,59,34,.45)";
      for (let x = -rx * 0.7; x < rx * 0.7; x += 0.02) {
        g.beginPath();
        g.moveTo(x, by - 0.125);
        g.lineTo(x + 0.01, by - 0.062);
        g.stroke();
      }
      g.restore();
      g.beginPath();
      C();
      inkS(g);
      g.beginPath();
      ell(g, 0, by - 0.125, rx * 0.66, 0.026);
      fillInk(g, col);
      lens(sd * 0.02, rx * 1.34, 0.032, 0.012, true);
    } else if (L.hat === "cloche") {
      const C = () => {
        g.moveTo(-rx * 1.12, by + 0.05);
        g.bezierCurveTo(-rx * 1.2, by - 0.24, rx * 1.14, by - 0.22, rx * 1.14, by + 0.09);
        g.lineTo(rx * 1.22, by + 0.13);
        g.quadraticCurveTo(rx * 0.3, by + 0.02, -rx * 1, by + 0.09);
        g.lineTo(-rx * 1.12, by + 0.05);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      g.fillStyle = col;
      g.fill();
      dynBand(g, C, 0.04, 0.02, "#c8bccf");
      g.save();
      g.beginPath();
      C();
      g.clip();
      g.beginPath();
      g.moveTo(-rx * 1.2, by + 0.01);
      g.quadraticCurveTo(0, by - 0.06, rx * 1.2, by + 0.05);
      g.lineWidth = 0.035;
      g.strokeStyle = band;
      g.stroke();
      g.restore();
      g.beginPath();
      C();
      inkS(g);
      const fx = sd ? -rx * 0.45 : rx * 0.62;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        g.beginPath();
        g.arc(fx + Math.cos(a) * 0.022, by - 0.04 + Math.sin(a) * 0.022, 0.019, 0, 7);
        fillInk(g, "#f2e3c0", 5e-3);
      }
      g.beginPath();
      g.arc(fx, by - 0.04, 0.014, 0, 7);
      fillInk(g, "#f2b234", 5e-3);
    } else if (L.hat === "cap") {
      const C = sd ? () => {
        g.moveTo(-rx * 1.06, by + 0.02);
        g.bezierCurveTo(-rx * 1.2, by - 0.2, rx * 1, by - 0.23, rx * 1.22, by - 0.01);
        g.quadraticCurveTo(0, by + 0.05, -rx * 1.06, by + 0.02);
        g.closePath();
      } : () => {
        g.moveTo(-rx * 1.08, by + 0.02);
        g.bezierCurveTo(-rx * 1.24, by - 0.17, rx * 1.1, by - 0.21, rx * 1.14, by - 0);
        g.quadraticCurveTo(0, by + 0.05, -rx * 1.08, by + 0.02);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      g.fillStyle = col;
      g.fill();
      dynBand(g, C, 0.04, 0.02, "#c8bccf");
      g.save();
      g.beginPath();
      C();
      g.clip();
      g.lineWidth = 4e-3;
      g.strokeStyle = "rgba(36,23,38,.35)";
      for (const a of [-0.6, -0.2, 0.2, 0.6]) {
        g.beginPath();
        g.moveTo(sd * rx * 0.1, by - 0.13);
        g.lineTo(a * rx * 1.4, by + 0.03);
        g.stroke();
      }
      g.restore();
      g.beginPath();
      C();
      inkS(g);
      g.beginPath();
      g.arc(sd * rx * 0.1, by - 0.13, 0.016, 0, 7);
      fillInk(g, col, 6e-3);
      g.beginPath();
      if (sd) {
        g.moveTo(rx * 0.2, by + 0.015);
        g.lineTo(rx * 1.5, by + 0.07);
        g.quadraticCurveTo(rx * 1, by + 0.075, rx * 0.25, by + 0.05);
        g.closePath();
      } else {
        g.moveTo(-rx * 0.8, by + 0.02);
        g.quadraticCurveTo(0, by - 5e-3, rx * 0.8, by + 0.02);
        g.lineTo(rx * 0.66, by + 0.06);
        g.quadraticCurveTo(0, by + 0.09, -rx * 0.66, by + 0.06);
        g.closePath();
      }
      fillInk(g, col);
    }
  });
}
var EXPR = {
  neutral: { e: "lid", b: "flat", m: "line" },
  happy: { e: "happy", b: "up", m: "smile" },
  fake: { e: "wide", b: "high", m: "teeth" },
  sad: { e: "dot", b: "worried", m: "frown" },
  smirk: { e: "half", b: "smirk", m: "smirk" },
  worried: { e: "wide", b: "worried", m: "wavy" },
  surprised: { e: "wide", b: "high", m: "o" },
  closed: { e: "closed", b: "flat", m: "smile" },
  wink: { e: "wink", b: "smirk", m: "smirk" },
  angry: { e: "lid", b: "angry", m: "frown" },
  smug: { e: "half", b: "smirk", m: "smile" },
  tired: { e: "tired", b: "worried", m: "pant" },
  proud: { e: "lid", b: "up", m: "smirk" },
  rage: { e: "dot", b: "angry", m: "grit" },
  grin: { e: "wide", b: "up", m: "grin" },
  shock: { e: "wide", b: "high", m: "teeth" }
};
var EX = 0.075;
function eyesTex(k, q = 0) {
  q = Math.max(-2, Math.min(2, Math.round(q)));
  const px = q * 85e-4;
  return mk(`eyes:${k}:${q}`, 0.32, 0.16, 0.16, 0.08, 1300, (g) => {
    for (const s of [-1, 1]) {
      const x = s * EX;
      let kk = k;
      if (k === "wink") kk = s > 0 ? "happy" : "dot";
      g.beginPath();
      if (kk === "dot") {
        ell(g, x, 0, 0.019, 0.027);
        g.fillStyle = INK;
        g.fill();
        g.beginPath();
        g.arc(x - 6e-3, -0.01, 55e-4, 0, 7);
        g.fillStyle = "#fff";
        g.fill();
      } else if (kk === "wide") {
        ell(g, x, 0, 0.034, 0.038);
        fillInk(g, "#fff", 8e-3);
        g.beginPath();
        g.arc(x + px, 4e-3, 0.014, 0, 7);
        g.fillStyle = INK;
        g.fill();
        g.beginPath();
        g.arc(x + px - 4e-3, -1e-3, 4e-3, 0, 7);
        g.fillStyle = "#fff";
        g.fill();
      } else if (kk === "lid") {
        g.save();
        g.beginPath();
        g.moveTo(x - 0.05, -6e-3 + s * 2e-3);
        g.lineTo(x + 0.05, -6e-3 - s * 2e-3);
        g.lineTo(x + 0.05, 0.06);
        g.lineTo(x - 0.05, 0.06);
        g.closePath();
        g.clip();
        g.beginPath();
        ell(g, x, 4e-3, 0.0205, 0.03);
        g.fillStyle = INK;
        g.fill();
        g.restore();
        brush(g, [x - s * 0.031, -75e-4 - 5e-4], [x, -75e-4], [x + s * 0.031, -55e-4], 9e-3, 95e-4, 4e-3);
      } else if (kk === "happy") brush(g, [x - 0.026, 75e-4], [x, -0.0315], [x + 0.026, 75e-4], 4e-3, 0.013, 4e-3);
      else if (kk === "closed") brush(g, [x - 0.0224, -3e-3], [x, 0.027], [x + 0.0224, -3e-3], 4e-3, 0.012, 4e-3);
      else if (kk === "blink") {
        g.moveTo(x - 0.022, 4e-3);
        g.quadraticCurveTo(x, 0.01, x + 0.022, 4e-3);
        g.lineWidth = 0.01;
        g.strokeStyle = INK;
        g.stroke();
      } else if (kk === "half" || kk === "tired") {
        g.ellipse(x, 0, 0.02, 0.026, 0, 0, Math.PI);
        g.closePath();
        g.fillStyle = INK;
        g.fill();
        g.beginPath();
        g.moveTo(x - 0.03, -1e-3);
        g.lineTo(x + 0.03, -1e-3);
        g.lineWidth = 9e-3;
        g.strokeStyle = INK;
        g.stroke();
        if (kk === "tired") {
          g.beginPath();
          g.arc(x, 0.012, 0.026, Math.PI * 0.2, Math.PI * 0.8);
          g.lineWidth = 4e-3;
          g.strokeStyle = "rgba(36,23,38,.6)";
          g.stroke();
        }
      }
    }
  });
}
function browsTex(k) {
  return mk(`brows3:${k}`, 0.36, 0.15, 0.18, 0.075, 1300, (g) => {
    for (const s of [-1, 1]) {
      const i = s * 0.022, o = s * 0.134, W0 = 0.021, WM = 0.0195, W1 = 8e-3;
      const b = (y0, cy, y1, w0 = W0) => brush(g, [i, y0], [(i + o) / 2, cy], [o, y1], w0, WM, W1);
      if (k === "flat") b(0.01, -4e-3, -4e-3);
      else if (k === "up") b(2e-3, -0.026, -2e-3);
      else if (k === "high") b(-0.016, -0.044, -0.018);
      else if (k === "worried") b(-0.024, -8e-3, 0.012);
      else if (k === "angry") b(0.022, 2e-3, -0.014, 0.028);
      else if (k === "smirk") {
        if (s > 0) b(-0.012, -0.042, -0.014);
        else b(0.012, 8e-3, 4e-3);
      }
    }
  });
}
function mouthTex(m, v) {
  return mk(`mouth2:${m}:${v}`, 0.28, 0.2, 0.14, 0.08, 1300, (g) => {
    const L = 95e-4;
    g.strokeStyle = INK;
    g.lineWidth = L;
    const openD = (w, h, teeth = true) => {
      const P = () => {
        g.moveTo(-w, -0.012);
        g.quadraticCurveTo(0, -0.022, w, -0.012);
        g.quadraticCurveTo(w * 0.95, h, 0, h);
        g.quadraticCurveTo(-w * 0.95, h, -w, -0.012);
        g.closePath();
      };
      g.beginPath();
      P();
      g.fillStyle = "#6a1e2a";
      g.fill();
      g.save();
      g.beginPath();
      P();
      g.clip();
      g.beginPath();
      ell(g, 0, h, w * 0.65, h * 0.5);
      g.fillStyle = "#e8737a";
      g.fill();
      if (teeth) {
        g.fillStyle = "#fff";
        g.fillRect(-w, -0.03, w * 2, 0.026);
      }
      g.restore();
      g.beginPath();
      P();
      inkS(g, L);
    };
    const teethBox = (w, h, gap) => {
      const P = () => {
        const r = Math.min(h / 2, 0.02);
        g.moveTo(-w + r, -h / 2);
        g.lineTo(w - r, -h / 2);
        g.quadraticCurveTo(w, -h / 2, w, -h / 2 + r);
        g.lineTo(w, h / 2 - r);
        g.quadraticCurveTo(w, h / 2, w - r, h / 2);
        g.lineTo(-w + r, h / 2);
        g.quadraticCurveTo(-w, h / 2, -w, h / 2 - r);
        g.lineTo(-w, -h / 2 + r);
        g.quadraticCurveTo(-w, -h / 2, -w + r, -h / 2);
        g.closePath();
      };
      g.beginPath();
      P();
      g.fillStyle = gap > 0 ? "#6a1e2a" : "#fff";
      g.fill();
      g.save();
      g.beginPath();
      P();
      g.clip();
      g.fillStyle = "#fff";
      if (gap > 0) {
        g.fillRect(-w, -h / 2, w * 2, (h - gap) / 2);
        g.fillRect(-w, gap / 2, w * 2, (h - gap) / 2);
      }
      g.lineWidth = 5e-3;
      g.strokeStyle = INK;
      const n = Math.round(w / 0.019);
      for (let i = -n + 1; i < n; i++) {
        g.beginPath();
        g.moveTo(i * (w / n), -h / 2);
        g.lineTo(i * (w / n), h / 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-w, gap > 0 ? -gap / 2 : 0);
      g.lineTo(w, gap > 0 ? -gap / 2 : 0);
      if (gap > 0) {
        g.moveTo(-w, gap / 2);
        g.lineTo(w, gap / 2);
      }
      g.stroke();
      g.restore();
      g.beginPath();
      P();
      inkS(g, L);
    };
    const talkOpen = v !== "M";
    if (m === "teeth" || m === "grit") {
      const w = m === "teeth" ? 0.06 : 0.048;
      teethBox(w, v === "A" ? 0.06 : v === "O" ? 0.055 : 0.042, v === "A" ? 0.022 : v === "O" ? 0.016 : v === "E" ? 8e-3 : 0);
      if (m === "teeth") {
        g.beginPath();
        g.moveTo(-w - 0.012, -0.016);
        g.quadraticCurveTo(-w - 4e-3, -4e-3, -w, 0);
        g.moveTo(w + 0.012, -0.016);
        g.quadraticCurveTo(w + 4e-3, -4e-3, w, 0);
        g.lineWidth = 7e-3;
        g.stroke();
      }
      return;
    }
    if (talkOpen) {
      if (v === "A") openD(m === "grin" ? 0.058 : 0.036, m === "grin" ? 0.065 : 0.045, m === "grin");
      else if (v === "E") openD(m === "grin" ? 0.06 : 0.038, 0.026, m === "grin");
      else {
        g.beginPath();
        ell(g, 3e-3, 0.01, 0.019, 0.025);
        g.fillStyle = "#6a1e2a";
        g.fill();
        inkS(g, L);
      }
      return;
    }
    g.beginPath();
    if (m === "line") brush(g, [-0.024, 5e-3], [4e-3, 8e-3], [0.03, -5e-3], 4e-3, 0.0105, 5e-3);
    else if (m === "smile") brush(g, [-0.03, -2e-3], [0, 0.024], [0.036, -0.016], 4e-3, 0.0115, 5e-3);
    else if (m === "grin") openD(0.058, 0.065);
    else if (m === "frown") brush(g, [-0.03, 0.01], [-4e-3, -0.012], [0.028, 0.018], 5e-3, 0.011, 4e-3);
    else if (m === "smirk") {
      brush(g, [-0.026, 8e-3], [8e-3, 0.014], [0.036, -0.012], 4e-3, 0.0105, 6e-3);
      g.beginPath();
      g.moveTo(0.032, -0.02);
      g.quadraticCurveTo(0.043, -0.011, 0.038, -3e-3);
      g.lineWidth = 55e-4;
      g.stroke();
    } else if (m === "o") {
      ell(g, 4e-3, 8e-3, 0.016, 0.021);
      g.fillStyle = "#6a1e2a";
      g.fill();
      inkS(g, L);
    } else if (m === "wavy") {
      g.moveTo(-0.03, 6e-3);
      for (let i = 1; i <= 5; i++) g.lineTo(-0.03 + i * 0.0125, (i % 2 ? -5e-3 : 5e-3) - i * 15e-4);
      g.lineWidth = 94e-4;
      g.stroke();
    } else if (m === "pant") {
      ell(g, 0, 0.012, 0.03, 0.026);
      g.fillStyle = "#6a1e2a";
      g.fill();
      g.save();
      g.clip();
      g.beginPath();
      ell(g, 0, 0.034, 0.02, 0.014);
      g.fillStyle = "#e8737a";
      g.fill();
      g.restore();
      g.beginPath();
      ell(g, 0, 0.012, 0.03, 0.026);
      inkS(g, L);
    }
  });
}
function accTex(who) {
  const L = LOOKS[who];
  return mk(`acc2:${who}`, 0.44, 0.32, 0.22, 0.16, 1200, (g) => {
    g.fillStyle = "rgba(232,110,100,.14)";
    for (const s of [-1, 1]) {
      g.beginPath();
      ell(g, s * 0.128, 0.058, 0.03, 0.018);
      g.fill();
    }
    if (L.mustache) {
      const P = () => {
        g.moveTo(0, 0.045);
        g.bezierCurveTo(-0.02, 0.03, -0.065, 0.03, -0.07, 0.065);
        g.quadraticCurveTo(-0.035, 0.062, 0, 0.07);
        g.quadraticCurveTo(0.035, 0.062, 0.07, 0.065);
        g.bezierCurveTo(0.065, 0.03, 0.02, 0.03, 0, 0.045);
        g.closePath();
      };
      g.beginPath();
      P();
      fillInk(g, L.hair === "#dedbe4" ? "#bfbac6" : L.hair, 7e-3);
    }
    if (L.glasses) {
      rawInk++;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * EX, 6e-3, 0.043, 0, 7);
        g.lineWidth = 0.0105;
        g.strokeStyle = INK;
        g.stroke();
        g.fillStyle = "rgba(255,255,255,.12)";
        g.fill();
      }
      g.beginPath();
      g.moveTo(-EX + 0.043, 1e-3);
      g.quadraticCurveTo(0, -0.011, EX - 0.043, 1e-3);
      g.lineWidth = 9e-3;
      g.stroke();
      rawInk--;
    }
  });
}
function basketTex() {
  return mk("basket", 0.4, 0.36, 0.2, 0.03, 900, (g) => {
    g.beginPath();
    g.arc(0, 0.13, 0.12, Math.PI * 1.05, Math.PI * 1.95);
    g.lineWidth = 0.026;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 0.012;
    g.strokeStyle = "#a8703a";
    g.stroke();
    for (const [x, y, r, c] of [[-0.07, 0.115, 0.045, "#e8483a"], [0.05, 0.1, 0.05, "#f2b234"], [-0.01, 0.1, 0.04, "#7aa04a"], [0.1, 0.12, 0.035, "#d0532f"]]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      fillInk(g, c, 8e-3);
    }
    g.beginPath();
    g.moveTo(-0.07, 0.07);
    g.lineTo(-0.06, 0.045);
    g.lineWidth = 8e-3;
    g.strokeStyle = INK;
    g.stroke();
    const P = () => {
      g.moveTo(-0.16, 0.13);
      g.lineTo(0.16, 0.13);
      g.lineTo(0.13, 0.3);
      g.quadraticCurveTo(0, 0.315, -0.13, 0.3);
      g.closePath();
    };
    g.beginPath();
    P();
    g.fillStyle = "#c8914a";
    g.fill();
    g.save();
    g.beginPath();
    P();
    g.clip();
    g.lineWidth = 6e-3;
    g.strokeStyle = "rgba(36,23,38,.45)";
    for (let y = 0.15; y < 0.31; y += 0.03) {
      g.beginPath();
      for (let x = -0.16; x <= 0.16; x += 0.02) g.lineTo(x, y + Math.sin(x * 160) * 6e-3);
      g.stroke();
    }
    for (let x = -0.15; x < 0.16; x += 0.04) {
      g.beginPath();
      g.moveTo(x, 0.13);
      g.lineTo(x * 0.85, 0.31);
      g.stroke();
    }
    g.restore();
    celBand(g, P, 0.03, -0.01);
    g.beginPath();
    P();
    inkS(g, 0.01);
    g.beginPath();
    g.rect(-0.17, 0.12, 0.34, 0.03);
    fillInk(g, "#a8703a", 8e-3);
  });
}
function sweatTex() {
  return mk("sweat", 0.07, 0.1, 0.035, 0.02, 900, (g) => {
    g.beginPath();
    g.moveTo(0, -8e-3);
    g.quadraticCurveTo(0.03, 0.035, 0.018, 0.055);
    g.quadraticCurveTo(0, 0.07, -0.018, 0.055);
    g.quadraticCurveTo(-0.03, 0.035, 0, -8e-3);
    g.closePath();
    fillInk(g, "#9fd8f0", 7e-3);
    g.beginPath();
    ell(g, -7e-3, 0.042, 5e-3, 9e-3);
    g.fillStyle = "#fff";
    g.fill();
  });
}

// src/engine/chars_full/rig.tsx
var TAU = Math.PI * 2;
var cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var sm = (t) => {
  t = cl(t);
  return t * t * (3 - 2 * t);
};
var backOut = (t) => {
  t = cl(t);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
var hash2 = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
var lerp = (a, b, t) => a + (b - a) * t;
var pos = (x) => Math.max(0, x);
function ik(tx, ty, sx, sy, L1, L2, bend) {
  const dx = tx - sx, dy = ty - sy, d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base2 = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base2 + bend * A, -bend * (Math.PI - B)];
}
var NUM = ["x", "y", "sq", "lean", "tilt", "tsy", "sh", "hd", "hy", "turn", "look", "lookY", "brow", "hat", "stL", "stR", "sweat", "swing"];
var base = () => ({
  x: 0,
  y: 0,
  sq: 1,
  lean: 0,
  tilt: 0,
  tsy: 1,
  sh: 0,
  hd: 0,
  hy: 0,
  turn: 0,
  look: 0,
  lookY: 0,
  brow: 0,
  hat: 0,
  aL: [0.08, 0.06, 0],
  aR: [0.08, 0.06, 0],
  lL: [0.03, 0, 0, 0],
  lR: [0.03, 0, 0, 0],
  stL: 1,
  stR: 1,
  hL: "fist",
  hR: "fist",
  expr: "neutral",
  vis: "M",
  blink: false,
  sweat: 0,
  swing: 0
});
function blend(a, b, k) {
  const o = { ...k < 0.5 ? a : b };
  for (const n of NUM) o[n] = lerp(a[n], b[n], k);
  const la = (x, y) => x.map((v, i) => lerp(v, y[i], k));
  o.aL = la(a.aL, b.aL);
  o.aR = la(a.aR, b.aR);
  o.lL = la(a.lL, b.lL);
  o.lR = la(a.lR, b.lR);
  return o;
}
var blinkAt = (f, s) => {
  const per = 78 + Math.floor(hash2(s * 3.1) * 64), ph = (f + Math.floor(hash2(s + 9) * per)) % per, cyc = Math.floor((f + Math.floor(hash2(s + 9) * per)) / per);
  return ph < 3 || hash2(cyc * 1.7 + s) > 0.65 && ph >= 6 && ph < 8;
};
var armIK = (tx, ty, bend, side = "front") => {
  const sx = side === "side" ? 0.02 : SK.SX;
  const [a, b] = ik(tx, ty, sx, SK.SY, SK.UA, SK.FA, bend);
  return [a, b, 0];
};
var HIP_HAND = armIK(0.2, 0.03, 1);
function legSide(ph, amp, knee = 0.9) {
  const th = amp * Math.sin(ph), sw = pos(Math.cos(ph));
  return [th, -(0.05 + knee * sw * sw), -0.45 * pos(-Math.sin(ph)) * pos(Math.cos(ph) + 0.2), 0];
}
var legFront = (ph, lift = 0.3) => [0.035, 0, 0, lift * Math.pow(pos(Math.cos(ph)), 2)];
function restAbductionFor(who, view) {
  // Derive resting shoulder abduction directly from outfit silhouette (NO per-outfit magic angles!):
  // guarantees wrist center sits >= 1.45 hand-radii outside the torso/skirt outer edge at wrist height.
  if (view === "side") return 0.06;
  const sk = sackFor(who, view);
  const sh = shoulderFor(who, view);
  const HAND_R = 0.036;
  const silHalfW = Math.max(sk.t, sk.m, sk.b) + Math.abs(sk.lean || 0) + 0.018;
  const reqWristX = silHalfW + 1.95 * HAND_R;
  const elbowBend = 0.08;
  // Solve sh.xR + UA*sin(a0) + FA*sin(a0 + elbowBend) >= reqWristX
  const neededDx = Math.max(0.04, reqWristX - sh.xR);
  const effReach = SK.UA + SK.FA * Math.cos(elbowBend);
  const a0 = Math.asin(Math.min(0.78, Math.max(0.05, (neededDx - SK.FA * Math.sin(elbowBend)) / effReach)));
  return a0;
}
function idle(c) {
  const p = base(), t = c.t, s = c.s;
  const br = Math.sin(TAU * t / 3.3 + s), ws = Math.sin(TAU * t / 6.4 + s * 2.3);
  p.tsy = 1 + 0.014 * br;
  p.sh = 5e-3 * br;
  p.hy = 4e-3 * br;
  p.x = 0.01 * ws;
  p.tilt = -0.02 * ws;
  p.hd = 0.03 * Math.sin(TAU * t / 4.7 + s * 1.7) + 0.02 * ws;
  const la = Math.sin(TAU * t / 3.3 + s - 0.7);
  const abd = restAbductionFor(c.who, c.view || "front");
  p.aL = [abd + 0.018 * la, 0.08 + 0.015 * la, 0];
  p.aR = [abd + 0.018 * la, 0.08 + 0.015 * la, 0];
  p.lL = [0.035, 0, 0, 0.035 * pos(ws)];
  p.lR = [0.035, 0, 0, 0.035 * pos(-ws)];
  if (c.view === "side") {
    p.lL = [0.06, -0.06, 0, 0];
    p.lR = [-0.05 + 0.02 * ws, -0.04, 0, 0];
    p.aL = [-0.08, 0.15, 0];
    p.aR = [0.06 + 0.02 * la, 0.18, 0];
  }
  // Smooth 8-frame eased eye look transition (zero 1-frame snap, maxDelta <= 0.15!)
  const posF = c.f + s * 40, g = Math.floor(posF / 70), rem = posF - g * 70;
  const lookTarget = (b) => (hash2(b + s) - 0.5) * 0.8 * (hash2(b * 3 + s) > 0.5 ? 1 : 0);
  p.look = lerp(lookTarget(g - 1), lookTarget(g), sm(rem / 8));
  p.blink = blinkAt(c.f, s);
  return p;
}
var STEP_LEN_LOCAL = (SK.T + SK.S) * 0.90; // 0.90 x leg length (0.324 unscaled)
function legSideFootLocked(u, hipX) {
  // u in [0, 0.5): STANCE — foot planted in world space, moves back at exact ground speed
  // u in [0.5, 1): SWING  — foot lifts and arcs forward smoothly
  if (u < 0.5) {
    const st = u * 2; // 0..1 across stance
    const hipH = 0.308 + 0.014 * Math.sin(Math.PI * st);
    const tx = (0.5 - st) * STEP_LEN_LOCAL;
    const [th, kn] = ik(tx, -hipH, hipX, 0, SK.T, SK.S, 1);
    return [th, kn, 0, 0];
  } else {
    const sw = (u - 0.5) * 2; // 0..1 across swing
    const hipH = 0.308 + 0.014 * Math.sin(Math.PI * sw);
    const tx = lerp(-0.5 * STEP_LEN_LOCAL, 0.5 * STEP_LEN_LOCAL, sm(sw));
    const lift = 0.068 * Math.sin(Math.PI * sw);
    const [th, kn] = ik(tx, -hipH + lift, hipX, 0, SK.T, SK.S, 1);
    const ankle = -0.22 * Math.sin(Math.PI * sw);
    return [th, kn, ankle, 0];
  }
}
function walk(c, amp = 1, pace = c.pace) {
  const p = idle(c);
  const rampAmp = c.walkRamp !== void 0 ? sm(c.walkRamp) : 1;
  const effAmp = amp * (0.25 + 0.75 * rampAmp);
  const steps = c.walkPhase !== void 0 ? c.walkPhase : (pace * 2 * c.t + c.s * 0.64);
  const ph = Math.PI * steps;
  p.look = 0;
  if (c.view === "side") {
    const uR = ((steps * 0.5) % 1 + 1) % 1;
    const uL = ((steps * 0.5 + 0.5) % 1 + 1) % 1;
    p.lR = legSideFootLocked(uR, 0.012);
    p.lL = legSideFootLocked(uL, -0.012);
    p.aR = [-0.48 * effAmp * Math.cos(ph), 0.18 + 0.38 * pos(-Math.cos(ph - 0.4)), 0];
    p.aL = [0.48 * effAmp * Math.cos(ph), 0.18 + 0.38 * pos(Math.cos(ph - 0.4)), 0];
    p.lean = 0.05 * effAmp;
    p.hd = -0.014 * Math.sin(2 * ph - 0.9); // <= 0.8 deg (within 1 deg spec)
    p.y = 0; // stance foot stays flush on ground plane; hip bobs via leg IK hipH!
  } else {
    p.lR = legFront(ph, 0.3 * effAmp);
    p.lL = legFront(ph + Math.PI, 0.3 * effAmp);
    p.x = 0.012 * Math.sin(ph) * effAmp;
    // Front-view walk: keep head & torso level (vertical bob only — ZERO side-to-side head shake!)
    p.tilt = 0;
    p.hd = 0;
    const abd = restAbductionFor(c.who, c.view || "front");
    p.aR = [abd + 0.06 * Math.sin(ph - 0.3) * effAmp, 0.14 + 0.12 * pos(Math.sin(ph + 0.2)) * effAmp, 0];
    p.aL = [abd - 0.06 * Math.sin(ph - 0.3) * effAmp, 0.14 + 0.12 * pos(-Math.sin(ph + 0.2)) * effAmp, 0];
    p.y = 0.014 * effAmp * pos(Math.cos(2 * ph));
  }
  p.hat = 0.012 * Math.sin(2 * ph - 1.5);
  p.hy = -6e-3 * Math.cos(2 * ph - 0.8);
  p.tsy = 1 + 0.018 * Math.cos(2 * ph + 0.4);
  return p;
}
var ACTS = {
  idle,
  walk: (c) => walk(c),
  pull: (c) => {
    const p = walk(c);
    if (c.view !== "side") {
      // Fixed negative elbow (-0.08 -> +0.18) so elbow never hyperextends backward
      p.aR = [0.42, 0.18, 0.06];
      p.hR = "fist";
    } else p.aL = [-0.65, 0.22, 0.05];
    return p;
  },
  talk: (c) => {
    const p = idle(c), B = 16, q = c.f + c.s * 7, bi = Math.floor(q / B), bt = q % B / B;
    const G = [[0.35, 1.15], [0.62, 1.55], [0.25, 0.78], [0.48, 1.05], [0.76, 1.72], [0.4, 1.4]];
    const pickG = (bIdx) => {
      const pool = (bIdx & 1) === 0 ? [0, 2, 4] : [1, 3, 5];
      return G[pool[Math.floor(hash2(bIdx * 1.37 + c.s) * 3)]];
    };
    const g0 = pickG(bi - 1), g1 = pickG(bi);
    const e = sm(bt * 1.45), vel = (g1[1] - g0[1]) * Math.sin(Math.PI * cl(bt * 1.45));
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), cl(-vel * 0.22, -0.35, 0.35)];
    p.hR = "open";
    // Smooth weight replaces hard sin > 0.3 snap on left arm
    const h2 = Math.sin(q * 0.11);
    const lw = sm((h2 + 0.15) / 0.55);
    const waveL = [0.22 + 0.14 * pos(Math.sin(q * 0.17)), 0.55 + 0.55 * pos(Math.sin(q * 0.17)), -0.1 * Math.cos(q * 0.17)];
    p.aL = blendArm(waveL, HIP_HAND, lw);
    p.hL = lw > 0.5 ? "fist" : "open";
    p.lean = 0;
    p.tilt += 0.02 * Math.sin(q * 0.09);
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.9), hy = 1.05 / c.scale - (SK.T + SK.S + SK.FH);
    if (c.view === "side") {
      p.aR = armIK(0.36, hy, -1, "side");
      p.aL = armIK(0.34, hy + 0.01, -1, "side");
      p.lean = 0.13;
    } else if (c.view === "front") {
      p.aR = armIK(0.13, 0.27, 1);
      p.aL = armIK(0.13, 0.27, 1);
      p.tilt *= 0.5;
    } else {
      p.aR = armIK(0.16, 0.3, 1);
      p.aL = armIK(0.16, 0.3, 1);
    }
    p.hd *= 0.6;
    p.hR = p.hL = "fist";
    return p;
  },
  point: (c) => {
    const p = idle(c), ant = c.lf < 5 ? -0.14 * Math.sin(Math.PI * c.lf / 5) : 0;
    const e = backOut(cl((c.lf - 3) / 10)), jab = 0.07 * Math.pow(pos(Math.sin(c.f * 0.26 + c.s)), 6);
    const wLag = -0.18 * Math.sin(Math.PI * cl((c.lf - 3) / 10));
    p.aR = c.pointUp ? [2.65 * e + ant + jab, 0.12, wLag] : [1.48 * e + ant + jab, 0.14 + 0.12 * (1 - e), wLag];
    p.hR = "point";
    p.aL = blendArm(p.aL, HIP_HAND, sm(c.lf / 8));
    // Eyes lead head by 3 frames, then head, then body
    p.look = 0.8 * sm(c.lf / 4);
    p.turn = 0.25 * sm((c.lf - 3) / 6);
    p.tilt -= 0.03 * sm((c.lf - 5) / 6);
    p.brow = 8e-3;
    return p;
  },
  cross: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    // Arms fold cleanly in front of torso (never behind/through body)
    p.aR = blendArm(p.aR, armIK(0.02, 0.23, 1), e);
    p.aL = blendArm(p.aL, armIK(0.04, 0.20, 1), e);
    p.armFrontL = p.armFrontR = true;
    p.hd = 0.07 + 0.02 * Math.sin(c.t * 2);
    p.tilt = 0.025;
    p.lR = [0.06, 0, 0, 0.07 * Math.pow(pos(Math.sin(c.f * 0.55)), 2)];
    return p;
  },
  flex: (c) => {
    const p = idle(c), e = backOut(c.lf / 8), pumpL = Math.pow(pos(Math.sin(c.f * 0.2)), 2), pumpR = Math.pow(pos(Math.sin(c.f * 0.2 + Math.PI)), 2);
    p.aL = blendArm(p.aL, [1.4 + 0.08 * pumpL, 1.9 - 0.25 * pumpL, 0], e);
    p.aR = blendArm(p.aR, [1.4 + 0.08 * pumpR, 1.9 - 0.25 * pumpR, 0], e);
    p.tilt = 0.04 * (pumpL - pumpR);
    p.tsy = 1.03 + 0.015 * (pumpL + pumpR);
    p.hd = -0.05 * (pumpL - pumpR);
    p.lL = [0.12, 0, 0, 0];
    p.lR = [0.12, 0, 0, 0];
    p.y = 8e-3 * (pumpL + pumpR);
    return p;
  },
  shrug: (c) => {
    const p = idle(c), u = c.lf % 40 / 40, k = sm(u / 0.2) * (1 - sm((u - 0.7) / 0.25));
    p.sh = 0.045 * k;
    p.hy = -0.03 * k;
    p.hd = 0.13 * k;
    p.brow = 0.02 * k;
    p.aL = [0.35 + 0.3 * k, 0.4 + 1 * k, 0.3];
    p.aR = [0.35 + 0.3 * k, 0.4 + 1 * k, 0.3];
    p.hL = p.hR = "open";
    return p;
  },
  slump: (c) => {
    const p = idle(c), sigh = Math.pow(pos(Math.sin(TAU * c.t / 2.8 + c.s)), 4);
    p.tsy = 0.96 + 0.025 * sigh;
    p.sh = -0.025 + 0.02 * sigh;
    p.hy = -0.03;
    p.lookY = -0.025;
    p.hd = 0.05;
    p.aL = [0.02, 0.03, 0];
    p.aR = [0.02, 0.03, 0];
    p.stL = p.stR = 1.05;
    p.lL = [0.04, 0, 0, 0.05];
    p.lR = [0.04, 0, 0, 0.05];
    p.tilt = 0.02 * Math.sin(c.t);
    return p;
  },
  bounce: (c) => {
    const p = idle(c), P = 17, u = (c.f + c.s * 5) % P / P, air = u < 0.72 ? Math.sin(Math.PI * u / 0.72) : 0, land = u >= 0.72 ? Math.sin(Math.PI * (u - 0.72) / 0.28) : 0;
    p.y = 0.13 * air;
    p.sq = 1 + 0.07 * air - 0.12 * land;
    const arm = 2.35 + 0.25 * Math.sin(TAU * u - 0.8);
    p.aL = [arm, 0.25 + 0.2 * land, 0];
    p.aR = [arm, 0.25 + 0.2 * land, 0];
    p.hL = p.hR = "open";
    p.lL = [0.06, 0, 0, 0.18 * air];
    p.lR = [0.06, 0, 0, 0.18 * air];
    p.hat = 0.025 * land;
    p.brow = 0.012;
    return p;
  },
  cheer: (c) => {
    const p = idle(c), w = Math.sin(c.f * 0.4 + c.s);
    const ant = c.lf < 4 ? -0.18 * Math.sin(Math.PI * c.lf / 4) : 0;
    const e = backOut(cl((c.lf - 2) / 8));
    p.aL = blendArm(p.aL, [2.42 + 0.12 * w, 0.32, -0.18 * Math.cos(c.f * 0.4 + c.s)], e);
    p.aR = blendArm(p.aR, [2.42 - 0.12 * w, 0.32, 0.18 * Math.cos(c.f * 0.4 + c.s)], e);
    p.aL[0] += ant; p.aR[0] += ant;
    p.hL = p.hR = "open";
    p.y = 0.02 * pos(Math.sin(c.f * 0.4));
    p.hd = 0.05 * w;
    return p;
  },
  tired: (c) => {
    const p = idle(c), pant = Math.sin(TAU * c.t / 1.05 + c.s);
    p.tsy = 0.98 + 0.026 * pant;
    p.sh = 0.012 * pant - 0.02;
    p.hy = -0.02 + 8e-3 * pant;
    p.aR = [0, 0, 0];
    p.stR = 1.16;
    p.aL = [0.05, 0.04, 0];
    p.stL = 1.04;
    p.tilt = -0.1 + 0.01 * Math.sin(c.t * 1.7);
    p.hd = 0.13;
    p.lookY = -0.012;
    p.x = -0.02 + 8e-3 * Math.sin(TAU * c.t / 1.6);
    p.lL = [0.06, 0, 0, 0.06];
    p.lR = [0.02, 0, 0, 0.02];
    p.sweat = 1;
    p.swing = 0.04 * Math.sin(TAU * c.t / 1.6 + 1);
    if (c.view === "side") {
      p.lean = 0.12;
      p.tilt = 0;
      p.hd = -0.1;
      p.aR = [-0.04, 0, 0];
      p.lL = [0.05, -0.12, 0, 0];
      p.lR = [-0.05, -0.12, 0, 0];
    }
    return p;
  },
  tiredWalk: (c) => {
    const pace = c.pace * 0.62, p = walk(c, 0.72, pace), ph = TAU * pace * c.t + c.s * 2;
    p.tsy = 0.98 + 0.02 * Math.cos(2 * ph);
    p.sweat = 1;
    p.stR = 1.16;
    p.lookY = -0.015;
    if (c.view === "side") {
      p.lean = 0.17;
      p.hd = -0.12 - 0.03 * Math.sin(2 * ph);
      p.aR = [-0.12 + 0.05 * Math.sin(ph), 0.02, 0];
      p.aL = [0.3 * Math.sin(ph - 0.3), 0.15, 0];
    } else {
      p.tilt = -0.09 + 0.03 * Math.sin(ph);
      p.hd = 0.12;
      p.aR = [0, 0, 0];
    }
    p.swing = 0.12 * Math.sin(ph - 0.8);
    p.y *= 0.4;
    return p;
  },
  wink: (c) => {
    const p = idle(c), e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [0.8, 1.55, 0], e);
    p.hR = e > 0.4 ? "thumb" : "fist";
    p.aL = HIP_HAND;
    p.hd = 0.11 * sm(c.lf / 6) + 0.02 * Math.sin(c.t * 2);
    p.turn = 0.12;
    p.look = 0.25;
    p.tilt = 0.03;
    p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 7)) * (c.lf < 7 ? 1 : 0);
    return p;
  },
  lookSide: (c) => {
    const p = idle(c), d = c.dir;
    // Eyes lead head by 3–4 frames, then head, then subtle body turn
    p.look = 0.9 * d * sm(c.lf / 4);
    p.turn = 0.4 * d * sm((c.lf - 3) / 6);
    p.hd = (-0.05 * d + 0.02 * Math.sin(c.t * 1.3)) * sm((c.lf - 3) / 6);
    p.tilt += 0.025 * d * sm((c.lf - 6) / 6);
    return p;
  },
  think: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    // Right hand rests cleanly in front of chin (drawn in front of head layer, never clipping!)
    p.aR = blendArm(p.aR, armIK(0.06, SK.NECK + SK.HC - SK.RY * 0.88, 1), e);
    p.aL = blendArm(p.aL, armIK(0.02, 0.20, 1), e);
    p.armFrontHeadR = true;
    p.armFrontL = true;
    p.hd = (0.09 + 0.025 * Math.sin(c.f * 0.15)) * sm((c.lf - 3) / 6);
    p.look = 0.7 * sm(c.lf / 4);
    p.lookY = 0.012 * sm(c.lf / 4);
    p.turn = 0.12 * sm((c.lf - 3) / 6);
    return p;
  },
  present: (c) => {
    const p = idle(c), w = Math.sin(c.f * 0.18 + c.s);
    const ant = c.lf < 4 ? -0.14 * Math.sin(Math.PI * c.lf / 4) : 0;
    const e = backOut(cl((c.lf - 2) / 8));
    p.aL = blendArm(p.aL, [0.95 + 0.08 * w, 0.48, 0.22 - 0.12 * Math.cos(c.f * 0.18 + c.s)], e);
    p.aR = blendArm(p.aR, [0.95 - 0.08 * w, 0.48, 0.22 + 0.12 * Math.cos(c.f * 0.18 + c.s)], e);
    p.aL[0] += ant; p.aR[0] += ant;
    p.hL = p.hR = "open";
    p.tsy = 1.02;
    p.hd = 0.06 * w;
    p.y = 0.03 * Math.sin(Math.PI * cl((c.lf - 2) / 8)) * (c.lf >= 2 && c.lf < 10 ? 1 : 0);
    return p;
  },
  proud: (c) => {
    const p = idle(c), b = pos(Math.sin(TAU * c.t / 1.3 + c.s)), e = sm(c.lf / 8);
    p.aL = blendArm(p.aL, HIP_HAND, e);
    p.aR = blendArm(p.aR, HIP_HAND, e);
    p.tsy = 1.03 + 0.01 * b;
    p.y = 0.012 * b;
    p.hd = 0.06 * e;
    p.lL = [0.09, 0, 0, 0];
    p.lR = [0.09, 0, 0, 0];
    return p;
  },
  eureka: (c) => {
    const p = idle(c), ant = c.lf < 4 ? -0.16 * Math.sin(Math.PI * c.lf / 4) : 0;
    const e = backOut(cl((c.lf - 2) / 7));
    p.aR = blendArm(p.aR, [2.78, 0.14, -0.18 * Math.sin(Math.PI * cl((c.lf - 2) / 7))], e);
    p.aR[0] += ant;
    p.hR = "point";
    p.aL = blendArm(p.aL, HIP_HAND, sm(c.lf / 8));
    p.y = 0.07 * Math.sin(Math.PI * cl((c.lf - 2) / 8)) * (c.lf >= 2 && c.lf < 10 ? 1 : 0);
    p.sq = 1 + 0.05 * Math.sin(Math.PI * cl((c.lf - 2) / 8));
    p.lookY = 0.015 * sm(c.lf / 4);
    p.look = 0.4 * sm(c.lf / 4);
    p.turn = 0.15 * sm((c.lf - 3) / 6);
    p.brow = 0.015;
    p.hat = 0.03 * Math.sin(Math.PI * cl((c.lf - 4) / 8));
    return p;
  },
  wave: (c) => {
    const p = idle(c), ant = c.lf < 4 ? -0.14 * Math.sin(Math.PI * c.lf / 4) : 0;
    const e = backOut(cl((c.lf - 2) / 8));
    const sw = Math.sin(c.f * 0.48), swLag = Math.cos(c.f * 0.48);
    p.aR = blendArm(p.aR, [2.18, 0.42 + 0.36 * sw, -0.24 * swLag], e);
    p.aR[0] += ant;
    p.hR = "open";
    p.hd = 0.05 * sm((c.lf - 3) / 6);
    p.look = 0.25 * sm(c.lf / 4);
    return p;
  },
  pickUp: (c) => {
    const p = idle(c), ph = cl(c.lf / 24);
    // 0..0.35 reach down, 0.35..0.65 grip & anticipate lift, 0.65..1.0 lift cleanly to waist
    const down = ph < 0.5 ? sm(ph / 0.42) : 1 - sm((ph - 0.55) / 0.45);
    const lift = sm((ph - 0.52) / 0.48);
    p.y = -0.09 * down;
    p.lean = 0.24 * down;
    p.lL = [0.08 * down, 0.12 * down, 0, 0.16 * down];
    p.lR = [0.08 * down, 0.12 * down, 0, 0.16 * down];
    const reachA = armIK(0.24, 0.06, 1), holdA = armIK(0.22, 0.28, 1);
    p.aR = blendArm(blendArm(p.aR, reachA, down), holdA, lift);
    p.aL = blendArm(blendArm(p.aL, reachA, down), holdA, lift);
    p.aR[2] = -0.14 * Math.sin(Math.PI * ph);
    p.aL[2] = -0.14 * Math.sin(Math.PI * ph);
    p.hL = p.hR = ph > 0.36 ? "fist" : "open";
    p.lookY = -0.025 * down;
    return p;
  },
  carry: (c) => {
    const p = idle(c), e = sm(c.lf / 8), br = Math.sin(TAU * c.t / 3.0 + c.s);
    const holdA = armIK(0.22, 0.30 + 0.012 * br, 1);
    p.aR = blendArm(p.aR, [holdA[0], holdA[1], 0.08 * br], e);
    p.aL = blendArm(p.aL, [holdA[0], holdA[1], 0.08 * br], e);
    p.hL = p.hR = "fist";
    p.lean = -0.04 * e;
    return p;
  },
  open: (c) => {
    // Anticipate -> reach to latch -> swing door open with wrist follow-through (built for duck cage!)
    const p = idle(c), ph = cl(c.lf / 22);
    const reach = sm(ph / 0.35), pull = sm((ph - 0.38) / 0.52);
    const ant = ph < 0.18 ? -0.1 * Math.sin(Math.PI * ph / 0.18) : 0;
    const latchA = armIK(0.32, 0.34, 1), openA = armIK(0.24, 0.44, 1);
    p.aR = blendArm(blendArm(p.aR, latchA, reach), openA, pull);
    p.aR[0] += ant;
    p.aR[2] = -0.22 * Math.sin(Math.PI * pull);
    p.aL = blendArm(p.aL, [0.22, 0.35, 0.05], reach);
    p.hR = ph > 0.28 && ph < 0.88 ? "fist" : "open";
    p.hL = "open";
    p.look = 0.55 * sm(c.lf / 4);
    p.turn = 0.22 * sm((c.lf - 3) / 6);
    p.tilt = -0.06 * pull;
    return p;
  },
  release: (c) => {
    // Expressive release gesture: brief anticipation, then open palms outward + slight step-back
    const p = idle(c), ant = c.lf < 4 ? -0.14 * Math.sin(Math.PI * c.lf / 4) : 0;
    const e = backOut(cl((c.lf - 3) / 9));
    p.aL = blendArm(p.aL, [0.85, 0.52, -0.22 * Math.sin(Math.PI * cl((c.lf - 3) / 10))], e);
    p.aR = blendArm(p.aR, [0.92, 0.48, -0.22 * Math.sin(Math.PI * cl((c.lf - 3) / 10))], e);
    p.aL[0] += ant; p.aR[0] += ant;
    p.hL = p.hR = "open";
    p.lean = -0.06 * e;
    p.look = 0.45 * sm(c.lf / 4);
    p.turn = 0.18 * sm((c.lf - 3) / 6);
    return p;
  },
  place: (c) => {
    // Lower held prop onto target surface, open hands, ease back
    const p = idle(c), ph = cl(c.lf / 22);
    const lower = sm(ph / 0.5), retract = sm((ph - 0.62) / 0.38);
    const holdA = armIK(0.22, 0.30, 1), putA = armIK(0.28, 0.12, 1);
    const cur = blendArm(holdA, putA, lower);
    p.aR = blendArm(cur, p.aR, retract);
    p.aL = blendArm(cur, p.aL, retract);
    p.aR[2] = 0.16 * Math.sin(Math.PI * lower);
    p.aL[2] = 0.16 * Math.sin(Math.PI * lower);
    p.hL = p.hR = ph < 0.58 ? "fist" : "open";
    p.lean = 0.16 * lower * (1 - retract);
    p.lookY = -0.02 * lower * (1 - retract);
    return p;
  }
};
function blendArm(a, b, k) {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}
function applyGrip(p, c, view, dir, cam, S) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), h = c.hold, sc = (h.sc ?? 1) * CART_K, k = h.k ?? 1;
  if (k <= 0) return;
  const side = view === "side", sq = Math.sqrt(p.sq), sx = dir * S / sq, sy = S * p.sq;
  const drop = (l) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y, tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)], r = h.ry;
  const hx = h.p[0] - 0.3 * sc * Math.cos(r), hz = h.p[2] + 0.3 * sc * Math.sin(r), bz = [Math.sin(r), Math.cos(r)];
  const local = (t) => {
    let wx = hx + bz[0] * t * sc, wz = hz + bz[1] * t * sc, wy = 1 * sc;
    const nx = Math.sin(yaw), nz = Math.cos(yaw), den = (wx - cam.x) * nx + (wz - cam.z) * nz;
    if (Math.abs(den) > 1e-4) {
      const k2 = Math.min(3, Math.max(0.3, ((c.p[0] - cam.x) * nx + (c.p[2] - cam.z) * nz) / den));
      wx = cam.x + (wx - cam.x) * k2;
      wz = cam.z + (wz - cam.z) * k2;
      wy = cam.y + (wy - cam.y) * k2;
    }
    wx -= c.p[0];
    wz -= c.p[2];
    const x = (wx * right[0] + wz * right[1]) / sx - p.x, y = (wy + 0.03) / sy - hipY;
    return [x * Math.cos(-tr) - y * Math.sin(-tr), x * Math.sin(-tr) + y * Math.cos(-tr)];
  };
  let a = local(-0.12), b = local(0.12);
  if (a[0] > b[0]) [a, b] = [b, a];
  if (side) {
    a = b = local(0);
  }
  const solve = (t, s, shx, st) => {
    const [u, e] = ik(s * t[0], t[1], s * shx, SK.SY * p.tsy + p.sh, SK.UA * st, SK.FA * st, side ? -1 : 1);
    return [u, e, 0];
  };
  const hL = solve(a, side ? 1 : -1, side ? -0.025 : -SK.SX, p.stL), hR = solve(b, 1, side ? 0.02 : SK.SX, p.stR);
  p.aL = blendArm(p.aL, hL, k);
  p.aR = blendArm(p.aR, hR, k);
  p.hL = p.hR = "fist";
}
function applyCarry(p, c, view, S) {
  const side = view === "side", sy = S * p.sq, tr = -p.lean + p.tilt;
  const drop = (l) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const rot = (x, y, a2) => [x * Math.cos(a2) - y * Math.sin(a2), x * Math.sin(a2) + y * Math.cos(a2)];
  const shx = side ? 0.02 : SK.SX, shY = SK.SY * p.tsy + p.sh, a = p.aR, st = p.stR;
  const sh = rot(shx, shY, tr);
  let ang = tr + a[0];
  const el = rot(0, -SK.UA * st, ang);
  ang += a[1];
  const wr = rot(0, -SK.FA * st, ang);
  ang += a[2];
  const hd = rot(0, -0.035, ang);
  const hx = sh[0] + el[0] + wr[0] + hd[0], hy = hipY + sh[1] + el[1] + wr[1] + hd[1];
  const need = 0.34 + (0.02 - c.p[1]) / sy;
  if (hy >= need) return;
  const ty = need + 0.035 - hipY, t = rot(hx, ty, -tr);
  const [u, e] = ik(t[0], t[1], shx, shY, SK.UA * st, SK.FA * st, side ? -1 : 1);
  p.aR = [u, e, 0];
}
function viseme(f, s) {
  const k = Math.floor((f + s * 5) / 3), h = hash2(k * 7.13 + s);
  if (k % 6 === 5) return "M";
  return h < 0.12 ? "M" : h < 0.55 ? "A" : h < 0.8 ? "E" : "O";
}
var ELBOW_MAX_RAD = 150 * Math.PI / 180; // 150 deg max elbow flexion
function enforceArmLimits(p) {
  for (const key of ["aL", "aR"]) {
    const a = p[key];
    if (!a) continue;
    a[0] = Math.max(-1.25, Math.min(2.95, a[0]));
    a[1] = Math.max(0, Math.min(ELBOW_MAX_RAD, a[1])); // strictly 0–150 deg, never backward!
    a[2] = Math.max(-0.65, Math.min(0.65, a[2] || 0));
  }
}
function applyPropAnchor(p, c, view, dir, cam, S) {
  const anc = c.propAnchor;
  if (!anc || !anc.pos || !cam) return;
  let k = anc.weight ?? 1;
  if (k <= 0) return;
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  const side = view === "side", sq = Math.sqrt(p.sq), sx = dir * S / sq, sy = S * p.sq;
  const drop = (l) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y, tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)];
  const off = anc.gripOffset || [0, 0, 0];
  // Ray-project prop anchor onto the hand's billboard plane (c.p + zArm*S*normal) so screen attach error is 0 px even when prop Z differs from c.p[2]
  let px = anc.pos[0] + off[0], py = anc.pos[1] + off[1], pz = anc.pos[2] + off[2];
  const nx = Math.sin(yaw), nz = Math.cos(yaw), zHandOff = (ZT[view]?.body ?? 0.012) + 0.016;
  const planeX = c.p[0] + nx * zHandOff * S, planeZ = c.p[2] + nz * zHandOff * S;
  const den = (px - cam.x) * nx + (pz - cam.z) * nz;
  if (Math.abs(den) > 1e-4) {
    const kRay = Math.min(3, Math.max(0.3, ((planeX - cam.x) * nx + (planeZ - cam.z) * nz) / den));
    px = cam.x + (px - cam.x) * kRay;
    py = cam.y + (py - cam.y) * kRay;
    pz = cam.z + (pz - cam.z) * kRay;
  }
  const wx = px - c.p[0], wy = py - c.p[1], wz = pz - c.p[2];
  const lx = (wx * right[0] + wz * right[1]) / sx - p.x, ly = wy / sy - hipY;
  // Optional reach-order staging: eyes (f>=0) -> head (f>=3) -> hand (f>=6), 3-frame lead each!
  if (anc.reachOrder) {
    const rf = Math.max(0, (c.lf ?? 0) - (anc.startFrame ?? 0));
    const propDir = cl(lx / 0.5, -1, 1);
    p.look = lerp(p.look, propDir * 0.85, sm(rf / 4));
    p.turn = lerp(p.turn, propDir * 0.45, sm((rf - 3) / 5));
    k *= sm((rf - 6) / 8);
    if (k <= 1e-4) return;
  }
  const tx = lx * Math.cos(-tr) - ly * Math.sin(-tr), ty = lx * Math.sin(-tr) + ly * Math.cos(-tr);
  const shA = shoulderFor(c.who, view);
  const solve = (s, shx, st) => {
    const [u, e] = ik(s * tx, ty, s * shx, shA.sy * p.tsy + p.sh, SK.UA * st, SK.FA * st, -1);
    return [u, Math.max(0, Math.min(ELBOW_MAX_RAD, e)), 0];
  };
  const hand = anc.hand || "right";
  if (hand === "right" || hand === "both") {
    p.aR = blendArm(p.aR, solve(1, shA.xR, p.stR), k);
    p.armFrontR = k;
    if (anc.handPose) p.hR = anc.handPose;
  }
  if (hand === "left" || hand === "both") {
    p.aL = blendArm(p.aL, solve(side ? 1 : -1, shA.xL, p.stL), k);
    p.armFrontL = k;
    if (anc.handPose) p.hL = anc.handPose;
  }
}
function stableActorSeed(idOrWho) {
  const str = String(idOrWho || "man");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 100;
}
function computePose(c, f, view, dir, cam) {
  const L = LOOKS[c.who], s = c.seed ?? stableActorSeed(c.id ?? c.who);
  const ctx = { who: c.who, f, t: f / 30, lf: c.lf ?? f, s, view, pace: c.pace ?? 1.45, dir, pointUp: !!c.pointUp, scale: L.scale ?? 1, walkPhase: c.walkPhase, walkRamp: c.walkRamp };
  let p = (ACTS[c.act ?? "idle"] || ACTS.idle)(ctx);
  p.expr = c.expr ?? "neutral";
  if (c.from && (c.k ?? 1) < 1) {
    const q = (ACTS[c.from.act] || ACTS.idle)({ ...ctx, lf: 999 });
    q.expr = c.from.expr ?? p.expr;
    p = blend(q, p, sm(c.k ?? 1));
  }
  if (c.talk) {
    p.vis = viseme(f, s);
    p.hd += 0.03 * Math.sin(f * 0.37 + s);
    p.hy += 5e-3 * Math.abs(Math.sin(f * 0.5 + s));
    p.brow += 0.012 * Math.pow(pos(Math.sin(f * 0.21 + s)), 3);
  }
  if (c.hold && cam) applyGrip(p, c, view, dir, cam, L.scale ?? 1);
  if (c.propAnchor && cam) applyPropAnchor(p, c, view, dir, cam, L.scale ?? 1);
  if (c.basket && !c.hold) applyCarry(p, c, view, L.scale ?? 1);
  enforceArmLimits(p);
  if (c.sit) {
    const S_eff = (L.scale ?? 1) * (c.scale ?? 1);
    const targetHipLocal = c.seatY !== void 0 ? (c.seatY - (c.p?.[1] ?? 0)) / S_eff : SEAT_HIP;
    if (view === "side") {
      p.lL = [-1.45, 1.4, 0, 0];
      p.lR = [-1.4, 1.35, 0, 0];
    } else {
      p.lL = [0.08, 0, 0, 0.62];
      p.lR = [0.08, 0, 0, 0.62];
    }
    const dr = (l) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
    p.y += targetHipLocal - Math.max(dr(p.lL), dr(p.lR));
  }
  if (view !== "side") {
    let g = null;
    if (c.gaze === "cam") g = 0;
    else if (c.gaze && cam) {
      const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), dx = (c.gaze[0] - c.p[0]) * Math.cos(yaw) - (c.gaze[2] - c.p[2]) * Math.sin(yaw);
      g = cl(dx / 0.9, -1, 1) * dir * (view === "back" ? -1 : 1);
    }
    const a = c.from && (c.k ?? 1) < 1 ? sm(c.k ?? 1) : 1;
    if (g !== null) {
      p.look = lerp(p.look, g, a);
      p.turn = lerp(p.turn, 0.55 * g, a);
      p.hd += -0.13 * g + (c.gaze === "cam" ? 0.05 * (hash2(s) - 0.5) : 0);
    } else {
      const d0 = hash2(s * 1.9) > 0.5 ? 1 : -1;
      p.turn += 0.22 * d0;
      p.look += 0.35 * d0;
      if (c.act !== "walk") p.hd += -0.05 * d0;
    }
  }
  if (c.look !== void 0) p.look = c.look;
  if (c.turn !== void 0) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  return p;
}
var SEAT_HIP = 0.5;
var NOINK = 3;
var unit = new THREE6.PlaneGeometry(1, 1);
var blobGeo = new THREE6.CircleGeometry(1, 28);
var blobMat = new THREE6.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.26, depthWrite: false });
var mats = /* @__PURE__ */ new Map();
var TINT = new THREE6.Color("#ffffff");
var FAR = 0.74;
var FACE_LIT = 0.2;
var WHITE = new THREE6.Color("#ffffff");
var isFace = (k) => /^(head|eyes|brows|mouth|acc)/.test(k);
var tintOf = (m, k) => {
  const far = k.endsWith("#far");
  if (isFace(k)) m.color.copy(WHITE).lerp(TINT, FACE_LIT).multiplyScalar(far ? 0.93 : 1);
  else m.color.copy(TINT).multiplyScalar(far ? FAR : 1);
};
function setCharTint(c) {
  TINT.copy(c);
  mats.forEach((m, k) => tintOf(m, k));
}
var BRIM = { fedora: { y: 0.58, R: 1.42 }, boater: { y: 0.58, R: 1.34 }, cap: { y: 0.36, R: 1.28 }, cloche: { y: 0.32, R: 1.15 } };
function faceDims(p) {
  const m = /^(head|hat):([a-z0-9-]+):(front|side|back)(\|inkM)?$/.exec(p.key);
  if (!m) return null;
  const who = m[2], L = LOOKS[who], k = L.headK ?? 1, S = SHAPES[who];
  const brim = m[1] === "head" && L.hat && m[3] !== "back" ? BRIM[L.hat] : void 0;
  return { w: p.w, h: p.h, ax: p.ax, ay: p.ay, rx: SK.RX * k * S.w, ry: SK.RY * k * S.h, kind: m[1], brim };
}
function mat(p, far = false) {
  const k = p.key + (far ? "#far" : "");
  let m = mats.get(k);
  if (!m) {
    const fd = faceDims(p);
    m = fd ? faceMaterial(p.tex, fd, !isFace(k)) : new THREE6.MeshBasicMaterial({ map: p.tex, alphaTest: 0.5, alphaToCoverage: true, side: THREE6.DoubleSide, toneMapped: !isFace(k) });
    tintOf(m, k);
    mats.set(k, m);
  }
  return m;
}
var Part = ({ p, x = 0, y = 0, z = 0, sx = 1, sy = 1, far }) => /* @__PURE__ */ node("mesh", { geometry: unit, material: mat(p, far), position: [(p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z], scale: [p.w * sx, p.h * sy, 1], layers: NOINK });
var IF = ({ t, sy = 1, far, z = 0 }) => /* @__PURE__ */ node(fragment, null, /* @__PURE__ */ node(Part, { p: t.ink, sy, far, z }), /* @__PURE__ */ node(Part, { p: t.fill, sy, far, z: z + 15e-4 }));
var ZT = {
  // Default front arms draw BEHIND torso fill (aL=0.006, aR=0.008 < body=0.012) so arm roots emerge cleanly from torso side edge!
  front: { lL: 0, lR: 4e-4, aL: 6e-3, aR: 8e-3, body: 0.012, head: 0.036 },
  side: { lL: -9e-3, lR: 4e-3, body: 0.012, aL: -4e-3, aR: 0.026, head: 0.036 },
  back: { lL: 0, lR: 4e-4, body: 0.012, aL: 3e-3, aR: 6e-3, head: 0.036 }
};
var Character = ({ c, f, cam, vel, overridePose, scale }) => {
  const L = LOOKS[c.who], S = (L.scale ?? 1) * (scale ?? 1), hk = L.headK ?? 1;
  // Default limbStyle is 'stick' for ALL looks (including man & mechanic); bigArms is opt-in only!
  const limbStyle = c.limbStyle ?? (c.bigArms ? "big" : "stick");
  const big = limbStyle === "big";
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  let view = c.view && c.view !== "auto" ? c.view : "front", dir = c.dir ?? 1;
  const sp = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (vel && sp > 15e-4) {
    const latVx = vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw);
    const fwdVz = vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw);
    if (!c.view || c.view === "auto") {
      // Automatic side view when lateral speed > 0.5 m/s (with smooth turn-in blend handled by characters.mjs!)
      view = Math.abs(latVx) > 0.5 ? "side" : (fwdVz >= 0 ? "front" : "back");
    }
    if (c.dir === void 0) dir = latVx >= 0 ? 1 : -1;
  }
  if (view !== "side" && c.dir === void 0) dir = 1;
  const p = computePose(c, f, view, dir, cam);
  if (overridePose) {
    overridePose(p, { view, dir, yaw, S });
    enforceArmLimits(p);
  }
  const side = view === "side", back = view === "back", sg = side ? 1 : -1, Z = ZT[view];
  setInkFlip(dir);
  const thigh = limbTex("leg", SK.T), shin = limbTex("shin", SK.S), foot = footTex(side ? "side" : "front", L.shoe ?? "#2a1d1a", L.outfit === "dress");
  const ua = limbTex(big ? "bigU" : "arm", SK.UA, FACE), fa = limbTex(big ? "bigF" : "fore", SK.FA, FACE);
  const ex = EXPR[p.expr], eyeK = p.blink && ex.e !== "closed" && ex.e !== "happy" ? ex.e === "wink" ? "wink" : "blink" : ex.e;
  const drop = (l) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const torsoRot = -p.lean + p.tilt;
  const leg = (l, s, x, z, far) => /* @__PURE__ */ node("group", { position: [x, 0, z], rotation: [0, 0, s * l[0]] }, /* @__PURE__ */ node(IF, { t: thigh, sy: 1 - l[3], far }), /* @__PURE__ */ node("group", { position: [0, -SK.T * (1 - l[3]), 0], rotation: [0, 0, s * l[1]] }, /* @__PURE__ */ node(IF, { t: shin, far }), /* @__PURE__ */ node("group", { name: l === p.lL ? "leftFoot" : "rightFoot", position: [0, -SK.S, 0], rotation: [0, 0, -s * (l[0] + l[1]) + s * l[2]] }, /* @__PURE__ */ node(IF, { t: foot, far, z: 2e-4 }))));
  // Draw ALL arm inks at z=0 and ALL arm fills at z=+22e-4 so NO joint circles/seams appear at shoulder, elbow, or wrist!
  const shAnch = shoulderFor(c.who, view);
  const dbg = !!c.debugArmOverlay;
  const arm = (a, s, x, z, far, st, hand, basket, sideTag) => {
    const ht = handTex(hand, big, FACE), comp = -(torsoRot + s * (a[0] + a[1] + a[2]));
    const FILL_Z = 22e-4;
    const dbgZ = Z.head + 0.028 - z; // draw debug dots always in front of everything
    return /* @__PURE__ */ node("group", { name: sideTag === "L" ? "leftShoulder" : "rightShoulder", position: [x, shAnch.sy * p.tsy + p.sh, z], rotation: [0, 0, s * a[0]] },
      /* @__PURE__ */ node(Part, { p: ua.ink, sy: st, far, z: 0 }),
      /* @__PURE__ */ node(Part, { p: ua.fill, sy: st, far, z: FILL_Z }),
      dbg && /* @__PURE__ */ node(Part, { p: debugDotTex("#00e655"), z: dbgZ }),
      /* @__PURE__ */ node("group", { name: sideTag === "L" ? "leftElbow" : "rightElbow", position: [0, -SK.UA * st, 0], rotation: [0, 0, s * a[1]] },
        /* @__PURE__ */ node(Part, { p: fa.ink, sy: st, far, z: 0 }),
        /* @__PURE__ */ node(Part, { p: fa.fill, sy: st, far, z: FILL_Z }),
        dbg && /* @__PURE__ */ node(Part, { p: debugDotTex("#00d4ff"), z: dbgZ }),
        /* @__PURE__ */ node("group", { name: sideTag === "L" ? "leftHand" : "rightHand", position: [0, -SK.FA * st, 0], rotation: [0, 0, s * a[2]] },
          /* @__PURE__ */ node(Part, { p: ht.ink, far, z: 0 }),
          /* @__PURE__ */ node(Part, { p: ht.fill, far, z: FILL_Z }),
          dbg && /* @__PURE__ */ node(Part, { p: debugDotTex("#ff2a2a"), z: dbgZ + 2e-3 }),
          basket && /* @__PURE__ */ node("group", { rotation: [0, 0, comp + p.swing] }, /* @__PURE__ */ node(Part, { p: basketTex(), z: -12e-4, far }))
        )
      )
    );
  };
  // Smooth Z-order blend: arms stay BEHIND torso fill by default; blend smoothly IN FRONT only for crossing/carry/prop poses!
  const frontW_L = p.armFrontL !== void 0 ? (typeof p.armFrontL === "number" ? p.armFrontL : (p.armFrontL ? 1 : 0)) : (c.hold ? 1 : 0);
  const frontW_R = p.armFrontR !== void 0 ? (typeof p.armFrontR === "number" ? p.armFrontR : (p.armFrontR ? 1 : 0)) : (c.hold || (c.propAnchor && !c.propAnchor.reachOrder) ? 1 : 0);
  const zArmL = p.armFrontHeadL ? Z.head + 0.014 : lerp(Z.aL, Z.body + 0.012, frontW_L);
  const zArmR = p.armFrontHeadR ? Z.head + 0.014 : lerp(Z.aR, Z.body + 0.016, frontW_R);
  const shx = [shAnch.xL, shAnch.xR], hipx = side ? [-0.012, 0.012] : [-SK.HX, SK.HX];
  const turn = side ? 1.15 : p.turn, rx = SK.RX * hk, ry = SK.RY * hk;
  const hat = hatTex(c.who, view);
  const drip = f * 4e-3 % 0.09;
  const seatLegZ = c.sit && !side && !back ? (c.seatDepth ?? 0.27) / S : 0;
  const seatLegY = c.sit && !side && !back ? 0.055 : 0;
  const seatBodyY = c.sit && !side && !back ? 0.03 : 0;
  const el = (
    // LINE-AGENT: built while setInkFlip(dir) is active, then reset
    /* @__PURE__ */ node("group", { position: c.p, rotation: [0, yaw, 0] }, /* @__PURE__ */ node("mesh", { geometry: blobGeo, material: blobMat, rotation: [-Math.PI / 2, 0, 0], position: [0, 6e-3, seatLegZ * S], scale: [0.27 * S, 0.15 * S, 1] }), /* @__PURE__ */ node("group", { scale: [dir * S / Math.sqrt(p.sq), S * p.sq, S] }, /* @__PURE__ */ node("group", { position: [0, hipY, 0] }, /* @__PURE__ */ node("group", { position: [0, seatLegY, 0] }, leg(p.lL, sg, hipx[0], Z.lL + seatLegZ, side), leg(p.lR, 1, hipx[1], Z.lR + seatLegZ, false)), /* @__PURE__ */ node("group", { position: [p.x, seatBodyY, 0], rotation: [0, 0, torsoRot] }, /* @__PURE__ */ node(Part, { p: bodyTex(c.who, view), z: Z.body, sy: p.tsy }), dbg && /* @__PURE__ */ node(Part, { p: debugSilhouetteTex(c.who, view), z: Z.head + 0.024, sy: p.tsy }), arm(p.aL, sg, shx[0], zArmL, side, p.stL, p.hL, false, "L"), arm(p.aR, 1, shx[1], zArmR, false, p.stR, p.hR, !!c.basket, "R"), /* @__PURE__ */ node("group", { position: [0, SK.NECK * p.tsy + p.sh * 0.6 + p.hy, Z.head], rotation: [0, 0, p.hd] }, /* @__PURE__ */ node("group", { name: "head", position: [0, SK.HC * hk, 0] }, /* @__PURE__ */ node(Part, { p: headTex(c.who, view) }), !back && /* @__PURE__ */ node("group", { position: [(side ? 0.12 : 0.16) * turn * hk, p.lookY * hk, 2e-3], scale: [hk * (1 - 0.22 * Math.min(1, Math.abs(turn))), hk, 1] }, /* @__PURE__ */ node(Part, { p: eyesTex(eyeK, p.look * 2.2), x: p.look * 0.024, y: -4e-3, z: 1e-3 }), /* @__PURE__ */ node(Part, { p: browsTex(ex.b), x: p.look * 0.014, y: 0.066 + p.brow, z: 15e-4 }), /* @__PURE__ */ node(Part, { p: mouthTex(ex.m, p.vis), x: p.look * 0.016 + (side ? 0.012 : 0), y: -0.112, z: 1e-3 }), /* @__PURE__ */ node(Part, { p: accTex(c.who), z: 2e-3 })), hat && /* @__PURE__ */ node(Part, { p: hat, y: p.hat, x: side ? 0.01 : 0, z: 6e-3 }), p.sweat > 0.5 && !back && /* @__PURE__ */ node(Part, { p: sweatTex(), x: rx * 0.92, y: ry * 0.45 - drip, z: 8e-3 })))))))
  );
  setInkFlip(1);
  return el;
};

// src/engine/look/ink.ts
import * as THREE7 from "three";
import { Pass as Pass2, Effect as Effect2, EffectAttribute, BlendFunction as BlendFunction2 } from "postprocessing";
import { Uniform as Uniform2, Vector2 as Vector23, Vector3 as Vector33 } from "three";
var NOINK2 = 3;
var DEF = {
  // tuned for a small stage room (camera 1.5-10 m): 3.8 px near -> 2.9 px far (round 2: steadier ~3 px) at 1080x1920
  color: "#060508",
  strength: 1,
  widthNear: 3.8,
  widthFar: 2.9,
  distNear: 1.5,
  distFar: 14,
  creaseScale: 0.9,
  depthLo: 0.012,
  depthHi: 0.035,
  angleLo: 35,
  angleHi: 50,
  concaveGain: 0,
  // no lines on concave joins (floor/wall, baseboards); convex creases only
  farOpacity: 0.85,
  fadeNear: 18,
  fadeFar: 30
};
var FS_VERT2 = (
  /* glsl */
  `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`
);
var NORMAL_VERT = (
  /* glsl */
  `
#include <common>
uniform mat3 cutUv;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  vN = transformedNormal;
  vCut = (cutUv * vec3(uv, 1.0)).xy;
  #include <begin_vertex>
  #include <project_vertex>
  vV = mvPosition.xyz;
}`
);
var NORMAL_FRAG = (
  /* glsl */
  `
uniform sampler2D tCut;
uniform float cut;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  if (cut > 0.0 && texture2D(tCut, vCut).a < cut) discard;
  vec3 n;
  if (dot(vN, vN) < 1e-8) n = normalize(cross(dFdx(vV), dFdy(vV)));   // geometry without normals
  else n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);            // back faces of double-sided planes
  gl_FragColor = vec4(n, 1.0);
}`
);
var MASK_FRAG = (
  /* glsl */
  `
#include <packing>
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler2D tMainDepth;
uniform vec2 texel;
uniform float cNear;
uniform float cFar;
uniform float p00;
uniform float p11;
uniform float wNear;
uniform float wFar;
uniform float dNear;
uniform float dFar;
uniform float creaseScale;
uniform float depthLo;
uniform float depthHi;
uniform float cosLo;
uniform float cosHi;
uniform float concaveGain;
uniform float farOpacity;
uniform float fadeNear;
uniform float fadeFar;
uniform float strength;
uniform float useMain;
uniform float pxScale;   // output px per 1080x1920 px
uniform vec2 fogRange;   // scene fog near / far (m); far <= near = no fog tint
uniform float fogStart;  // ink stays pure black up to here (m), then tints toward the fog colour
varying vec2 vUv;

// pixel steps along x, y and both diagonals, and their length in px
const vec2 STEP[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, -1.0));
const float SLEN[4] = float[4](1.0, 1.0, 1.41421, 1.41421);
#define RMAX 7   // covers 5.0 px x pxScale 1.2 (+0.5 AA ramp)

// textureLod: explicit LOD inside loops (nearest-filtered targets, no derivatives needed)
float dist(sampler2D t, vec2 uv) { return -perspectiveDepthToViewZ(textureLod(t, uv, 0.0).x, cNear, cFar); }
vec3 viewPos(vec2 uv, float d) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / p00, n.y * d / p11, -d); }

// crease strength between this pixel (n0, P0) and a neighbour
float crease(vec3 n0, vec3 P0, float zc, vec2 uq, float zq) {
  vec4 nq = textureLod(tNormal, uq, 0.0);
  if (nq.a < 0.5 || abs(zq - zc) > zc * depthLo) return 0.0;       // sky / depth jump: not a crease
  float k = 1.0 - smoothstep(cosHi, cosLo, dot(n0, nq.xyz));
  if (dot(viewPos(uq, zq) - P0, n0) > 0.0) k *= concaveGain;        // neighbour in front of our tangent plane: concave
  return k;
}

void main() {
  vec4 nc = textureLod(tNormal, vUv, 0.0);
  if (nc.a < 0.5) { gl_FragColor = vec4(0.0); return; }          // sky / empty: ink lives on the near object only
  float zc = dist(tDepth, vUv);

  // characters, cards etc. (not in the world buffer) in front of this pixel: no world ink over them
  if (useMain > 0.5) {
    float zm = dist(tMainDepth, vUv);
    zm = min(zm, dist(tMainDepth, vUv + vec2(texel.x, 0.0)));
    zm = min(zm, dist(tMainDepth, vUv - vec2(texel.x, 0.0)));
    zm = min(zm, dist(tMainDepth, vUv + vec2(0.0, texel.y)));
    zm = min(zm, dist(tMainDepth, vUv - vec2(0.0, texel.y)));
    if (zm < zc * 0.985 - 0.03) { gl_FragColor = vec4(0.0); return; }
  }

  float t = clamp(log(zc / dNear) / log(dFar / dNear), 0.0, 1.0);
  float w = mix(wNear, wFar, t) * pxScale;           // silhouette line width (output px) at this distance, near side only
  float hc = 0.5 * w * creaseScale;                  // crease line half width (px), drawn on both faces
  float Wc = 1.0 / zc;
  vec3 n0 = nc.xyz;
  vec3 P0 = viewPos(vUv, zc);
  float eD = 0.0, eN = 0.0;
  for (int a = 0; a < 4; a++) {
    for (int r = 1; r <= RMAX; r++) {
      vec2 o = STEP[a] * texel * float(r);
      float d = (float(r) - 0.5) * SLEN[a];          // distance of this pixel's centre to an edge first seen at r
      float cw = clamp(w + 0.5 - d, 0.0, 1.0);       // continuous coverage -> no width popping, built-in AA
      float ch = clamp(hc + 0.5 - d, 0.0, 1.0);
      if (cw <= 0.0 && ch <= 0.0) break;
      float z1 = dist(tDepth, vUv - o), z2 = dist(tDepth, vUv + o);
      // depth jump: this pixel is in front of its neighbours (2nd difference of 1/z < 0; exactly 0 on planes)
      float s = (1.0 / z1 + 1.0 / z2 - 2.0 * Wc) / Wc;
      eD = max(eD, smoothstep(depthLo, depthHi, -s) * cw);
      // crease: normal turns towards a neighbour at the same depth
      if (ch > 0.0) eN = max(eN, max(crease(n0, P0, zc, vUv - o, z1), crease(n0, P0, zc, vUv + o, z2)) * ch);
    }
  }

  float ink = max(eD, eN) * strength * mix(1.0, farOpacity, t) * (1.0 - smoothstep(fadeNear, fadeFar, zc));
  float f0 = max(fogRange.x, fogStart);
  float fogK = fogRange.y > f0 ? clamp((zc - f0) / (fogRange.y - f0), 0.0, 1.0) : 0.0;
  gl_FragColor = vec4(ink, fogK, 0.0, 1.0);
}`
);
var COMP_FRAG2 = (
  /* glsl */
  `
uniform sampler2D inputBuffer;
uniform sampler2D tMask;
uniform sampler2D tNormal;
uniform vec2 texel;
uniform vec3 inkColor;
uniform vec3 fogColor;
uniform float fogInk;   // how far fully fogged ink moves toward the fog colour (0.3)
uniform int debug;
varying vec2 vUv;
float m(float x, float y) { return texture2D(tMask, vUv + vec2(x, y) * texel).r; }
void main() {
  float a = (4.0 * m(0.0, 0.0)
    + 2.0 * (m(1.0, 0.0) + m(-1.0, 0.0) + m(0.0, 1.0) + m(0.0, -1.0))
    + m(1.0, 1.0) + m(-1.0, 1.0) + m(1.0, -1.0) + m(-1.0, -1.0)) / 16.0;   // 1-2-1 tent = anti-aliasing
  vec4 c = texture2D(inputBuffer, vUv);
  if (debug == 1) { gl_FragColor = vec4(vec3(1.0 - a), 1.0); return; }               // mask only
  if (debug == 2) { gl_FragColor = vec4(texture2D(tNormal, vUv).xyz * 0.5 + 0.5, 1.0); return; } // world normals
  // blend in display (gamma) space like Canvas2D does for the character drawings: coverage -> darkness is linear
  // on screen, so the measured line widths equal the coverage widths (a linear-light blend reads ~30 % thinner)
  float fk = texture2D(tMask, vUv).g;                       // fog amount of the line (max over the AA footprint)
  fk = max(fk, max(texture2D(tMask, vUv + vec2(texel.x, 0.0)).g, texture2D(tMask, vUv - vec2(texel.x, 0.0)).g));
  fk = max(fk, max(texture2D(tMask, vUv + vec2(0.0, texel.y)).g, texture2D(tMask, vUv - vec2(0.0, texel.y)).g));
  vec3 inkC = mix(inkColor, fogColor, fk * fogInk);
  vec3 g = pow(max(c.rgb, 0.0), vec3(1.0 / 2.2));
  gl_FragColor = vec4(pow(mix(g, pow(inkC, vec3(1.0 / 2.2)), a), vec3(2.2)), c.a);
}`
);
var COPY_FRAG2 = (
  /* glsl */
  `
uniform sampler2D tSrc;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tSrc, vUv);
  #include <colorspace_fragment>
}`
);
var InkPass = class extends Pass2 {
  /** 0 = normal, 1 = show the ink mask, 2 = show the world normal buffer */
  debug = 0;
  world;
  cam;
  rt;
  maskRT;
  tmpRT;
  normalMat;
  maskMat;
  compMat;
  copyMat;
  fsScene = new THREE7.Scene();
  fsCam = new THREE7.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad;
  clearCol = new THREE7.Color();
  constructor(scene, camera, options = {}) {
    super("InkPass");
    const o = { ...DEF, ...options };
    this.world = scene;
    this.cam = camera;
    this.cam.layers.enable(NOINK2);
    this.needsSwap = false;
    this.needsDepthTexture = true;
    this.rt = new THREE7.WebGLRenderTarget(1, 1, {
      type: THREE7.HalfFloatType,
      minFilter: THREE7.NearestFilter,
      magFilter: THREE7.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      samples: 0,
      depthTexture: new THREE7.DepthTexture(1, 1, THREE7.UnsignedIntType)
    });
    this.maskRT = new THREE7.WebGLRenderTarget(1, 1, {
      type: THREE7.UnsignedByteType,
      minFilter: THREE7.NearestFilter,
      magFilter: THREE7.NearestFilter,
      generateMipmaps: false,
      depthBuffer: false
    });
    this.tmpRT = new THREE7.WebGLRenderTarget(1, 1, {
      type: THREE7.HalfFloatType,
      minFilter: THREE7.LinearFilter,
      magFilter: THREE7.LinearFilter,
      generateMipmaps: false,
      depthBuffer: false
    });
    this.normalMat = new THREE7.ShaderMaterial({
      vertexShader: NORMAL_VERT,
      fragmentShader: NORMAL_FRAG,
      side: THREE7.DoubleSide,
      uniforms: { tCut: { value: null }, cut: { value: 0 }, cutUv: { value: new THREE7.Matrix3() } }
    });
    this.normalMat.onBeforeRender = (_r, _s, _c, _g, object, group) => {
      const mat2 = object.material;
      const gi = group?.materialIndex ?? 0;
      const src = Array.isArray(mat2) ? mat2[gi] : mat2;
      const u = this.normalMat.uniforms;
      const map = src && src.alphaTest > 0 ? src.map : null;
      u.tCut.value = map;
      u.cut.value = map ? src.alphaTest : 0;
      if (map) {
        map.updateMatrix();
        u.cutUv.value.copy(map.matrix);
      }
      this.normalMat.uniformsNeedUpdate = true;
    };
    const fs = (fragmentShader, uniforms) => new THREE7.ShaderMaterial({ vertexShader: FS_VERT2, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const texel = new THREE7.Vector2(1, 1);
    this.maskMat = fs(MASK_FRAG, {
      tNormal: { value: this.rt.texture },
      tDepth: { value: this.rt.depthTexture },
      tMainDepth: { value: null },
      texel: { value: texel },
      cNear: { value: 0.2 },
      cFar: { value: 1500 },
      p00: { value: 1 },
      p11: { value: 1 },
      wNear: { value: o.widthNear },
      wFar: { value: o.widthFar },
      dNear: { value: o.distNear },
      dFar: { value: o.distFar },
      creaseScale: { value: o.creaseScale },
      depthLo: { value: o.depthLo },
      depthHi: { value: o.depthHi },
      cosLo: { value: Math.cos(o.angleLo * Math.PI / 180) },
      cosHi: { value: Math.cos(o.angleHi * Math.PI / 180) },
      concaveGain: { value: o.concaveGain },
      farOpacity: { value: o.farOpacity },
      fadeNear: { value: o.fadeNear },
      fadeFar: { value: o.fadeFar },
      strength: { value: o.strength },
      useMain: { value: 0 },
      pxScale: { value: 1 },
      fogRange: { value: new THREE7.Vector2(0, 0) },
      fogStart: { value: 6 }
    });
    this.compMat = fs(COMP_FRAG2, {
      inputBuffer: { value: null },
      tMask: { value: this.maskRT.texture },
      tNormal: { value: this.rt.texture },
      texel: { value: texel },
      inkColor: { value: new THREE7.Color(o.color) },
      debug: { value: 0 },
      fogColor: { value: new THREE7.Color() },
      fogInk: { value: 0.3 }
    });
    this.copyMat = fs(COPY_FRAG2, { tSrc: { value: this.tmpRT.texture } });
    this.quad = new THREE7.Mesh(new THREE7.PlaneGeometry(2, 2), this.maskMat);
    this.quad.frustumCulled = false;
    this.fsScene.add(this.quad);
  }
  /** live tuning, e.g. ink.set({ widthNear: 4.2, concaveGain: 0.5 }) */
  set(options) {
    const u = this.maskMat.uniforms;
    const map = [
      ["widthNear", "wNear"],
      ["widthFar", "wFar"],
      ["distNear", "dNear"],
      ["distFar", "dFar"],
      ["creaseScale", "creaseScale"],
      ["depthLo", "depthLo"],
      ["depthHi", "depthHi"],
      ["concaveGain", "concaveGain"],
      ["farOpacity", "farOpacity"],
      ["fadeNear", "fadeNear"],
      ["fadeFar", "fadeFar"],
      ["strength", "strength"]
    ];
    for (const [k, n] of map) if (options[k] !== void 0) u[n].value = options[k];
    if (options.angleLo !== void 0) u.cosLo.value = Math.cos(options.angleLo * Math.PI / 180);
    if (options.angleHi !== void 0) u.cosHi.value = Math.cos(options.angleHi * Math.PI / 180);
    if (options.color !== void 0) this.compMat.uniforms.inkColor.value.set(options.color);
  }
  setDepthTexture(depthTexture) {
    this.maskMat.uniforms.tMainDepth.value = depthTexture ?? null;
    this.maskMat.uniforms.useMain.value = depthTexture ? 1 : 0;
  }
  setSize(width, height) {
    this.rt.setSize(width, height);
    this.maskRT.setSize(width, height);
    this.tmpRT.setSize(width, height);
    this.maskMat.uniforms.texel.value.set(1 / width, 1 / height);
    this.maskMat.uniforms.pxScale.value = height / 1920;
  }
  render(renderer, inputBuffer) {
    const scene = this.world, cam = this.cam;
    const autoClear = renderer.autoClear, shadowAuto = renderer.shadowMap.autoUpdate;
    const mask = cam.layers.mask, override = scene.overrideMaterial, background = scene.background;
    renderer.getClearColor(this.clearCol);
    const clearAlpha = renderer.getClearAlpha();
    renderer.autoClear = false;
    noInkFallback(scene);
    cam.layers.disable(NOINK2);
    scene.overrideMaterial = this.normalMat;
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(this.rt);
    renderer.clear(true, true, false);
    renderer.render(scene, cam);
    cam.layers.mask = mask;
    scene.overrideMaterial = override;
    scene.background = background;
    renderer.shadowMap.autoUpdate = shadowAuto;
    renderer.setClearColor(this.clearCol, clearAlpha);
    const u = this.maskMat.uniforms, e = cam.projectionMatrix.elements;
    u.cNear.value = cam.near;
    u.cFar.value = cam.far;
    u.p00.value = e[0];
    u.p11.value = e[5];
    const fog = scene.fog;
    if (fog && fog.isFog) {
      u.fogRange.value.set(fog.near, fog.far);
      this.compMat.uniforms.fogColor.value.copy(fog.color);
    } else u.fogRange.value.set(0, 0);
    this.quad.material = this.maskMat;
    renderer.setRenderTarget(this.maskRT);
    renderer.render(this.fsScene, this.fsCam);
    this.compMat.uniforms.inputBuffer.value = inputBuffer.texture;
    this.compMat.uniforms.debug.value = this.debug;
    this.quad.material = this.compMat;
    renderer.setRenderTarget(this.tmpRT);
    renderer.render(this.fsScene, this.fsCam);
    this.quad.material = this.copyMat;
    renderer.setRenderTarget(this.renderToScreen ? null : inputBuffer);
    renderer.render(this.fsScene, this.fsCam);
    renderer.autoClear = autoClear;
  }
  dispose() {
    this.rt.depthTexture?.dispose();
    this.rt.dispose();
    this.maskRT.dispose();
    this.tmpRT.dispose();
    this.normalMat.dispose();
    this.maskMat.dispose();
    this.compMat.dispose();
    this.copyMat.dispose();
    this.quad.geometry.dispose();
  }
};
function noInkFallback(root) {
  const cards = [];
  root.traverse((o) => {
    const m = o;
    if (!(m.isMesh || o.isSprite || o.isPoints || o.isLine)) return;
    if (o.layers.mask === 1 << NOINK2) return;
    const mats2 = Array.isArray(m.material) ? m.material : [m.material];
    const sprite = o.isSprite || o.isPoints || o.isLine;
    const noDepth = mats2.some((x) => x && x.depthWrite === false);
    const cut = mats2.some((x) => x && x.alphaTest > 0 && !!x.map);
    if (sprite || noDepth || cut) o.layers.set(NOINK2);
    if (cut) cards.push(o);
  });
  for (const c of cards) {
    const p = c.parent;
    if (!p) continue;
    const meshes = p.children.filter((k) => k.isMesh);
    if (meshes.length <= 3) for (const k of meshes) k.layers.set(NOINK2);
  }
}
var lensFrag = (
  /* glsl */
  `
uniform float focus;      // focus distance along the view axis (m)
uniform float cInf;       // blur-disc radius (px at 1080x1920) of things at infinity; 0 = off
uniform float nearScale;  // extra blur for things in front of the focus plane
uniform float maxCoC;     // px at 1080x1920
uniform float farDim;     // darken things far behind the focus plane (0..1), applied in the main stage only
#define GOLDEN 2.39996323

float cocAt(float d, float s) {               // signed CoC radius in output px
  float c = cInf * s * (1.0 - focus / max(d, 1e-3));
  if (c < 0.0) c *= nearScale;
  return clamp(c, -maxCoC * s, maxCoC * s);
}
float distAt(vec2 uv) { return -getViewZ(readDepth(uv)); }

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (cInf < 0.25) { outputColor = inputColor; return; }
  float s = resolution.y / 1920.0;             // output px per 1080x1920 px
  float d0 = -getViewZ(depth);
  float r0 = abs(cocAt(d0, s));
  float R = r0 * SPREAD;
  vec3 acc = inputColor.rgb; float wsum = 1.0;
  if (R > 0.5) {
    for (int i = 0; i < TAPS; i++) {
      float rr = sqrt((float(i) + 0.5) / float(TAPS)) * R;
      float a = float(i) * GOLDEN + ROT;
      vec2 suv = uv + vec2(cos(a), sin(a)) * rr * texelSize;
      float ds = distAt(suv);
      float rs = abs(cocAt(ds, s)) * SPREAD;
      if (ds > d0) rs = min(rs, R);            // background never bleeds over a nearer pixel
      float w = clamp(rs - rr + 0.5, 0.0, 1.0); // does the sample's disc reach us?
      acc += texture2D(inputBuffer, suv).rgb * w; wsum += w;
    }
  }
  vec3 col = acc / wsum;
#if NEAR_TAPS > 0
  float M = maxCoC * s;
  vec3 fg = vec3(0.0); float fw = 0.0, cov = 0.0;
  for (int i = 0; i < NEAR_TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * M;
    if (rr <= R) continue;                      // already covered by the disc gather
    float a = float(i) * GOLDEN + 1.0;
    vec2 suv = uv + vec2(cos(a), sin(a)) * rr * texelSize;
    float ds = distAt(suv);
    if (ds >= d0 * 0.97) continue;              // only things in front of us
    float rs = abs(cocAt(ds, s));
    float w = clamp(rs - rr + 0.5, 0.0, 1.0);
    fg += texture2D(inputBuffer, suv).rgb * w; fw += w;
    cov += w * (M * M) / max(rs * rs, 1.0);
  }
  if (fw > 0.0) col = mix(col, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));
#endif
  col *= 1.0 - farDim * smoothstep(1.4, 2.6, d0 / max(focus, 1e-3));
  outputColor = vec4(col, inputColor.a);
}`
);
var PRE = { taps: 16, spread: 0.287, nearTaps: 0, rot: 0.61 };
var MAIN = { taps: 48, spread: 0.958, nearTaps: 16, rot: 0 };
var LensBlurEffect = class extends Effect2 {
  constructor({ maxCoC = 24, nearScale = 1.2, stage = MAIN } = {}) {
    super("LensBlurEffect", lensFrag, {
      blendFunction: BlendFunction2.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      defines: /* @__PURE__ */ new Map([
        ["TAPS", String(stage.taps)],
        ["SPREAD", stage.spread.toFixed(4)],
        ["NEAR_TAPS", String(stage.nearTaps)],
        ["ROT", stage.rot.toFixed(4)]
      ]),
      uniforms: /* @__PURE__ */ new Map([
        ["focus", new Uniform2(10)],
        ["cInf", new Uniform2(0)],
        ["nearScale", new Uniform2(nearScale)],
        ["maxCoC", new Uniform2(maxCoC)],
        ["farDim", new Uniform2(0)]
      ])
    });
  }
  set focus(v) {
    this.uniforms.get("focus").value = v;
  }
  get focus() {
    return this.uniforms.get("focus").value;
  }
  set cInf(v) {
    this.uniforms.get("cInf").value = v;
  }
  get cInf() {
    return this.uniforms.get("cInf").value;
  }
};
var LensBlur = class {
  pre;
  main;
  constructor({ maxCoC = 24, nearScale = 1.2 } = {}) {
    this.pre = new LensBlurEffect({ maxCoC, nearScale, stage: PRE });
    this.main = new LensBlurEffect({ maxCoC, nearScale, stage: MAIN });
  }
  set focus(v) {
    this.pre.focus = v;
    this.main.focus = v;
  }
  set cInf(v) {
    this.pre.cInf = v;
    this.main.cInf = v;
  }
  set farDim(v) {
    this.main.uniforms.get("farDim").value = v;
  }
  dispose() {
    this.pre.dispose();
    this.main.dispose();
  }
};
var gradeFrag = (
  /* glsl */
  `
uniform float gradeKy[7];
uniform float gradeKm[7];
uniform vec3 gradeSat;      // x = shadows, y = mids, z = highlights
uniform vec3 gradeTintS;    // zero-luma RGB offsets (sRGB-encoded units)
uniform vec3 gradeTintM;
uniform vec3 gradeTintH;
uniform vec2 gradeVig;      // x = strength k, y = start radius r0
uniform float gradeAmount;
uniform vec3 gradeBlack;   // display-referred black point (output = black + c * (1 - black))

vec3 gradeEncode(vec3 c) {   // linear -> sRGB
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
vec3 gradeDecode(vec3 c) {   // sRGB -> linear
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
float gradeHermite(float v, float x0, float x1, float y0, float y1, float m0, float m1) {
  float h = x1 - x0, t = (v - x0) / h, t2 = t * t, t3 = t2 * t;
  return (2.0 * t3 - 3.0 * t2 + 1.0) * y0 + (t3 - 2.0 * t2 + t) * h * m0 + (-2.0 * t3 + 3.0 * t2) * y1 + (t3 - t2) * h * m1;
}
float gradeCurve(float v) {
  v = clamp(v, 0.0, 1.0);
  if (v < 0.1)  return gradeHermite(v, 0.0, 0.1, gradeKy[0], gradeKy[1], gradeKm[0], gradeKm[1]);
  if (v < 0.25) return gradeHermite(v, 0.1, 0.25, gradeKy[1], gradeKy[2], gradeKm[1], gradeKm[2]);
  if (v < 0.5)  return gradeHermite(v, 0.25, 0.5, gradeKy[2], gradeKy[3], gradeKm[2], gradeKm[3]);
  if (v < 0.75) return gradeHermite(v, 0.5, 0.75, gradeKy[3], gradeKy[4], gradeKm[3], gradeKm[4]);
  if (v < 0.9)  return gradeHermite(v, 0.75, 0.9, gradeKy[4], gradeKy[5], gradeKm[4], gradeKm[5]);
  return gradeHermite(v, 0.9, 1.0, gradeKy[5], gradeKy[6], gradeKm[5], gradeKm[6]);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 src = gradeEncode(inputColor.rgb);
  vec3 c = vec3(gradeCurve(src.r), gradeCurve(src.g), gradeCurve(src.b));
  const vec3 W = vec3(0.2126, 0.7152, 0.0722);
  float y = dot(c, W);
  float wS = 1.0 - smoothstep(0.0, 0.55, y);
  float wH = smoothstep(0.45, 1.0, y);
  float wM = 1.0 - wS - wH;
  float s = gradeSat.y + (gradeSat.x - gradeSat.y) * wS + (gradeSat.z - gradeSat.y) * wH;
  c = vec3(y) + s * (c - vec3(y));
  c += wS * gradeTintS + wM * gradeTintM + wH * gradeTintH;
  vec2 p = uv * 2.0 - 1.0;
  float r = length(p) * 0.70710678;
  c *= 1.0 - gradeVig.x * smoothstep(gradeVig.y, 1.0, r);
  c = clamp(c, 0.0, 1.0);
  c = gradeBlack + c * (1.0 - gradeBlack);
  outputColor = vec4(gradeDecode(mix(src, c, gradeAmount)), inputColor.a);
}`
);
var E_CB = [0, -0.18733, 1.8556];
var E_CR = [1.5748, -0.46813, 0];
var tintRGB = (cb, cr) => new Vector33(cb * E_CB[0] + cr * E_CR[0], cb * E_CB[1] + cr * E_CR[1], cb * E_CB[2] + cr * E_CR[2]);
var KX = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
function monoTangents(ky) {
  const n = KX.length, h = [], d = [], m = new Array(n).fill(0);
  for (let k = 0; k < n - 1; k++) {
    h.push(KX[k + 1] - KX[k]);
    d.push((ky[k + 1] - ky[k]) / h[k]);
  }
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let k = 1; k < n - 1; k++) {
    if (d[k - 1] * d[k] <= 0) {
      m[k] = 0;
      continue;
    }
    const w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1];
    m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k]);
  }
  return m;
}
var GradeEffect = class extends Effect2 {
  constructor(p, amount = 1) {
    super("GradeEffect", gradeFrag, {
      blendFunction: BlendFunction2.NORMAL,
      uniforms: /* @__PURE__ */ new Map([
        ["gradeKy", new Uniform2(p.ky.slice())],
        ["gradeKm", new Uniform2(monoTangents(p.ky))],
        ["gradeSat", new Uniform2(new Vector33(...p.sat))],
        ["gradeTintS", new Uniform2(tintRGB(...p.tintS))],
        ["gradeTintM", new Uniform2(tintRGB(...p.tintM))],
        ["gradeTintH", new Uniform2(tintRGB(...p.tintH))],
        ["gradeVig", new Uniform2(new Vector23(...p.vig))],
        ["gradeAmount", new Uniform2(amount)],
        ["gradeBlack", new Uniform2(new Vector33(0, 0, 0))]
      ])
    });
  }
  /** switch preset per shot (day <-> golden) or blend two presets during a crossfade/time-of-day change */
  set(p, q, t = 0) {
    const L = (a, b) => a + (b - a) * t;
    const r = q ? {
      ky: p.ky.map((v, i) => L(v, q.ky[i])),
      sat: [L(p.sat[0], q.sat[0]), L(p.sat[1], q.sat[1]), L(p.sat[2], q.sat[2])],
      tintS: [L(p.tintS[0], q.tintS[0]), L(p.tintS[1], q.tintS[1])],
      tintM: [L(p.tintM[0], q.tintM[0]), L(p.tintM[1], q.tintM[1])],
      tintH: [L(p.tintH[0], q.tintH[0]), L(p.tintH[1], q.tintH[1])],
      vig: [L(p.vig[0], q.vig[0]), L(p.vig[1], q.vig[1])]
    } : p;
    const u = this.uniforms;
    u.get("gradeKy").value = r.ky.slice();
    u.get("gradeKm").value = monoTangents(r.ky);
    u.get("gradeSat").value.set(...r.sat);
    u.get("gradeTintS").value = tintRGB(...r.tintS);
    u.get("gradeTintM").value = tintRGB(...r.tintM);
    u.get("gradeTintH").value = tintRGB(...r.tintH);
    u.get("gradeVig").value.set(...r.vig);
  }
  set black(v) {
    this.uniforms.get("gradeBlack").value.set(...v);
  }
  get amount() {
    return this.uniforms.get("gradeAmount").value;
  }
  set amount(v) {
    this.uniforms.get("gradeAmount").value = v;
  }
};
export {
  AOPass,
  Character,
  ColourEffect,
  GradeEffect,
  InkPass,
  LOOKS,
  LOOK_BLACK,
  LOOK_BLOOM,
  LOOK_COLOUR,
  LOOK_DOF,
  LOOK_GRADE,
  LOOK_LIGHT,
  LOOK_NOISE,
  LOOK_PREM,
  LensBlur,
  NOINK2 as NOINK,
  PREM,
  SHAPES,
  SK,
  shoulderFor,
  computePose,
  noInkFallback,
  setCharTint,
  setFaceLight,
  withCardTree
};
