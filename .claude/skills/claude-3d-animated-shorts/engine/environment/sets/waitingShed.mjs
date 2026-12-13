import * as THREE from 'three';
import { createMaterialFactory } from '../materials/factory.mjs';
import { createSetBuilder } from '../props/library.mjs';
import { createAssetManager } from '../assets/loader.mjs';
import { createWeatherSystem } from '../story/modules/weather.mjs';
import { NOINK_LAYER } from '../config.mjs';

/**
 * Reusable Philippine Jeepney Waiting Shed & Barangay Street Set (`sets/waitingShed.mjs`)
 * Supports 3 moods: 'rain' (Beat 1), 'clear_morning' (Beat 2), 'golden_sunset' (Beat 10).
 * - Authentic Philippine waiting shed ("JEEPNEY STOP" painted signboard, galvanized pitched roof, bench)
 * - Full neighborhood across the road: glowing Sari-Sari Store ("TINDAHAN"), 2-story concrete houses,
 *   electric poles, swaying tropical trees, atmospheric distant hills (zero black silhouettes!)
 * - Animated passing Philippine Tricycle with spinning wheels + headlight
 * - Story props: open umbrella (Beat 1), takeaway coffee cup w/ steam (Beat 2), dropped notebooks (Beat 10)
 */
function makeSignTexture(title, sub, bg, fg, border) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = fg; ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(title, 256, 86);
  if (sub) {
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = border;
    ctx.fillText(sub, 256, 130);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWaitingShed({ enhanced = true, mode = 'rain' } = {}) {
  const group = new THREE.Group();
  const mats = createMaterialFactory(enhanced);
  const b = createSetBuilder(group, mats, enhanced);
  const assets = createAssetManager(enhanced);

  // 1) Dynamic Sky Dome (switches cleanly between Rainy Overcast, Bright Morning, and Golden Sunset!)
  const skyGeo = b.trackGeo(new THREE.SphereGeometry(95, 28, 18));
  const skyMat = mats.trackMat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#475c73') },
      uMid: { value: new THREE.Color('#6a8096') },
      uHor: { value: new THREE.Color('#9cb0c4') },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHor;
      varying vec3 vP;
      void main() {
        float h = clamp(vP.y, 0.0, 1.0);
        vec3 col = h < 0.28 ? mix(uHor, uMid, h / 0.28) : mix(uMid, uTop, pow((h - 0.28) / 0.72, 0.75));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  b.applyLayer(skyDome);
  group.add(skyDome);

  // Drifting clouds (5 billboards)
  const clouds = [];
  for (const [cx, cy, cz, sx, sy, spd] of [
    [-16, 15, -44, 20, 7, 0.14], [2, 18, -48, 24, 8, 0.10],
    [18, 14, -42, 18, 6.5, 0.16], [-8, 21, -52, 22, 7, 0.08], [14, 20, -50, 20, 6.5, 0.12],
  ]) {
    const sp = new THREE.Sprite(mats.makeCloudMat());
    sp.position.set(cx, cy, cz);
    sp.scale.set(sx, sy, 1);
    b.applyLayer(sp);
    group.add(sp);
    clouds.push({ sp, cx, spd });
  }

  // 2) Sidewalk, Kerb & Wet/Dry Asphalt Street (valid 'stone'/'tile' PBR maps -> zero black floor!)
  const sidewalkMat = mats.pbr('ws_sidewalk', { kind: 'tile', color: '#c4beb2', repeatMeters: 1.6, roughness: 0.72 });
  const kerbMat = mats.pbr('ws_kerb', { kind: 'stone', color: '#a39e95', repeatMeters: 1.5, roughness: 0.68 });
  const roadMat = mats.pbr('ws_road', { kind: 'stone', color: '#68707a', repeatMeters: 2.6, roughness: mode === 'rain' ? 0.36 : 0.78 });
  const laneYellow = mats.pbr('ws_lane', { kind: 'flat', color: '#d9b54a', roughness: 0.6 });

  b.addBox(36, 0.24, 5.2, sidewalkMat, 0, -0.10, 0.0, { bevel: 0.02, cast: false }); // foreground sidewalk
  b.addBox(36, 0.26, 0.28, kerbMat, 0, -0.09, 2.55, { bevel: 0.02, cast: false });
  b.addBox(36, 0.16, 8.8, roadMat, 0, -0.14, 7.0, { bevel: 0.01, cast: false });   // road in front (camera side)
  b.addBox(36, 0.16, 8.5, roadMat, 0, -0.14, -6.5, { bevel: 0.01, cast: false });  // road behind shed
  for (let i = -3; i <= 3; i++) {
    b.addBox(2.4, 0.02, 0.14, laneYellow, i * 4.4, -0.05, -6.4, { cast: false });
  }
  b.addBox(36, 0.24, 9.0, sidewalkMat, 0, -0.10, -14.5, { bevel: 0.02, cast: false }); // far sidewalk

  // 3) Authentic Philippine Jeepney Waiting Shed (centered at x = 0, z = -0.3)
  const shedWall = mats.pbr('ws_wall', { kind: 'tile', color: '#dcd7cd', repeatMeters: 1.4, roughness: 0.62 });
  const shedBlue = mats.pbr('ws_blue', { kind: 'plaster', color: '#396fa3', repeatMeters: 1.8, roughness: 0.58 });
  const shedPillar = mats.pbr('ws_pillar', { kind: 'plaster', color: '#cfd3d8', repeatMeters: 1.2, roughness: 0.65 });
  const roofMetal = mats.pbr('ws_roof', { kind: 'metal', color: '#586775', roughness: 0.44, metalness: 0.45 });
  const benchWood = assets.photoPBR('oak_veneer_01', { color: '#b87d48', basicColor: '#9c6838', repeatMeters: 1.0, roughness: 0.56 });
  const benchLeg = mats.pbr('ws_bleg', { kind: 'metal', color: '#3b424a', roughness: 0.5, metalness: 0.4 });
  const shedLampMat = mats.trackMat(new THREE.MeshStandardMaterial({
    color: '#fff2cf', emissive: new THREE.Color('#ffcf75'), emissiveIntensity: enhanced ? 1.8 : 0.5, roughness: 0.3,
  }));

  // Back wall (lower blue wainscot + tiled upper backsplash)
  b.addBox(4.6, 1.02, 0.18, shedBlue, 0, 0.51, -1.25, { bevel: 0.02 });
  b.addBox(4.6, 1.38, 0.16, shedWall, 0, 1.71, -1.26, { bevel: 0.02 });
  // 4 concrete corner posts + slanted corrugated galvanized roof
  for (const px of [-2.22, 2.22]) {
    b.addBox(0.18, 2.55, 0.18, shedPillar, px, 1.28, -1.22, { bevel: 0.02 });
    b.addBox(0.14, 2.68, 0.14, shedPillar, px, 1.34, 0.68, { bevel: 0.02 });
  }
  b.addBox(5.2, 0.10, 2.55, roofMetal, 0, 2.68, -0.22, { rx: 0.09, bevel: 0.02, cast: false });
  // Warm under-roof fluorescent/LED bar
  b.addBox(2.2, 0.06, 0.14, shedLampMat, 0, 2.52, -0.2, { bevel: 0.01, cast: false });
  // "JEEPNEY STOP" signboard mounted cleanly on upper fascia
  const signTex = makeSignTexture('JEEPNEY STOP', 'BARANGAY SAN ROQUE', '#235996', '#f7f9fc', '#f2c94c');
  const signMat = mats.trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }));
  const signMesh = new THREE.Mesh(b.trackGeo(new THREE.BoxGeometry(2.35, 0.58, 0.08)), signMat);
  signMesh.position.set(0, 2.38, 0.74);
  b.applyLayer(signMesh);
  group.add(signMesh);
  // Slatted wooden waiting bench
  b.addBox(3.5, 0.08, 0.52, benchWood, 0, 0.48, -0.82, { bevel: 0.015 });
  for (const lx of [-1.45, 0, 1.45]) b.addBox(0.12, 0.46, 0.44, benchLeg, lx, 0.23, -0.82, { bevel: 0.01 });

  // 4) Full Lived-In Filipino Neighborhood Across the Road (NO empty void!)
  const houseCream = mats.pbr('ws_h1', { kind: 'plaster', color: '#d8ccb8', repeatMeters: 2.2, roughness: 0.78 });
  const housePeach = mats.pbr('ws_h2', { kind: 'plaster', color: '#cfa88e', repeatMeters: 2.2, roughness: 0.78 });
  const houseMint = mats.pbr('ws_h3', { kind: 'plaster', color: '#9cb5a8', repeatMeters: 2.2, roughness: 0.78 });
  const awningRed = mats.pbr('ws_awn', { kind: 'fabric', color: '#b5453c', repeatMeters: 1.0, roughness: 0.65 });
  const winGlow = mats.trackMat(new THREE.MeshStandardMaterial({
    color: '#ffecc2', emissive: new THREE.Color('#ffbe5c'), emissiveIntensity: enhanced ? 1.5 : 0.4, roughness: 0.3,
  }));

  // Sari-Sari Store ("TINDAHAN NI ALING TESS") across road (x = -4.5, z = -12.8)
  b.addBox(5.2, 3.6, 4.2, houseCream, -4.5, 1.8, -13.2, { bevel: 0.04, cast: false });
  b.addBox(5.6, 0.14, 1.6, awningRed, -4.5, 2.75, -10.5, { rx: 0.25, bevel: 0.02, cast: false });
  b.addBox(2.4, 1.15, 0.12, winGlow, -4.5, 1.65, -11.06, { cast: false });
  const sariTex = makeSignTexture('SARI-SARI STORE', 'ALING TESS', '#b83c32', '#fff7e0', '#f5cf58');
  const sariMat = mats.trackMat(new THREE.MeshStandardMaterial({ map: sariTex, roughness: 0.48 }));
  const sariSign = new THREE.Mesh(b.trackGeo(new THREE.BoxGeometry(3.2, 0.65, 0.08)), sariMat);
  sariSign.position.set(-4.5, 3.25, -11.0);
  b.applyLayer(sariSign);
  group.add(sariSign);

  // Neighboring 2-story Filipino houses (center-right & far-right)
  b.addBox(6.2, 5.4, 4.6, housePeach, 3.2, 2.7, -13.6, { bevel: 0.04, cast: false });
  b.addBox(6.5, 0.18, 5.0, roofMetal, 3.2, 5.5, -13.6, { bevel: 0.02, cast: false });
  for (const wy of [1.7, 3.9]) for (const wx of [1.8, 4.6]) b.addBox(1.1, 1.0, 0.1, winGlow, wx, wy, -11.26, { cast: false });

  b.addBox(5.6, 4.4, 4.4, houseMint, 10.2, 2.2, -13.2, { bevel: 0.04, cast: false });
  b.addBox(5.8, 0.16, 4.6, roofMetal, 10.2, 4.5, -13.2, { bevel: 0.02, cast: false });
  b.addBox(1.2, 1.0, 0.1, winGlow, 9.6, 2.8, -10.96, { cast: false });

  // Atmospheric distant city/hill silhouette (dusty blue-lavender, NEVER black!)
  const distHillMat = mats.trackMat(new THREE.MeshBasicMaterial({ color: '#6b7b8f', fog: false }));
  for (const [hx, sy, sx] of [[-24, 8, 22], [0, 10, 26], [26, 7.5, 22]]) {
    b.addSphere(1, 12, 8, distHillMat, hx, sy * 0.25, -52, { sx, sy, sz: 8, cast: false, recv: false });
  }

  // Streetlamp + swaying tropical trees
  const poleMat = mats.pbr('ws_pole', { kind: 'metal', color: '#4c545e', roughness: 0.52, metalness: 0.45 });
  b.addCyl(0.08, 0.11, 5.8, 10, poleMat, 3.6, 2.9, -1.8);
  b.addCyl(0.05, 0.05, 1.2, 8, poleMat, 3.1, 5.5, -1.8, { rz: Math.PI / 2 });
  b.addSphere(0.18, 10, 8, shedLampMat, 2.5, 5.38, -1.8, { cast: false });

  const trunkMat = mats.pbr('ws_trunk', { kind: 'bark', color: '#6e5642', repeatMeters: 0.8 });
  const leafMat = mats.pbr('ws_leaf', { kind: 'flat', color: '#4d7d42', roughness: 0.72 });
  const trees = [];
  for (const [tx, tz, sc] of [[-5.6, -2.4, 1.05], [5.8, -2.6, 1.15], [-9.2, -11.5, 1.25], [14.2, -11.8, 1.1]]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    group.add(tg);
    b.addCyl(0.14 * sc, 0.22 * sc, 3.2 * sc, 8, trunkMat, 0, 1.6 * sc, 0, { parent: tg, cast: false });
    const crown = new THREE.Group();
    crown.position.set(0, 3.3 * sc, 0);
    tg.add(crown);
    b.addSphere(1.15 * sc, 10, 8, leafMat, 0, 0.4 * sc, 0, { parent: crown, sx: 1.2, sy: 0.85, sz: 1.1, cast: false });
    b.addSphere(0.85 * sc, 10, 8, leafMat, -0.7 * sc, 0.1 * sc, 0.2 * sc, { parent: crown, cast: false });
    b.addSphere(0.82 * sc, 10, 8, leafMat, 0.65 * sc, 0.15 * sc, -0.15 * sc, { parent: crown, cast: false });
    trees.push({ crown, idx: tx });
  }

  // 5) Animated Passing Philippine Tricycle (glides smoothly along road at z = -6.2)
  const trikeGroup = new THREE.Group();
  const trikeBlue = mats.pbr('ws_tblue', { kind: 'metal', color: '#2e6da8', roughness: 0.4, metalness: 0.35 });
  const trikeCanopy = mats.pbr('ws_tcan', { kind: 'fabric', color: '#d9a438', roughness: 0.62 });
  const tireMat = mats.pbr('ws_tire', { kind: 'flat', color: '#2c3035', roughness: 0.8 });
  b.addBox(1.5, 0.62, 0.95, trikeBlue, 0, 0.62, 0, { parent: trikeGroup, bevel: 0.04, cast: false });
  b.addBox(1.55, 0.10, 1.05, trikeCanopy, 0, 1.52, 0, { parent: trikeGroup, bevel: 0.02, cast: false });
  for (const px of [-0.68, 0.68]) for (const pz of [-0.44, 0.44]) b.addCyl(0.025, 0.025, 0.86, 6, poleMat, px, 1.12, pz, { parent: trikeGroup, cast: false });
  const trikeWheels = [];
  for (const [wx, wz] of [[-0.55, 0.48], [0.55, 0.48], [0.0, -0.52]]) {
    const w = b.addCyl(0.26, 0.26, 0.10, 12, tireMat, wx, 0.26, wz, { parent: trikeGroup, rx: Math.PI / 2, cast: false });
    trikeWheels.push(w);
  }
  b.addSphere(0.09, 8, 6, shedLampMat, -0.78, 0.72, 0, { parent: trikeGroup, cast: false });
  trikeGroup.position.set(4.5, 0, -6.2);
  group.add(trikeGroup);

  // 6) Story Props: Open Umbrella (Beat 1), Coffee Cup w/ Steam (Beat 2), Dropped Notebooks (Beat 10)
  const umbrellaGroup = new THREE.Group();
  const umbCanopy = mats.pbr('ws_umb', { kind: 'fabric', color: '#2b4f82', roughness: 0.48 });
  const umbTrim = mats.pbr('ws_umb_t', { kind: 'metal', color: '#d9b04c', roughness: 0.38, metalness: 0.4 });
  const umbShaft = mats.pbr('ws_umb_s', { kind: 'metal', color: '#383d45', roughness: 0.4, metalness: 0.6 });
  b.addCyl(0.04, 0.78, 0.28, 12, umbCanopy, 0, 0.14, 0, { parent: umbrellaGroup });
  b.addCyl(0.79, 0.79, 0.025, 12, umbTrim, 0, 0.01, 0, { parent: umbrellaGroup, cast: false });
  b.addCyl(0.016, 0.016, 0.92, 8, umbShaft, 0, -0.34, 0, { parent: umbrellaGroup });
  b.addCyl(0.024, 0.024, 0.14, 8, benchWood, 0, -0.82, 0, { parent: umbrellaGroup });
  // Grip anchor at exact handle center so Miguel's hand grips it via propAnchor IK (ZERO floating umbrella!)
  const umbrellaGrip = new THREE.Object3D();
  umbrellaGrip.position.set(0, -0.80, 0);
  umbrellaGroup.add(umbrellaGrip);
  umbrellaGroup.position.set(0.08, 1.82, 0.08);
  umbrellaGroup.rotation.z = -0.18;
  group.add(umbrellaGroup);

  const coffeeGroup = new THREE.Group();
  const cupMat = mats.pbr('ws_cup', { kind: 'flat', color: '#f2ece2', roughness: 0.55 });
  const sleeveMat = mats.pbr('ws_slv', { kind: 'wood', color: '#a87c4f', repeatMeters: 0.3 });
  b.addCyl(0.055, 0.042, 0.15, 12, cupMat, 0, 0.075, 0, { parent: coffeeGroup, cast: false });
  b.addCyl(0.052, 0.048, 0.06, 12, sleeveMat, 0, 0.075, 0, { parent: coffeeGroup, cast: false });
  b.addCyl(0.058, 0.058, 0.02, 12, poleMat, 0, 0.155, 0, { parent: coffeeGroup, cast: false });
  const coffeeGrip = new THREE.Object3D();
  coffeeGrip.position.set(0, 0.075, 0);
  coffeeGroup.add(coffeeGrip);
  const steamSprites = [];
  for (let i = 0; i < 3; i++) {
    const ss = new THREE.Sprite(mats.makeCloudMat());
    ss.material.color.set('#ffffff');
    ss.material.opacity = 0.25;
    ss.scale.set(0.14, 0.14, 1);
    b.applyLayer(ss);
    coffeeGroup.add(ss);
    steamSprites.push({ sp: ss, ph: i * 0.33 });
  }
  coffeeGroup.position.set(0.24, 0.88, -0.58);
  coffeeGroup.visible = false;
  group.add(coffeeGroup);

  const notebooksGroup = new THREE.Group();
  for (const [nx, nz, ry, col] of [
    [-0.12, 0.55, 0.3, '#d9534f'], [0.18, 0.72, -0.45, '#3b82c4'], [0.02, 0.85, 0.18, '#5cb85c'],
  ]) {
    const nm = mats.pbr('ws_nb_' + col, { kind: 'flat', color: col, roughness: 0.62 });
    b.addBox(0.22, 0.028, 0.30, nm, nx, 0.03, nz, { parent: notebooksGroup, ry, bevel: 0.005 });
  }
  notebooksGroup.visible = false;
  group.add(notebooksGroup);

  // 7) Reusable Weather System (Rain + Puddles + Eaves Drips)
  const weather = createWeatherSystem({ mode, enhanced });
  group.add(weather.group);

  // 8) Balanced Lighting Rig (switches cleanly with mood!)
  const sun = new THREE.DirectionalLight('#b8cde0', 1.25);
  sun.position.set(9, 14, 10);
  sun.target.position.set(0, 0.8, 0);
  sun.castShadow = enhanced;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -7; sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -7;
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 36;
  sun.shadow.radius = 3.2;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  if (enhanced) sun.shadow.camera.layers.enable(NOINK_LAYER);
  group.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight('#c8dcf0', '#8c8880', 0.95);
  const shedLamp = new THREE.PointLight('#ffd28a', 1.65, 11.0, 1.3);
  shedLamp.position.set(0, 2.38, 0.35);
  const streetFill = new THREE.PointLight('#dce6f2', 1.15, 16.0, 1.2);
  streetFill.position.set(0.5, 2.4, 3.6);
  const fillRim = new THREE.DirectionalLight('#ffcf99', 0.58);
  fillRim.position.set(-8, 6, 10);
  group.add(hemi, shedLamp, streetFill, fillRim);

  let baseLampIntensity = 1.65;

  function setMood(m) {
    weather.setMode(m);
    umbrellaGroup.visible = m === 'rain';
    coffeeGroup.visible = m === 'clear_morning';
    notebooksGroup.visible = m === 'golden_sunset';
    if (m === 'rain') {
      skyMat.uniforms.uTop.value.set('#43586e');
      skyMat.uniforms.uMid.value.set('#647b91');
      skyMat.uniforms.uHor.value.set('#96abc0');
      sun.color.set('#bcd2e6'); sun.intensity = 1.35;
      hemi.color.set('#c4daed'); hemi.groundColor.set('#808892'); hemi.intensity = 0.95;
      baseLampIntensity = 1.65;
      shedLamp.intensity = baseLampIntensity;
      streetFill.intensity = 1.15;
      roadMat.roughness = 0.34;
      distHillMat.color.set('#64768a');
      for (const c of clouds) c.sp.material.color.set('#b8c6d4');
    } else if (m === 'clear_morning') {
      skyMat.uniforms.uTop.value.set('#3d7ec7');
      skyMat.uniforms.uMid.value.set('#80b5e6');
      skyMat.uniforms.uHor.value.set('#d9ecfa');
      sun.color.set('#fff0d1'); sun.intensity = 1.85;
      hemi.color.set('#d6ebff'); hemi.groundColor.set('#948e82'); hemi.intensity = 0.92;
      baseLampIntensity = 0.45;
      shedLamp.intensity = baseLampIntensity;
      streetFill.intensity = 0.85;
      roadMat.roughness = 0.82;
      distHillMat.color.set('#7b9ab8');
      for (const c of clouds) c.sp.material.color.set('#ffffff');
    } else { // golden_sunset
      skyMat.uniforms.uTop.value.set('#466ea6');
      skyMat.uniforms.uMid.value.set('#db8e63');
      skyMat.uniforms.uHor.value.set('#f7c686');
      sun.color.set('#ffc980'); sun.intensity = 1.95;
      hemi.color.set('#ffe0b5'); hemi.groundColor.set('#8c7d72'); hemi.intensity = 0.95;
      baseLampIntensity = 1.35;
      shedLamp.intensity = baseLampIntensity;
      streetFill.intensity = 1.0;
      roadMat.roughness = 0.78;
      distHillMat.color.set('#8a728a');
      for (const c of clouds) c.sp.material.color.set('#ffd9b0');
    }
  }
  setMood(mode);

  function update(t) {
    weather.update(t);
    for (const c of clouds) c.sp.position.x = c.cx + Math.sin(t * c.spd) * 2.5;
    for (const tr of trees) tr.crown.rotation.z = Math.sin(t * 1.4 + tr.idx) * 0.045;
    // Passing tricycle glides smoothly across street
    const tx = 11.0 - ((t * 1.65) % 24.0);
    trikeGroup.position.x = tx;
    for (const w of trikeWheels) w.rotation.z = t * 6.0;
    // Deterministic subtle warm shed lamp pulse (pure function of t -> 100% identical same-frame!)
    shedLamp.intensity = baseLampIntensity * (0.98 + 0.02 * Math.sin(t * 7.5));
    // Coffee steam wisps
    for (const s of steamSprites) {
      const u = (t * 0.6 + s.ph) % 1.0;
      s.sp.position.set(Math.sin(t * 2.2 + s.ph * 6) * 0.03, 0.18 + u * 0.26, 0);
      s.sp.material.opacity = (1 - u) * 0.28;
    }
  }

  const _tmpGrip = new THREE.Vector3();
  group.userData = {
    setName: 'waiting_shed',
    bgColor: '#8ba1b5',
    isOutdoor: true,
    ready: assets.ready(),
    weather,
    props: { umbrellaGroup, coffeeGroup, notebooksGroup },
    getUmbrellaGripWorld: () => { umbrellaGroup.updateMatrixWorld(true); return umbrellaGrip.getWorldPosition(_tmpGrip).toArray(); },
    getCoffeeGripWorld: () => { coffeeGroup.updateMatrixWorld(true); return coffeeGrip.getWorldPosition(_tmpGrip).toArray(); },
    lights: { sun, hemi, shedLamp, fillRim },
    setMood,
    update,
    dispose() {
      signTex.dispose();
      sariTex.dispose();
      sun.shadow?.map?.dispose();
      sun.dispose();
      weather.dispose();
      b.dispose();
      mats.dispose();
      assets.dispose();
    },
  };
  return group;
}
