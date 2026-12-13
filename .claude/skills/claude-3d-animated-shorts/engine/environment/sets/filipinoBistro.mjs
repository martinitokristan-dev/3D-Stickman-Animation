import * as THREE from 'three';
import { createMaterialFactory } from '../materials/factory.mjs';
import { createSetBuilder } from '../props/library.mjs';
import { createAssetManager } from '../assets/loader.mjs';
import { NOINK_LAYER } from '../config.mjs';

/**
 * Reusable Intimate Warm Filipino Bistro / Restaurant Set (`sets/filipinoBistro.mjs`)
 * - Warm plaster upper walls, walnut wainscoting, tiled floor, real cut-out evening street window
 * - Hanging brass pendant lamps, checkered table runners, plates, glasses, dinner steam wisps
 * - Spinning ceiling fan, chalkboard Filipino MENU sign, wall clock, potted indoor plants, neighboring tables
 * - Zero outlines (NOINK_LAYER), deterministic update(t), clean dispose()
 */
function makeMenuBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#25332d'; ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 492, 364);
  ctx.fillStyle = '#f5d487'; ctx.font = 'bold 42px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('KAINAN NI ALING BELEN', 256, 68);
  ctx.fillStyle = '#f0ece1'; ctx.font = '28px sans-serif'; ctx.textAlign = 'left';
  const items = [
    ['Sinigang na Baboy', 'P165'],
    ['Chicken Adobo', 'P145'],
    ['Sizzling Sisig', 'P175'],
    ['Kare-Kare', 'P190'],
    ['Halo-Halo Special', 'P95'],
  ];
  items.forEach(([name, price], i) => {
    const y = 132 + i * 48;
    ctx.fillText(name, 46, y);
    ctx.textAlign = 'right'; ctx.fillText(price, 466, y); ctx.textAlign = 'left';
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCheckeredClothTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const step = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f5efe6' : '#c9564b';
      ctx.fillRect(x * step, y * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function buildFilipinoBistro({ enhanced = true } = {}) {
  const group = new THREE.Group();
  const mats = createMaterialFactory(enhanced);
  const b = createSetBuilder(group, mats, enhanced);
  const assets = createAssetManager(enhanced);

  const floorTile = mats.pbr('fb_floor', { kind: 'tile', color: '#cfc4b2', repeatMeters: 1.4, roughness: 0.56 });
  const wallPlaster = mats.pbr('fb_wall', { kind: 'plaster', color: '#dfd2be', repeatMeters: 2.0, roughness: 0.78 });
  const wainscot = assets.photoPBR('oak_veneer_01', { color: '#7d5638', basicColor: '#69472e', repeatMeters: 1.4, roughness: 0.58 });
  const tableWood = assets.photoPBR('oak_veneer_01', { color: '#9c6e46', basicColor: '#825a38', repeatMeters: 1.0, roughness: 0.52 });
  const brassMat = mats.pbr('fb_brass', { kind: 'metal', color: '#cfa34e', roughness: 0.34, metalness: 0.65 });
  const lampGlow = mats.trackMat(new THREE.MeshStandardMaterial({
    color: '#fff0c8', emissive: new THREE.Color('#ffbe5c'), emissiveIntensity: enhanced ? 1.8 : 0.5, roughness: 0.3,
  }));
  const plateMat = mats.pbr('fb_plate', { kind: 'flat', color: '#f5f2eb', roughness: 0.38 });
  const plantMat = mats.pbr('fb_plant', { kind: 'flat', color: '#467a3e', roughness: 0.68 });
  const potMat = mats.pbr('fb_pot', { kind: 'plaster', color: '#b56e48', repeatMeters: 0.5, roughness: 0.72 });

  // 1) Room Shell (6.8m wide x 3.6m tall x 6.4m deep) with REAL cut-out window on back-left
  b.addBox(7.0, 0.14, 6.8, floorTile, 0, -0.07, 0, { cast: false });
  b.addBox(7.0, 0.14, 6.8, wallPlaster, 0, 3.65, 0, { cast: false });
  // Back wall (z = -2.8) with window cut-out at x = -2.4..-0.6, y = 1.2..2.7
  b.addBox(7.0, 1.15, 0.18, wainscot, 0, 0.58, -2.8, { bevel: 0.01 });
  b.addBox(1.2, 2.5, 0.18, wallPlaster, -3.0, 2.35, -2.8);
  b.addBox(4.2, 2.5, 0.18, wallPlaster, 1.4, 2.35, -2.8);
  b.addBox(1.9, 0.9, 0.18, wallPlaster, -1.5, 3.15, -2.8);
  // Window frame + evening street vista outside (fog: false, warm bokeh street glow!)
  b.addBox(1.86, 0.08, 0.22, wainscot, -1.5, 1.18, -2.8);
  b.addBox(1.86, 0.08, 0.22, wainscot, -1.5, 2.70, -2.8);
  const extSky = mats.trackMat(new THREE.MeshBasicMaterial({ color: '#3b4e6e', fog: false }));
  b.addBox(4.5, 3.5, 0.1, extSky, -1.5, 2.0, -4.8, { cast: false, recv: false });
  const bokehMat = mats.trackMat(new THREE.MeshBasicMaterial({ color: '#ffd485', fog: false }));
  const bokehOrbs = [];
  for (const [bx, by, br] of [[-2.1, 2.1, 0.14], [-1.3, 1.8, 0.11], [-0.9, 2.3, 0.15]]) {
    const om = b.addSphere(br, 10, 8, bokehMat, bx, by, -4.4, { cast: false, recv: false });
    bokehOrbs.push({ om, bx });
  }
  // Side walls
  b.addBox(0.18, 3.6, 6.8, wallPlaster, -3.45, 1.8, 0);
  b.addBox(0.18, 3.6, 6.8, wallPlaster, 3.45, 1.8, 0);
  b.addBox(0.20, 1.15, 6.8, wainscot, -3.42, 0.58, 0);
  b.addBox(0.20, 1.15, 6.8, wainscot, 3.42, 0.58, 0);

  // 2) Chalkboard Filipino Menu Sign + Wall Clock on back wall
  const menuTex = makeMenuBoardTexture();
  const menuMat = mats.trackMat(new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.65 }));
  const menuMesh = new THREE.Mesh(b.trackGeo(new THREE.BoxGeometry(1.75, 1.28, 0.06)), menuMat);
  menuMesh.position.set(1.15, 2.05, -2.68);
  b.applyLayer(menuMesh);
  group.add(menuMesh);

  // Wall clock with animated second hand
  b.addCyl(0.22, 0.22, 0.05, 18, plateMat, 2.55, 2.25, -2.68, { rx: Math.PI / 2, cast: false });
  const clockHand = b.addBox(0.014, 0.16, 0.01, brassMat, 2.55, 2.25, -2.64, { cast: false });

  // 3) Hero Dining Table (center x = 0, z = 0) + Checkered Runner + Plates + Glasses + Steam + 2 Chairs
  const clothTex = makeCheckeredClothTexture();
  const clothMat = mats.trackMat(new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.76 }));
  b.addBox(1.55, 0.06, 0.92, tableWood, 0, 0.76, 0, { bevel: 0.015 });
  const runner = new THREE.Mesh(b.trackGeo(new THREE.BoxGeometry(1.48, 0.015, 0.86)), clothMat);
  runner.position.set(0, 0.796, 0);
  b.applyLayer(runner);
  group.add(runner);
  b.addCyl(0.07, 0.11, 0.74, 12, wainscot, 0, 0.37, 0);
  b.addBox(0.55, 0.05, 0.55, wainscot, 0, 0.025, 0, { bevel: 0.01 });

  // Dinner plates, candle lantern & rising dinner steam
  for (const px of [-0.42, 0.42]) {
    b.addCyl(0.16, 0.12, 0.025, 16, plateMat, px, 0.815, 0, { cast: false });
  }
  b.addCyl(0.045, 0.045, 0.14, 10, lampGlow, 0, 0.87, 0, { cast: false });
  const steamSprites = [];
  for (let i = 0; i < 4; i++) {
    const ss = new THREE.Sprite(mats.makeCloudMat());
    ss.material.color.set('#fff8eb');
    ss.scale.set(0.22, 0.22, 1);
    b.applyLayer(ss);
    group.add(ss);
    steamSprites.push({ sp: ss, x: i < 2 ? -0.42 : 0.42, ph: i * 0.28 });
  }

  // Wooden chairs (left & right of hero table)
  for (const sx of [-1, 1]) {
    b.addBox(0.46, 0.05, 0.46, tableWood, sx * 0.96, 0.46, 0, { bevel: 0.01 });
    b.addBox(0.05, 0.56, 0.44, tableWood, sx * 1.18, 0.74, 0, { bevel: 0.01 });
    for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) {
      b.addBox(0.045, 0.46, 0.045, wainscot, sx * 0.96 + lx, 0.23, lz);
    }
  }

  // Neighboring background table (rear-left for background diners)
  b.addBox(1.15, 0.05, 0.75, tableWood, -2.0, 0.75, -1.65, { bevel: 0.01 });
  b.addCyl(0.06, 0.09, 0.73, 10, wainscot, -2.0, 0.36, -1.65);

  // Potted indoor plants
  const plants = [];
  for (const [px, pz] of [[-2.9, -2.3], [2.8, -2.3]]) {
    b.addCyl(0.22, 0.16, 0.38, 12, potMat, px, 0.19, pz);
    const pg = new THREE.Group(); pg.position.set(px, 0.45, pz); group.add(pg);
    b.addSphere(0.32, 10, 8, plantMat, 0, 0.24, 0, { parent: pg, sx: 1.1, sy: 1.25, sz: 1.0, cast: false });
    plants.push(pg);
  }

  // 4) Hanging Brass Pendant Lamp + Spinning Wooden Ceiling Fan
  b.addCyl(0.015, 0.015, 1.35, 8, brassMat, 0, 2.95, 0);
  b.addCyl(0.08, 0.26, 0.22, 16, brassMat, 0, 2.26, 0);
  b.addSphere(0.09, 10, 8, lampGlow, 0, 2.16, 0, { cast: false });

  const fanGroup = new THREE.Group();
  fanGroup.position.set(0.2, 3.35, -1.2);
  group.add(fanGroup);
  b.addCyl(0.04, 0.04, 0.35, 8, brassMat, 0, 0.15, 0, { parent: fanGroup });
  b.addCyl(0.14, 0.14, 0.08, 12, brassMat, 0, 0, 0, { parent: fanGroup });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    b.addBox(0.16, 0.025, 0.78, wainscot, Math.sin(a) * 0.44, 0, Math.cos(a) * 0.44, { parent: fanGroup, ry: a, bevel: 0.005 });
  }

  // 5) Warm Bistro Lighting Rig (zero crushed shadows, char-zone luma 40-55%)
  const pendantLight = new THREE.PointLight('#ffd294', 2.4, 11.0, 1.4);
  pendantLight.position.set(0, 2.08, 0.35);
  pendantLight.castShadow = enhanced;
  pendantLight.shadow.mapSize.set(1024, 1024);
  pendantLight.shadow.bias = -0.0005;
  pendantLight.shadow.normalBias = 0.025;
  if (enhanced) pendantLight.shadow.camera.layers.enable(NOINK_LAYER);

  const keyDir = new THREE.DirectionalLight('#ffdfb8', 1.15);
  keyDir.position.set(3.5, 4.5, 4.0);
  const hemi = new THREE.HemisphereLight('#ffe6c4', '#7a6856', 0.72);
  const winFill = new THREE.PointLight('#9ec2e6', 0.85, 8.0, 1.6);
  winFill.position.set(-1.5, 1.9, -2.3);
  group.add(pendantLight, keyDir, hemi, winFill);

  function update(t) {
    fanGroup.rotation.y = t * 2.6;
    clockHand.rotation.z = -t * 0.1047;
    pendantLight.intensity = 2.35 + 0.12 * Math.sin(t * 5.2);
    for (const s of steamSprites) {
      const u = (t * 0.55 + s.ph) % 1.0;
      s.sp.position.set(s.x + Math.sin(t * 2.0 + s.ph * 8) * 0.035, 0.86 + u * 0.34, 0);
      s.sp.material.opacity = (1 - u) * 0.24;
    }
    for (let i = 0; i < plants.length; i++) plants[i].rotation.z = Math.sin(t * 1.1 + i) * 0.03;
    for (let i = 0; i < bokehOrbs.length; i++) bokehOrbs[i].om.position.x = bokehOrbs[i].bx + Math.sin(t * 0.4 + i) * 0.08;
  }

  group.userData = {
    setName: 'filipino_bistro',
    bgColor: '#cbb698',
    isOutdoor: false,
    ready: assets.ready(),
    lights: { pendantLight, keyDir, hemi, winFill },
    update,
    dispose() {
      menuTex.dispose();
      clothTex.dispose();
      pendantLight.shadow?.map?.dispose();
      pendantLight.dispose();
      b.dispose();
      mats.dispose();
      assets.dispose();
    },
  };
  return group;
}
