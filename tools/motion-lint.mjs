/**
 * Section 10 Motion Linter (`tools/motion-lint.mjs`)
 * Runs EVERY look x ALL 26 acts x 3 views + static seed scan + class invariance +
 * all CHARACTER_ANIMATION_SKILLS tests + REAL clip1 & clip2 timeline logs (90 frames each).
 * Prints full PASS/FAIL table and exits non-zero on failure.
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { runStaticSeedScan } from './static-seed-scan.mjs';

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

const seedHits = runStaticSeedScan();
const badSeedHits = seedHits.filter((h) => h.badSeed);

const EXPECTED_KIT_VERSION = 'v1-look-patched-2026-12-14';
const kitFilePath = path.join(ENGINE_ROOT, 'styx', 'local', 'kit.mjs');
const kitSourceText = fs.existsSync(kitFilePath) ? fs.readFileSync(kitFilePath, 'utf8') : '';
const kitVersionMatch = kitSourceText.match(/STYX_KIT_PATCH_VERSION\s*=\s*["']([^"']+)["']/);
const kitVersionFound = kitVersionMatch ? kitVersionMatch[1] : null;

const server = await startServer();
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: 'new',
  protocolTimeout: 240000,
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
  res.tests.staticSeedScan = {
    pass: badSeedHits.length === 0,
    totalHits: seedHits.length,
    badSeedHits: badSeedHits.length,
    justifiedInfoHits: seedHits.length - badSeedHits.length,
  };
  res.tests.kitVersionMarker = {
    pass: kitVersionFound === EXPECTED_KIT_VERSION,
    expected: EXPECTED_KIT_VERSION,
    found: kitVersionFound || 'MISSING',
  };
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
  console.log(`| 9. footSlipSideWalk (ALL ${T.footSlipSideWalk.looksChecked} looks <= 1.0 cm/step) | ${T.footSlipSideWalk.pass ? 'PASS' : 'FAIL'} | max=${T.footSlipSideWalk.maxSlipCmPerStep} cm/step (${T.footSlipSideWalk.maxSlipCmPerFrame} cm/frame, worst=${T.footSlipSideWalk.worstLook}) |`);
  console.log(`| 10. sameFrameFaceDeterminism (prod post, 0 px) | ${T.flickerAndDeterminism.pass ? 'PASS' : 'FAIL'} | faceDiffPx=${T.flickerAndDeterminism.sameFrameDiffPx}, fullDiffPx=${T.flickerAndDeterminism.fullFrameDiffPx} (${T.flickerAndDeterminism.renderPath}) |`);
  console.log(`| 11. translationAndTimeInvariance (5 pos + 1f shift) | ${T.translationAndTimeInvariance.pass ? 'PASS' : 'FAIL'} | posMismatches=${T.translationAndTimeInvariance.posMismatches}/5, timeShiftMismatches=${T.translationAndTimeInvariance.timeShiftMismatches}, maxDelta=${T.translationAndTimeInvariance.maxFaceDelta} |`);
  console.log(`| 12. staticSeedScan (kit/characters/styx-motion) | ${T.staticSeedScan.pass ? 'PASS' : 'FAIL'} | badSeedHits=${T.staticSeedScan.badSeedHits}, justifiedInfo=${T.staticSeedScan.justifiedInfoHits} |`);
  console.log(`| 13. pixelMaskHandVisibility (>= 0.85 stand & sit) | ${T.pixelMaskHandVisibility.pass ? 'PASS' : 'FAIL'} | stand=${T.pixelMaskHandVisibility.worstStandingRatio}, seated=${T.pixelMaskHandVisibility.worstSeatedRatio}, worst=${T.pixelMaskHandVisibility.worstLook} |`);
  console.log(`| 14. boneLengthError (<= 1.0%) | ${T.boneLengthError.pass ? 'PASS' : 'FAIL'} | maxErr=${T.boneLengthError.maxErrorPct}% (${T.boneLengthError.worstBone}) |`);
  console.log(`| 15. gestureTimingAndRepeat (bands + 0 repeats) | ${T.gestureTimingAndRepeat.pass ? 'PASS' : 'FAIL'} | ant=${T.gestureTimingAndRepeat.pointAntFrames}f, stroke=${T.gestureTimingAndRepeat.pointStrokeFrames}f, repeats=${T.gestureTimingAndRepeat.repeatedGestures} |`);
  console.log(`| 16. seatedPelvisToSeat (<= 1.0 cm, 0 seat/bench clip) | ${T.seatedPelvisToSeat.pass ? 'PASS' : 'FAIL'} | maxErr=${T.seatedPelvisToSeat.maxErrorCm} cm (${T.seatedPelvisToSeat.worstLook}), seatClip=${T.seatedPelvisToSeat.clippingFrames}, benchLegClip=${T.seatedPelvisToSeat.legBenchClipFrames}, floorClip=${T.seatedPelvisToSeat.floorClipFrames} |`);
  console.log(`| 17. propReachOrderTiming (eyes->head->hand) | ${T.propReachOrderTiming.pass ? 'PASS' : 'FAIL'} | eyes@f${T.propReachOrderTiming.eyeStartF}, head@f${T.propReachOrderTiming.headStartF}, hand@f${T.propReachOrderTiming.handStartF}, attachErr=${T.propReachOrderTiming.attachErrorCm} cm |`);
  console.log(`| 18. minStrokeWidth2Px (>= 2.0 px @ 1080x1920) | ${T.minStrokeWidth2Px.pass ? 'PASS' : 'FAIL'} | minCardStroke=${T.minStrokeWidth2Px.minProjectedStrokePx} px (${T.minStrokeWidth2Px.worstLook}), inkPassMin=${T.minStrokeWidth2Px.inkPassMinPx} px |`);
  console.log(`| 19. REAL clip1_rain_umbrella_3s (90f, 6 actors) | ${T.realClip1_RainShed.pass ? 'PASS' : 'FAIL'} | flips/2s=${T.realClip1_RainShed.maxFlipsPer2s}, viewTogs/2s=${T.realClip1_RainShed.maxViewTogglesPer2s}, jitter=${T.realClip1_RainShed.maxFeatureJitterPx}px |`);
  console.log(`| 20. REAL clip2_park_ella_fade_3s (90f, 8 actors) | ${T.realClip2_ParkReveal.pass ? 'PASS' : 'FAIL'} | flips/2s=${T.realClip2_ParkReveal.maxFlipsPer2s}, viewTogs/2s=${T.realClip2_ParkReveal.maxViewTogglesPer2s}, jitter=${T.realClip2_ParkReveal.maxFeatureJitterPx}px |`);
  console.log(`| 21. kitVersionMarker (${T.kitVersionMarker.expected}) | ${T.kitVersionMarker.pass ? 'PASS' : 'FAIL'} | found=${T.kitVersionMarker.found} |`);

  fs.writeFileSync(path.join(OUT_DIR, `motion_lint_${TAG}.json`), JSON.stringify({ ...res, allPass }, null, 2));
  process.exitCode = allPass ? 0 : 1;
} finally {
  await browser.close();
  server.close();
}
