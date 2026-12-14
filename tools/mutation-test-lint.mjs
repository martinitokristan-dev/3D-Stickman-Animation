/**
 * 8-Bug Mutation Test Runner (`tools/mutation-test-lint.mjs`)
 * Injects 8 deliberate bugs ONE AT A TIME into kit.mjs / characters.mjs,
 * runs `tools/motion-lint.mjs`, verifies the matching test(s) FAIL,
 * restores the original files after every mutation, and prints the summary table.
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const ENGINE_ROOT = path.join(REPO_ROOT, '.claude', 'skills', 'claude-3d-animated-shorts', 'engine');
const KIT_PATH = path.join(ENGINE_ROOT, 'styx', 'local', 'kit.mjs');
const CHARS_PATH = path.join(ENGINE_ROOT, 'styx', 'characters.mjs');
const LINT_MJS = path.join(REPO_ROOT, 'tools', 'motion-lint.mjs');
const OUT_DIR = path.join(REPO_ROOT, 'review', 'motion_lint');

const origKit = fs.readFileSync(KIT_PATH, 'utf8');
const origChars = fs.readFileSync(CHARS_PATH, 'utf8');

function restore() {
  fs.writeFileSync(KIT_PATH, origKit, 'utf8');
  fs.writeFileSync(CHARS_PATH, origChars, 'utf8');
}

const MUTATIONS = [
  {
    id: 'M1_hide_arm',
    desc: 'Hide arm behind torso (restAbduction=0.02)',
    file: 'kit',
    find: '  const a0 = Math.asin(Math.min(0.78, Math.max(0.05, (neededDx - SK.FA * Math.sin(elbowBend)) / effReach)));\n  return a0;',
    replace: '  return 0.02; // MUTATION M1: arm tucked behind torso',
    expectedTests: ['wristClearanceStandingAndSeated', 'pixelMaskHandVisibility'],
  },
  {
    id: 'M2_head_roll_walk',
    desc: 'Add head roll in front-view walk (p.hd=0.14*sin)',
    file: 'kit',
    find: '    p.tilt = 0;\n    p.hd = 0;',
    replace: '    p.tilt = 0;\n    p.hd = 0.14 * Math.sin(ph); // MUTATION M2: head roll',
    expectedTests: ['frontWalkHeadStable', 'headRotSpectrum'],
  },
  {
    id: 'M3_pos_seed',
    desc: 'Seed actor random from world position (p[0]*3.1)',
    file: 'chars',
    find: '  const initSeed = person.seed ?? stableActorSeed(person.id ?? person.who);',
    replace: '  const initSeed = person.seed ?? (person.who.length * 1.37 + (person.p?.[0] || 0) * 3.1); // MUTATION M3',
    expectedTests: ['staticSeedScan', 'translationAndTimeInvariance'],
  },
  {
    id: 'M4_toggle_facing',
    desc: 'Toggle character facing every frame (frame%2)',
    file: 'chars',
    find: '      dir: vt.dir,',
    replace: '      dir: (frame % 2 === 0 ? 1 : -1), // MUTATION M4: flip every frame',
    expectedTests: ['realClip1_RainShed', 'realClip2_ParkReveal'],
  },
  {
    id: 'M5_foot_shift',
    desc: 'Shift stance foot with walk (tx=0.05 constant)',
    file: 'kit',
    find: '    const tx = (0.5 - st) * STEP_LEN_LOCAL;',
    replace: '    const tx = 0.05; // MUTATION M5: foot slides with body',
    expectedTests: ['footSlipSideWalk'],
  },
  {
    id: 'M6_shorten_bone',
    desc: 'Shorten upper-arm bone by 5% (0.95*SK.UA)',
    file: 'kit',
    find: 'position: [0, -SK.UA * st, 0], rotation: [0, 0, s * a[1]]',
    replace: 'position: [0, -SK.UA * 0.95 * st, 0], rotation: [0, 0, s * a[1]]',
    expectedTests: ['boneLengthError'],
  },
  {
    id: 'M7_pelvis_clip',
    desc: 'Sink seated pelvis 3 cm into seat (targetHipLocal-0.03)',
    file: 'kit',
    find: '    p.y += targetHipLocal - Math.max(dr(p.lL), dr(p.lR));',
    replace: '    p.y += (targetHipLocal - 0.03) - Math.max(dr(p.lL), dr(p.lR)); // MUTATION M7',
    expectedTests: ['seatedPelvisToSeat'],
  },
  {
    id: 'M8_remove_eye_ease',
    desc: 'Remove smooth eye ease (instant lookTarget snap)',
    file: 'kit',
    find: '  p.look = lerp(lookTarget(g - 1), lookTarget(g), sm(rem / 8));',
    replace: '  p.look = lookTarget(g); // MUTATION M8: no eye ease',
    expectedTests: ['eyeLookSmooth'],
  },
  {
    id: 'M9_seated_bench_clip',
    desc: 'Seated legs slice through bench plank (seatLegZ=0)',
    file: 'kit',
    find: '  const seatLegZ = c.sit && !side && !back ? (c.seatDepth ?? 0.27) / S : 0;',
    replace: '  const seatLegZ = 0; // MUTATION M9: seated legs clip through bench',
    expectedTests: ['seatedPelvisToSeat'],
  },
];

const onlyIdx = process.argv.indexOf('--only');
const onlySet = onlyIdx >= 0 && process.argv[onlyIdx + 1] ? new Set(process.argv[onlyIdx + 1].split(',')) : null;
const ACTIVE_MUTATIONS = onlySet ? MUTATIONS.filter((m) => onlySet.has(m.id)) : MUTATIONS;

const results = [];

try {
  for (const m of ACTIVE_MUTATIONS) {
    restore();
    const targetPath = m.file === 'kit' ? KIT_PATH : CHARS_PATH;
    const src = fs.readFileSync(targetPath, 'utf8');
    // Normalize CRLF for matching while preserving file line endings
    const hasCRLF = src.includes('\r\n');
    const findStr = hasCRLF ? m.find.replace(/\n/g, '\r\n') : m.find;
    const replStr = hasCRLF ? m.replace.replace(/\n/g, '\r\n') : m.replace;
    if (!src.includes(findStr)) {
      throw new Error(`Mutation ${m.id} target not found in ${m.file}!`);
    }
    fs.writeFileSync(targetPath, src.replace(findStr, replStr), 'utf8');

    let exitCode = 0;
    try {
      execFileSync(process.execPath, [LINT_MJS, '--tag', m.id], { stdio: 'pipe' });
    } catch (e) {
      exitCode = e.status ?? 1;
    } finally {
      restore();
    }

    const reportPath = path.join(OUT_DIR, `motion_lint_${m.id}.json`);
    const rep = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const failedTests = Object.entries(rep.tests)
      .filter(([, v]) => v && v.pass === false)
      .map(([k]) => k);
    const caughtExpected = m.expectedTests.filter((t) => failedTests.includes(t));
    const allExpectedCaught = caughtExpected.length === m.expectedTests.length;

    // Extract measured value for the primary expected test(s)
    const measuredParts = m.expectedTests.map((t) => {
      const v = rep.tests[t];
      if (!v) return `${t}:missing`;
      if (t === 'wristClearanceStandingAndSeated') return `stand=${v.worstStandingR}R,sit=${v.worstSeatedR}R`;
      if (t === 'pixelMaskHandVisibility') return `maskStand=${v.worstStandingRatio},maskSit=${v.worstSeatedRatio}`;
      if (t === 'frontWalkHeadStable') return `maxHd=${v.maxHeadRotRad}rad`;
      if (t === 'headRotSpectrum') return `highFreq=${v.maxHighFreqDeg}deg`;
      if (t === 'staticSeedScan') return `badSeedHits=${v.badSeedHits}`;
      if (t === 'translationAndTimeInvariance') return `posMismatch=${v.posMismatches}/5`;
      if (t === 'realClip1_RainShed') return `clip1Flips/2s=${v.maxFlipsPer2s}`;
      if (t === 'realClip2_ParkReveal') return `clip2Flips/2s=${v.maxFlipsPer2s}`;
      if (t === 'footSlipSideWalk') return `slip=${v.maxSlipCmPerStep}cm/step`;
      if (t === 'boneLengthError') return `boneErr=${v.maxErrorPct}%`;
      if (t === 'seatedPelvisToSeat') return `pelvisErr=${v.maxErrorCm}cm,clip=${v.clippingFrames}f`;
      if (t === 'eyeLookSmooth') return `maxDeltaLook=${v.maxDeltaLook}`;
      return JSON.stringify(v);
    });

    results.push({
      id: m.id,
      bug: m.desc,
      expected: m.expectedTests,
      caught: failedTests,
      allExpectedCaught,
      exitCode,
      measured: measuredParts.join('; '),
    });
    console.log(`[${allExpectedCaught ? 'CAUGHT' : 'MISSED'}] ${m.id}: failed=[${failedTests.join(', ')}] | ${measuredParts.join('; ')}`);
    fs.rmSync(reportPath, { force: true });
  }
} finally {
  restore();
}

fs.writeFileSync(path.join(OUT_DIR, 'mutation_test_report.json'), JSON.stringify(results, null, 2));
console.log('\n=== MUTATION TEST SUMMARY ===');
console.log('| # | Bug Injected | Test(s) That Caught It | Measured Value | Caught? |');
console.log('| :-: | :--- | :--- | :--- | :---: |');
results.forEach((r, idx) => {
  console.log(`| ${idx + 1} | ${r.bug} | ${r.caught.join(', ') || 'NONE'} | ${r.measured} | ${r.allExpectedCaught ? 'YES (FAIL)' : 'MISSED'} |`);
});
const allCaught = results.every((r) => r.allExpectedCaught);
process.exitCode = allCaught ? 0 : 1;
