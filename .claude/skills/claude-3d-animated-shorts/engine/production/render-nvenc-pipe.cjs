/**
 * Raw WebGL gl.readPixels -> FFmpeg h264_nvenc streaming exporter for render-production.cjs.
 * Eliminates per-frame PNG/JPEG encoding and disk I/O; uses CQ 16–18 to avoid double compression.
 * Falls back cleanly to legacy render.cjs when --legacy is passed or h264_nvenc is unavailable.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const puppeteer = require('puppeteer-core');
const { engine, mount } = require('./workspace.cjs');

const TIER_SPECS = {
  draft: { preset: 'p1', cq: 18, shadowMapSize: 1024, subframes: 1 },
  standard: { preset: 'p4', cq: 17, shadowMapSize: 2048, subframes: 1 },
  hero: { preset: 'p6', cq: 16, shadowMapSize: 4096, subframes: 2 },
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.wasm': 'application/wasm',
};

function findChrome() {
  for (const c of [
    process.env.CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean)) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Google Chrome not found');
}

async function renderProductionNvenc({
  episodeRoot,
  pageRelUrl,
  width,
  height,
  fps,
  totalFrames,
  duration,
  audioPath,
  outputMp4,
  tier = 'standard',
}) {
  const spec = TIER_SPECS[tier] || TIER_SPECS.standard;
  let ffmpegStdin = null;
  let nodeRecvMsTotal = 0;
  let ffmpegDrainMsTotal = 0;

  const server = await new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      if (req.method === 'POST' && req.url === '/__nvenc_frame') {
        const t0 = performance.now();
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          const buf = Buffer.concat(chunks);
          nodeRecvMsTotal += performance.now() - t0;
          if (ffmpegStdin && !ffmpegStdin.destroyed) {
            const ok = ffmpegStdin.write(buf);
            if (!ok) {
              const td0 = performance.now();
              ffmpegStdin.once('drain', () => {
                ffmpegDrainMsTotal += performance.now() - td0;
                res.writeHead(200); res.end('ok');
              });
              return;
            }
          }
          res.writeHead(200); res.end('ok');
        });
        return;
      }
      const clean = decodeURIComponent((req.url || '/').split('?')[0]);
      let full;
      if (clean.startsWith(mount + '/')) {
        full = path.join(episodeRoot, clean.slice(mount.length + 1));
      } else {
        full = path.join(engine, clean.replace(/^\/+/, ''));
      }
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });

  const port = server.address().port;
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--force_high_performance_gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    const sep = pageRelUrl.includes('?') ? '&' : '?';
    await page.goto(`http://127.0.0.1:${port}${pageRelUrl}${sep}w=${width}&h=${height}&capture=1`, {
      waitUntil: 'networkidle0', timeout: 90000,
    });
    await page.waitForFunction(() => window.ready === true, { timeout: 60000 });
    await page.evaluate((tn) => window.configureExportTier?.(tn), tier);

    const ffArgs = [
      '-y', '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps), '-i', 'pipe:0',
    ];
    if (audioPath) ffArgs.push('-i', audioPath);
    const mapArgs = audioPath ? ['-map', '0:v:0', '-map', '1:a:0', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k'] : ['-map', '0:v:0'];
    ffArgs.push(
      ...mapArgs,
      '-vf', 'vflip',
      '-c:v', 'h264_nvenc', '-preset', spec.preset, '-rc', 'vbr', '-cq', String(spec.cq),
      '-pix_fmt', 'yuv420p', '-frames:v', String(totalFrames), '-t', String(duration), '-movflags', '+faststart',
      outputMp4
    );

    const proc = spawn('ffmpeg', ffArgs);
    let errLog = '';
    proc.stderr.on('data', (d) => { errLog += d.toString(); });
    ffmpegStdin = proc.stdin;

    const pipeUrl = `http://127.0.0.1:${port}/__nvenc_frame`;
    const tAll = performance.now();
    // Run the entire frame loop inside ONE page.evaluate() call to eliminate ~510ms/frame CDP roundtrip overhead!
    await page.evaluate(async (nFrames, fpsVal, url, w, h) => {
      for (let f = 0; f < nFrames; f++) {
        const t = f / fpsVal;
        if (window.renderAndStreamFrame) {
          await window.renderAndStreamFrame(t, url, f === 0);
          continue;
        }
        window.frame(t);
        const canvas = document.querySelector('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!window.__rawBuf || window.__rawBuf.length !== w * h * 4) {
          window.__rawBuf = new Uint8Array(w * h * 4);
        }
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, window.__rawBuf);
        await fetch(url, { method: 'POST', body: window.__rawBuf });
      }
    }, totalFrames, fps, pipeUrl, width, height);
    proc.stdin.end();
    await new Promise((res, rej) => proc.on('close', (code) => (code === 0 ? res() : rej(new Error(`NVENC ffmpeg exit ${code}: ${errLog}`)))));
    const totalMs = performance.now() - tAll;
    return {
      tier,
      totalFrames,
      avgMsPerFrame: +(totalMs / totalFrames).toFixed(1),
      avgNodeRecvMs: +(nodeRecvMsTotal / totalFrames).toFixed(1),
      avgFfmpegDrainMs: +(ffmpegDrainMsTotal / totalFrames).toFixed(1),
    };
  } finally {
    await browser.close();
    server.close();
  }
}

module.exports = { renderProductionNvenc, TIER_SPECS };
