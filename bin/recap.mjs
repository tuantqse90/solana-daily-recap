#!/usr/bin/env node
// Solana Daily Recap command line.
import fs from 'node:fs';
import path from 'node:path';
import '../src/env.mjs';
import { ROOT } from '../src/env.mjs';

const [cmd = 'help', ...rest] = process.argv.slice(2);
const flag = (name, def) => { const i = rest.indexOf('--' + name); return i < 0 ? def : rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[i + 1] : true; };
const log = (m) => console.log(m);

async function collectDay() {
  const { client } = await import('../src/cg.mjs');
  const { collect } = await import('../src/collect.mjs');
  const { buildModel } = await import('../src/model.mjs');
  const { localize } = await import('../src/images.mjs');
  const { DAYS, OUT, saveDay } = await import('../src/site.mjs');
  const cg = client();
  const raw = await collect(cg, (m) => log('  ' + m));
  const model = buildModel(raw, { siteUrl: process.env.SITE_URL || '' });
  model.endpoints = cg.endpoints();
  model.linesAuto = model.lines.slice();
  // a video rendered from an earlier snapshot of the same day no longer matches these numbers
  if (fs.existsSync(path.join(OUT, model.date.iso, 'recap.mp4'))) model.stale = true;
  await localize(model, path.join(DAYS, model.date.iso));
  saveDay(model);
  if (flag('keep-raw')) { fs.mkdirSync(path.join(ROOT, '.cache'), { recursive: true }); fs.writeFileSync(path.join(ROOT, '.cache', `raw-${model.date.iso}.json`), JSON.stringify(raw)); }
  log(`collected ${model.date.iso} ${model.date.time}: ${cg.calls.length} CoinGecko calls, lead "${model.lead.title} ${model.lead.big}"`);
  return model.date.iso;
}
const site = async () => (await import('../src/site.mjs')).buildSite({ log });
const video = async (iso) => (await import('../src/render.mjs')).renderDay(iso, { log, fps: +flag('fps', 30), only: flag('only', '') });

const commands = {
  async collect() { await collectDay(); },
  async site() { await site(); },
  async video() { const { latest } = await site(); await video(flag('date', latest.date.iso)); await site(); },
  async shots() { const { latest } = await site(); await (await import('../src/render.mjs')).renderDay(flag('date', latest.date.iso), { log, only: 'stills' }); await site(); },
  async run() { const iso = await collectDay(); await site(); if (!flag('no-video')) { await video(iso); await site(); } log('done: dist/ is ready to deploy'); },
  async serve() { await site(); const { serve } = await import('../src/serve.mjs'); const { DIST } = await import('../src/site.mjs'); const s = await serve(DIST, +flag('port', 4173)); log('site: ' + s.url); },
  async studio() { await (await import('../src/studio.mjs')).studio({ port: +flag('port', 4174), log }); },
  async help() { log(`recap <command>

  run       collect today's data, build the site, render the video   (--no-video to skip the render)
  collect   pull today's numbers from the CoinGecko API into data/days/
  site      build the static site into dist/
  video     render the MP4, the share cards and the poster           (--date 2026-12-13, --fps 30)
  serve     build and preview the site at http://127.0.0.1:4173
  studio    open the Studio: edit the script, render, publish`); },
};
(commands[cmd] || commands.help)().catch((e) => { console.error('error: ' + (e.message || e)); process.exit(1); });
