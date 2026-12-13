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

const OUT_DIR = path.join(REPO_ROOT, 'review', 'nanay_flip_diag');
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

const tag = process.argv.includes('--after') ? 'after' : 'before';
const server = await startServer();
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[DIAG PAGEERR]', e.message));
  await page.goto(`http://127.0.0.1:${port}/tools/diag-clip2-nanay.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction(() => window.ready === true, { timeout: 30000 });

  const res = await page.evaluate(() => window.runClip2Diag());
  const cropPaths = [];
  for (let i = 0; i < res.nanayCrops.length; i++) {
    const p = path.join(OUT_DIR, `nanay_face_${tag}_${i}.png`);
    fs.writeFileSync(p, Buffer.from(res.nanayCrops[i].png.split(',')[1], 'base64'));
    cropPaths.push(p);
  }
  const stripPath = path.join(OUT_DIR, `nanay_flip_${tag}_12frames.png`);
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    ...cropPaths.flatMap((p) => ['-i', p]),
    '-filter_complex', cropPaths.map((_, i) => `[${i}:v]`).join('') + `hstack=inputs=${cropPaths.length}[v]`,
    '-map', '[v]', stripPath,
  ]);
  fs.copyFileSync(stripPath, path.join(ARTIFACT_DIR, `nanay_flip_${tag}_12frames.png`));
  delete res.nanayCrops;
  fs.writeFileSync(path.join(OUT_DIR, `clip2_diag_${tag}.json`), JSON.stringify(res, null, 2));
  console.log(`\n=== CLIP 2 DIAGNOSTIC (${tag.toUpperCase()}) ===`);
  console.log(JSON.stringify(res.summary, null, 2));
  console.log('\nNanay frames 55..66:');
  for (const row of res.nanaySample) console.log(JSON.stringify(row));
} finally {
  await browser.close();
  server.close();
}
