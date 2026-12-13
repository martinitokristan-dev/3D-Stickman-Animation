/**
 * Character Arm + Action Fix QA Harness (Step 2C)
 * Renders:
 *   1. 30fps Motion Test Reel of all 18 actions (`char_motion_reel_30fps.mp4`)
 *   2. 30fps Before (OLD bigArms) vs After (NEW stick default) Clip (`char_before_vs_after_30fps.mp4`)
 *   3. Key Before vs After Still (`char_before_vs_after.png`)
 * Reports: maxElbowDeg, minElbowDeg, armBodyPenetrationFrames, maxJointJumpDeg, handToPropAttachErrorCm.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const ENGINE_ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.resolve('d:/PROJECTS/Tiktok_PHv3/productions/exports/character_arm_qa');
const ARTIFACT_DIR = path.resolve('C:/Users/marti/.gemini/antigravity/brain/201fffb9-f8f4-4ac0-88dc-7ae626903b90');
const REEL_FRAMES = path.join(OUT_DIR, 'reel_frames');
const CMP_FRAMES = path.join(OUT_DIR, 'cmp_frames');
for (const d of [OUT_DIR, REEL_FRAMES, CMP_FRAMES]) fs.mkdirSync(d, { recursive: true });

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
    // 1) 30fps Motion Test Reel across all 18 actions
    const p1 = await browser.newPage();
    await p1.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
    await p1.goto(`http://127.0.0.1:${port}/styx/qa/arm-qa.html?mode=reel&w=540&h=960`, { waitUntil: 'networkidle0', timeout: 30000 });
    await p1.waitForFunction(() => window.ready === true, { timeout: 20000 });
    const actions = await p1.evaluate(() => window.ACTIONS);

    let fIdx = 0;
    for (const act of actions) {
      const useAnchor = act === 'open' || act === 'pickUp';
      for (let k = 0; k < 20; k++) {
        const jpg = await p1.evaluate((fi, a, ua) => window.renderActionFrame(fi, a, ua), fIdx, act, useAnchor && k >= 6 && k <= 16);
        fs.writeFileSync(path.join(REEL_FRAMES, `f_${String(fIdx).padStart(4, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
        fIdx++;
      }
    }
    const qaStats = await p1.evaluate(() => window.getStats());
    await p1.close();

    const reelMp4 = path.join(OUT_DIR, 'char_motion_reel_30fps.mp4');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30',
      '-i', path.join(REEL_FRAMES, 'f_%04d.jpg'),
      '-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '18', '-pix_fmt', 'yuv420p', reelMp4,
    ]);

    // 2) Before (OLD bigArms) vs After (NEW stick default) Clip + Key Still
    const p2 = await browser.newPage();
    await p2.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
    await p2.goto(`http://127.0.0.1:${port}/styx/qa/arm-qa.html?mode=compare&w=540&h=960`, { waitUntil: 'networkidle0', timeout: 30000 });
    await p2.waitForFunction(() => window.ready === true, { timeout: 20000 });
    const cmpActs = ['idle', 'present', 'wave', 'cross', 'think', 'open', 'release'];
    let cIdx = 0;
    for (const act of cmpActs) {
      for (let k = 0; k < 20; k++) {
        const jpg = await p2.evaluate((fi, a) => window.renderActionFrame(fi, a, false), cIdx, act);
        const fPath = path.join(CMP_FRAMES, `f_${String(cIdx).padStart(4, '0')}.jpg`);
        fs.writeFileSync(fPath, Buffer.from(jpg.split(',')[1], 'base64'));
        if (act === 'present' && k === 12) {
          fs.copyFileSync(fPath, path.join(OUT_DIR, 'char_before_vs_after.jpg'));
          fs.copyFileSync(fPath, path.join(ARTIFACT_DIR, 'char_before_vs_after.jpg'));
        }
        cIdx++;
      }
    }
    await p2.close();

    const cmpMp4 = path.join(OUT_DIR, 'char_before_vs_after_30fps.mp4');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '30',
      '-i', path.join(CMP_FRAMES, 'f_%04d.jpg'),
      '-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '18', '-pix_fmt', 'yuv420p', cmpMp4,
    ]);

    console.log('\n=== CHARACTER ARM + ACTION QA REPORT ===');
    console.log(JSON.stringify({ actionsTested: actions.length, totalReelFrames: fIdx, qaStats, reelMp4, cmpMp4 }, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
})();
