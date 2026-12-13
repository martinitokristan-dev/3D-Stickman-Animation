/**
 * Story Director Review Package Runner — "Hanggang Sa Isip Ko, Ikaw Ay Akin" (Parts 1–3)
 * Outputs to `review/hanggang-sa-isip-ko/`:
 *  1) 10-beat contact sheet (1080x1920 per beat, 5x2 grid) + individual beat stills
 *  2) Basic vs Enhanced comparison of main set (waiting_shed rainy, with & without characters)
 *  3) Two 3-second key-moment clips (720x1280 @ 30fps):
 *       - clip1_rain_umbrella_3s.mp4 (Beat 1: Rainy Waiting Shed + umbrella + tricycle + puddles)
 *       - clip2_park_ella_fade_3s.mp4 (Beat 7: Park Bench Twist — smooth Ella opacity fade 1.0 -> 0.0!)
 *  4) All Section 6 QA gates, determinism check, GPU dispose leak check, legacy ms/frame & full render ETA
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const ENGINE_ROOT = path.resolve(__dirname, '..', '..');
const REPO_ROOT = path.resolve('d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine');
const REVIEW_DIR = path.join(REPO_ROOT, 'review', 'hanggang-sa-isip-ko');
const BEATS_DIR = path.join(REVIEW_DIR, 'beats');
const CLIP1_DIR = path.join(REVIEW_DIR, '_clip1_frames');
const CLIP2_DIR = path.join(REVIEW_DIR, '_clip2_frames');
const ARTIFACT_DIR = path.resolve('C:/Users/marti/.gemini/antigravity/brain/201fffb9-f8f4-4ac0-88dc-7ae626903b90');
for (const d of [REVIEW_DIR, BEATS_DIR, CLIP1_DIR, CLIP2_DIR]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream',
  '.jpg': 'image/jpeg', '.png': 'image/png',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const full = path.join(ENGINE_ROOT, decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, ''));
      if (!full.startsWith(ENGINE_ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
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

const BEAT_LIST = [
  ['b01_rain_shed', 'P1 0:15 Rain Shed'],
  ['b02_sunny_coffee', 'P1 1:05 Morning Coffee'],
  ['b03_bistro_promise', 'P1 2:25 Bistro Promise'],
  ['b04_sala_tampuhan', 'P1 3:55 Sala Tampuhan'],
  ['b05_grocery_stranger', 'P2 5:45 Grocery Aisle'],
  ['b06_bedroom_empty', 'P2 7:10 Empty Bedroom'],
  ['b07_park_reveal', 'P2 8:30 Park Ella Fade'],
  ['b08_clinic_truth', 'P3 10:05 Clinic Truth'],
  ['b09_sala_goodbye', 'P3 12:15 Sala Goodbye'],
  ['b10_golden_healing', 'P3 13:55 Sunset Healing'],
];

(async () => {
  const server = await startServer();
  const port = server.address().port;
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--force_high_performance_gpu'],
  });

  try {
    const p1 = await browser.newPage();
    await p1.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    p1.on('pageerror', (e) => console.error('[PAGEERR]', e.message));
    await p1.goto(`http://127.0.0.1:${port}/environment/qa/miguel-ella-review.html?w=1080&h=1920`, { waitUntil: 'networkidle0', timeout: 60000 });
    await p1.waitForFunction(() => window.ready === true, { timeout: 30000 });

    // 1) Render all 10 Story Beats at 1080x1920
    const beatMetrics = {};
    const beatPaths = [];
    for (const [id] of BEAT_LIST) {
      await p1.evaluate((bid) => window.loadBeat(bid, { enhanced: true, withActors: true }), id);
      const res = await p1.evaluate(() => window.renderBeatFrame(2.2));
      const sp = path.join(BEATS_DIR, `${id}.png`);
      fs.writeFileSync(sp, Buffer.from(res.png.split(',')[1], 'base64'));
      beatPaths.push(sp);
      beatMetrics[id] = { ...res.gates, tris: res.tris };
      console.log(`[${id}]`, JSON.stringify(beatMetrics[id]));
    }

    // Build 5x2 Contact Sheet (scaled cleanly to 2700x1920 -> 540x960 per tile)
    const contactSheet = path.join(REVIEW_DIR, 'contact_sheet_10beats.png');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      ...beatPaths.flatMap((p) => ['-i', p]),
      '-filter_complex',
      '[0:v]scale=540:960[v0];[1:v]scale=540:960[v1];[2:v]scale=540:960[v2];[3:v]scale=540:960[v3];[4:v]scale=540:960[v4];' +
      '[5:v]scale=540:960[v5];[6:v]scale=540:960[v6];[7:v]scale=540:960[v7];[8:v]scale=540:960[v8];[9:v]scale=540:960[v9];' +
      '[v0][v1][v2][v3][v4]hstack=inputs=5[r0];[v5][v6][v7][v8][v9]hstack=inputs=5[r1];[r0][r1]vstack=inputs=2[out]',
      '-map', '[out]', contactSheet,
    ]);
    fs.copyFileSync(contactSheet, path.join(ARTIFACT_DIR, 'miguel_ella_contact_sheet_10beats.png'));

    // 2) Basic vs Enhanced Comparison on Main Set (b01_rain_shed)
    await p1.evaluate(() => window.loadBeat('b01_rain_shed', { enhanced: false, withActors: true }));
    const basicRes = await p1.evaluate(() => window.renderBeatFrame(2.2));
    const basicPath = path.join(REVIEW_DIR, 'main_set_basic.png');
    fs.writeFileSync(basicPath, Buffer.from(basicRes.png.split(',')[1], 'base64'));

    const comparePath = path.join(REVIEW_DIR, 'main_set_basic_vs_enhanced.png');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-i', basicPath, '-i', beatPaths[0],
      '-filter_complex', '[0:v][1:v]hstack=inputs=2[v]', '-map', '[v]', comparePath,
    ]);
    fs.copyFileSync(comparePath, path.join(ARTIFACT_DIR, 'miguel_ella_basic_vs_enhanced.png'));

    // 3) Determinism + Legacy Path ms/frame + GPU Dispose Leak Check
    await p1.evaluate(() => window.loadBeat('b01_rain_shed', { enhanced: true, withActors: true }));
    const det = await p1.evaluate(() => {
      const a = window.renderBeatFrame(2.2).png;
      const b = window.renderBeatFrame(2.2).png;
      return { identicalSameFrame: a === b, bytes: a.length };
    });

    const t0 = performance.now();
    for (let i = 0; i < 10; i++) {
      const jpg = await p1.evaluate((s) => window.renderBeatJpeg(s), 1.0 + i / 30);
      fs.writeFileSync(path.join(REVIEW_DIR, `_bench_${i}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    }
    const legacyMsPerFrame = +((performance.now() - t0) / 10).toFixed(1);
    for (let i = 0; i < 10; i++) fs.rmSync(path.join(REVIEW_DIR, `_bench_${i}.jpg`), { force: true });

    const leaks = await p1.evaluate(() => window.checkDisposeLeaks());
    const plazaClose = await p1.evaluate(() => window.renderPlazaPavingCloseup());
    const plazaClosePath = path.join(REVIEW_DIR, 'plaza_stone_paving_closeup.png');
    fs.writeFileSync(plazaClosePath, Buffer.from(plazaClose.png.split(',')[1], 'base64'));
    fs.copyFileSync(plazaClosePath, path.join(ARTIFACT_DIR, 'plaza_stone_paving_closeup.png'));
    console.log('[plaza paving closeup]', plazaClose.textureName);
    await p1.close();

    // 4) Two 3-Second Key-Moment Clips (720x1280 @ 30fps, 90 frames each)
    const p2 = await browser.newPage();
    await p2.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
    await p2.goto(`http://127.0.0.1:${port}/environment/qa/miguel-ella-review.html?w=720&h=1280`, { waitUntil: 'networkidle0', timeout: 60000 });
    await p2.waitForFunction(() => window.ready === true, { timeout: 30000 });

    // Clip 1: Beat 1 — Rainy Waiting Shed (rain streaks, puddles, drips, passing tricycle!)
    await p2.evaluate(() => window.loadBeat('b01_rain_shed', { enhanced: true, withActors: true }));
    for (let f = 0; f < 90; f++) {
      const jpg = await p2.evaluate((s) => window.renderBeatJpeg(s), 1.0 + f / 30);
      fs.writeFileSync(path.join(CLIP1_DIR, `f_${String(f).padStart(4, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    }
    const clip1Mp4 = path.join(REVIEW_DIR, 'clip1_rain_umbrella_3s.mp4');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(CLIP1_DIR, 'f_%04d.jpg'),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', clip1Mp4,
    ]);

    // Clip 2: Beat 7 — Park Bench Twist (Ella fades smoothly 1.0 -> 0.0 opacity, zero fairy sparkles!)
    await p2.evaluate(() => window.loadBeat('b07_park_reveal', { enhanced: true, withActors: true }));
    for (let f = 0; f < 90; f++) {
      const u = Math.max(0, Math.min(1, (f - 15) / 55)); // hold 0.5s, smooth fade 1.83s, hold empty 0.67s
      const fadeOp = +(1.0 - (u * u * (3 - 2 * u))).toFixed(3);
      const jpg = await p2.evaluate((s, op) => window.renderBeatJpeg(s, op), 1.0 + f / 30, fadeOp);
      fs.writeFileSync(path.join(CLIP2_DIR, `f_${String(f).padStart(4, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    }
    const clip2Mp4 = path.join(REVIEW_DIR, 'clip2_park_ella_fade_3s.mp4');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(CLIP2_DIR, 'f_%04d.jpg'),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', clip2Mp4,
    ]);
    await p2.close();

    // Clean temporary frame dirs
    fs.rmSync(CLIP1_DIR, { recursive: true, force: true });
    fs.rmSync(CLIP2_DIR, { recursive: true, force: true });

    const totalFrames30 = Math.round(875.94 * 30);
    const estFullRenderMin = +((totalFrames30 * legacyMsPerFrame) / 60000).toFixed(1);
    const report = {
      beatMetrics,
      mainSetBasicSatPct: basicRes.gates.meanSatPct,
      mainSetEnhancedSatPct: beatMetrics.b01_rain_shed.meanSatPct,
      determinism: det,
      disposeLeaks: leaks,
      legacyMsPerFrame,
      previewFpsEst: +(1000 / legacyMsPerFrame).toFixed(1),
      estFullRender3PartsMinAt30fps: estFullRenderMin,
      outputs: { contactSheet, comparePath, clip1Mp4, clip2Mp4 },
    };
    fs.writeFileSync(path.join(REVIEW_DIR, 'qa_metrics.json'), JSON.stringify(report, null, 2));
    console.log('\n=== MIGUEL & ELLA REVIEW PACKAGE QA COMPLETE ===');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
})();
