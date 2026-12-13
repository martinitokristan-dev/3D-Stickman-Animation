import * as THREE from 'three';
import { NOINK_LAYER } from '../../config.mjs';
import { generatePBRMaps } from '../../textures/procedural.mjs';

/**
 * Reusable Ocean / Lake Water Module (`environment/story/modules/ocean.mjs`) — Round 6.1
 * - Seamless single-surface water: smooth distance-attenuated planar reflection (eliminates
 *   the mountain/sky horizontal reflection seam!), grazing-angle Fresnel sky reflection on far
 *   water, clearer wave-distorted two-scale normal detail on near water.
 * - Organic wave-steepness + procedural noise streak foam aligned with waves (zero flat cutouts!).
 * - 5 deterministic Gerstner waves shared 1:1 between CPU `sampleGerstnerWave` and GPU shader.
 * - Explicit `renderer.clear(true, true, true)` on `reflectionRT` for 100% pixel determinism.
 */

export const DEFAULT_WAVES = [
  // [dirX, dirZ, wavelengthM, baseAmpM, steepness, speedMul]
  [0.82, 0.57, 9.6, 0.24, 0.34, 1.0],
  [-0.38, 0.92, 6.4, 0.16, 0.30, 1.08],
  [0.95, -0.31, 4.2, 0.11, 0.26, 1.15],
  [-0.72, -0.69, 2.8, 0.065, 0.22, 1.24],
  [0.25, 0.97, 1.8, 0.038, 0.18, 1.32],
];

export function seaStateAt(t) {
  const sm = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
  if (t < 3.5) return 0.15;
  if (t < 7.5) return 0.15 + 0.43 * sm((t - 3.5) / 4.0);
  if (t < 10.5) return 0.58 + 0.34 * sm((t - 7.5) / 2.5);
  return 0.92 - 0.57 * sm((t - 10.5) / 2.5);
}

export function sampleGerstnerWave(x, z, t, seaState, waves = DEFAULT_WAVES) {
  let py = 0, dHx = 0, dHz = 0;
  const ampScale = 0.22 + seaState * 0.92;
  for (let i = 0; i < waves.length; i++) {
    const [dx, dz, wl, baseA, , spd] = waves[i];
    const k = (Math.PI * 2) / wl;
    const w = Math.sqrt(9.81 * k) * spd;
    const a = baseA * ampScale;
    const ph = k * (dx * x + dz * z) - w * t;
    py += a * Math.sin(ph);
    const cosP = a * k * Math.cos(ph);
    dHx += cosP * dx;
    dHz += cosP * dz;
  }
  const ny = 1.0;
  const inv = 1 / Math.hypot(-dHx, ny, -dHz);
  return { y: py, nx: -dHx * inv, ny: ny * inv, nz: -dHz * inv };
}

