// Records the walkthrough video of the product itself: every frame is a screenshot of the real pages,
// driven by a script, so it can be re-made after any change.   node scripts/demo.mjs  ->  out/demo.mp4
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import '../src/env.mjs';
import { ROOT } from '../src/env.mjs';
import { studio } from '../src/studio.mjs';
import { listDays, loadDay, OUT } from '../src/site.mjs';
import { clipById, clipsOf } from '../src/ui/clips.mjs';

// a 1280x720 page captured at 1.5x: the video is 1920x1080 and the interface reads large
const FPS = 30, W = 1280, H = 720, days = listDays(), iso = days[days.length - 1], m = loadDay(iso), list = clipById('daily').rundown(m), at = (k) => list.find((s) => s.key === k);
const nClips = days.reduce((a, d) => a + clipsOf(loadDay(d)).length, 0), mb = (f) => { try { return (fs.statSync(path.join(OUT, iso, f)).size / 1e6).toFixed(1); } catch (e) { return '?'; } };
const srv = await studio({ port: 0, log: () => {} });
const browser = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
const cdp = await page.context().newCDPSession(page);
const out = path.join(OUT, 'demo.mp4'), silent = path.join(OUT, 'demo-silent.mp4');
const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const closed = new Promise((ok) => enc.on('close', ok));
let total = 0;
// the clip is in document coordinates; its scale is what makes the frame 1920x1080
const snap = async () => { const y = await page.evaluate(() => scrollY); const buf = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true, clip: { x: 0, y, width: W, height: H, scale: 1.5 } })).data, 'base64'); if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r)); total++; };
// run fn(progress 0..1) for a number of seconds of video, one screenshot per frame
const run = async (sec, fn = () => {}) => { const n = Math.round(sec * FPS); for (let i = 0; i < n; i++) { await fn(n > 1 ? i / (n - 1) : 1, i); await snap(); } };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const cap = (text) => page.evaluate((t) => {
  let el = document.getElementById('demo-cap');
  if (!el) { el = document.createElement('div'); el.id = 'demo-cap'; el.style.cssText = "position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:99999;width:max-content;max-width:1000px;padding:11px 22px;border-radius:14px;background:#F4F2EC;color:#0A0A0B;font:600 21px/1.25 'Geist',system-ui,sans-serif;letter-spacing:-0.01em;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5)"; document.body.appendChild(el); }
  el.textContent = t; el.style.display = t ? 'block' : 'none';
}, text);
const go = async (p, caption = '') => { await page.goto(srv.url + p, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await cap(caption); };
const scroll = (y) => page.evaluate((v) => window.scrollTo(0, v), y);
const top = (sel) => page.evaluate((s) => Math.max(0, document.querySelector(s).getBoundingClientRect().top + scrollY - 40), sel);
const card = async (big, small) => { await page.setContent(`<base href="${srv.url}"><link rel="stylesheet" href="site.css"><body style="margin:0;height:100vh;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:0 110px;background:#0A0A0B;color:#F4F2EC;font-family:'Geist',sans-serif"><div style="display:flex;align-items:center;gap:14px"><img src="img/sol.png" style="width:44px;height:44px;border-radius:50%"><span style="font-size:27px;font-weight:800;letter-spacing:-0.02em">Daily Recap</span></div><div style="font-size:104px;line-height:.9;font-weight:900;letter-spacing:-0.05em">${big}</div><div style="font-size:29px;font-weight:500;color:#A3A19A">${small}</div></body>`, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); };

/* 1. title */
await card('Solana in <span style="color:#14F195">60</span> seconds', 'One command. A page, three clips and a thread, from CoinGecko data.');
await run(4);

/* 2. the command */
const logLines = [`$ npm run daily`, ``, `  SOL, movers, pools, venues`, `  checking which movers are native to Solana`, `  mover of the day: ${m.mover ? m.mover.sym : 'SOL'}`, `collected ${iso} ${m.date.time}: 55 CoinGecko calls, lead "${m.lead.title} ${m.lead.big}"`, `site: ${days.length} days, ${nClips} clips, latest ${iso}`, `  recap.mp4: 1800 frames at 30 fps, ${mb('recap.mp4')} MB`, `  spotlight.mp4: 600 frames at 30 fps, ${mb('spotlight.mp4')} MB`, `  top5.mp4: 900 frames at 30 fps, ${mb('top5.mp4')} MB`, `site: ${days.length} days, ${nClips} clips, latest ${iso}`, `done: dist/ is ready to deploy`];
await page.setContent(`<base href="${srv.url}"><link rel="stylesheet" href="site.css"><body style="margin:0;height:100vh;background:#0A0A0B;display:flex;align-items:center;justify-content:center"><pre id="term" style="width:960px;height:440px;margin:0 0 60px;padding:30px 36px;border-radius:18px;background:#131316;border:1px solid #26262A;color:#F4F2EC;font:500 19px/1.6 'Geist Mono',monospace;white-space:pre-wrap;overflow:hidden"></pre></body>`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await cap('One command pulls the day from the CoinGecko API.');
const cmd = logLines[0];
await run(2.2, (t) => page.evaluate((s) => (document.getElementById('term').textContent = s + '█'), cmd.slice(0, Math.round(t * cmd.length))));
for (let i = 2; i < logLines.length; i++) { if (i === 7) await cap('It builds the site and renders three clips. About two minutes, end to end.'); await page.evaluate((s) => (document.getElementById('term').textContent = s), logLines.slice(0, i + 1).join('\n')); await run(i === logLines.length - 1 ? 2 : 0.7); }

/* 3. the page */
await go('index.html', 'The page. The lead is picked by rule. Today it is ghost volume.');
await run(4.5);
const stops = [['#pulse', 'SOL, with 24 hours and 30 days of context.', 3], ['#movers', 'Movers: Solana native tokens from the coins megafilter.', 4], ['#ghost', `${m.ghost.dead} of the ${m.ghost.total} busiest pools are drained. Most of the volume runs through them.`, 5], ['#pools', 'New pools that still hold liquidity, ranked by unique buyers.', 3.5]];
let y0 = 0;
for (const [sel, text, hold] of stops) { if (!(await page.$(sel))) continue; const y1 = await top(sel); await cap(text); await run(1.1, (t) => scroll(y0 + (y1 - y0) * ease(t))); await run(hold); y0 = y1; }

/* 4. the clips, playing in the page */
await go(`d/${iso}/watch.html`, 'Daily. 60 seconds, vertical, with sound.');
await page.evaluate(() => window.recap.ready);
const play = async (from, sec) => run(sec, (t, i) => page.evaluate((ms) => window.recap.seek(ms), (from + i / FPS) * 1000));
await play(0, at('pulse').start + 5);
await cap('Every frame is the same HTML as the site, rendered to MP4 by headless Chrome.');
if (at('gainers')) await play(at('gainers').start, 4);
if (at('ghost')) await play(at('ghost').start, 6);
const spot = clipById('spotlight'), top5 = clipById('top5');
if (spot.ok(m)) { await go(`d/${iso}/watch-spotlight.html`, 'Spotlight. 20 seconds on the mover of the day.'); await page.evaluate(() => window.recap.ready); await play(0, 9.4); }
if (top5.ok(m)) { const tl = top5.rundown(m), win = tl[tl.length - 2]; await go(`d/${iso}/watch-top5.html`, 'Top 5. A 30 second countdown.'); await page.evaluate(() => window.recap.ready); await play(0, 7.4); await play(win.start - 0.6, 5); }

/* 4b. history */
await go('history/', `History. ${nClips} clips over ${days.length} days, the earlier ones rebuilt from hourly price history.`);
await run(4);
if (await page.$('[data-filter=spotlight]')) { await page.click('[data-filter=spotlight]'); await run(2.2); await page.click('[data-filter=all]'); await run(0.8); }
{ const y = await top('main h2'); await cap('Thirty days of SOL, each day linked to its recap.'); await run(1.2, (t) => scroll(y * ease(t))); await run(2.5); }

/* 5. story */
if (m.mover) { await go(`d/${iso}/story.html`, `The mover of the day. Only ${m.mover.onShare} of its volume traded on Solana DEXes.`); await run(4); await page.click('[data-range=month]'); await run(2.5); const y = await top('main section:nth-of-type(2)'); await run(1, (t) => scroll(y * ease(t))); await cap('Context comes from CoinGecko Coin Insights and onchain pool data.'); await run(3.5); }

/* 6. thread */
await go(`d/${iso}/thread.html`, 'The thread. Six posts and two share cards, ready to paste.');
await run(2.5); await page.click('main button[data-copy]:not([aria-label])'); await run(2.5);

/* 7. embed */
await go('embed/', 'Widgets for any site, always on the latest recap.');
await run(2.5); await page.click('[data-widget=ghost]'); await page.waitForTimeout(500); await run(2); await page.click('[data-theme-pick=light]'); await page.waitForTimeout(500); await run(2.5);

/* 8. studio: fix a line, render, publish */
await go('studio/', 'Studio. Pick a scene, fix its line.');
await page.evaluate(() => (document.querySelector('body > div').style.zoom = '0.84')); // the whole Studio in one frame
await page.waitForTimeout(3500); await run(2);
const key = at('losers') ? 'losers' : 'pulse', slotLine = `${m.losers[0] ? m.losers[0].sym : 'SOL'} gave back the most today.`;
await page.click(`[data-key=${key}]`); await run(3.5);
await page.click('#line'); await page.fill('#line', '');
for (let i = 1; i <= slotLine.length; i++) { await page.fill('#line', slotLine.slice(0, i)); await snap(); await snap(); }
await page.waitForTimeout(1600); await run(3.5);
await cap('Render again. This part is sped up: the three clips take about two minutes.');
await page.click('#cta');
for (let i = 0; i < 900; i++) { await snap(); await page.waitForTimeout(450); const st = await page.textContent('#status'); if (st === 'Rendered' || /failed/.test(st)) break; }
await run(1.5); await cap('Publish. The site is static, so it deploys anywhere.');
await page.click('#cta'); await page.waitForTimeout(1200); await run(3.5);

/* 9. end */
await card('Back <span style="color:#14F195">tomorrow</span>', 'Powered by CoinGecko API');
await run(4);

enc.stdin.end(); await closed;
// put the day's line back the way the data wrote it, so the published recap is untouched by the demo
await fetch(srv.url + 'api/line', { method: 'POST', headers: { 'content-type': 'application/json', 'x-recap': '1' }, body: JSON.stringify({ key, text: null }) });
await browser.close(); srv.server.close();
// soundtrack: the recap's own track, looped under the walkthrough and faded out
const dur = total / FPS, track = path.join(OUT, iso, 'recap.m4a');
const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-stream_loop', '-1', '-i', track, '-t', String(dur), '-af', `volume=0.6,afade=t=in:d=0.5,afade=t=out:st=${(dur - 2).toFixed(2)}:d=2`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status === 0) fs.rmSync(silent, { force: true });
console.log(`demo: ${out}  ${dur.toFixed(1)}s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
process.exit(0);
