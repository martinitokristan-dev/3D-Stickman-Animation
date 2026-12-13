import * as THREE from 'three';
import { NOINK_LAYER } from '../../config.mjs';
import { generateRadialSprite } from '../../textures/procedural.mjs';

/**
 * Reusable Wake, Thin Wave-Distorted Paddle Ripples & Splash Module (`wake.mjs`) — Round 6.1
 * - V-wake foam ribbon trailing behind the bangka (soft fading edges)
 * - Thin concentric wave-distorted paddle ripple rings centered right at each paddle blade
 * - Bow splash bursts + paddle droplets + giant fish TAKEOFF (t=9.2s) & LANDING (t=10.65s) splashes!
 */
export function createWakeSystem(ocean, { fishTakeoffT = 9.2, fishLandingT = 10.65, enhanced = true } = {}) {
  const group = new THREE.Group();
  const geometries = [];
  const materials = [];
  const textures = [];

  const track = (g, m) => { if (g) geometries.push(g); if (m) materials.push(m); };

  // 1) V-Wake Foam Ribbon
  const wakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uStrength: { value: 0.55 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime, uStrength;
      varying vec2 vUv;
      void main() {
        float fadeLen = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.26, 1.0, vUv.y));
        float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
        float froth = 0.55 + 0.45 * sin(vUv.y * 32.0 - uTime * 7.2 + vUv.x * 11.0);
        float a = fadeLen * pow(edge, 1.6) * froth * uStrength;
        gl_FragColor = vec4(0.96, 0.94, 0.90, a);
      }
    `,
  });
  materials.push(wakeMat);

  const wakeGroup = new THREE.Group();
  group.add(wakeGroup);
  for (const side of [-1, 1]) {
    const wg = new THREE.PlaneGeometry(0.58, 6.8, 4, 24);
    wg.rotateX(-Math.PI / 2);
    wg.translate(0, 0.04, 3.4);
    const pos = wg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      const frac = z / 6.8;
      pos.setX(i, pos.getX(i) * (0.4 + frac * 1.35) + side * (0.38 + frac * 1.55));
    }
    pos.needsUpdate = true;
    const wm = new THREE.Mesh(wg, wakeMat);
    wm.layers.set(NOINK_LAYER);
    wakeGroup.add(wm);
    geometries.push(wg);
  }

  // 2) Thin, wave-distorted fading concentric ripple rings centered at each paddle blade
  const ringMatTemplate = () => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0.4 }, uTime: { value: 0 }, uPhase: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uOpacity, uTime, uPhase;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float ang = atan(p.y, p.x);
        float wobble = 0.045 * sin(ang * 5.0 + uTime * 3.0) + 0.025 * cos(ang * 8.0 - uTime * 2.4);
        float r = length(p) + wobble;
        // Two thin crisp rings fading softly at edges
        float r1 = exp(-pow((r - 0.82) / 0.048, 2.0));
        float r2 = exp(-pow((r - 0.56) / 0.040, 2.0)) * 0.65;
        float a = (r1 + r2) * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.96, 0.94, 0.90, a);
      }
    `,
  });

  const rings = [];
  for (let i = 0; i < 4; i++) {
    const rg = new THREE.PlaneGeometry(1.0, 1.0);
    rg.rotateX(-Math.PI / 2);
    const rm = ringMatTemplate();
    const m = new THREE.Mesh(rg, rm);
    m.layers.set(NOINK_LAYER);
    group.add(m);
    track(rg, rm);
    rings.push({ mesh: m, mat: rm, phaseOff: i * 0.25, who: i % 2 === 0 ? 'tonyo' : 'bebot' });
  }

  // 3) Pooled arcing splash droplets (bow spray + paddle drops + fish takeoff & landing splashes!)
  const dropTex = generateRadialSprite({
    size: 64,
    inner: 'rgba(248,252,255,0.95)',
    mid: 'rgba(225,245,255,0.5)',
    outer: 'rgba(225,245,255,0)',
  });
  textures.push(dropTex);
  const dropCount = 128;
  const dropPos = new Float32Array(dropCount * 3);
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropMat = new THREE.PointsMaterial({
    map: dropTex,
    size: 0.095,
    transparent: true,
    opacity: enhanced ? 0.72 : 0.38,
    depthWrite: false,
  });
  const dropPts = new THREE.Points(dropGeo, dropMat);
  dropPts.layers.set(NOINK_LAYER);
  group.add(dropPts);
  track(dropGeo, dropMat);

  function update(t, boatState, bladePositions = null) {
    const { x, y, z, seaState } = boatState;
    wakeMat.uniforms.uTime.value = t;
    wakeMat.uniforms.uStrength.value = 0.36 + seaState * 0.44;
    wakeGroup.position.set(x, y + 0.04, z + 1.85);

    // Thin wave-distorted ripples centered right at each paddle blade
    for (const r of rings) {
      const cyc = (t * 0.72 + r.phaseOff) % 1;
      const bp = bladePositions?.[r.who] || [x + (r.who === 'tonyo' ? 0.85 : -0.82), y, z + (r.who === 'tonyo' ? -0.45 : 0.55)];
      const wy = ocean.sampleWave(bp[0], bp[2], t, seaState).y + 0.04;
      r.mesh.position.set(bp[0], wy, bp[2]);
      const sc = 0.35 + cyc * 1.45;
      r.mesh.scale.set(sc, 1, sc);
      r.mat.uniforms.uTime.value = t;
      r.mat.uniforms.uOpacity.value = (1 - cyc) * 0.42;
    }

    const attr = dropGeo.getAttribute('position');
    for (let i = 0; i < dropCount; i++) {
      const ang = i * 2.39996;
      if (i < 40) {
        // Bow spray scaled by seaState
        const ph = (t * (0.9 + seaState * 0.6) + i / 40) % 1;
        const spread = (0.3 + seaState * 1.05) * ph;
        const side = i % 2 === 0 ? 1 : -1;
        attr.setXYZ(i, x + side * (0.2 + spread * Math.abs(Math.cos(ang))), y + 0.14 + Math.sin(ph * Math.PI) * (0.28 + seaState * 0.85) - ph * ph * 0.6, z - 2.0 + ph * 0.8);
      } else if (i < 56) {
        // Paddle droplets
        const ph = (t * 1.1 + (i - 40) / 16) % 1;
        const who = i % 2 === 0 ? 'tonyo' : 'bebot';
        const bp = bladePositions?.[who] || [x + (who === 'tonyo' ? 0.85 : -0.82), y, z];
        attr.setXYZ(i, bp[0] + Math.cos(ang) * 0.28 * ph, y + 0.06 + Math.sin(ph * Math.PI) * 0.38 - ph * ph * 0.3, bp[2] + Math.sin(ang) * 0.28 * ph);
      } else if (i < 92) {
        // Giant fish TAKEOFF splash (t = 9.2..10.3s at fish start x+1.05, z-4.2)
        const dt = t - fishTakeoffT;
        if (dt >= 0 && dt <= 1.15) {
          const ph = dt / 1.15;
          const r = 0.15 + ph * (0.95 + (i % 4) * 0.2);
          attr.setXYZ(i, x + 1.05 + Math.cos(ang) * r, y + 0.08 + Math.sin(ph * Math.PI) * (1.25 + (i % 3) * 0.25) - ph * ph * 0.75, z - 4.2 + Math.sin(ang) * r);
        } else attr.setXYZ(i, 0, -50, 0);
      } else {
        // Giant fish LANDING splash (t = 10.65..11.8s at fish landing x+0.15, z-2.3)
        const dt = t - fishLandingT;
        if (dt >= 0 && dt <= 1.15) {
          const ph = dt / 1.15;
          const r = 0.18 + ph * (1.1 + (i % 4) * 0.22);
          attr.setXYZ(i, x + 0.15 + Math.cos(ang) * r, y + 0.08 + Math.sin(ph * Math.PI) * (1.35 + (i % 3) * 0.25) - ph * ph * 0.8, z - 2.3 + Math.sin(ang) * r);
        } else attr.setXYZ(i, 0, -50, 0);
      }
    }
    attr.needsUpdate = true;
  }

  function dispose() {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  }

  return { group, update, dispose };
}