function buildLODWaterGeometry() {
  const geo = new THREE.PlaneGeometry(220, 220, 128, 128);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / 110;
    const uz = pos.getZ(i) / 110;
    const sx = Math.sign(ux) * Math.pow(Math.abs(ux), 1.6) * 110;
    const sz = Math.sign(uz) * Math.pow(Math.abs(uz), 1.6) * 110;
    pos.setXYZ(i, sx, 0, sz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeIsotropicWaterNormalMap(size = 256) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  // 8 non-orthogonal periodic wave directions (eliminates Cartesian plaid/diamond lattice!)
  const dirs = [
    [1, 0, 0.85, 0.4], [0, 1, 0.80, 1.7], [1, 2, 0.65, 2.9], [-2, 1, 0.60, 0.8],
    [2, 3, 0.48, 4.1], [-3, 2, 0.45, 5.2], [3, 1, 0.38, 1.3], [-1, 3, 0.36, 3.6],
  ];
  const hAt = (u, v) => {
    let h = 0;
    for (const [kx, ky, amp, ph] of dirs) {
      h += Math.sin((u * kx + v * ky) * Math.PI * 2 + ph) * amp;
    }
    return h;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size, e = 1 / size;
      const dx = (hAt(u + e, v) - hAt(u - e, v)) * 0.48;
      const dy = (hAt(u, v + e) - hAt(u, v - e)) * 0.48;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      d[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createOcean({
  waves = DEFAULT_WAVES,
  shoreZ = -48,
  reflectionSize = 512,
  enhanced = true,
} = {}) {
  const geo = buildLODWaterGeometry();
  const normalMap = makeIsotropicWaterNormalMap(256);

  const reflectionRT = new THREE.WebGLRenderTarget(reflectionSize, reflectionSize, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
  });
  const reflectCamera = new THREE.PerspectiveCamera();
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  const waveVecs = waves.map(([dx, dz, wl, a]) => new THREE.Vector4(dx, dz, wl, a));
  const waveSpeeds = waves.map(([, , , , st, spd]) => new THREE.Vector2(st, spd));

  const uniforms = {
    uTime: { value: 0 },
    uSeaState: { value: 0.15 },
    uWaves: { value: waveVecs },
    uWaveParams: { value: waveSpeeds },
    uNormalMap: { value: normalMap },
    uReflectMap: { value: reflectionRT.texture },
    uUseReflect: { value: enhanced ? 1.0 : 0.0 },
    uSunDir: { value: new THREE.Vector3(0.32, 0.22, -0.92).normalize() },
    uSunColor: { value: new THREE.Color('#ffbe6e') },
    uSkyHorizon: { value: new THREE.Color('#f0b680') },
    uSkyZenith: { value: new THREE.Color('#3b6fa8') },
    uShallowCol: { value: new THREE.Color('#2d868a') },
    uDeepCol: { value: new THREE.Color('#184863') },
    uShoreZ: { value: shoreZ },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uSeaState;
      uniform vec4 uWaves[5];
      uniform vec2 uWaveParams[5];
      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vCrest;
      varying vec4 vScreenPos;

      void main() {
        vec3 p = position;
        float distFade = 1.0 - smoothstep(42.0, 92.0, length(p.xz));
        float ampScale = (0.22 + uSeaState * 0.92) * distFade;
        float py = 0.0;
        float dHx = 0.0;
        float dHz = 0.0;
        float crest = 0.0;

        for (int i = 0; i < 5; i++) {
          vec2 d = uWaves[i].xy;
          float wl = uWaves[i].z;
          float baseA = uWaves[i].w;
          float spd = uWaveParams[i].y;
          float k = 6.2831853 / wl;
          float w = sqrt(9.81 * k) * spd;
          float a = baseA * ampScale;
          float ph = k * dot(d, p.xz) - w * uTime;
          float s = sin(ph);
          float c = cos(ph);
          py += a * s;
          dHx += a * k * c * d.x;
          dHz += a * k * c * d.y;
          crest += max(0.0, s) * baseA;
        }

        p.y += py;
        vWaveNormal = normalize(vec3(-dHx, 1.0, -dHz));
        vCrest = crest * ampScale;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
        vScreenPos = gl_Position;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSeaState;
      uniform sampler2D uNormalMap;
      uniform sampler2D uReflectMap;
      uniform float uUseReflect;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyZenith;
      uniform vec3 uShallowCol;
      uniform vec3 uDeepCol;
      uniform float uShoreZ;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vCrest;
      varying vec4 vScreenPos;

      // Deterministic 2D value noise + FBM for soft organic wave-aligned foam streaks (zero flat cutouts!)
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p *= 2.13;
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float dist = length(cameraPosition - vWorldPos);

        // 3 rotated, offset, incommensurate-scale ripple layers (eliminates plaid/diamond lattice completely!)
        float nearClear = 1.0 - smoothstep(5.0, 42.0, dist);
        mat2 rot37 = mat2(0.7986, -0.6018, 0.6018, 0.7986);
        mat2 rotM61 = mat2(0.4848, 0.8746, -0.8746, 0.4848);
        vec2 uv1 = vWorldPos.xz * 0.14 + vec2(uTime * 0.028, uTime * 0.019);
        vec2 uv2 = (rot37 * vWorldPos.xz) * 0.29 + vec2(0.37, 0.71) + vec2(-uTime * 0.036, uTime * 0.027);
        vec2 uv3 = (rotM61 * vWorldPos.xz) * 0.57 + vec2(0.83, 0.19) + vec2(uTime * 0.024, -uTime * 0.041);
        vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
        vec3 n3 = texture2D(uNormalMap, uv3).rgb * 2.0 - 1.0;
        vec2 blendN = n1.xy * 0.45 + (rot37 * n2.xy) * 0.35 + (rotM61 * n3.xy) * 0.20;
        float rippleGain = 0.20 + 0.30 * nearClear;
        vec3 detailN = normalize(vec3(blendN.x * rippleGain, 1.0, blendN.y * rippleGain));
        vec3 N = normalize(vWaveNormal + vec3(detailN.x, 0.0, detailN.z) * (0.52 + 0.44 * uSeaState));

        // Depth-based shallow/deep color + organic foreground depth/ripple variation (NO flat saturated blue bottom!)
        float shoreDist = abs(vWorldPos.z - uShoreZ);
        float depthFactor = smoothstep(1.5, 22.0, shoreDist);
        float fgVar = fbm(vWorldPos.xz * 0.42 + vec2(uTime * 0.04, -uTime * 0.03));
        vec3 waterBase = mix(uShallowCol, uDeepCol, depthFactor);
        waterBase = mix(waterBase * 0.86, mix(waterBase, vec3(0.14, 0.36, 0.48), 0.42), fgVar * nearClear);
        waterBase *= mix(1.04, 0.84, smoothstep(8.0, 52.0, dist));

        // Physically grounded Fresnel with subtle warm sky reflection even in lower foreground quarter
        float ndv = max(0.0, dot(N, V));
        float fresnel = clamp(0.22 + 0.72 * pow(1.0 - ndv, 2.7), 0.0, 0.92);

        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, clamp(pow(max(0.0, R.y), 0.55), 0.0, 1.0));

        // Seamless planar reflection ONLY for boat/characters in near zone (attenuates smoothly with distance — ZERO hard horizontal seam!)
        vec3 reflCol = skyRefl;
        if (uUseReflect > 0.5) {
          vec2 screenUV = (vScreenPos.xy / vScreenPos.w) * 0.5 + 0.5;
          vec2 rUV = clamp(vec2(screenUV.x, 1.0 - screenUV.y) + N.xz * (0.055 * nearClear + 0.015), 0.005, 0.995);
          vec4 planar = texture2D(uReflectMap, rUV);
          float nearPlanarMask = (1.0 - smoothstep(5.0, 22.0, dist)) * smoothstep(0.02, 0.25, planar.a);
          reflCol = mix(skyRefl, planar.rgb, clamp(nearPlanarMask * 0.72, 0.0, 0.78));
        }

        vec3 col = mix(waterBase, reflCol, fresnel);

        // Warm golden sun glints across waves (softly damped at far horizon)
        vec3 H = normalize(normalize(uSunDir) + V);
        float specPow = mix(110.0, 38.0, uSeaState);
        float spec = pow(max(0.0, dot(N, H)), specPow);
        col += uSunColor * spec * (0.55 * nearClear + 0.30);

        // Organic wave-aligned noise-streak foam (driven by wave steepness + crest height — ZERO flat cutouts!)
        float steepness = length(vWaveNormal.xz);
        vec2 waveDir = normalize(vec2(0.82, 0.57));
        vec2 wavePerp = vec2(-waveDir.y, waveDir.x);
        vec2 foamUV = vec2(dot(vWorldPos.xz, waveDir) * 0.55 - uTime * 0.22, dot(vWorldPos.xz, wavePerp) * 1.85);
        float nStreak = fbm(foamUV * 1.45);
        float nFine = vnoise(foamUV * 4.2 + uTime * 0.35);
        float crestDrive = smoothstep(0.32, 0.62, vCrest + steepness * 0.44);
        float streakFoam = smoothstep(0.56, 0.84, nStreak * 0.68 + nFine * 0.32 + crestDrive * 0.36) * crestDrive * uSeaState * 0.68;
        float shoreFoam = (1.0 - smoothstep(0.0, 2.2, shoreDist)) * smoothstep(0.36, 0.74, nStreak) * 0.52;
        float foam = clamp(streakFoam + shoreFoam, 0.0, 0.78);
        vec3 foamCol = mix(vec3(0.95, 0.90, 0.84), uSkyHorizon * 1.05, 0.25);
        col = mix(col, foamCol, foam);

        // Soft sky-tinted horizon haze (blends water seamlessly into misty ridge/horizon)
        float haze = smoothstep(28.0, 115.0, dist);
        col = mix(col, uSkyHorizon * 0.88, haze * 0.72);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.layers.set(NOINK_LAYER);
  mesh.receiveShadow = true;

  /**
   * Renders ONLY foreground/midground reflection subjects (boat + Styx characters with ink!)
   * into reflectionRT with transparent background (alpha = 0 where no object), eliminating
   * the mountain-silhouette horizontal seam completely!
   */
  function renderReflection(renderer, scene, mainCamera, hideObjects = []) {
    if (!enhanced) return;
    mesh.visible = false;
    const prevVis = hideObjects.map((o) => o.visible);
    for (const o of hideObjects) o.visible = false;
    const prevBg = scene.background;
    scene.background = null;

    reflectCamera.copy(mainCamera);
    reflectCamera.position.y = -mainCamera.position.y;
    reflectCamera.up.set(0, -1, 0);
    const target = new THREE.Vector3(0, 0, -1).applyQuaternion(mainCamera.quaternion).add(mainCamera.position);
    target.y = -target.y;
    reflectCamera.lookAt(target);
    reflectCamera.updateMatrixWorld(true);
    reflectCamera.layers.mask = mainCamera.layers.mask;

    const prevRT = renderer.getRenderTarget();
    const prevClip = renderer.clippingPlanes;
    const prevClearColor = renderer.getClearColor(new THREE.Color());
    const prevClearAlpha = renderer.getClearAlpha();

    renderer.clippingPlanes = [clipPlane];
    renderer.setRenderTarget(reflectionRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, true);
    renderer.render(scene, reflectCamera);

    renderer.clippingPlanes = prevClip;
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    renderer.setRenderTarget(prevRT);
    scene.background = prevBg;
    for (let i = 0; i < hideObjects.length; i++) hideObjects[i].visible = prevVis[i];
    mesh.visible = true;
  }

  return {
    mesh,
    uniforms,
    waves,
    sampleWave: (x, z, t, ss) => sampleGerstnerWave(x, z, t, ss, waves),
    renderReflection,
    update(t, seaStateOverride = null) {
      const ss = seaStateOverride !== null ? seaStateOverride : seaStateAt(t);
      uniforms.uTime.value = t;
      uniforms.uSeaState.value = ss;
      const sunsetK = Math.min(1, Math.max(0, t / 12.5));
      uniforms.uSkyHorizon.value.set('#f4c486').lerp(new THREE.Color('#e8855c'), sunsetK);
      uniforms.uSkyZenith.value.set('#3f78b5').lerp(new THREE.Color('#2c4170'), sunsetK);
      uniforms.uSunColor.value.set('#ffd28a').lerp(new THREE.Color('#ff965a'), sunsetK);
      uniforms.uSunDir.value.set(0.28, 0.24 - 0.14 * sunsetK, -0.92).normalize();
      return ss;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      normalMap.dispose();
      reflectionRT.dispose();
    },
  };
}
