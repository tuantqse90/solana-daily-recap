// Renders one day's media from the built site: an MP4 per clip (frame by frame, so it is exact and repeatable),
// each with its soundtrack and a poster, plus the share cards.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import { clipsOf, files } from './ui/clips.mjs';
import { DIST, OUT, loadDay, saveDay, cardIds, mediaOf } from './site.mjs';
import { soundtrack } from './audio.mjs';

async function launch() {
  const args = ['--force-color-profile=srgb', '--hide-scrollbars', '--font-render-hinting=none', '--disable-lcd-text'];
  // CI runners often cannot start Chrome's sandbox; the renderer only ever opens this project's own pages on localhost
  if (process.env.CI) args.push('--no-sandbox', '--disable-dev-shm-usage');
  const tries = [process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }, { channel: 'chrome' }, { channel: 'chromium' }, {}].filter(Boolean);
  let last;
  for (const t of tries) { try { return await chromium.launch({ ...t, args }); } catch (e) { last = e; } }
  throw new Error('Chrome not found. Install Google Chrome or set CHROME_PATH. ' + String(last && last.message).split('\n')[0]);
}
const ff = (args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' }); if (r.error) throw new Error('ffmpeg not found. Install ffmpeg.'); return r; };

function audio(spec, dir, name, log) {
  const wav = path.join(dir, name + '.wav'), write = soundtrack(spec);
  let { buf, gain } = write();
  fs.writeFileSync(wav, buf);
  const meter = () => { const x = /Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS[\s\S]*?Peak:\s+(-?[\d.]+) dBFS/.exec(ff(['-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr); return x ? { lufs: +x[1], tp: +x[2] } : null; };
  let lv = meter();
  // hold the track at or under -16 LUFS and -1 dBTP
  const trim = lv ? Math.min(-16 - lv.lufs, -1 - lv.tp, 0) : 0;
  if (trim < 0) { fs.writeFileSync(wav, write(gain * Math.pow(10, trim / 20)).buf); lv = meter(); }
  const r = ff(['-y', '-i', wav, '-c:a', 'aac', '-b:a', '160k', path.join(dir, name + '.m4a')]);
  if (r.status !== 0) throw new Error('audio encode failed: ' + r.stderr.slice(-300));
  log(`  ${name} soundtrack${lv ? `: ${lv.lufs} LUFS, true peak ${lv.tp} dBFS` : ''}`);
  return wav;
}

// only: "stills" skips the videos. clips: comma separated clip ids, empty for every clip the day has.
export async function renderDay(iso, { log = () => {}, fps = 30, only = '', clips = '', progress = () => {} } = {}) {
  const m = loadDay(iso), dir = path.join(OUT, iso), base = `d/${iso}/`, want = String(clips || '').split(',').filter(Boolean);
  const todo = clipsOf(m).filter((c) => !want.length || want.includes(c.id));
  if (!todo.length) throw new Error('No such clip for ' + iso);
  if (!fs.existsSync(path.join(DIST, base, files(todo[0]).frame))) throw new Error('Build the site first: npm run site');
  fs.mkdirSync(dir, { recursive: true });
  const site = await serve(DIST), browser = await launch(), t0 = Date.now();
  try {
    // share cards, 1600x900
    const small = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    for (const id of cardIds(m)) {
      await small.goto(site.url + base + `card-${id}.html`, { waitUntil: 'networkidle' });
      await small.evaluate(() => document.fonts.ready);
      await small.locator('[data-card]').screenshot({ path: path.join(dir, `card-${id}.png`) });
    }
    await small.close();

    const lists = todo.map((c) => c.rundown(m)), all = lists.reduce((a, l) => a + l.reduce((b, s) => b + s.dur, 0), 0);
    let before = 0;
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    const cdp = await page.context().newCDPSession(page);
    const shot = async (ms, quality = 96) => { await page.evaluate((t) => window.recap.seek(t), ms); return Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, optimizeForSpeed: true })).data, 'base64'); };
    for (const [ci, c] of todo.entries()) {
      const list = lists[ci], f = files(c), t1 = Date.now();
      await page.goto(site.url + base + f.frame, { waitUntil: 'networkidle' });
      await page.evaluate(() => window.recap.ready);
      const total = await page.evaluate(() => window.recap.total);
      fs.writeFileSync(path.join(dir, f.poster), await shot(c.poster(m, list) * 1000, 92));
      if (only !== 'stills') {
        const wav = audio(c.sound(m, list), dir, c.file, log), out = path.join(dir, f.mp4), frames = Math.round(total / 1000 * fps);
        const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
          '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', process.env.X264_PRESET || 'medium', '-crf', '18', '-g', String(fps * 2),
          '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'pipe'] });
        let err = '';
        enc.stderr.on('data', (d) => (err += d));
        const done = new Promise((ok, fail) => { enc.on('error', () => fail(new Error('ffmpeg not found. Install ffmpeg.'))); enc.on('close', (code) => (code === 0 ? ok() : fail(new Error('ffmpeg failed: ' + err.slice(-400))))); });
        for (let n = 0; n < frames; n++) {
          const buf = await shot(n * 1000 / fps);
          if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
          if (n % 15 === 0) progress((before + n / fps) / all);
        }
        enc.stdin.end();
        await done;
        fs.rmSync(wav, { force: true });
        log(`  ${c.file}.mp4: ${frames} frames at ${fps} fps, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t1) / 1000)}s`);
      }
      before += total / 1000;
    }
    log(`  ${iso}: ${todo.length} clip${todo.length > 1 ? 's' : ''}${only === 'stills' ? ' (stills only)' : ''}, ${cardIds(m).length} card${cardIds(m).length > 1 ? 's' : ''}, ${Math.round((Date.now() - t0) / 1000)}s`);
  } finally { await browser.close(); site.server.close(); }
  // record what exists, so later builds (and hosts that no longer hold the files) keep linking to it
  if (only !== 'stills' && !want.length) m.stale = false;
  m.media = mediaOf(m);
  saveDay(m);
  return dir;
}
