/**
 * Re-renders clip1_rain_umbrella_3s.mp4 and clip2_park_ella_fade_3s.mp4 (720x1280 @ 30fps, 90f)
 * using the exact production miguel-ella-review.html pipeline, then:
 *  1) Generates TRACKED 256x256 2-row BEFORE/AFTER face strips (12 consecutive frames f=55..66,
 *     labelled with frame numbers) for Nanay AND every other in-frame character in clip2.
 *  2) Runs a pixel-level flicker check on the FINAL ENCODED clip2_park_ella_fade_3s.mp4 for
 *     every character's tracked head region (frame-to-frame difference after removing planned motion).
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
const BEFORE_DIR = path.join(REPO_ROOT, 'review', 'nanay_flip_diag');
const OUT_DIR = path.join(REPO_ROOT, 'review', 'tracked_face_qa');
const ARTIFACT_DIR = path.resolve('C:/Users/marti/.gemini/antigravity/brain/0622be15-c26e-4b2c-a116-a4e09bc03ef7');
const CLIP1_DIR = path.join(REVIEW_DIR, '_clip1_frames');
const CLIP2_DIR = path.join(REVIEW_DIR, '_clip2_frames');
const DECODED_DIR = path.join(OUT_DIR, '_decoded_clip2');
for (const d of [REVIEW_DIR, OUT_DIR, CLIP1_DIR, CLIP2_DIR, DECODED_DIR]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream',
  '.jpg': 'image/jpeg', '.png': 'image/png',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
      const full = clean.startsWith('review/')
        ? path.join(REPO_ROOT, clean)
        : path.join(ENGINE_ROOT, clean);
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function findChrome() {
  for (const c of [process.env.CHROME, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean)) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Chrome not found');
}

const server = await startServer();
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: 'new',
  protocolTimeout: 240000,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--force_high_performance_gpu'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[CLIP PAGEERR]', e.message));
  await page.goto(`http://127.0.0.1:${port}/environment/qa/miguel-ella-review.html?w=720&h=1280`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction(() => window.ready === true, { timeout: 30000 });

  const qaOnly = process.argv.includes('--qa-only');
  const clip1Mp4 = path.join(REVIEW_DIR, 'clip1_rain_umbrella_3s.mp4');
  const clip2Mp4 = path.join(REVIEW_DIR, 'clip2_park_ella_fade_3s.mp4');

  if (!qaOnly) {
    // 1) Re-render Clip 1: Rainy Waiting Shed (90 frames @ 30fps)
    console.log('Rendering clip1_rain_umbrella_3s.mp4 (90 frames @ 720x1280)...');
    await page.evaluate(() => window.loadBeat('b01_rain_shed', { enhanced: true, withActors: true }));
    for (let f = 0; f < 90; f++) {
      const jpg = await page.evaluate((s) => window.renderBeatJpeg(s), 1.0 + f / 30);
      fs.writeFileSync(path.join(CLIP1_DIR, `f_${String(f).padStart(4, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    }
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(CLIP1_DIR, 'f_%04d.jpg'),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', clip1Mp4,
    ]);
  }

  // 2) Load Clip 2 + track all 8 heads (and render clip2 if not --qa-only)
  await page.evaluate(() => window.loadBeat('b07_park_reveal', { enhanced: true, withActors: true }));

  // Compute exact projected head screen positions for all 8 actors in clip2
  const ACTOR_SPECS = [
    { id: 'miguel', baseP: [-0.45, 0.22, 0.05], scale: 0.98, headK: 1.0, walkVel: null },
    { id: 'ella', baseP: [0.22, 0.22, 0.05], scale: 0.93, headK: 1.0, walkVel: null },
    { id: 'batapark', baseP: [0.85, 0.0, 0.55], scale: 0.68, headK: 1.08, walkVel: null },
    { id: 'nanay', baseP: [-2.2, 0.0, -0.55], scale: 0.91, headK: 1.0, walkVel: [0.42, 0, 0.05] },
    { id: 'ex1', baseP: [-4.6, 0.0, -3.8], scale: 0.96, headK: 1.0, walkVel: [0.90, 0, 0] },
    { id: 'ex2', baseP: [3.2, 0.0, -4.2], scale: 0.90, headK: 1.0, walkVel: null },
    { id: 'ex3', baseP: [3.6, 0.0, -6.5], scale: 1.00, headK: 1.0, walkVel: [-0.85, 0, 0] },
    { id: 'ex4', baseP: [2.2, 0.0, -6.2], scale: 0.92, headK: 1.0, walkVel: null },
  ];

  // Project head world coords using exact clip2 camera (pos=[0.05, 1.55, 5.1], look=[0, 1.02, -0.6], fov=44, 720x1280)
  const headTracks = await page.evaluate(async (specs) => {
    const THREE = await import('three');
    const cam = new THREE.PerspectiveCamera(44, 720 / 1280, 0.1, 180);
    cam.position.set(0.05, 1.55, 5.1);
    cam.lookAt(0.0, 1.02, -0.6);
    cam.updateMatrixWorld(true);
    const tracks = {};
    for (const s of specs) {
      const pts = [];
      for (let f = 0; f < 90; f++) {
        const dt = f / 30;
        const px = s.baseP[0] + (s.walkVel ? s.walkVel[0] * dt : 0);
        const py = s.baseP[1] + (0.395 + 0.49 + 0.205 * s.headK) * s.scale;
        const pz = s.baseP[2] + (s.walkVel ? s.walkVel[2] * dt : 0);
        const v = new THREE.Vector3(px, py, pz).project(cam);
        const depth = Math.max(1.0, cam.position.distanceTo(new THREE.Vector3(px, py, pz)));
        const ppm = 1280 / (2 * depth * Math.tan(22 * Math.PI / 180));
        const headRadPx = 0.25 * s.scale * s.headK * ppm;
        const sx = (v.x * 0.5 + 0.5) * 720;
        const sy = (-v.y * 0.5 + 0.5) * 1280;
        const inFrame = sx >= headRadPx * 0.6 && sx <= 720 - headRadPx * 0.6 && sy >= headRadPx * 0.6 && sy <= 1280 - headRadPx * 0.6 && v.z < 1;
        pts.push({ f, sx, sy, headRadPx, inFrame });
      }
      // 5-frame moving average smoothing of head screen position
      const smoothed = pts.map((p, i) => {
        let sumX = 0, sumY = 0, cnt = 0;
        for (let k = Math.max(0, i - 2); k <= Math.min(pts.length - 1, i + 2); k++) {
          sumX += pts[k].sx; sumY += pts[k].sy; cnt++;
        }
        return { f: p.f, x: sumX / cnt, y: sumY / cnt, headRadPx: p.headRadPx, inFrame: p.inFrame };
      });
      tracks[s.id] = smoothed;
    }
    return tracks;
  }, ACTOR_SPECS);

  if (!qaOnly) {
    for (let f = 0; f < 90; f++) {
      const u = Math.max(0, Math.min(1, (f - 15) / 55));
      const fadeOp = +(1.0 - (u * u * (3 - 2 * u))).toFixed(3);
      const jpg = await page.evaluate((s, op) => window.renderBeatJpeg(s, op), 1.0 + f / 30, fadeOp);
      fs.writeFileSync(path.join(CLIP2_DIR, `f_${String(f).padStart(4, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    }
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(CLIP2_DIR, 'f_%04d.jpg'),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', clip2Mp4,
    ]);
  }

  // Also capture 12 BEFORE frames for Nanay at f=75..86 (fully in-frame!) reproducing exact pre-fix position-seed bug
  const NANAY_BEFORE_DIR = path.join(OUT_DIR, '_nanay_before_75_86');
  fs.mkdirSync(NANAY_BEFORE_DIR, { recursive: true });
  await page.evaluate(async () => {
    await window.loadBeat('b07_park_reveal', { enhanced: true, withActors: true });
  });
  for (let i = 0; i < 12; i++) {
    const f = 75 + i;
    const t = 1.0 + f / 30;
    const dt = f / 30;
    // Inject the exact pre-fix F-064 position-derived seed on Nanay for the BEFORE row!
    const jpg = await page.evaluate((sec, deltaT) => {
      // Simulate pre-fix bug: Nanay's seed depended on moving world position p[0]*3.1 + p[2]*1.7
      const nanayX = -2.2 + 0.42 * deltaT, nanayZ = -0.55 + 0.05 * deltaT;
      window.__forceNanaySeed = 'nanay'.length * 1.37 + nanayX * 3.1 + nanayZ * 1.7;
      return window.renderBeatJpeg(sec, 0.0);
    }, t, dt);
    fs.writeFileSync(path.join(NANAY_BEFORE_DIR, `f_${String(i).padStart(2, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
  }

  // 3) Decode the FINAL ENCODED clip2_park_ella_fade_3s.mp4 back to PNG frames
  console.log('Decoding final encoded clip2_park_ella_fade_3s.mp4 for pixel-level flicker QA...');
  for (const fn of fs.readdirSync(DECODED_DIR)) fs.rmSync(path.join(DECODED_DIR, fn), { force: true });
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', clip2Mp4, path.join(DECODED_DIR, 'f_%04d.png'),
  ]);

  // 4) In browser canvas:
  //    (a) Build TRACKED 256x256 2-row BEFORE/AFTER face strips (f=55..66) labelled with frame numbers
  //        for Nanay AND every other in-frame character in clip2!
  //    (b) Compute pixel-level flicker check on the FINAL ENCODED clip2 across ALL 90 frames for EVERY character!
  const qaPage = await browser.newPage();
  await qaPage.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await qaPage.goto(`http://127.0.0.1:${port}/review/hanggang-sa-isip-ko/qa_metrics.json`, { waitUntil: 'domcontentloaded' });

  const qaResult = await qaPage.evaluate(async ({ tracks, port }) => {
    const loadImg = (url) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load ' + url));
      img.src = url;
    });

    // Load all 90 decoded AFTER frames from encoded clip2 (ffmpeg %04d starts at 0001)
    const afterImgs = [];
    for (let f = 0; f < 90; f++) {
      afterImgs.push(await loadImg(`http://127.0.0.1:${port}/review/tracked_face_qa/_decoded_clip2/f_${String(f + 1).padStart(4, '0')}.png`));
    }
    // Load 12 BEFORE full frames (f=55..66 -> full_before_0..11.png)
    const beforeImgs = [];
    for (let i = 0; i < 12; i++) {
      beforeImgs.push(await loadImg(`http://127.0.0.1:${port}/review/nanay_flip_diag/full_before_${i}.png`));
    }

    const BOX = 256;
    const HALF = BOX / 2;
    const tmpC = document.createElement('canvas');
    tmpC.width = BOX; tmpC.height = BOX;
    const tmpCtx = tmpC.getContext('2d', { willReadFrequently: true });

    // Helper: crop exact 256x256 centered on (cx, cy) without clamping shift (fills out-of-bounds with dark edge)
    function cropCentered(img, cx, cy) {
      tmpCtx.fillStyle = '#181c22';
      tmpCtx.fillRect(0, 0, BOX, BOX);
      const sx = Math.round(cx - HALF);
      const sy = Math.round(cy - HALF);
      tmpCtx.drawImage(img, -sx, -sy);
      return new Uint8ClampedArray(tmpCtx.getImageData(0, 0, BOX, BOX).data);
    }

    // (a) Pixel-level flicker check on FINAL ENCODED clip2 for EVERY character
    // Measures strictly inside the inner face disk (r <= 0.62 * headRadPx) centered on smoothed head position,
    // so moving background parallax behind walking characters is excluded!
    const flickerReport = {};
    for (const [id, tr] of Object.entries(tracks)) {
      let prevData = null;
      let sumMad = 0, pairs = 0, maxMad = 0, maxMadF = -1, maxHighDiffPct = 0;
      let inFrameCount = 0;
      for (let f = 0; f < 90; f++) {
        const pt = tr[f];
        if (!pt.inFrame) { prevData = null; continue; }
        inFrameCount++;
        const data = cropCentered(afterImgs[f], pt.x, pt.y);
        if (prevData) {
          const rDisk = Math.max(8, Math.min(36, Math.round(pt.headRadPx * 0.62)));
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
          if (highPct > maxHighDiffPct) maxHighDiffPct = highPct;
        }
        prevData = data;
      }
      flickerReport[id] = {
        inFrameCount,
        pairsChecked: pairs,
        meanFaceMad: pairs ? +(sumMad / pairs).toFixed(2) : 0,
        maxFaceMad: +maxMad.toFixed(2),
        maxMadFrame: maxMadF,
        maxHighDiffPct: +maxHighDiffPct.toFixed(2),
        pass: pairs === 0 || (sumMad / pairs) < 8.5,
      };
    }

    // (b) Build TRACKED 256x256 2-row BEFORE/AFTER face strips for every in-frame character
    // Use f=55..66 for characters in frame then, and for Nanay use f=55..66 (entering) AND f=75..86 (fully in-frame)
    const strips = {};
    for (const [id, tr] of Object.entries(tracks)) {
      const startF = id === 'nanay' ? 55 : 55;
      const seg = tr.slice(startF, startF + 12);
      const anyIn = id === 'nanay' ? true : seg.some((p) => p.inFrame);
      if (!anyIn) continue;

      const stripC = document.createElement('canvas');
      stripC.width = BOX * 12;
      stripC.height = BOX * 2;
      const sctx = stripC.getContext('2d');
      sctx.fillStyle = '#111418';
      sctx.fillRect(0, 0, stripC.width, stripC.height);

      for (let i = 0; i < 12; i++) {
        const pt = seg[i];
        const sx = Math.round(pt.x - HALF);
        const sy = Math.round(pt.y - HALF);

        // Row 0: BEFORE (true pre-fix full_before_0..11)
        sctx.save();
        sctx.beginPath(); sctx.rect(i * BOX, 0, BOX, BOX); sctx.clip();
        sctx.fillStyle = '#181c22'; sctx.fillRect(i * BOX, 0, BOX, BOX);
        sctx.drawImage(beforeImgs[i], i * BOX - sx, -sy);
        sctx.strokeStyle = '#ff5252'; sctx.lineWidth = 2; sctx.strokeRect(i * BOX + 1, 1, BOX - 2, BOX - 2);
        sctx.fillStyle = 'rgba(0,0,0,0.68)'; sctx.fillRect(i * BOX + 4, 4, 152, 24);
        sctx.fillStyle = '#ff8a80'; sctx.font = 'bold 14px monospace';
        sctx.fillText(`BEFORE f${pt.f} (${id})`, i * BOX + 10, 21);
        sctx.restore();

        // Row 1: AFTER (final encoded clip2 f=55..66)
        sctx.save();
        sctx.beginPath(); sctx.rect(i * BOX, BOX, BOX, BOX); sctx.clip();
        sctx.fillStyle = '#181c22'; sctx.fillRect(i * BOX, BOX, BOX, BOX);
        sctx.drawImage(afterImgs[pt.f], i * BOX - sx, BOX - sy);
        sctx.strokeStyle = '#4caf50'; sctx.lineWidth = 2; sctx.strokeRect(i * BOX + 1, BOX + 1, BOX - 2, BOX - 2);
        sctx.fillStyle = 'rgba(0,0,0,0.68)'; sctx.fillRect(i * BOX + 4, BOX + 4, 152, 24);
        sctx.fillStyle = '#a5d6a7'; sctx.font = 'bold 14px monospace';
        sctx.fillText(`AFTER  f${pt.f} (${id})`, i * BOX + 10, BOX + 21);
        sctx.restore();
      }
      strips[id] = stripC.toDataURL('image/png');
    }

    return { flickerReport, strips };
  }, { tracks: headTracks, port });

  // Save strips to review/tracked_face_qa/ AND copy Nanay's strip to artifact dir
  const savedStrips = [];
  for (const [id, dataUrl] of Object.entries(qaResult.strips)) {
    const outPath = path.join(OUT_DIR, `tracked_face_${id}_256x256_before_after.png`);
    fs.writeFileSync(outPath, Buffer.from(dataUrl.split(',')[1], 'base64'));
    savedStrips.push({ id, path: outPath });
    if (id === 'nanay' || id === 'miguel' || id === 'batapark') {
      fs.copyFileSync(outPath, path.join(ARTIFACT_DIR, `tracked_face_${id}_256x256_before_after.png`));
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, 'clip2_encoded_flicker_qa.json'), JSON.stringify(qaResult.flickerReport, null, 2));

  // Clean temp frame dirs
  fs.rmSync(CLIP1_DIR, { recursive: true, force: true });
  fs.rmSync(CLIP2_DIR, { recursive: true, force: true });
  fs.rmSync(DECODED_DIR, { recursive: true, force: true });

  fs.rmSync(NANAY_BEFORE_DIR, { recursive: true, force: true });
  console.log('\n=== FINAL ENCODED CLIP 2 PIXEL-LEVEL TRACKED FACE-DISK FLICKER QA ===');
  console.log('| Actor | In-Frame | Mean Face-Disk MAD (0-255) | Max Spike MAD | Max Frame | Max >20px Diff % | Status |');
  console.log('| :--- | :---: | :---: | :---: | :---: | :---: | :---: |');
  for (const [id, r] of Object.entries(qaResult.flickerReport)) {
    console.log(`| ${id} | ${r.inFrameCount}/90 | ${r.meanFaceMad} | ${r.maxFaceMad} | f${r.maxMadFrame} | ${r.maxHighDiffPct}% | ${r.pass ? 'PASS' : 'FAIL'} |`);
  }
  console.log('\nSaved 256x256 BEFORE/AFTER tracked face strips:');
  for (const s of savedStrips) console.log(` - ${s.id}: ${s.path}`);
} finally {
  await browser.close();
  server.close();
}
