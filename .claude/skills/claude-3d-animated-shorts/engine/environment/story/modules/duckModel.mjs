import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOINK_LAYER } from '../../config.mjs';

/**
 * Reusable Toon Duck Geometry & Material Builder (ADDENDUM R5 §4–6).
 * - Near LOD: <= 800 triangles (sculpted body, neck, head, curved orange bill, expressive eyes,
 *   flappable wings, upturned tail, webbed feet — all vertex-colored into one merged BufferGeometry
 *   for single-drawcall InstancedMesh rendering!).
 * - Far LOD: <= 200 triangles (lightweight silhouette with same vertex colors).
 * - Distance-faded back-face ink hull ShaderMaterial: crisp Styx-matching outline up close,
 *   smoothly fades thickness & opacity with camera distance so far flocks never become black blobs!
 * - Scale: 1.5x real duck size (~0.52m long, ~0.46m tall) so ducks read clearly in 9:16 portrait frames.
 */

function colorizeGeo(geo, hex, partId = 0) {
  // Keep smooth vertex normals computed BEFORE toNonIndexed() so back-face ink hull stays 100% solid & crack-free!
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  const count = nonIndexed.attributes.position.count;
  const col = new THREE.Color(hex);
  const colors = new Float32Array(count * 3);
  const partAttr = new Float32Array(count); // 0=body, 1=leftWing, 2=rightWing, 3=head/bill
  for (let i = 0; i < count; i++) {
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
    partAttr[i] = partId;
  }
  nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  nonIndexed.setAttribute('aPart', new THREE.BufferAttribute(partAttr, 1));
  if (nonIndexed.attributes.uv) nonIndexed.deleteAttribute('uv');
  return nonIndexed;
}

