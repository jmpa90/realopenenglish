/* Records one promo video: serves the stage (the repository root, with /work/ mapped to the work folder), draws
   every frame with seek(t) in Chromium, pipes the frames to ffmpeg, mixes the voice, the phrases and the music
   (the music ducks under speech), and writes the MP4 and its captions (.vtt).
   Usage: node render.js <id> [--work work] [--out out] [--stills 0,3.5,12] [--fps 30]
   With --stills only those frames are written, as PNG (for looking at them). */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const id = args[0];
const opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; };
const WORK = path.resolve(opt('work') || 'work');
const OUT = path.resolve(opt('out') || 'out');
const ROOT = path.resolve(__dirname, '..', '..');
const STILLS = opt('stills');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.webm': 'audio/webm' };

function serve() {
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let f;
      if (u === '/work/config.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(config())); }
      if (u.startsWith('/work/')) f = path.join(WORK, u.slice(6));
      else if (u.startsWith('/node_modules/')) f = path.join(__dirname, u);
      else if (u.startsWith('/assets/')) f = path.join(ROOT, u);
      else f = path.join(__dirname, u);
      if (!f.startsWith(WORK) && !f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      fs.readFile(f, (e, b) => {
        if (e) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
        res.end(b);
      });
    });
    srv.listen(0, '127.0.0.1', () => ok(srv));
  });
}
// The settings of every video (config.json); the address on the end card comes from PROMO_URL when it is set.
function config() {
  const c = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json')));
  if (process.env.PROMO_URL) c.url = process.env.PROMO_URL;
  return c;
}
const vtt = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = (s % 60).toFixed(3).padStart(6, '0'); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${x}`; };

// How long each recorded phrase lasts (the stage times the next thing after it).
function durations() {
  const out = {}, app = path.join(WORK, 'app');
  for (const run of fs.readdirSync(app)) {
    if (!fs.statSync(path.join(app, run)).isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(app, run)).filter(f => /^a-/.test(f))) {
      const d = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(app, run, f)]).toString().trim();
      out[`/work/app/${run}/${f}`] = parseFloat(d);
    }
  }
  fs.writeFileSync(path.join(app, 'durations.json'), JSON.stringify(out, null, 1));
}

(async () => {
  durations();
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const cfg = config();
  const V = cfg.videos[id];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); });
  await page.goto(`${base}/stage.html?video=${id}`);
  const ready = await page.evaluate(() => window.READY);
  if (ready !== true) throw new Error(ready);
  fs.mkdirSync(OUT, { recursive: true });
  const shoot = t => page.evaluate(t => { seek(t); return new Promise(r => requestAnimationFrame(() => r())); }, t);

  if (STILLS) {
    // the timing of the captions, to check the reading time while editing
    fs.writeFileSync(path.join(OUT, id + '.captions.json'), JSON.stringify(await page.evaluate(() => window.CAPTIONS.map(c => [+c[0].toFixed(2), +c[1].toFixed(2), c[2]]))));
    for (const s of STILLS.split(',')) {
      await shoot(parseFloat(s));
      await page.screenshot({ path: path.join(OUT, `${id}-${s}.png`) });
    }
    await browser.close(); srv.close();
    return;
  }

  const fps = cfg.fps, n = Math.round(V.dur * fps);
  const silent = path.join(OUT, id + '.video.mp4');
  const t0 = Date.now();
  // --mix-only: the frames of an earlier run are kept (OUT/<id>.video.mp4); only the sound is made again.
  const mixOnly = args.includes('--mix-only') && fs.existsSync(silent);
  if (!mixOnly) {
    const enc = cfg.encode[V.enc];
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', String(enc.crf), '-maxrate', enc.maxrate, '-bufsize', enc.bufsize,
      '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i++) {
      await shoot(i / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % (fps * 5) === 0) process.stdout.write(`${id}: ${(i / fps).toFixed(0)} s of ${V.dur} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
    }
    ff.stdin.end();
    await new Promise((ok, no) => ff.on('close', c => (c ? no(new Error('ffmpeg ' + c)) : ok())));
  }
  const audio = await page.evaluate(() => window.AUDIO);
  const caps = await page.evaluate(() => window.CAPTIONS);
  await browser.close(); srv.close();

  // Captions as WebVTT too (for YouTube and the site's <video>).
  fs.writeFileSync(path.join(OUT, id + '.vtt'), 'WEBVTT\n\n' + caps.map((c, i) => `${i + 1}\n${vtt(c[0])} --> ${vtt(c[1])}\n${c[2]}\n`).join('\n'));

  // The sound: voice and phrases on one bus, the music under it, ducked while anyone speaks.
  const file = u => path.join(WORK, u.replace(/^\/work\//, ''));
  const inputs = [], parts = [];
  audio.forEach((a, k) => {
    inputs.push('-i', file(a.file));
    const ms = Math.round(a.at * 1000);
    parts.push(`[${k + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${a.kind === 'phrase' ? (a.gain * 1.0).toFixed(2) : a.gain},adelay=${ms}|${ms}[s${k}]`);
  });
  const music = path.join(WORK, `music-${id}.wav`);
  execFileSync(process.env.PROMO_PYTHON || 'python3', [path.join(__dirname, 'music.py'), '--seconds', String(V.dur), '--out', music, '--seed', String(V.seed || 1)], { stdio: 'inherit' });
  inputs.push('-i', music);
  const m = audio.length;
  const mix = parts.join(';') + ';' + audio.map((_, k) => `[s${k}]`).join('') + `amix=inputs=${m}:normalize=0:duration=longest,apad=whole_dur=${V.dur}[speech];` +
    `[speech]asplit=2[sp][key];[${m + 1}:a]volume=${cfg.music_gain}[mu];[mu][key]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=600[duck];` +
    `[sp][duck]amix=inputs=2:normalize=0:duration=first,atrim=0:${V.dur},loudnorm=I=-16:TP=-1.5:LRA=11[out]`;
  const final = path.join(OUT, id + '.mp4');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', silent, ...inputs, '-filter_complex', mix, '-map', '0:v', '-map', '[out]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-movflags', '+faststart', '-shortest', final], { stdio: 'inherit' });
  if (!args.includes('--keep')) fs.unlinkSync(silent);
  const size = fs.statSync(final).size;
  console.log(`${final}: ${V.dur} s, ${(size / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s to make`);
})().catch(e => { console.error(e); process.exit(1); });
