import * as THREE from 'three';
import { createMaterialFactory } from '../materials/factory.mjs';
import { createSetBuilder } from '../props/library.mjs';
import { CHAR_H, NOINK_LAYER } from '../config.mjs';

/**
 * Set 5: Plaza with Fountain (saturated daylight outdoor grade, sky dome fog:false,
 * distant tree line with soft horizon haze, carved stone fountain with integer repeat.x=6,
 * DoubleSide bowl + fill, turquoise animated water + foam + spray, benches, lamp posts, house).
 */
/**
 * Procedural outdoor interlocking stone/brick plaza paver maps (`plaza_stone_brick_paver`).
 * Neutral cool limestone & slate-grey stone cobble bricks with staggered mortar joints (NEVER wood planks!).
 */
function makeStoneBrickPavingMaps(repeatX = 10, repeatY = 10) {
  const size = 512;
  const colC = document.createElement('canvas'); colC.width = colC.height = size;
  const cCtx = colC.getContext('2d');
  const bumpC = document.createElement('canvas'); bumpC.width = bumpC.height = size;
  const bCtx = bumpC.getContext('2d');

  // Mortar bed
  cCtx.fillStyle = '#737470'; cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#282828'; bCtx.fillRect(0, 0, size, size);

  let seed = 918273;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const rows = 8, cols = 4;
  const rh = size / rows, cw = size / cols, gap = 6;
  const stoneTones = ['#a8a7a2', '#9d9c97', '#b3b0a8', '#929390', '#aba69e', '#8e908e'];
  for (let r = 0; r < rows; r++) {
    const xOff = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff + gap * 0.5;
      const y = r * rh + gap * 0.5;
      const w = cw - gap, h = rh - gap;
      const tone = stoneTones[Math.floor(rnd() * stoneTones.length)];
      cCtx.fillStyle = tone;
      cCtx.fillRect(x, y, w, h);
      // Subtle mineral speckle & stone edge bevel
      for (let k = 0; k < 28; k++) {
        cCtx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,42,46,0.09)';
        cCtx.fillRect(x + rnd() * w, y + rnd() * h, 3 + rnd() * 6, 3 + rnd() * 5);
      }
      cCtx.strokeStyle = 'rgba(255,255,255,0.14)'; cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      const bv = Math.round(180 + rnd() * 55);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  const map = new THREE.CanvasTexture(colC);
  map.name = 'plaza_stone_brick_paver_albedo';
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 12;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.name = 'plaza_stone_brick_paver_bump';
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = 12;

  return { map, bumpMap };
}

