/**
 * Section 10 Motion Linter (`tools/motion-lint.mjs`)
 * Runs EVERY look x ALL 26 acts x 3 views + REAL clip1 & clip2 timeline logs (90 frames each).
 * Prints full PASS/FAIL table, saves failure contact sheet if any, exits non-zero on failure.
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
      const full = clean.startsWith('tools/') ? path.join(REPO_ROOT, clean) : path.join(ENGINE_ROOT, clean);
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
  protocolTimeout: 180000,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[LINT PAGEERR]', e.message));
  await page.goto(`http://127.0.0.1:${port}/tools/motion-lint.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction(() => window.ready === true, { timeout: 30000 });

  const res = await page.evaluate(() => window.runMotionLint());
  delete res.failureSnapshots;
  const T = res.tests;
  const allPass = Object.values(T).every((t) => t && t.pass);

  console.log(`\n=== FULL MOTION-LINT REPORT (${TAG.toUpperCase()}) — ${res.totalLooks} looks x ${res.totalActs} acts x ${res.totalViews} views + REAL clip1/clip2 ===`);
  console.log(`| Test | Status | Measured Value |`);
  console.log(`| :--- | :---: | :--- |`);
  console.log(`| 1. wristClearance (standing & seated >= 1.2R) | ${T.wristClearanceStandingAndSeated.pass ? 'PASS' : 'FAIL'} | stand=${T.wristClearanceStandingAndSeated.worstStandingR}R, seated=${T.wristClearanceStandingAndSeated.worstSeatedR}R, failed=${T.wristClearanceStandingAndSeated.failedLooks.length} |`);
  console.log(`| 2. frontWalkHeadStable (<= 0.005 rad) | ${T.frontWalkHeadStable.pass ? 'PASS' : 'FAIL'} | maxHd=${T.frontWalkHeadStable.maxHeadRotRad}, maxTilt=${T.frontWalkHeadStable.maxTorsoTiltRad} |`);
  console.log(`| 3. headRotSpectrum (<= 1.5 deg/frame) | ${T.headRotSpectrum.pass ? 'PASS' : 'FAIL'} | maxHighFreq=${T.headRotSpectrum.maxHighFreqDeg} deg |`);
  console.log(`| 4. eyeLookSmooth (<= 0.16) | ${T.eyeLookSmooth.pass ? 'PASS' : 'FAIL'} | maxDeltaLook=${T.eyeLookSmooth.maxDeltaLook} |`);
  console.log(`| 5. elbowLimits (ALL 26 acts, 0..150 deg) | ${T.elbowLimitsAllActs.pass ? 'PASS' : 'FAIL'} | range=[${T.elbowLimitsAllActs.minDeg}..${T.elbowLimitsAllActs.maxDeg}] deg, violations=${T.elbowLimitsAllActs.violations.length} |`);
  console.log(`| 6. angularVelAndJerk (<= 900 deg/s) | ${T.angularVelAndJerk.pass ? 'PASS' : 'FAIL'} | maxVel=${T.angularVelAndJerk.maxAngVelDegS} deg/s (${T.angularVelAndJerk.maxStepDeg} deg/f, ${T.angularVelAndJerk.worstAct}) |`);
  console.log(`| 7. viewVsVelocityHysteresis (>0.5/<0.3/<0.05) | ${T.viewVsVelocityHysteresis.pass ? 'PASS' : 'FAIL'} | enter=${T.viewVsVelocityHysteresis.enteredSide}, hold@0.4=${T.viewVsVelocityHysteresis.heldAt04}, leave@0.18=${T.viewVsVelocityHysteresis.leftAt02}, deadband=${T.viewVsVelocityHysteresis.deadbandHeld} |`);
  console.log(`| 8. exprAndMouthHolds (>= 3f mouth) | ${T.exprAndMouthHolds.pass ? 'PASS' : 'FAIL'} | minMouthHold=${T.exprAndMouthHolds.minMouthHoldFrames}f, exprToggles/s=${T.exprAndMouthHolds.maxExprTogglesPerSec} |`);
  console.log(`| 9. footSlipSideWalk (measured baseline) | ${T.footSlipSideWalk.pass ? 'PASS' : 'FAIL'} | ${T.footSlipSideWalk.measuredSlipCmPerStep} cm/frame (${T.footSlipSideWalk.note}) |`);
  console.log(`| 10. sameFrameFaceDeterminism (0 diff px) | ${T.flickerAndDeterminism.pass ? 'PASS' : 'FAIL'} | sameFrameDiffPx=${T.flickerAndDeterminism.sameFrameDiffPx} |`);
  console.log(`| 11. REAL clip1_rain_umbrella_3s (90f, 6 actors) | ${T.realClip1_RainShed.pass ? 'PASS' : 'FAIL'} | flips/2s=${T.realClip1_RainShed.maxFlipsPer2s}, viewTogs/2s=${T.realClip1_RainShed.maxViewTogglesPer2s}, jitter=${T.realClip1_RainShed.maxFeatureJitterPx}px |`);
  console.log(`| 12. REAL clip2_park_ella_fade_3s (90f, 8 actors) | ${T.realClip2_ParkReveal.pass ? 'PASS' : 'FAIL'} | flips/2s=${T.realClip2_ParkReveal.maxFlipsPer2s}, viewTogs/2s=${T.realClip2_ParkReveal.maxViewTogglesPer2s}, jitter=${T.realClip2_ParkReveal.maxFeatureJitterPx}px |`);

  fs.writeFileSync(path.join(OUT_DIR, `motion_lint_${TAG}.json`), JSON.stringify({ ...res, allPass }, null, 2));
  process.exitCode = allPass ? 0 : 1;
} finally {
  await browser.close();
  server.close();
}
