/**
 * Section 10 Motion Linter (`tools/motion-lint.mjs`)
 * Runs every look x every act x every view over 60 frames in headless Chrome,
 * prints PASS/FAIL table, saves contact sheet of any failures, and exits non-zero on failure.
 * Usage: node tools/motion-lint.mjs [--tag before|after]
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

const tagIdx = process.argv.indexOf('--tag');
const TAG = tagIdx >= 0 && process.argv[tagIdx + 1] ? process.argv[tagIdx + 1] : 'latest';
const OUT_DIR = path.join(REPO_ROOT, 'review', 'motion_lint');
const ARTIFACT_DIR = path.resolve('C:/Users/marti/.gemini/antigravity/brain/201fffb9-f8f4-4ac0-88dc-7ae626903b90');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
      let full = clean.startsWith('tools/') ? path.join(REPO_ROOT, clean) : path.join(ENGINE_ROOT, clean);
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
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

const server = await startServer();
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[LINT PAGEERR]', e.message));
  await page.goto(`http://127.0.0.1:${port}/tools/motion-lint.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction(() => window.ready === true, { timeout: 30000 });

  const res = await page.evaluate(() => window.runMotionLint());

  // Build failure contact sheet if any snapshots were captured
  let failSheet = null;
  if (res.failureSnapshots.length > 0) {
    const paths = [];
    for (let i = 0; i < res.failureSnapshots.length; i++) {
      const p = path.join(OUT_DIR, `fail_${TAG}_${i}.png`);
      fs.writeFileSync(p, Buffer.from(res.failureSnapshots[i].png.split(',')[1], 'base64'));
      paths.push(p);
    }
    failSheet = path.join(OUT_DIR, `motion_lint_failures_${TAG}.png`);
    const n = paths.length;
    const inputs = paths.flatMap((p) => ['-i', p]);
    const filter = paths.map((_, i) => `[${i}:v]`).join('') + `hstack=inputs=${n}[v]`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[v]', failSheet]);
    fs.copyFileSync(failSheet, path.join(ARTIFACT_DIR, `motion_lint_failures_${TAG}.png`));
  }

  delete res.failureSnapshots;
  const T = res.tests;
  const allPass = Object.values(T).every((t) => t.pass);

  console.log(`\n=== MOTION-LINT REPORT (${TAG.toUpperCase()}) — ${res.totalLooks} looks x ${res.totalActs} acts x ${res.totalViews} views ===`);
  console.log(`| Test | Status | Metric |`);
  console.log(`| :--- | :---: | :--- |`);
  console.log(`| 1. wristClearance (>= 1.2R) | ${T.wristClearance.pass ? 'PASS' : 'FAIL'} | worst=${T.wristClearance.worstMarginRad}R, failed=${T.wristClearance.failedLooks.length}/${res.totalLooks} looks |`);
  console.log(`| 2. frontWalkHeadStable (<= 0.005) | ${T.frontWalkHeadStable.pass ? 'PASS' : 'FAIL'} | maxHd=${T.frontWalkHeadStable.maxHeadRotRad}, maxTilt=${T.frontWalkHeadStable.maxTorsoTiltRad}, failed=${T.frontWalkHeadStable.failedLooks.length} |`);
  console.log(`| 3. eyeLookSmooth (<= 0.16) | ${T.eyeLookSmooth.pass ? 'PASS' : 'FAIL'} | maxDeltaLook=${T.eyeLookSmooth.maxDeltaLook}, failed=${T.eyeLookSmooth.failedLooks.length} |`);
  console.log(`| 4. elbowLimits (0..150 deg) | ${T.elbowLimits.pass ? 'PASS' : 'FAIL'} | range=[${T.elbowLimits.minDeg}..${T.elbowLimits.maxDeg}] deg, violations=${T.elbowLimits.violations.length} |`);
  console.log(`| 5. autoSideViewFromVel (>0.5 m/s) | ${T.autoSideViewFromVel.pass ? 'PASS' : 'FAIL'} | sideDetected=${T.autoSideViewFromVel.detectedSideView}, shOffsetX=${T.autoSideViewFromVel.shoulderOffsetX}m |`);
  if (failSheet) console.log(`Failure contact sheet: ${failSheet}`);

  fs.writeFileSync(path.join(OUT_DIR, `motion_lint_${TAG}.json`), JSON.stringify({ ...res, allPass, failSheet }, null, 2));
  process.exitCode = allPass ? 0 : 1;
} finally {
  await browser.close();
  server.close();
}
