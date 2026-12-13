/**
 * Static Seed / Nondeterminism Scanner (`tools/static-seed-scan.mjs`)
 * Scans kit.mjs, characters.mjs, and styx-motion.mjs for any random/hash/noise
 * or seed expressions using position, time, frame, or velocity:
 *   Math.random, hash*, uTime, c.p, c.pos, p0
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const ENGINE_ROOT = path.join(REPO_ROOT, '.claude', 'skills', 'claude-3d-animated-shorts', 'engine');

const TARGETS = [
  { name: 'kit.mjs', path: path.join(ENGINE_ROOT, 'styx', 'local', 'kit.mjs') },
  { name: 'characters.mjs', path: path.join(ENGINE_ROOT, 'styx', 'characters.mjs') },
  { name: 'styx-motion.mjs', path: path.join(ENGINE_ROOT, 'styx', 'styx-motion.mjs') },
];

// Patterns to flag
const RULES = [
  { id: 'MATH_RANDOM', re: /\bMath\.random\s*\(/ },
  { id: 'HASH_CALL', re: /\bhash\w*\s*\(/ },
  { id: 'UTIME', re: /\buTime\b/ },
  { id: 'SEED_USES_POS_TIME_VEL', re: /\b(?:seed|_seed|initSeed)\b[^;\n]*(?:\b\w+\.p\b|\b\w+\.pos\b|\bp0\b|\bvel\b|\bseconds\b|\bframe\b|\buTime\b|\bDate\.now\b|\bperformance\.now\b)/ },
  { id: 'NOISE_USES_POS_TIME_VEL', re: /\b(?:hash\w*|noise\w*|rand\w*)\s*\([^)\n]*(?:\b\w+\.p\b|\b\w+\.pos\b|\bp0\b|\bvel\b|\buTime\b|\bseconds\b)/ },
];

export function runStaticSeedScan() {
  const hits = [];
  for (const target of TARGETS) {
    const src = fs.readFileSync(target.path, 'utf8');
    const lines = src.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
      for (const rule of RULES) {
        if (rule.re.test(line)) {
          // Classify: is this a position/time/frame/velocity-seeded hit or a justified deterministic helper?
          const usesBadInput =
            rule.id === 'MATH_RANDOM' ||
            rule.id === 'SEED_USES_POS_TIME_VEL' ||
            rule.id === 'NOISE_USES_POS_TIME_VEL' ||
            /\bc\.p\b|\bc\.pos\b|\bp0\b|\bvel\b|\buTime\b/.test(line);
          hits.push({
            file: target.name,
            line: i + 1,
            rule: rule.id,
            badSeed: usesBadInput,
            code: trimmed.slice(0, 140),
          });
        }
      }
    }
  }
  return hits;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hits = runStaticSeedScan();
  console.log(`\n=== STATIC SEED / HASH / NOISE SCAN (${hits.length} hits) ===`);
  for (const h of hits) {
    console.log(`[${h.badSeed ? 'FAIL-SEED' : 'INFO'}] ${h.file}:${h.line} (${h.rule}) -> ${h.code}`);
  }
  const bad = hits.filter((h) => h.badSeed);
  console.log(`\nUnjustified / position-time-velocity seeded hits: ${bad.length}`);
  process.exitCode = bad.length > 0 ? 1 : 0;
}
