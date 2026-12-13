import * as THREE from 'three';
import { NOINK_LAYER } from '../../config.mjs';

/**
 * Reusable Weather Module (`environment/story/modules/weather.mjs`) — NEW CATEGORY: Weather
 * - Deterministic falling rain streaks (InstancedMesh, pure function of timeline t)
 * - Reflective wet puddles + expanding concentric raindrop splash ripple rings
 * - Eaves drip drops off roof edges
 * - Supports mode switching: 'rain' | 'clear_morning' | 'golden_sunset'
 * - Zero outlines (NOINK_LAYER), clean dispose() (0 GPU leaks).
 */
export function createWeatherSystem({
  mode = 'rain',
  dropCount = 260,
  areaW = 14,
  areaD = 12,
  enhanced = true,
} = {}) {
  const group = new THREE.Group();
  const geos = [];
  const mats = [];
  const trackGeo = (g) => { geos.push(g); return g; };
  const trackMat = (m) => { mats.push(m); return m; };

  // Deterministic LCG PRNG (zero Math.random!)
  let seed = 48271;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // 1) Falling slanted raindrop streaks (InstancedMesh)
  const dropGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.42, 0.011));
  const dropMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#d8e8f8',
    transparent: true,
    opacity: enhanced ? 0.52 : 0.35,
    depthWrite: false,
  }));
  const rainMesh = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  rainMesh.layers.set(NOINK_LAYER);
  const dropSeeds = [];
  for (let i = 0; i < dropCount; i++) {
    dropSeeds.push({
      x: (rnd() - 0.5) * areaW,
      z: (rnd() - 0.5) * areaD - 1.5,
      y0: rnd() * 8.5,
      spd: 9.5 + rnd() * 4.5,
      len: 0.75 + rnd() * 0.55,
    });
  }
  group.add(rainMesh);

  // 2) Reflective puddles on asphalt/sidewalk + deterministic raindrop ripple rings
  const puddleGroup = new THREE.Group();
  const puddleGeo = trackGeo(new THREE.CircleGeometry(1, 20));
  puddleGeo.rotateX(-Math.PI / 2);
  const puddleMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#526b82',
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: enhanced ? 0.62 : 0.38,
  }));
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.06, 0.095, 18));
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#dcebf7',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const puddleCoords = [
    [-2.4, 2.3, 1.15, 0.72],
    [1.6, 2.8, 1.35, 0.85],
    [-0.5, 4.1, 1.55, 0.90],
    [2.9, 1.2, 0.95, 0.65],
    [-3.6, 3.8, 1.25, 0.78],
    [0.8, -0.4, 0.85, 0.55],
  ];
  const ripples = [];
  for (let i = 0; i < puddleCoords.length; i++) {
    const [px, pz, sx, sz] = puddleCoords[i];
    const pm = new THREE.Mesh(puddleGeo, puddleMat);
    pm.position.set(px, 0.012, pz);
    pm.scale.set(sx, 1, sz);
    pm.layers.set(NOINK_LAYER);
    puddleGroup.add(pm);

    for (let r = 0; r < 2; r++) {
      const rm = new THREE.Mesh(rippleGeo, rippleMat.clone());
      mats.push(rm.material);
      rm.position.set(px + (r - 0.5) * sx * 0.45, 0.018, pz + (r % 2 ? 0.18 : -0.15));
      rm.layers.set(NOINK_LAYER);
      puddleGroup.add(rm);
      ripples.push({ mesh: rm, phase: i * 0.31 + r * 0.52, spd: 1.45 + (i % 3) * 0.22 });
    }
  }
  group.add(puddleGroup);

  // 3) Roof eaves drip droplets (falling along waiting shed front edge z = 0.65, y = 2.65)
  const dripGeo = trackGeo(new THREE.SphereGeometry(0.022, 6, 5));
  const dripMat = trackMat(new THREE.MeshBasicMaterial({ color: '#e2f0fc', transparent: true, opacity: 0.7 }));
  const drips = [];
  for (let i = 0; i < 10; i++) {
    const dm = new THREE.Mesh(dripGeo, dripMat);
    dm.layers.set(NOINK_LAYER);
    group.add(dm);
    drips.push({ mesh: dm, x: -2.2 + i * 0.48, phase: i * 0.27, spd: 2.1 + (i % 3) * 0.35 });
  }

  let curMode = mode;
  const dummy = new THREE.Object3D();

  function setMode(nextMode) {
    curMode = nextMode;
    const isRain = curMode === 'rain';
    rainMesh.visible = isRain;
    puddleGroup.visible = isRain;
    for (const d of drips) d.mesh.visible = isRain;
  }
  setMode(mode);

  function update(t) {
    if (curMode !== 'rain') return;
    for (let i = 0; i < dropCount; i++) {
      const s = dropSeeds[i];
      const y = ((s.y0 - t * s.spd) % 8.5 + 8.5) % 8.5;
      const windX = (8.5 - y) * 0.08;
      dummy.position.set(s.x + windX, y, s.z);
      dummy.rotation.set(0, 0, -0.09);
      dummy.scale.set(1, s.len, 1);
      dummy.updateMatrix();
      rainMesh.setMatrixAt(i, dummy.matrix);
    }
    rainMesh.instanceMatrix.needsUpdate = true;

    for (const r of ripples) {
      const u = (t * r.spd + r.phase) % 1.0;
      const sc = 0.5 + u * 4.2;
      r.mesh.scale.set(sc, 1, sc);
      r.mesh.material.opacity = (1.0 - u) * 0.58;
    }

    for (const d of drips) {
      const u = (t * d.spd + d.phase) % 1.0;
      d.mesh.position.set(d.x, 2.62 - u * u * 2.60, 0.72);
    }
  }

  function dispose() {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  }

  return { group, setMode, update, dispose };
}
