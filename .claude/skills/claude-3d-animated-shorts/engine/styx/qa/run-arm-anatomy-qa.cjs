/**
 * Arm Anatomy Fix QA Harness:
 * 1) Debug overlay stills for idle, talk, present, point, wave -> arm_anatomy_overlay_5acts.png
 * 2) 30fps motion reel with overlay ON -> arm_anatomy_reel_overlay_30fps.mp4
 * 3) 3 different looks (man, woman, kid) x 8 actions (idle, talk, present, point, wave, pickUp, open, release)
 *    -> arm_anatomy_3looks_grid.png
 * 4) Programmatic audit of all LOOKS shoulder anchors, proportions, wrist pivot error, and Z-order.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const ENGINE_ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.resolve('d:/PROJECTS/Tiktok_PHv3/productions/exports/arm_anatomy_qa');
const REEL_DIR = path.join(OUT_DIR, 'reel_frames');
const ARTIFACT_DIR = path.resolve('C:/Users/marti/.gemini/antigravity/brain/201fffb9-f8f4-4ac0-88dc-7ae626903b90');
for (const d of [OUT_DIR, REEL_DIR]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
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

(async () => {
  const server = await startServer();
  const port = server.address().port;
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--force_high_performance_gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 420, height: 746, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/styx/qa/arm-anatomy-qa.html?w=420&h=746`, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.waitForFunction(() => window.ready === true, { timeout: 20000 });

    // 1) Programmatic anatomy audit across all looks
    const audit = await page.evaluate(() => window.auditAllLooks());

    // 2) Debug overlay stills for idle, talk, present, point, wave (5 frames)
    const fiveActs = ['idle', 'talk', 'present', 'point', 'wave'];
    const fivePaths = [];
    for (let i = 0; i < fiveActs.length; i++) {
      const act = fiveActs[i];
      // Step 12 frames so 8-frame auto-blend completes and pose is at peak
      for (let k = 0; k < 12; k++) await page.evaluate((f, a) => window.renderPose(f, a, true), i * 20 + k, act);
      const png = await page.evaluate((f, a) => window.renderPose(f, a, true, `man · ${a} (debug)`), i * 20 + 12, act);
      const p = path.join(OUT_DIR, `overlay_${act}.png`);
      fs.writeFileSync(p, Buffer.from(png.split(',')[1], 'base64'));
      fivePaths.push(p);
    }
    const strip5 = path.join(OUT_DIR, 'arm_anatomy_overlay_5acts.png');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      ...fivePaths.flatMap((p) => ['-i', p]),
      '-filter_complex', '[0:v][1:v][2:v][3:v][4:v]hstack=inputs=5[v]', '-map', '[v]', strip5,
    ]);
    fs.copyFileSync(strip5, path.join(ARTIFACT_DIR, 'arm_anatomy_overlay_5acts.png'));

    // 3) 3 different looks (man, woman, kid) x 8 actions (clean, overlay OFF)
    const looks3 = ['man', 'woman', 'kid'];
    const acts8 = ['idle', 'talk', 'present', 'point', 'wave', 'pickUp', 'open', 'release'];
    const rowStrips = [];
    for (const who of looks3) {
      await page.evaluate((w) => window.setLook(w, false), who);
      const colPaths = [];
      for (let i = 0; i < acts8.length; i++) {
        const act = acts8[i];
        for (let k = 0; k < 12; k++) await page.evaluate((f, a) => window.renderPose(f, a, false), i * 20 + k, act);
        const png = await page.evaluate((f, a, w) => window.renderPose(f, a, false, `${w} · ${a}`), i * 20 + 12, act, who);
        const p = path.join(OUT_DIR, `look_${who}_${act}.png`);
        fs.writeFileSync(p, Buffer.from(png.split(',')[1], 'base64'));
        colPaths.push(p);
      }
      const rowOut = path.join(OUT_DIR, `row_${who}.png`);
      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        ...colPaths.flatMap((p) => ['-i', p]),
        '-filter_complex', '[0:v][1:v][2:v][3:v][4:v][5:v][6:v][7:v]hstack=inputs=8[v]', '-map', '[v]', rowOut,
      ]);
      rowStrips.push(rowOut);
    }
    const grid3 = path.join(OUT_DIR, 'arm_anatomy_3looks_grid.png');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      ...rowStrips.flatMap((p) => ['-i', p]),
      '-filter_complex', '[0:v][1:v][2:v]vstack=inputs=3[v]', '-map', '[v]', grid3,
    ]);
    fs.copyFileSync(grid3, path.join(ARTIFACT_DIR, 'arm_anatomy_3looks_grid.png'));

    // 4) 30fps Motion Reel with Debug Overlay ON
    await page.evaluate(() => window.setLook('man', true));
    const reelActs = ['idle', 'talk', 'present', 'point', 'wave', 'cross', 'think', 'pickUp', 'open', 'release'];
    let fi = 0;
    for (const act of reelActs) {
      for (let k = 0; k < 18; k++) {
        const jpg = await page.evaluate((f, a) => window.renderPoseJpeg(f, a, true), fi, act);
        fs.writeFileSync(path.join(REEL_DIR, `f_${String(fi).padStart(4, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
        fi++;
      }
    }
    const reelMp4 = path.join(OUT_DIR, 'arm_anatomy_reel_overlay_30fps.mp4');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30',
      '-i', path.join(REEL_DIR, 'f_%04d.jpg'),
      '-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '18', '-pix_fmt', 'yuv420p', reelMp4,
    ]);

    console.log('\n=== ARM ANATOMY FIX QA REPORT ===');
    console.log(JSON.stringify({ audit, strip5, grid3, reelMp4, reelFrames: fi }, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
})();