function transformed(geo, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0 } = {}) {
  const g = geo.clone();
  g.scale(sx, sy, sz);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

/**
 * Builds merged Near LOD (<= 800 tris) and Far LOD (<= 200 tris) toon duck geometries.
 * Forward axis = +Z, feet/belly rest cleanly at y = 0, scaled 1.5x real duck size.
 */
export function createDuckGeometries(scaleMul = 1.5) {
  const S = scaleMul;
  const bodyHex = '#f7d84a';   // warm toon duck yellow (multiplied by per-instance tint!)
  const wingHex = '#ebca38';   // slightly deeper warm yellow on wings
  const billHex = '#ef7e22';   // bright cartoon orange bill & webbed feet
  const eyeHex = '#1a1815';    // crisp dark cartoon eye
  const glintHex = '#ffffff';  // bright cartoon eye specular glint

  const buildLOD = (isFar) => {
    const seg = isFar ? 5 : 10;
    const rSeg = isFar ? 4 : 8;
    const parts = [];

    // 1) Plump oval duck body (centered slightly above water/ground)
    parts.push(colorizeGeo(
      transformed(new THREE.SphereGeometry(0.145 * S, seg, rSeg), {
        sx: 0.92, sy: 0.78, sz: 1.32, y: 0.145 * S, z: -0.02 * S,
      }),
      bodyHex, 0
    ));

    // 2) Upturned tail tuft
    parts.push(colorizeGeo(
      transformed(new THREE.ConeGeometry(0.068 * S, 0.13 * S, isFar ? 5 : 7), {
        rx: -0.95, y: 0.205 * S, z: -0.195 * S,
      }),
      bodyHex, 0
    ));

    // 3) Curved neck
    parts.push(colorizeGeo(
      transformed(new THREE.CylinderGeometry(0.056 * S, 0.072 * S, 0.13 * S, isFar ? 6 : 8), {
        rx: 0.25, y: 0.255 * S, z: 0.105 * S,
      }),
      bodyHex, 3
    ));

    // 4) Round expressive head
    parts.push(colorizeGeo(
      transformed(new THREE.SphereGeometry(0.095 * S, seg, rSeg), {
        sx: 0.98, sy: 0.96, sz: 1.04, y: 0.345 * S, z: 0.135 * S,
      }),
      bodyHex, 3
    ));

    // 5) Sculpted wide orange duck bill (upper + slightly tucked lower)
    parts.push(colorizeGeo(
      transformed(new THREE.SphereGeometry(0.058 * S, isFar ? 5 : 8, isFar ? 4 : 6), {
        sx: 1.15, sy: 0.42, sz: 1.48, rx: 0.08, y: 0.325 * S, z: 0.245 * S,
      }),
      billHex, 3
    ));
    if (!isFar) {
      parts.push(colorizeGeo(
        transformed(new THREE.SphereGeometry(0.044 * S, 6, 4), {
          sx: 1.05, sy: 0.32, sz: 1.25, rx: 0.18, y: 0.305 * S, z: 0.232 * S,
        }),
        '#d96b16', 3
      ));
    }

    // 6) Left & right tucked/flappable wings (tagged aPart = 1 & 2 for GPU vertex wing-flap!)
    for (const [side, pid] of [[-1, 1], [1, 2]]) {
      parts.push(colorizeGeo(
        transformed(new THREE.SphereGeometry(0.095 * S, isFar ? 5 : 7, isFar ? 4 : 6), {
          sx: 0.34, sy: 0.68, sz: 1.25,
          ry: side * 0.14, rz: side * 0.18,
          x: side * 0.125 * S, y: 0.165 * S, z: -0.025 * S,
        }),
        wingHex, pid
      ));
    }

    // 7) Eyes + white highlight glints (Near LOD)
    if (!isFar) {
      for (const side of [-1, 1]) {
        parts.push(colorizeGeo(
          transformed(new THREE.SphereGeometry(0.022 * S, 6, 5), {
            x: side * 0.068 * S, y: 0.365 * S, z: 0.198 * S,
          }),
          eyeHex, 3
        ));
        parts.push(colorizeGeo(
          transformed(new THREE.SphereGeometry(0.008 * S, 5, 4), {
            x: side * 0.074 * S, y: 0.373 * S, z: 0.214 * S,
          }),
          glintHex, 3
        ));
      }
      // 8) Rounded webbed orange feet tucked under body
      for (const side of [-1, 1]) {
        parts.push(colorizeGeo(
          transformed(new THREE.SphereGeometry(0.046 * S, 5, 3), {
            sx: 0.95, sy: 0.28, sz: 1.25,
            x: side * 0.062 * S, y: 0.015 * S, z: 0.018 * S,
          }),
          billHex, 0
        ));
      }
    }

    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    merged.computeBoundingSphere();
    return merged;
  };

  const nearGeo = buildLOD(false);
  const farGeo = buildLOD(true);
  return {
    nearGeo,
    farGeo,
    nearTris: Math.round(nearGeo.attributes.position.count / 3),
    farTris: Math.round(farGeo.attributes.position.count / 3),
  };
}

/**
 * Toon fill material with subtle 2-band cel shading + GPU vertex wing-flap/bob animation
 * driven purely by timeline uniform `uTime` + per-instance phase/flap attributes.
 */
export function createToonDuckMaterials({
  inkColor = '#231f1b',
  outlineWidth = 0.014,
  fadeNear = 6.0,
  fadeFar = 22.0,
} = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uLightDir: { value: new THREE.Vector3(0.45, 0.78, 0.42).normalize() },
    uOutlineWidth: { value: outlineWidth },
    uFadeNear: { value: fadeNear },
    uFadeFar: { value: fadeFar },
    uInkColor: { value: new THREE.Color(inkColor) },
  };

  // 1) Crisp 2-band Toon Fill ShaderMaterial (supports both InstancedMesh and regular Mesh!)
  const fillMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute float aPart;
      attribute vec3 color;
      uniform float uTime;
      varying vec3 vColor;
      varying vec3 vNormalW;
      void main() {
        vec3 p = position;
        // Subtle GPU wing flap on left/right wings (aPart == 1.0 or 2.0)
        if (aPart > 0.5 && aPart < 2.5) {
          float s = aPart < 1.5 ? -1.0 : 1.0;
          float flap = sin(uTime * 11.0) * 0.14;
          p.y += abs(p.x) * flap;
        }
        vec3 baseCol = color;
        #ifdef USE_INSTANCING_COLOR
          // Tint body/wings (aPart < 2.5) while keeping orange bill/eyes vivid!
          if (aPart < 2.5) baseCol *= instanceColor;
        #endif
        vColor = baseCol;
        vec4 worldPos = vec4(p, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          worldPos = instanceMatrix * worldPos;
          n = mat3(instanceMatrix) * n;
        #endif
        vNormalW = normalize(mat3(modelMatrix) * n);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uLightDir;
      varying vec3 vColor;
      varying vec3 vNormalW;
      void main() {
        float ndl = dot(normalize(vNormalW), normalize(uLightDir));
        // Clean Styx-matching 2-band stylized cel ramp (warm sunlit core + soft cool-warm shadow)
        float band = smoothstep(-0.08, 0.12, ndl);
        vec3 lit = vColor * vec3(1.06, 1.03, 0.96);
        vec3 shd = vColor * vec3(0.76, 0.78, 0.86);
        vec3 col = mix(shd, lit, band);
        // Subtle warm rim highlight on top edge
        float rim = smoothstep(0.35, 0.85, vNormalW.y) * 0.08;
        col += vec3(1.0, 0.96, 0.82) * rim;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // 2) Distance-Faded Back-Face Ink Hull ShaderMaterial (ADDENDUM R5 §2 & §5!)
  // Outline thickness shrinks smoothly to 0 between fadeNear and fadeFar so far ducks never become black blobs!
  const inkMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: true,
    vertexShader: `
      attribute float aPart;
      uniform float uTime;
      uniform float uOutlineWidth;
      uniform float uFadeNear;
      uniform float uFadeFar;
      varying float vFade;
      void main() {
        vec3 p = position;
        if (aPart > 0.5 && aPart < 2.5) {
          float flap = sin(uTime * 11.0) * 0.14;
          p.y += abs(p.x) * flap;
        }
        vec4 mvBase = vec4(p, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          mvBase = instanceMatrix * mvBase;
          n = mat3(instanceMatrix) * n;
        #endif
        vec4 worldBase = modelMatrix * mvBase;
        vec4 viewBase = viewMatrix * worldBase;
        float dist = length(viewBase.xyz);
        // Fade both thickness and opacity with distance!
        float fade = 1.0 - smoothstep(uFadeNear, uFadeFar, dist);
        vFade = fade;
        vec3 worldN = normalize(mat3(modelMatrix) * n);
        worldBase.xyz += worldN * (uOutlineWidth * fade);
        gl_Position = projectionMatrix * viewMatrix * worldBase;
      }
    `,
    fragmentShader: `
      uniform vec3 uInkColor;
      varying float vFade;
      void main() {
        if (vFade < 0.04) discard;
        gl_FragColor = vec4(uInkColor, vFade);
      }
    `,
  });

  return { fillMat, inkMat, uniforms };
}

/**
 * Builds a single hero preview duck (with fill + distance-faded ink hull) for close-up inspection.
 */
export function createSingleToonDuck(scaleMul = 1.5) {
  const { nearGeo, farGeo, nearTris, farTris } = createDuckGeometries(scaleMul);
  const { fillMat, inkMat, uniforms } = createToonDuckMaterials();
  const g = new THREE.Group();

  const fillMesh = new THREE.Mesh(nearGeo, fillMat);
  fillMesh.castShadow = true;
  fillMesh.receiveShadow = true;
  fillMesh.layers.set(NOINK_LAYER);

  const inkMesh = new THREE.Mesh(nearGeo, inkMat);
  inkMesh.castShadow = false;
  inkMesh.layers.set(NOINK_LAYER);

  g.add(fillMesh, inkMesh);
  return {
    group: g,
    nearTris,
    farTris,
    update(t) { uniforms.uTime.value = t; },
    dispose() {
      nearGeo.dispose();
      farGeo.dispose();
      fillMat.dispose();
      inkMat.dispose();
    },
  };
}
