// Records the walkthrough video of the product itself: every frame is a screenshot of the real pages,
// driven by a script, so it can be re-made after any change.   node scripts/demo.mjs  ->  out/demo.mp4
// It is narrated: scripts/tts.py speaks each line with a neural voice that runs on this machine (needs uv; the
// model is downloaded once), and every part of the walkthrough lasts as long as its line. DEMO_VOICE picks the voice.
// Without uv the video is still made, with captions only.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import '../src/env.mjs';
import { ROOT } from '../src/env.mjs';
import { studio } from '../src/studio.mjs';
import { listDays, loadDay, cardIds, OUT } from '../src/site.mjs';
import { clipById, clipsOf, files } from '../src/ui/clips.mjs';

// a 1280x720 page captured at 1.5x: the video is 1920x1080 and the interface reads large
const FPS = 30, W = 1280, H = 720, days = listDays(), iso = days[days.length - 1], m = loadDay(iso), list = clipById('daily').rundown(m), at = (k) => list.find((s) => s.key === k);
const nClips = days.reduce((a, d) => a + clipsOf(loadDay(d)).length, 0), mb = (f) => { try { return (fs.statSync(path.join(OUT, iso, f)).size / 1e6).toFixed(1); } catch (e) { return '?'; } };
const ghost = m.ghost && m.ghost.total ? m.ghost : null, ghostLeads = ghost && m.lead.kind === 'ghost' && parseFloat(m.lead.big) > 50, nCards = cardIds(m).length;
let host = ''; try { host = new URL(process.env.SITE_URL).host; } catch (e) { /* no public address */ }

/* what the voice says; a part without a line is silent */
const LINES = {
  vision1: 'Solana never stops. Every day, thousands of tokens move, pools open, and volume shifts. Nobody has time to read it all.',
  vision2: 'Daily Recap turns each day into one minute you can watch. No editor, no script. Just CoinGecko data, turned into a video, a page and a thread, every day, on its own.',
  cmd: 'It starts with one command. It pulls the day from the CoinGecko API, builds the site, and renders eleven clips. About five minutes, end to end.',
  page1: 'This is the page. The lead is picked by rule, not by hand.',
  page2: "First, SOL in context. Then the day's movers: Solana native tokens, from the CoinGecko mega filter.",
  page3: ghost ? `And the finding of the day: ${ghost.dead} of the ${ghost.total} busiest pools are almost empty${ghostLeads ? ', yet most of the volume runs through them' : ''}.` : '',
  page4: 'Then the new pools that still hold liquidity.',
  clips1: 'Every frame of the video is the same HTML as the site, rendered by headless Chrome. The soundtrack is synthesized from the rundown.',
  clips2: 'Spotlight is twenty seconds on the mover of the day.',
  clips3: 'Top 5 is a thirty second countdown.',
  clips4: 'Race puts every mover on one scale, and lets their twenty four hours run.',
  clips5: 'Versus sets the best of the day against the worst.',
  clips6: 'Flash is the whole day in ten seconds.',
  clips7: 'Board is a heat map of every move.',
  clips8: 'Ride flies through thirty days of SOL, in 3D.',
  clips9: 'Chat tells the day as the posts of its thread.',
  clips10: 'Paper explains it on a light page, one number at a time.',
  clips11: 'And Swarm, the one that opened this video, gathers every token of the day into the Solana mark.',
  history: "History keeps every clip of every day. The earlier days were rebuilt from CoinGecko's hourly price history, and the page says so.",
  story: 'Each mover gets its own page: the chart, the volume, and how much of it really traded on Solana.',
  thread: `The thread is written from the same numbers. ${m.thread.length} posts${nCards ? ` and ${nCards} share card${nCards > 1 ? 's' : ''}` : ''}, ready to paste.`,
  embed: 'Widgets drop into any site, and always show the latest recap.',
  studio1: "Studio is the editor's seat. Pick a scene, and fix its line.",
  studio2: 'Render again. This part is sped up. The eleven clips take about five minutes.',
  studio3: 'Then publish. The site is static, so it deploys anywhere.',
  end: 'On the server, it runs every night, on its own. Daily Recap. Back tomorrow.',
};
const voDir = path.join(OUT, 'demo-vo'), vo = {};
{
  fs.rmSync(voDir, { recursive: true, force: true }); fs.mkdirSync(voDir, { recursive: true });
  const lines = Object.entries(LINES).filter(([, text]) => text).map(([id, text]) => ({ id, text })), spec = path.join(voDir, 'lines.json');
  fs.writeFileSync(spec, JSON.stringify({ voice: process.env.DEMO_VOICE || 'af_heart', speed: 1, dir: voDir, lines }));
  const r = spawnSync('uv', ['run', '--quiet', '--python', '3.12', '--with', 'kokoro-onnx', '--with', 'soundfile', path.join(ROOT, 'scripts/tts.py'), spec], { stdio: ['ignore', 'inherit', 'pipe'] });
  if (r.status !== 0 && r.stderr) process.stderr.write(r.stderr.toString().split('\n').slice(-6).join('\n') + '\n');
  if (r.status === 0) for (const { id } of lines) { const file = path.join(voDir, id + '.wav'), dur = Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).stdout); if (dur > 0) vo[id] = { file, dur }; }
  console.log(Object.keys(vo).length ? `voice: ${Object.keys(vo).length} lines, ${Object.values(vo).reduce((a, v) => a + v.dur, 0).toFixed(1)}s of speech` : 'voice: not available (uv or the model is missing), recording with captions only');
}

