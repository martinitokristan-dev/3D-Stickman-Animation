import * as THREE from 'three';
import { createSetBuilder } from '../../props/library.mjs';

/**
 * Reusable Filipino Bangka (4.8m slim outrigger boat) — Round 6.2
 * - Unmistakable traditional curved pointed raised prow & stern (slim open wooden hull, NO dark navy tarp/rock blob!)
 * - Coastal sky-teal (#4a96bf), crisp white (#f4f2eb), warm yellow (#f0c248) hull strakes + weathered light-oak deck (#d8c29e)
 *   — clearly distinct from Mang Tonyo's muted brick-rust vest (#723c33) and Bebot's white/olive/red outfit.
 * - Bamboo outriggers (katig) + lashed bamboo booms (tarik) + sagwan paddles with grip & blade anchors.
 */
export function createBangka(mats, assets, enhanced = true) {
  const group = new THREE.Group();
  const b = createSetBuilder(group, mats, enhanced);

  const hullWhite = mats.pbr('bk_white', { kind: 'flat', color: '#f4f2eb', roughness: 0.54 });
  const stripeTeal = mats.pbr('bk_teal', { kind: 'flat', color: '#4a96bf', roughness: 0.46 });
  const trimYellow = mats.pbr('bk_yellow', { kind: 'flat', color: '#f0c248', roughness: 0.46 });
  const woodInner = mats.pbr('bk_wood_in', { kind: 'wood', color: '#c4a67c', repeatMeters: 1.0, roughness: 0.65 });
  const deckWood = assets
    ? assets.photoPBR('laminate_floor_02', { color: '#d8c29e', basicColor: '#bfa47c', repeatMeters: 1.4, roughness: 0.62 })
    : mats.pbr('bk_deck', { kind: 'wood', color: '#cbb18a', repeatMeters: 1.2 });
  const paddleWood = assets
    ? assets.photoPBR('oak_veneer_01', { color: '#b28c62', basicColor: '#8c6943', repeatMeters: 1.0, roughness: 0.56 })
    : mats.pbr('bk_paddle', { kind: 'wood', color: '#a68058', repeatMeters: 1.0 });
  const bamboo = mats.pbr('bk_bamboo', { kind: 'wood', color: '#d4b86e', repeatMeters: 0.8, roughness: 0.54 });
  const rope = mats.pbr('bk_rope', { kind: 'flat', color: '#6b563e', roughness: 0.85 });
  const netMat = mats.pbr('bk_net', { kind: 'fabric', color: '#4c6d6a', repeatMeters: 0.5 });
  const basketMat = mats.pbr('bk_basket', { kind: 'wood', color: '#cfa664', repeatMeters: 0.4 });
  const bucketMat = mats.pbr('bk_bucket', { kind: 'flat', color: '#4a96b8', roughness: 0.45 });

  // Helper: slim curved pointed raised bangka prow/stern (open tapered hull sides + curved upturned stempost!)
  function addCurvedProw(zSign) {
    // Lower white keel tapering upward to a crisp point
    b.addBox(0.56, 0.22, 0.72, hullWhite, 0, 0.14, zSign * 1.48, { bevel: 0.04 });
    b.addBox(0.32, 0.20, 0.58, hullWhite, 0, 0.21, zSign * 1.94, { rx: zSign * 0.22, bevel: 0.03 });
    // Painted coastal sky-teal upper side strakes converging cleanly to the pointed prow
    for (const sx of [-1, 1]) {
      b.addBox(0.06, 0.15, 0.85, stripeTeal, sx * 0.28, 0.32, zSign * 1.50, { ry: -sx * zSign * 0.24, bevel: 0.015 });
      b.addBox(0.055, 0.14, 0.68, stripeTeal, sx * 0.11, 0.40, zSign * 2.02, { ry: -sx * zSign * 0.26, rx: zSign * 0.24, bevel: 0.012 });
      // Warm yellow gunwale rail tracing the curved upturned prow
      b.addBox(0.065, 0.045, 0.88, trimYellow, sx * 0.29, 0.41, zSign * 1.50, { ry: -sx * zSign * 0.24, bevel: 0.01 });
      b.addBox(0.06, 0.045, 0.72, trimYellow, sx * 0.11, 0.49, zSign * 2.04, { ry: -sx * zSign * 0.26, rx: zSign * 0.24, bevel: 0.01 });
    }
    // Exposed light-wood triangular foredeck inside the pointed prow (so it reads unmistakably as an open boat!)
    b.addBox(0.46, 0.04, 0.62, woodInner, 0, 0.30, zSign * 1.48, { bevel: 0.01 });
    b.addBox(0.22, 0.04, 0.48, woodInner, 0, 0.36, zSign * 1.88, { rx: zSign * 0.18, bevel: 0.01 });
    // Iconic curved upturned wooden stempost (prow tip)
    b.addBox(0.075, 0.36, 0.11, trimYellow, 0, 0.56, zSign * 2.34, { rx: zSign * 0.42, bevel: 0.016 });
  }

  // 1) Main midship hull (white lower hull + coastal sky-teal side strakes + yellow gunwales + open wood interior)
  b.addBox(0.74, 0.26, 2.35, hullWhite, 0, 0.12, 0, { bevel: 0.05 });
  for (const sx of [-1, 1]) {
    b.addBox(0.065, 0.16, 2.40, stripeTeal, sx * 0.37, 0.31, 0, { bevel: 0.015 });
    b.addBox(0.075, 0.048, 2.44, trimYellow, sx * 0.38, 0.40, 0, { bevel: 0.012 });
  }
  addCurvedProw(-1); // forward bow (-Z)
  addCurvedProw(1);  // aft stern (+Z, facing camera cleanly!)

  // Weathered light-oak deck floorboards at y = 0.27 + wooden cross-thwart benches
  const DECK_Y = 0.27;
  b.addBox(0.68, 0.05, 2.35, deckWood, 0, DECK_Y - 0.025, 0, { bevel: 0.01 });
  b.addBox(0.74, 0.04, 0.24, deckWood, 0, 0.40, -0.78, { bevel: 0.01 });
  b.addBox(0.74, 0.04, 0.24, deckWood, 0, 0.40, 0.72, { bevel: 0.01 });

  // 2) Bamboo crossbeams (tarik) + curved bamboo outriggers (katig)
  for (const cz of [-0.72, 0.72]) {
    b.addCyl(0.04, 0.04, 3.45, 10, bamboo, 0, 0.42, cz, { rz: Math.PI / 2 });
    for (const lx of [-1.58, -0.39, 0.39, 1.58]) {
      b.addCyl(0.054, 0.054, 0.08, 10, rope, lx, 0.42, cz, { rz: Math.PI / 2 });
    }
  }
  for (const side of [-1, 1]) {
    const kx = side * 1.58;
    b.addCyl(0.068, 0.068, 3.25, 12, bamboo, kx, 0.06, 0, { rx: Math.PI / 2 });
    b.addCyl(0.036, 0.065, 0.62, 10, bamboo, kx, 0.18, -1.85, { rx: Math.PI / 2 - 0.38 });
    b.addCyl(0.036, 0.065, 0.55, 10, bamboo, kx, 0.16, 1.78, { rx: Math.PI / 2 + 0.32 });
    for (const cz of [-0.72, 0.72]) {
      b.addCyl(0.028, 0.03, 0.36, 8, bamboo, kx, 0.24, cz);
    }
  }

  // 3) Fishing gear on deck (woven catch basket & blue water bailer; dark oval net blob removed!)
  b.addCyl(0.17, 0.13, 0.22, 14, basketMat, -0.18, DECK_Y + 0.11, 1.04);
  b.addCyl(0.13, 0.10, 0.20, 12, bucketMat, 0.18, DECK_Y + 0.10, -1.04);

  // 4) Wooden sagwan paddles with BOTH grip anchor (for hand IK) AND blade tip anchor (for ripples!)
  const makePaddle = (len, bladeW) => {
    const pg = new THREE.Group();
    b.addCyl(0.02, 0.02, len, 10, paddleWood, 0, 0, 0, { parent: pg });
    b.addBox(bladeW, 0.40, 0.022, paddleWood, 0, -len * 0.5 - 0.10, 0, { parent: pg, bevel: 0.008 });
    const grip = new THREE.Object3D();
    grip.position.set(0, len * 0.24, 0);
    pg.add(grip);
    const blade = new THREE.Object3D();
    blade.position.set(0, -len * 0.5 - 0.12, 0);
    pg.add(blade);
    return { group: pg, grip, blade };
  };

  const tonyoPaddle = makePaddle(1.36, 0.14);
  tonyoPaddle.group.position.set(0.56, 0.56, -0.35);
  group.add(tonyoPaddle.group);

  const bebotPaddle = makePaddle(1.00, 0.11);
  bebotPaddle.group.position.set(-0.54, 0.46, 0.52);
  group.add(bebotPaddle.group);

  const tmpV = new THREE.Vector3();
  function updatePaddles(t) {
    const sT = Math.sin(t * 2.4), dT = Math.cos(t * 2.4);
    tonyoPaddle.group.rotation.set(0.32 + sT * 0.36, 0, -0.46 + dT * 0.12);
    tonyoPaddle.group.position.y = 0.54 + dT * 0.08;
    const sB = Math.sin(t * 2.4 + 0.6), dB = Math.cos(t * 2.4 + 0.6);
    bebotPaddle.group.rotation.set(0.28 + sB * 0.32, 0, 0.46 - dB * 0.10);
    bebotPaddle.group.position.y = 0.44 + dB * 0.07;
  }
  function getPaddleGripWorld(who) {
    (who === 'bebot' ? bebotPaddle : tonyoPaddle).grip.getWorldPosition(tmpV);
    return tmpV.toArray();
  }
  function getPaddleBladeWorld(who) {
    (who === 'bebot' ? bebotPaddle : tonyoPaddle).blade.getWorldPosition(tmpV);
    return tmpV.toArray();
  }

  return {
    group,
    deckY: DECK_Y,
    lengthM: 4.8,
    updatePaddles,
    getPaddleGripWorld,
    getPaddleBladeWorld,
    dispose() { b.dispose(); },
  };
}

/**
 * Reusable Filipino Conical Woven Salakot Hat Prop (attached read-only to Mang Tonyo's head anchor!)
 */
export function createSalakotProp(mats, enhanced = true) {
  const group = new THREE.Group();
  const b = createSetBuilder(group, mats, enhanced);
  const weave = mats.pbr('salakot_weave', { kind: 'wood', color: '#c9a664', repeatMeters: 0.35, roughness: 0.72 });
  const rimMat = mats.pbr('salakot_rim', { kind: 'flat', color: '#5e3e22', roughness: 0.75 });
  const finial = mats.pbr('salakot_finial', { kind: 'metal', color: '#8f6c36', roughness: 0.45, metalness: 0.35 });

  b.addCyl(0.035, 0.42, 0.22, 18, weave, 0, 0.11, 0, { cast: true, recv: true });
  b.addCyl(0.425, 0.425, 0.024, 18, rimMat, 0, 0.008, 0, { cast: false });
  b.addCyl(0.025, 0.045, 0.055, 10, finial, 0, 0.24, 0, { cast: false });

  return { group, dispose() { b.dispose(); } };
}