export function buildPlazaFountain({ enhanced = true } = {}) {
  const group = new THREE.Group();
  const mats = createMaterialFactory(enhanced);
  const b = createSetBuilder(group, mats, enhanced);

  const grassMat = mats.pbr('pl_grass', { kind: 'grass', color: '#5f9147', repeatMeters: 4.5, width: 64, height: 64, roughness: 0.88 });
  // True interlocking outdoor stone/brick plaza paving (14m / 1.35m = ~10.4 repeats -> NEVER wooden decking!)
  const stoneMaps = makeStoneBrickPavingMaps(10, 10);
  const paveMat = mats.trackMat(new THREE.MeshStandardMaterial({
    name: 'plaza_stone_brick_paver',
    map: stoneMaps.map,
    bumpMap: enhanced ? stoneMaps.bumpMap : null,
    bumpScale: 0.025,
    roughness: 0.84,
    metalness: 0.0,
  }));
  const kerbMat = mats.pbr('pl_kerb', { kind: 'stone', color: '#cfc6b5', repeatMeters: 1.2, roughness: 0.78 });
  // Fountain stone with exact integer repeatX = 6 around circumference (zero cylinder streaks!)
  const fountainStone = mats.pbr('pl_fountain_stone', {
    kind: 'stone',
    color: '#d4ccbc',
    repeatX: 6,
    repeatY: 2,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const waterMat = mats.makeWaterMat();
  const foamMat = mats.trackMat(new THREE.MeshStandardMaterial({
    color: '#e8fbff',
    roughness: 0.35,
    transparent: true,
    opacity: 0.72,
  }));

  // Sky dome (fog: false, saturated blue-to-warm-horizon gradient)
  const skyGeo = b.trackGeo(new THREE.SphereGeometry(62, 28, 18));
  const skyMat = mats.trackMat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#3b82c4') },
      uMid: { value: new THREE.Color('#7ebce6') },
      uHor: { value: new THREE.Color('#ebe0cf') },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHor;
      varying vec3 vP;
      void main() {
        float h = clamp(vP.y, 0.0, 1.0);
        vec3 col = h < 0.28 ? mix(uHor, uMid, h / 0.28) : mix(uMid, uTop, pow((h - 0.28) / 0.72, 0.7));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  b.applyLayer(skyDome);
  group.add(skyDome);

  // Soft sun glow sprite & drifting cloud billboards (fog: false)
  const sunGlow = new THREE.Sprite(mats.makeSunGlowMat());
  sunGlow.position.set(16, 19, -28);
  sunGlow.scale.set(12, 12, 1);
  b.applyLayer(sunGlow);
  group.add(sunGlow);

  const cloudData = [
    [-10, 11.5, -24, 9.5, 4.0, 0.14],
    [3, 13.0, -27, 11.0, 4.4, 0.11],
    [13, 10.5, -22, 8.2, 3.6, 0.16],
  ];
  for (const [cx, cy, cz, sx, sy, spd] of cloudData) {
    const sp = new THREE.Sprite(mats.makeCloudMat());
    sp.position.set(cx, cy, cz);
    sp.scale.set(sx, sy, 1);
    b.applyLayer(sp);
    group.add(sp);
    b.animators.push((t) => {
      sp.position.x = cx + Math.sin(t * spd) * 1.6;
    });
  }

  // Ground grass + paved plaza + raised beveled stone kerb
  b.addPlane(80, 80, grassMat, 0, -0.02, -6, { rx: -Math.PI / 2, cast: false, recv: true });
  b.addBox(12.5, 0.08, 12.5, paveMat, 0, -0.02, -0.5, { bevel: 0.015, cast: false });
  // Raised stone kerbs around plaza edge
  b.addBox(12.8, 0.14, 0.28, kerbMat, 0, 0.05, -6.75, { bevel: 0.02 });
  b.addBox(0.28, 0.14, 12.8, kerbMat, -6.35, 0.05, -0.5, { bevel: 0.02 });
  b.addBox(0.28, 0.14, 12.8, kerbMat, 6.35, 0.05, -0.5, { bevel: 0.02 });

  // Hero Prop: Carved Stone Tiered Fountain (center-back at z=-2.8)
  const fx = 0, fz = -2.8;
  b.addContactShadow(fx, fz, 3.8, 3.8, 0.35);
  // Outer cylindrical basin wall (openEnded + DoubleSide so turquoise water pool is visible inside!)
  b.addCyl(1.62, 1.72, 0.56, 28, fountainStone, fx, 0.28, fz, { openEnded: true });
  b.addCyl(1.58, 1.58, 0.08, 28, fountainStone, fx, 0.06, fz, { cast: false }); // basin floor
  const rimGeo = b.trackGeo(new THREE.TorusGeometry(1.62, 0.085, 12, 32));
  const rimMesh = new THREE.Mesh(rimGeo, fountainStone);
  rimMesh.position.set(fx, 0.55, fz);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  b.applyLayer(rimMesh);
  group.add(rimMesh);
  // Inner water surface (turquoise animated normal map clearly visible!)
  b.addCyl(1.55, 1.55, 0.04, 28, waterMat, fx, 0.48, fz, { cast: false });
  // Foam ring around fountain rim & center column
  const ringGeo1 = b.trackGeo(new THREE.TorusGeometry(1.44, 0.032, 8, 32));
  const foam1 = new THREE.Mesh(ringGeo1, foamMat);
  foam1.position.set(fx, 0.515, fz);
  foam1.rotation.x = Math.PI / 2;
  b.applyLayer(foam1);
  group.add(foam1);

  const ringGeo2 = b.trackGeo(new THREE.TorusGeometry(0.42, 0.035, 8, 24));
  const foam2 = new THREE.Mesh(ringGeo2, foamMat);
  foam2.position.set(fx, 0.52, fz);
  foam2.rotation.x = Math.PI / 2;
  b.applyLayer(foam2);
  group.add(foam2);

  // Center carved pedestal + upper bowl + finial spout
  b.addCyl(0.26, 0.36, 1.05, 18, fountainStone, fx, 0.85, fz);
  b.addCyl(0.76, 0.28, 0.24, 20, fountainStone, fx, 1.42, fz);
  b.addCyl(0.68, 0.68, 0.04, 20, waterMat, fx, 1.51, fz, { cast: false });
  b.addCyl(0.12, 0.18, 0.42, 14, fountainStone, fx, 1.72, fz);
  b.addSphere(0.13, 12, 10, fountainStone, fx, 1.96, fz);

  // Soft fountain water spray particles (round radial sprite, animated arc)
  const sprayCount = 64;
  const sprayPos = new Float32Array(sprayCount * 3);
  const sprayGeo = b.trackGeo(new THREE.BufferGeometry());
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayPts = new THREE.Points(sprayGeo, mats.makeSpraySpriteMat(0.45));
  b.applyLayer(sprayPts);
  group.add(sprayPts);

  b.animators.push((t) => {
    if (waterMat.userData.waterNormalMap) {
      waterMat.userData.waterNormalMap.offset.set(t * 0.08, t * 0.06);
    }
    const attr = sprayGeo.getAttribute('position');
    for (let i = 0; i < sprayCount; i++) {
      const phase = ((t * 0.85 + i / sprayCount) % 1);
      const ang = (i * 2.39996);
      const rad = 0.08 + phase * 0.56;
      const py = 2.02 + Math.sin(phase * Math.PI) * 0.45 - phase * phase * 1.45;
      attr.setXYZ(i, fx + Math.cos(ang) * rad, Math.max(0.52, py), fz + Math.sin(ang) * rad);
    }
    attr.needsUpdate = true;
  });

  // Charming sunlit plaza house (back-left) with shutters, recessed door frame & steps
  const hx = -4.8, hz = -8.6;
  const hWall = mats.pbr('pl_house_wall', { kind: 'plaster', color: '#e5d8c3', repeatMeters: 2.0 });
  const hRoof = mats.pbr('pl_house_roof', { kind: 'tile', color: '#a8533b', repeatMeters: 1.0, grout: '#783625' });
  const hShutter = mats.pbr('pl_house_shutter', { kind: 'wood', color: '#4d6f5c', repeatMeters: 0.6 });
  const hWin = mats.pbr('pl_house_win', { kind: 'glass', color: '#6b94ad', opacity: 0.82 });
  b.addBox(4.8, 3.2, 3.8, hWall, hx, 1.6, hz, { bevel: 0.025 });
  b.addCyl(0.15, 3.65, 1.65, 4, hRoof, hx, 4.0, hz, { ry: Math.PI / 4 });
  b.addDoorFrame(hx, 0.18, hz + 1.92, 0, '#7c5338');
  // Front steps
  b.addBox(1.35, 0.18, 0.65, kerbMat, hx, 0.09, hz + 2.2, { bevel: 0.012 });
  // Windows with beveled shutters
  for (const wx of [-1.45, 1.45]) {
    b.addBox(0.76, 0.92, 0.08, hWin, hx + wx, 1.85, hz + 1.9, { bevel: 0.008 });
    b.addBox(0.24, 0.92, 0.06, hShutter, hx + wx - 0.52, 1.85, hz + 1.92, { bevel: 0.008 });
    b.addBox(0.24, 0.92, 0.06, hShutter, hx + wx + 0.52, 1.85, hz + 1.92, { bevel: 0.008 });
  }

  // Trees with real furrowed bark + bright translucent-tinted multi-tone foliage (zero crushed dark trees!)
  const barkMat = mats.pbr('pl_bark', { kind: 'bark', color: '#634835', repeatMeters: 0.9 });
  const leafA = mats.pbr('pl_leafA', { kind: 'flat', color: '#4d873e', roughness: 0.68 });
  const leafB = mats.pbr('pl_leafB', { kind: 'flat', color: '#6da64c', roughness: 0.62 });
  const leafC = mats.pbr('pl_leafC', { kind: 'flat', color: '#82b859', roughness: 0.58 });
  // Add subtle warm emissive translucency so shadow side of foliage stays >= 15% luminance
  if (enhanced) {
    leafA.emissive = new THREE.Color('#1d3614'); leafA.emissiveIntensity = 0.25;
    leafB.emissive = new THREE.Color('#274719'); leafB.emissiveIntensity = 0.28;
    leafC.emissive = new THREE.Color('#2f521d'); leafC.emissiveIntensity = 0.28;
  }

  const addTree = (tx, tz, sc = 1.0) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    group.add(tg);
    b.addContactShadow(tx, tz, 2.2 * sc, 2.2 * sc, 0.28);
    b.addCyl(0.14 * sc, 0.22 * sc, 2.1 * sc, 10, barkMat, 0, 1.05 * sc, 0, { parent: tg });
    const crown = new THREE.Group();
    crown.position.set(0, 2.35 * sc, 0);
    tg.add(crown);
    b.addSphere(0.95 * sc, 12, 10, leafA, 0, 0, 0, { parent: crown });
    b.addSphere(0.75 * sc, 10, 8, leafB, 0.52 * sc, 0.25 * sc, 0.2 * sc, { parent: crown });
    b.addSphere(0.72 * sc, 10, 8, leafB, -0.5 * sc, 0.18 * sc, -0.15 * sc, { parent: crown });
    b.addSphere(0.62 * sc, 10, 8, leafC, 0.12 * sc, 0.65 * sc, 0.18 * sc, { parent: crown });
    b.animators.push((t) => {
      crown.rotation.z = Math.sin(t * 0.7 + tx) * 0.018;
    });
  };
  addTree(4.4, -5.8, 1.15);
  addTree(-5.2, -3.2, 0.95);
  addTree(5.8, -1.6, 0.92);

  // Distant tree line & gentle rolling hills blended into horizon haze (no big domes, no hard grass horizon!)
  const farHillMat = mats.pbr('pl_far_hill', { kind: 'flat', color: '#789c6c', roughness: 0.92 });
  const farTreeMat = mats.pbr('pl_far_tree', { kind: 'flat', color: '#648b58', roughness: 0.88 });
  for (let i = -5; i <= 5; i++) {
    b.addSphere(5.5, 12, 8, farHillMat, i * 6.0, -3.2, -28, { sx: 1.8, sy: 0.55, sz: 0.7, cast: false, recv: false });
    const hVar = 1.15 + ((Math.abs(i) * 7) % 3) * 0.25;
    b.addSphere(1.15 * hVar, 10, 8, farTreeMat, i * 3.1 + 0.8, 0.9 * hVar, -19.5 - Math.abs(i) * 0.4, { sx: 1.15, sy: 1.05, sz: 0.85, cast: false, recv: false });
  }

  // Park benches, lamp posts, trash bin, flower planters, foreground leaves
  b.addBench(-2.65, 0, -2.5, 0.52);
  b.addBench(2.65, 0, -2.5, -0.52);
  b.addLampPost(-3.4, 0, -4.8);
  b.addLampPost(3.4, 0, -4.8);
  // Park trash bin
  const binMat = mats.pbr('pl_bin', { kind: 'metal', color: '#3b5748', roughness: 0.45, metalness: 0.6 });
  b.addContactShadow(3.55, -2.15, 0.48, 0.48, 0.28);
  b.addCyl(0.18, 0.16, 0.68, 14, binMat, 3.55, 0.34, -2.15);
  b.addPottedPlant(-2.35, 0, -5.4, 1.15);
  b.addPottedPlant(2.35, 0, -5.4, 1.15);
  b.addForegroundLeaves(-1.55, 0.42, 2.85, -1);

  // Outdoor lighting rig with extended shadow camera covering house, trees & fountain
  const sun = new THREE.DirectionalLight('#fff0d8', 1.62);
  sun.position.set(11.5, 13.5, 8.5);
  sun.target.position.set(-0.5, 0.5, -3.0);
  sun.castShadow = enhanced;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -12.5;
  sun.shadow.camera.right = 12.5;
  sun.shadow.camera.top = 12.5;
  sun.shadow.camera.bottom = -10.5;
  sun.shadow.camera.near = 2.0;
  sun.shadow.camera.far = 36.0;
  sun.shadow.radius = 3.2;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.038;
  if (enhanced) sun.shadow.camera.layers.enable(NOINK_LAYER);
  group.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight('#c8e4ff', '#8f8468', 0.52);
  const rim = new THREE.DirectionalLight('#b8d8ff', 0.34);
  rim.position.set(-9.0, 6.0, -7.0);
  const bounce = new THREE.PointLight('#ffe8c4', 0.36, 9.0, 1.5);
  bounce.position.set(0, 0.55, 0.4);
  const bowlFill = new THREE.PointLight('#b8efff', 0.6, 4.5, 1.6);
  bowlFill.position.set(fx, 1.15, fz + 0.3);
  group.add(hemi, rim, bounce, bowlFill);

  group.userData = {
    setName: 'plaza_fountain',
    bgColor: '#98c4e4',
    isOutdoor: true,
    lights: { sun, hemi, rim, bounce, bowlFill },
    atmosphere: b.atmosphere,
    foreground: b.foreground,
    camera: {
      pos: [0.0, CHAR_H * 1.1, 5.25],
      target: [0.0, CHAR_H * 0.76, -2.6],
      fov: 48,
      focusDist: 4.5,
    },
    meta: {
      charPos: [0.0, 0, 1.35],
      hasWindow: false,
      windowBoxes: [],
      lampBoxes: [[0.58, 0.0, 0.92, 0.25]], // sun glow area in upper right sky
    },
    update(t) {
      for (const fn of b.animators) fn(t);
    },
    dispose() {
      stoneMaps.map.dispose();
      stoneMaps.bumpMap.dispose();
      sun.shadow?.map?.dispose();
      sun.dispose();
      b.dispose();
      mats.dispose();
    },
  };
  return group;
}
