// Renders one day's media from the built site: the 60 second MP4 (frame by frame, so it is exact and repeatable),
// its soundtrack, a poster and the two share cards.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import { DIST, OUT, loadDay, saveDay } from './site.mjs';
import { rundown, leadScene } from './ui/video.mjs';
import { soundtrack } from './audio.mjs';

async function launch() {
  const args = ['--force-color-profile=srgb', '--hide-scrollbars', '--font-render-hinting=none', '--disable-lcd-text'];
  // CI runners often cannot start Chrome's sandbox; the renderer only ever opens this project's own pages on localhost
  if (process.env.CI) args.push('--no-sandbox');
  const tries = [process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }, { channel: 'chrome' }, { channel: 'chromium' }, {}].filter(Boolean);
  let last;
  for (const t of tries) { try { return await chromium.launch({ ...t, args }); } catch (e) { last = e; } }
  throw new Error('Chrome not found. Install Google Chrome or set CHROME_PATH. ' + String(last && last.message).split('\n')[0]);
}
const ff = (args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' }); if (r.error) throw new Error('ffmpeg not found. Install ffmpeg.'); return r; };

function audio(list, m, dir, log) {
  const wav = path.join(dir, 'audio.wav'), write = soundtrack(list, m);
  let { buf, gain } = write();
  fs.writeFileSync(wav, buf);
  const meter = () => { const x = /Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS[\s\S]*?Peak:\s+(-?[\d.]+) dBFS/.exec(ff(['-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr); return x ? { lufs: +x[1], tp: +x[2] } : null; };
  let lv = meter();
  // hold the track at or under -16 LUFS and -1 dBTP
  const trim = lv ? Math.min(-16 - lv.lufs, -1 - lv.tp, 0) : 0;
  if (trim < 0) { fs.writeFileSync(wav, write(gain * Math.pow(10, trim / 20)).buf); lv = meter(); }
  const r = ff(['-y', '-i', wav, '-c:a', 'aac', '-b:a', '160k', path.join(dir, 'recap.m4a')]);
  if (r.status !== 0) throw new Error('audio encode failed: ' + r.stderr.slice(-300));
  log(`  soundtrack${lv ? `: ${lv.lufs} LUFS, true peak ${lv.tp} dBFS` : ''}`);
  return wav;
}

export async function renderDay(iso, { log = () => {}, fps = 30, only = '', progress = () => {} } = {}) {
  const m = loadDay(iso), list = rundown(m), dir = path.join(OUT, iso), base = `d/${iso}/`;
  if (!fs.existsSync(path.join(DIST, base, 'frame.html'))) throw new Error('Build the site first: npm run site');
  fs.mkdirSync(dir, { recursive: true });
  const site = await serve(DIST), browser = await launch(), t0 = Date.now();
  try {
    // share cards, 1600x900
    const small = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    for (const id of ['lead', 'ghost']) {
      await small.goto(site.url + base + `card-${id}.html`, { waitUntil: 'networkidle' });
      await small.evaluate(() => document.fonts.ready);
      await small.locator('[data-card]').screenshot({ path: path.join(dir, `card-${id}.png`) });
    }
    await small.close();

    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    await page.goto(site.url + base + 'frame.html', { waitUntil: 'networkidle' });
    await page.evaluate(() => window.recap.ready);
    const total = await page.evaluate(() => window.recap.total);
    const cdp = await page.context().newCDPSession(page);
    const shot = async (ms, format = 'jpeg') => { await page.evaluate((t) => window.recap.seek(t), ms); return Buffer.from((await cdp.send('Page.captureScreenshot', { format, quality: 96, optimizeForSpeed: format === 'jpeg' })).data, 'base64'); };

    // poster: the lead scene, settled
    const lead = list.find((s) => s.key === leadScene(m)) || list[1];
    fs.writeFileSync(path.join(dir, 'poster.png'), await shot((lead.start + Math.min(lead.dur - 0.1, 4)) * 1000, 'png'));
    log('  cards and poster');

    if (only !== 'stills') {
      const wav = audio(list, m, dir, log), out = path.join(dir, 'recap.mp4'), frames = Math.round(total / 1000 * fps);
      const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
        '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-g', String(fps * 2),
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'pipe'] });
      let err = '';
      enc.stderr.on('data', (d) => (err += d));
      const done = new Promise((ok, fail) => { enc.on('error', () => fail(new Error('ffmpeg not found. Install ffmpeg.'))); enc.on('close', (code) => (code === 0 ? ok() : fail(new Error('ffmpeg failed: ' + err.slice(-400))))); });
      for (let f = 0; f < frames; f++) {
        const buf = await shot(f * 1000 / fps);
        if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
        if (f % 15 === 0) progress(f / frames);
        if (f % (fps * 10) === 0 && f) log(`  frame ${f}/${frames}`);
      }
      enc.stdin.end();
      await done;
      fs.rmSync(wav, { force: true });
      log(`  video: ${frames} frames at ${fps} fps, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t0) / 1000)}s`);
    }
  } finally { await browser.close(); site.server.close(); }
  // record what exists, so later builds (and CI runs that no longer hold the files) keep linking to it
  const has = (f) => fs.existsSync(path.join(dir, f));
  m.media = { video: has('recap.mp4'), cards: has('card-lead.png'), audio: has('recap.m4a') };
  if (only !== 'stills') m.stale = false;
  saveDay(m);
  return dir;
}