const srv = await studio({ port: 0, log: () => {} });
const browser = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
const cdp = await page.context().newCDPSession(page);
const out = path.join(OUT, 'demo.mp4'), silent = path.join(OUT, 'demo-silent.mp4'), bus = path.join(OUT, 'demo-voice.wav');
const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const closed = new Promise((ok) => enc.on('close', ok));
let total = 0;
// the clip is in document coordinates; its scale is what makes the frame 1920x1080
const snap = async () => { const y = await page.evaluate(() => scrollY); const buf = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true, clip: { x: 0, y, width: W, height: H, scale: 1.5 } })).data, 'base64'); if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r)); total++; };
// run fn(progress 0..1) for a number of seconds of video, one screenshot per frame
const run = async (sec, fn = () => {}) => { const n = Math.round(sec * FPS); for (let i = 0; i < n; i++) { await fn(n > 1 ? i / (n - 1) : 1, i); await snap(); } };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
/* the voice track: each line is placed at the video time it was cued, never over the line before it */
const now = () => total / FPS, cues = [];
let voEnd = 0;
// cue a line `after` seconds from now; answers how long from now until it has been said (0 without a voice)
const cue = (id, after = 0.3) => { const v = vo[id]; if (!v) return 0; const t = Math.max(now() + after, voEnd + 0.35); cues.push({ file: v.file, at: t }); voEnd = t + v.dur; return voEnd - now(); };
// hold the picture until the line is over
const settle = async (pad = 0.35) => { const gap = voEnd + pad - now(); if (gap > 0) await run(gap); };
const cap = (text) => page.evaluate((t) => {
  let el = document.getElementById('demo-cap');
  if (!el) { el = document.createElement('div'); el.id = 'demo-cap'; el.style.cssText = "position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:99999;width:max-content;max-width:1000px;padding:11px 22px;border-radius:14px;background:#F4F2EC;color:#0A0A0B;font:600 21px/1.25 'Geist',system-ui,sans-serif;letter-spacing:-0.01em;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5)"; document.body.appendChild(el); }
  el.textContent = t; el.style.display = t ? 'block' : 'none';
}, text);
const go = async (p, caption = '') => { await page.goto(srv.url + p, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await cap(caption); };
const scroll = (y) => page.evaluate((v) => window.scrollTo(0, v), y);
const top = (sel) => page.evaluate((s) => Math.max(0, document.querySelector(s).getBoundingClientRect().top + scrollY - 40), sel);
const card = async (big, small) => { await page.setContent(`<base href="${srv.url}"><link rel="stylesheet" href="site.css"><body style="margin:0;height:100vh;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:0 110px;background:#0A0A0B;color:#F4F2EC;font-family:'Geist',sans-serif"><div style="display:flex;align-items:center;gap:14px"><img src="img/sol.png" style="width:44px;height:44px;border-radius:50%"><span style="font-size:27px;font-weight:800;letter-spacing:-0.02em">Daily Recap</span></div><div style="font-size:104px;line-height:.9;font-weight:900;letter-spacing:-0.05em">${big}</div><div style="font-size:29px;font-weight:500;color:#A3A19A">${small}</div></body>`, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); };
// the clip on a watch page, driven frame by frame from a position in seconds
const play = async (from, sec, rate = 1) => run(sec, (t, i) => page.evaluate((ms) => window.recap.seek(ms), (from + i / FPS * rate) * 1000));

/* 1. the vision, said over the product itself: Swarm plays in its page, paced so that the day's cards drift through the
   first line, gather into the mark as the second one starts, and the sign-off lands with its last words */
const opener = clipById('swarm').ok(m) ? clipById('swarm') : clipById('daily');
await go(`d/${iso}/${files(opener).watch}`, 'Solana never stops. Nobody has time to read it all.');
await page.evaluate(() => window.recap.ready);
{
  const len = opener.rundown(m).reduce((s, x) => s + x.dur, 0), a = Math.max(cue('vision1', 0.5), 4) + 0.2;
  const rate = Math.min(1, (len - 0.3) / (a + Math.max(vo.vision2 ? vo.vision2.dur + 0.55 : 0, 5) + 0.5));
  await play(0, a, rate);
  await cap('Daily Recap turns each day into one minute you can watch.');
  const b = Math.max(cue('vision2', 0.2), 5) + 0.5;
  await play(a * rate, b, rate);
}

/* 2. the command */
const logLines = [`$ npm run daily`, ``, `  SOL, movers, pools, venues`, `  checking which movers are native to Solana`, `  mover of the day: ${m.mover ? m.mover.sym : 'SOL'}`, `collected ${iso} ${m.date.time}: 64 CoinGecko calls, lead "${m.lead.title} ${m.lead.big}"`, `site: ${days.length} days, ${nClips} clips, latest ${iso}`, `  recap.mp4: 1800 frames at 30 fps, ${mb('recap.mp4')} MB`, `  spotlight.mp4: 600 frames at 30 fps, ${mb('spotlight.mp4')} MB`, `  race.mp4: 600 frames at 30 fps, ${mb('race.mp4')} MB`, `  ride.mp4: 450 frames at 30 fps, ${mb('ride.mp4')} MB`, `  swarm.mp4: 450 frames at 30 fps, ${mb('swarm.mp4')} MB`, `site: ${days.length} days, ${nClips} clips, latest ${iso}`, `done: dist/ is ready to deploy`];
await page.setContent(`<base href="${srv.url}"><link rel="stylesheet" href="site.css"><body style="margin:0;height:100vh;background:#0A0A0B;display:flex;align-items:center;justify-content:center"><pre id="term" style="width:960px;height:440px;margin:0 0 60px;padding:30px 36px;border-radius:18px;background:#131316;border:1px solid #26262A;color:#F4F2EC;font:500 19px/1.6 'Geist Mono',monospace;white-space:pre-wrap;overflow:hidden"></pre></body>`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await cap('One command pulls the day from the CoinGecko API.');
{
  const cmd = logLines[0], said = cue('cmd', 0.2), per = Math.max(0.55, (said - 2.2 - 1.6) / (logLines.length - 3));
  await run(2.2, (t) => page.evaluate((s) => (document.getElementById('term').textContent = s + '█'), cmd.slice(0, Math.round(t * cmd.length))));
  for (let i = 2; i < logLines.length; i++) { if (i === 7) await cap('It builds the site and renders eleven clips. About five minutes, end to end.'); await page.evaluate((s) => (document.getElementById('term').textContent = s), logLines.slice(0, i + 1).join('\n')); await run(i === logLines.length - 1 ? 1.6 : per); }
  await settle();
}

/* 3. the page */
await go('index.html', 'The page. The lead is picked by rule.');
await run(Math.max(cue('page1'), 3.2) + 0.2);
{
  // [section, caption, the line that starts there, seconds to stay]
  const stops = [['#pulse', 'SOL, with 24 hours and 30 days of context.', 'page2', 1.6], ['#movers', 'Movers: Solana native tokens from the coins megafilter.', '', 2.6], ['#ghost', ghost ? `${ghost.dead} of the ${ghost.total} busiest pools are drained.${ghostLeads ? ' Most of the volume runs through them.' : ''}` : '', 'page3', 3], ['#pools', 'New pools that still hold liquidity, ranked by unique buyers.', 'page4', 2.4]];
  let y0 = 0;
  for (const [sel, text, line, hold] of stops) { if (!(await page.$(sel))) continue; if (line) { await settle(0.1); cue(line, 0.25); } const y1 = await top(sel); await cap(text); await run(1.1, (t) => scroll(y0 + (y1 - y0) * ease(t))); await run(hold); y0 = y1; }
  await settle();
}

/* 4. the clips, playing in the page */
await go(`d/${iso}/watch.html`, 'Every frame is the same HTML as the site, rendered to MP4 by headless Chrome.');
await page.evaluate(() => window.recap.ready);
await play((at('ghost') || at('pulse')).start, Math.max(cue('clips1'), 5) + 0.3);
const spot = clipById('spotlight'), top5 = clipById('top5');
if (spot.ok(m)) { await go(`d/${iso}/watch-spotlight.html`, 'Spotlight. 20 seconds on the mover of the day.'); await page.evaluate(() => window.recap.ready); await play(0, Math.max(cue('clips2'), 4.2) + 0.2); }
if (top5.ok(m)) { const tl = top5.rundown(m), win = tl[tl.length - 2]; await go(`d/${iso}/watch-top5.html`, 'Top 5. A 30 second countdown.'); await page.evaluate(() => window.recap.ready); await play(0, Math.max(cue('clips3'), 3.4) + 0.2); await play(win.start - 0.6, 2.4); }
// [template, caption, line, where to start, least seconds to show]
for (const [id, text, line, from, least] of [['race', 'Race. Every mover on one scale, over 24 hours.', 'clips4', 3.4, 5.6], ['versus', 'Versus. The best of the day against the worst.', 'clips5', 0, 4], ['flash', 'Flash. The whole day in 10 seconds.', 'clips6', 0, 4.6],
  ['board', 'Board. A heat map of every move.', 'clips7', 0, 4.2], ['ride', 'Ride. 30 days of SOL in 3D.', 'clips8', 2.4, 5.2], ['chat', "Chat. The day as the posts of its thread.", 'clips9', 3.6, 4.6],
  ['paper', 'Paper. The day explained, one number at a time.', 'clips10', 6.6, 5.4], ['swarm', 'Swarm. Every token of the day, gathered into the Solana mark.', 'clips11', 5.2, 5.2]]) {
  const c = clipById(id);
  if (!c.ok(m)) continue;
  await go(`d/${iso}/watch-${c.page}.html`, text); await page.evaluate(() => window.recap.ready);
  await play(from, Math.max(cue(line, 0.2), least) + 0.2);
}

/* 4b. history */
await go('history/', `History. ${nClips} clips over ${days.length} days, the earlier ones rebuilt from hourly price history.`);
cue('history');
await run(3);
if (await page.$('[data-filter=paper]')) { await page.click('[data-filter=paper]'); await run(2.2); await page.click('[data-filter=all]'); await run(0.8); }
{ const y = await top('main h2'); await cap('Thirty days of SOL, each day linked to its recap.'); await run(1.2, (t) => scroll(y * ease(t))); await run(2); await settle(); }

/* 5. story */
if (m.mover && !m.backfill) { await go(`d/${iso}/story.html`, `The mover of the day. Only ${m.mover.onShare} of its volume traded on Solana DEXes.`); cue('story'); await run(3); await page.click('[data-range=month]'); await run(2.2); const y = await top('main section:nth-of-type(2)'); await run(1, (t) => scroll(y * ease(t))); await cap('Context comes from CoinGecko Coin Insights and onchain pool data.'); await run(2.2); await settle(); }

/* 6. thread */
await go(`d/${iso}/thread.html`, `The thread. ${m.thread.length} posts${nCards ? ` and ${nCards} share card${nCards > 1 ? 's' : ''}` : ''}, ready to paste.`);
cue('thread');
await run(2.5); await page.click('main button[data-copy]:not([aria-label])'); await run(2.5); await settle();

/* 7. embed */
await go('embed/', 'Widgets for any site, always on the latest recap.');
cue('embed');
await run(2.3); if (await page.$('[data-widget=ghost]')) { await page.click('[data-widget=ghost]'); await page.waitForTimeout(500); await run(2); } await page.click('[data-theme-pick=light]'); await page.waitForTimeout(500); await run(2.3); await settle();

/* 8. studio: fix a line, render, publish */
await go('studio/', 'Studio. Pick a scene, fix its line.');
await page.evaluate(() => (document.querySelector('body > div').style.zoom = '0.84')); // the whole Studio in one frame
await page.waitForTimeout(3500);
cue('studio1', 0.2);
await run(2);
const key = at('losers') ? 'losers' : 'pulse', slotLine = `${m.losers[0] ? m.losers[0].sym : 'SOL'} gave back the most today.`;
await page.click(`[data-key=${key}]`); await run(3);
await page.click('#line'); await page.fill('#line', '');
for (let i = 1; i <= slotLine.length; i++) { await page.fill('#line', slotLine.slice(0, i)); await snap(); await snap(); }
await page.waitForTimeout(1600); await run(2.5); await settle();
await cap('Render again. This part is sped up: the eleven clips take about five minutes.');
cue('studio2', 0.2);
await page.click('#cta');
for (let i = 0; i < 900; i++) { await snap(); await page.waitForTimeout(1500); const st = await page.textContent('#status'); if (st === 'Rendered' || /failed/.test(st)) break; }
await run(1.2); await settle(); await cap('Publish. The site is static, so it deploys anywhere.');
cue('studio3', 0.2);
await page.click('#cta'); await page.waitForTimeout(1200); await run(3); await settle();

/* 9. end */
await card('Back <span style="color:#14F195">tomorrow</span>', `${host ? `<span style="color:#F4F2EC;font-family:'Geist Mono',monospace;font-size:25px;margin-right:26px">${host}</span>` : ''}Powered by CoinGecko API`);
await run(Math.max(cue('end'), 3.4) + 1.2);

enc.stdin.end(); await closed;
// put the day's line back the way the data wrote it, so the published recap is untouched by the demo
await fetch(srv.url + 'api/line', { method: 'POST', headers: { 'content-type': 'application/json', 'x-recap': '1' }, body: JSON.stringify({ key, text: null }) });
await browser.close(); srv.server.close();

/* sound: the recap's own track, looped, ducked under the voice and faded out */
const dur = total / FPS, track = path.join(OUT, iso, 'recap.m4a'), fade = `afade=t=in:d=0.4,afade=t=out:st=${(dur - 2).toFixed(2)}:d=2`;
const ff = (args, stdio = 'inherit') => spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { stdio: ['ignore', stdio, stdio] });
const mux = ['-t', String(dur), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out];
let r;
if (cues.length) {
  // the voice bus: every line at its own time, then one gain that brings speech to -17 LUFS
  const graph = cues.map((c, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(c.at * 1000)}:all=1[v${i}]`).join(';') + ';' + cues.map((c, i) => `[v${i}]`).join('') + `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,apad[a]`;
  ff(['-loglevel', 'error', ...cues.flatMap((c) => ['-i', c.file]), '-filter_complex', graph, '-map', '[a]', '-t', String(dur), bus]);
  const meter = ff(['-nostats', '-i', bus, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], 'pipe').stderr.toString().match(/I:\s+(-?[\d.]+) LUFS/g), loud = meter ? Number(meter[meter.length - 1].match(/-?[\d.]+/)[0]) : -17;
  const gain = Math.max(-12, Math.min(12, -17 - loud)).toFixed(1);
  r = ff(['-loglevel', 'error', '-i', silent, '-stream_loop', '-1', '-i', track, '-i', bus, '-filter_complex', `[2:a]volume=${gain}dB,asplit=2[say][key];[1:a]aresample=48000,volume=0.6,${fade}[bed];[bed][key]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=600[duck];[duck][say]amix=inputs=2:normalize=0:dropout_transition=0,alimiter=limit=0.89:level=0[a]`, '-map', '0:v', '-map', '[a]', ...mux]);
  console.log(`voice: ${cues.length} lines placed, speech at ${loud} LUFS, gain ${gain} dB`);
} else r = ff(['-loglevel', 'error', '-i', silent, '-stream_loop', '-1', '-i', track, '-af', `volume=0.6,${fade}`, ...mux]);
if (r.status === 0) { fs.rmSync(silent, { force: true }); fs.rmSync(bus, { force: true }); fs.rmSync(voDir, { recursive: true, force: true }); }
console.log(`demo: ${out}  ${dur.toFixed(1)}s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB${dur > 178 ? '  (over three minutes: trim the script)' : ''}`);
process.exit(0);
