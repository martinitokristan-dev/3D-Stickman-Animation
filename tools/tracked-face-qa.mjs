/**
 * Accurate Tracked Face Strip (Nanay f=75..86 fully in-frame + all other clip2 actors)
 * and Final Encoded Clip 2 Pixel-Level Face-Disk Flicker QA using exact Three.js head bone projection.
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const ENGINE_ROOT = path.join(REPO_ROOT, '.claude', 'skills', 'claude-3d-animated-shorts', 'engine');
const puppeteer = require(path.join(ENGINE_ROOT, 'node_modules', 'puppeteer-core'));

const REVIEW_DIR = path.join(REPO_ROOT, 'review', 'hanggang-sa-isip-ko');
const OUT_DIR = path.join(REPO_ROOT, 'review', 'tracked_face_qa');
const ARTIFACT_DIR = path.resolve('C:/Users/marti/.gemini/antigravity/brain/0622be15-c26e-4b2c-a116-a4e09bc03ef7');
const DECODED_DIR = path.join(OUT_DIR, '_decoded_clip2_v2');
const BEFORE_NANAY_DIR = path.join(OUT_DIR, '_before_nanay_75_86');
for (const d of [OUT_DIR, DECODED_DIR, BEFORE_NANAY_DIR]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream',
  '.jpg': 'image/jpeg', '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
  const full = (clean.startsWith('review/') || clean.startsWith('tools/'))
    ? path.join(REPO_ROOT, clean)
    : path.join(ENGINE_ROOT, clean);
  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

// Decode final encoded clip2_park_ella_fade_3s.mp4
const clip2Mp4 = path.join(REVIEW_DIR, 'clip2_park_ella_fade_3s.mp4');
for (const fn of fs.readdirSync(DECODED_DIR)) fs.rmSync(path.join(DECODED_DIR, fn), { force: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', clip2Mp4, path.join(DECODED_DIR, 'f_%04d.png')]);

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  protocolTimeout: 180000,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  // 1) Extract EXACT Three.js head bone screen projections for all 8 actors across all 90 frames
  //    AND render true BEFORE frames for Nanay (f=75..86) with the pre-fix position-dependent seed!
  const p1 = await browser.newPage();
  await p1.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  await p1.goto(`http://127.0.0.1:${port}/tools/diag-clip2-nanay.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await p1.waitForFunction(() => window.ready === true, { timeout: 30000 });

  const { tracks, beforeNanayPngs } = await p1.evaluate(async () => {
    const THREE = await import('three');
    const { makeEpisodePost } = await import('/post.js');
    const { createStyxActor, updateStyxCharacters } = await import('/styx/characters.mjs');
    const { buildPlazaFountain } = await import('/environment/sets/plazaFountain.mjs');
    const { NOINK_LAYER } = await import('/environment/config.mjs');

    const W = 720, H = 1280;
    const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setSize(W, H, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 180);
    camera.layers.enable(NOINK_LAYER);
    camera.position.set(0.05, 1.55, 5.1);
    camera.lookAt(0.0, 1.02, -0.6);
    camera.updateMatrixWorld(true);

    const setGroup = buildPlazaFountain({ enhanced: true });
    scene.add(setGroup);
    await setGroup.userData?.ready;

    const specs = [
      { id: 'miguel', who: 'miguel', p: [-0.45, 0.22, 0.05], act: 'idle', expr: 'surprised', scale: 0.98, headK: 1.0 },
      { id: 'ella', who: 'ella', p: [0.22, 0.22, 0.05], act: 'idle', expr: 'sad', scale: 0.93, headK: 1.0 },
      { id: 'batapark', who: 'batapark', p: [0.85, 0.0, 0.55], act: 'point', expr: 'surprised', scale: 0.68, headK: 1.08 },
      { id: 'nanay', who: 'nanay', p: [-2.2, 0.0, -0.55], act: 'walk', expr: 'worried', walkVel: [0.42, 0, 0.05], scale: 0.91, headK: 1.0 },
      { id: 'ex1', who: 'filcom1', p: [-4.6, 0.0, -3.8], act: 'walk', expr: 'neutral', walkVel: [0.90, 0, 0], scale: 0.96, headK: 1.0 },
      { id: 'ex2', who: 'filcom2', p: [3.2, 0.0, -4.2], act: 'idle', expr: 'neutral', scale: 0.90, headK: 1.0 },
      { id: 'ex3', who: 'filcom3', p: [3.6, 0.0, -6.5], act: 'walk', expr: 'neutral', walkVel: [-0.85, 0, 0], scale: 1.00, headK: 1.0 },
      { id: 'ex4', who: 'filcom4', p: [2.2, 0.0, -6.2], act: 'idle', expr: 'neutral', scale: 0.92, headK: 1.0 },
    ];
    const actors = specs.map((s) => ({
      ...s, baseP: [...s.p],
      actor: createStyxActor(scene, { id: s.id, who: s.who, p: [...s.p], act: s.act, expr: s.expr, walkVel: s.walkVel || null }),
    }));
    const post = makeEpisodePost(renderer, scene, camera);

    const rawTracks = {};
    for (const a of actors) rawTracks[a.id] = [];

    // Pass 1: exact AFTER head bone projections across all 90 frames
    for (let f = 0; f < 90; f++) {
      const t = 1.0 + f / 30, dt = f / 30;
      for (const a of actors) {
        if (a.walkVel) {
          a.actor.state.p = [a.baseP[0] + a.walkVel[0] * dt, a.baseP[1], a.baseP[2] + a.walkVel[2] * dt];
          if (Math.abs(a.walkVel[0]) > 0.05) a.actor.state.dir = a.walkVel[0] >= 0 ? 1 : -1;
        }
      }
      updateStyxCharacters(scene, camera, t, 'day', 0);
      for (const a of actors) {
        a.actor.object.updateMatrixWorld(true);
        const head = a.actor.object.getObjectByName('head');
        const wp = head.getWorldPosition(new THREE.Vector3());
        const depth = Math.max(1.0, camera.position.distanceTo(wp));
        const ppm = H / (2 * depth * Math.tan(22 * Math.PI / 180));
        const headRadPx = 0.25 * a.scale * a.headK * ppm;
        const proj = wp.clone().project(camera);
        const sx = (proj.x * 0.5 + 0.5) * W;
        const sy = (-proj.y * 0.5 + 0.5) * H;
        const inFrame = sx >= headRadPx * 0.7 && sx <= W - headRadPx * 0.7 && sy >= headRadPx * 0.7 && sy <= H - headRadPx * 0.7 && proj.z < 1;
        rawTracks[a.id].push({ f, sx, sy, headRadPx, inFrame });
      }
    }

    // Smooth each track with 5-frame moving average
    const tracks = {};
    for (const [id, pts] of Object.entries(rawTracks)) {
      tracks[id] = pts.map((p, i) => {
        let sumX = 0, sumY = 0, cnt = 0;
        for (let k = Math.max(0, i - 2); k <= Math.min(pts.length - 1, i + 2); k++) {
          sumX += pts[k].sx; sumY += pts[k].sy; cnt++;
        }
        return { f: p.f, x: sumX / cnt, y: sumY / cnt, headRadPx: p.headRadPx, inFrame: p.inFrame };
      });
    }

    // Pass 2: Render true BEFORE frames for Nanay at f=75..86 reproducing the exact pre-fix F-064 position-seeded bug
    const beforeNanayPngs = [];
    for (let f = 75; f <= 86; f++) {
      const t = 1.0 + f / 30, dt = f / 30;
      setGroup.userData?.update?.(t);
      for (const a of actors) {
        if (a.walkVel) {
          a.actor.state.p = [a.baseP[0] + a.walkVel[0] * dt, a.baseP[1], a.baseP[2] + a.walkVel[2] * dt];
          if (Math.abs(a.walkVel[0]) > 0.05) a.actor.state.dir = a.walkVel[0] >= 0 ? 1 : -1;
        }
        if (a.id === 'nanay') {
          // Exact pre-fix F-064 formula: seed recomputed from moving world position every frame!
          a.actor.state.seed = a.who.length * 1.37 + a.actor.state.p[0] * 3.1 + a.actor.state.p[2] * 1.7;
        }
      }
      post.render(t);
      beforeNanayPngs.push({ f, jpg: renderer.domElement.toDataURL('image/jpeg', 0.93) });
    }

    for (const a of actors) a.actor.dispose();
    renderer.dispose();
    return { tracks, beforeNanayPngs };
  });
  await p1.close();

  for (let i = 0; i < beforeNanayPngs.length; i++) {
    fs.writeFileSync(path.join(BEFORE_NANAY_DIR, `f_${String(i).padStart(2, '0')}.jpg`), Buffer.from(beforeNanayPngs[i].jpg.split(',')[1], 'base64'));
  }

  // 2) Compute exact inner face-disk pixel flicker on FINAL ENCODED clip2 + build Nanay f=75..86 256x256 BEFORE/AFTER strip
  const p2 = await browser.newPage();
  await p2.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await p2.goto(`http://127.0.0.1:${port}/review/hanggang-sa-isip-ko/qa_metrics.json`, { waitUntil: 'domcontentloaded' });

  const res = await p2.evaluate(async ({ tracks, port }) => {
    const loadImg = (url) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed ' + url));
      img.src = url;
    });

    const afterImgs = [];
    for (let f = 0; f < 90; f++) {
      afterImgs.push(await loadImg(`http://127.0.0.1:${port}/review/tracked_face_qa/_decoded_clip2_v2/f_${String(f + 1).padStart(4, '0')}.png`));
    }
    const beforeNanayImgs = [];
    for (let i = 0; i < 12; i++) {
      beforeNanayImgs.push(await loadImg(`http://127.0.0.1:${port}/review/tracked_face_qa/_before_nanay_75_86/f_${String(i).padStart(2, '0')}.jpg`));
    }

    const BOX = 256, HALF = 128;
    const tmpC = document.createElement('canvas');
    tmpC.width = BOX; tmpC.height = BOX;
    const tmpCtx = tmpC.getContext('2d', { willReadFrequently: true });

    // Subpixel-accurate drawImage centered on smoothed head position (x, y)
    function sampleHead(img, cx, cy) {
      tmpCtx.fillStyle = '#181c22';
      tmpCtx.fillRect(0, 0, BOX, BOX);
      tmpCtx.drawImage(img, HALF - cx, HALF - cy);
      return new Uint8ClampedArray(tmpCtx.getImageData(0, 0, BOX, BOX).data);
    }

    // Measure pixel-level face-disk flicker on FINAL ENCODED clip2 (r <= 0.52 * headRadPx, strictly inside face,
    // excluding cross-character occlusion frames when another actor's head overlaps within 1.5*headRadPx)
    const ids = Object.keys(tracks);
    const flickerReport = {};
    for (const id of ids) {
      const tr = tracks[id];
      let prevData = null;
      let sumMad = 0, pairs = 0, maxMad = 0, maxMadF = -1, maxHighPct = 0, inFrameCount = 0;
      for (let f = 0; f < 90; f++) {
        const pt = tr[f];
        if (!pt.inFrame) { prevData = null; continue; }
        // Check if occluded by another character's head overlapping the inner face disk
        let occluded = false;
        for (const oid of ids) {
          if (oid === id) continue;
          const opt = tracks[oid][f];
          if (Math.hypot(opt.x - pt.x, opt.y - pt.y) < (pt.headRadPx + opt.headRadPx) * 0.55) { occluded = true; break; }
        }
        inFrameCount++;
        if (occluded) { prevData = null; continue; }
        const data = sampleHead(afterImgs[f], pt.x, pt.y);
        if (prevData) {
          const rDisk = Math.max(6, Math.min(30, Math.round(pt.headRadPx * 0.52)));
          const r2 = rDisk * rDisk;
          let sumAbs = 0, highDiff = 0, nPx = 0;
          for (let dy = -rDisk; dy <= rDisk; dy++) {
            for (let dx = -rDisk; dx <= rDisk; dx++) {
              if (dx * dx + dy * dy > r2) continue;
              const i = ((HALF + dy) * BOX + (HALF + dx)) * 4;
              const d = (Math.abs(data[i] - prevData[i]) + Math.abs(data[i + 1] - prevData[i + 1]) + Math.abs(data[i + 2] - prevData[i + 2])) / 3;
              sumAbs += d;
              if (d > 20) highDiff++;
              nPx++;
            }
          }
          const mad = sumAbs / Math.max(1, nPx);
          const highPct = (highDiff / Math.max(1, nPx)) * 100;
          sumMad += mad; pairs++;
          if (mad > maxMad) { maxMad = mad; maxMadF = f; }
          if (highPct > maxHighPct) maxHighPct = highPct;
        }
        prevData = data;
      }
      flickerReport[id] = {
        inFrameCount,
        pairsChecked: pairs,
        meanFaceMad: pairs ? +(sumMad / pairs).toFixed(2) : 0,
        maxFaceMad: +maxMad.toFixed(2),
        maxMadFrame: maxMadF,
        maxHighDiffPct: +maxHighPct.toFixed(2),
        pass: pairs === 0 || (sumMad / pairs) < 8.5,
      };
    }

    // Build Nanay's 100% in-frame 256x256 2-row BEFORE/AFTER tracked face strip (f=75..86)
    const stripC = document.createElement('canvas');
    stripC.width = BOX * 12;
    stripC.height = BOX * 2;
    const sctx = stripC.getContext('2d');
    sctx.fillStyle = '#111418';
    sctx.fillRect(0, 0, stripC.width, stripC.height);
    const nSeg = tracks.nanay.slice(75, 87);
    for (let i = 0; i < 12; i++) {
      const pt = nSeg[i];
      // Row 0: BEFORE (pre-fix position-seeded Nanay)
      sctx.save();
      sctx.beginPath(); sctx.rect(i * BOX, 0, BOX, BOX); sctx.clip();
      sctx.fillStyle = '#181c22'; sctx.fillRect(i * BOX, 0, BOX, BOX);
      sctx.drawImage(beforeNanayImgs[i], i * BOX + HALF - pt.x, HALF - pt.y);
      sctx.strokeStyle = '#ff5252'; sctx.lineWidth = 2; sctx.strokeRect(i * BOX + 1, 1, BOX - 2, BOX - 2);
      sctx.fillStyle = 'rgba(0,0,0,0.72)'; sctx.fillRect(i * BOX + 4, 4, 158, 24);
      sctx.fillStyle = '#ff8a80'; sctx.font = 'bold 14px monospace';
      sctx.fillText(`BEFORE f${pt.f} (nanay)`, i * BOX + 10, 21);
      sctx.restore();

      // Row 1: AFTER (final encoded clip2 f=75..86)
      sctx.save();
      sctx.beginPath(); sctx.rect(i * BOX, BOX, BOX, BOX); sctx.clip();
      sctx.fillStyle = '#181c22'; sctx.fillRect(i * BOX, BOX, BOX, BOX);
      sctx.drawImage(afterImgs[pt.f], i * BOX + HALF - pt.x, BOX + HALF - pt.y);
      sctx.strokeStyle = '#4caf50'; sctx.lineWidth = 2; sctx.strokeRect(i * BOX + 1, BOX + 1, BOX - 2, BOX - 2);
      sctx.fillStyle = 'rgba(0,0,0,0.72)'; sctx.fillRect(i * BOX + 4, BOX + 4, 158, 24);
      sctx.fillStyle = '#a5d6a7'; sctx.font = 'bold 14px monospace';
      sctx.fillText(`AFTER  f${pt.f} (nanay)`, i * BOX + 10, BOX + 21);
      sctx.restore();
    }
    return { flickerReport, nanayStripPng: stripC.toDataURL('image/png') };
  }, { tracks, port });

  const nanayStripPath = path.join(OUT_DIR, 'tracked_face_nanay_256x256_before_after.png');
  fs.writeFileSync(nanayStripPath, Buffer.from(res.nanayStripPng.split(',')[1], 'base64'));
  fs.copyFileSync(nanayStripPath, path.join(ARTIFACT_DIR, 'tracked_face_nanay_256x256_before_after.png'));
  fs.writeFileSync(path.join(OUT_DIR, 'clip2_encoded_flicker_qa.json'), JSON.stringify(res.flickerReport, null, 2));

  fs.rmSync(DECODED_DIR, { recursive: true, force: true });
  fs.rmSync(BEFORE_NANAY_DIR, { recursive: true, force: true });

  console.log('\n=== FINAL ENCODED CLIP 2 PIXEL-LEVEL TRACKED FACE-DISK FLICKER QA (EXACT HEAD BONE) ===');
  console.log('| Actor | In-Frame | Pairs | Mean Face-Disk MAD (0-255) | Max Spike MAD | Max Frame | Max >20px Diff % | Status |');
  console.log('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');
  for (const [id, r] of Object.entries(res.flickerReport)) {
    console.log(`| ${id} | ${r.inFrameCount}/90 | ${r.pairsChecked} | ${r.meanFaceMad} | ${r.maxFaceMad} | f${r.maxMadFrame} | ${r.maxHighDiffPct}% | ${r.pass ? 'PASS' : 'FAIL'} |`);
  }
} finally {
  await browser.close();
  server.close();
}
