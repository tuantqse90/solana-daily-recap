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
  if (fs.existsSync(path.join(OUT, model.date.iso))) model.stale = true;
  await localize(model, path.join(DAYS, model.date.iso));
  saveDay(model);
  if (flag('keep-raw')) { fs.mkdirSync(path.join(ROOT, '.cache'), { recursive: true }); fs.writeFileSync(path.join(ROOT, '.cache', `raw-${model.date.iso}.json`), JSON.stringify(raw)); }
  log(`collected ${model.date.iso} ${model.date.time}: ${cg.calls.length} CoinGecko calls, lead "${model.lead.title} ${model.lead.big}"`);
  return model.date.iso;
}
// rebuilds the days before the first recap from price history: SOL, movers and the mover's charts (no pool data)
async function backfillDays() {
  const { client } = await import('../src/cg.mjs');
  const { backfill, FLOOR } = await import('../src/backfill.mjs');
  const { buildModel } = await import('../src/model.mjs');
  const { localize } = await import('../src/images.mjs');
  const { DAYS, listDays, loadDay, saveDay } = await import('../src/site.mjs');
  const live = listDays().filter((d) => !loadDay(d).backfill), n = Math.max(1, Math.min(45, +flag('days', 10) || 10));
  // by default the days just before the first live recap; a live recap is never overwritten
  const until = flag('until', '') || new Date(Date.parse((live[0] || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
  const isos = Array.from({ length: n }, (_, i) => new Date(Date.parse(until + 'T00:00:00Z') - i * 864e5).toISOString().slice(0, 10)).filter((d) => !live.includes(d)).reverse();
  const cg = client();
  const raws = await backfill(cg, isos, (m) => log('  ' + m));
  for (const raw of raws) {
    const model = buildModel(raw, { siteUrl: process.env.SITE_URL || '' });
    model.endpoints = cg.endpoints();
    model.universe = { ...raw.universe, floorCap: FLOOR.cap, floorVolume: FLOOR.vol };
    await localize(model, path.join(DAYS, model.date.iso));
    saveDay(model);
    log(`  ${model.date.iso}: ${model.gainers.length} gainers, ${model.losers.length} losers, lead "${model.lead.title} ${model.lead.big}"`);
  }
  log(`rebuilt ${raws.length} days from price history: ${cg.calls.length} CoinGecko calls`);
  return isos;
}
const site = async () => (await import('../src/site.mjs')).buildSite({ log });
const video = async (iso) => (await import('../src/render.mjs')).renderDay(iso, { log, fps: +flag('fps', 30), only: flag('only', ''), clips: flag('clip', '') });
// every day whose clips are missing or out of date
const pending = async () => { const { listDays, loadDay, mediaOf } = await import('../src/site.mjs'); return listDays().filter((d) => { const m = loadDay(d); return m.stale || Object.values(mediaOf(m).clips).some((x) => !x); }); };

const commands = {
  async collect() { await collectDay(); },
  async site() { await site(); },
  async video() { const { latest } = await site(); const todo = flag('all') ? (flag('force') ? (await import('../src/site.mjs')).listDays() : await pending()) : [flag('date', latest.date.iso)]; for (const iso of todo) await video(iso); await site(); },
  async backfill() { await backfillDays(); await site(); if (!flag('no-video')) { for (const iso of await pending()) await video(iso); await site(); } },
  async shots() { const { latest } = await site(); await (await import('../src/render.mjs')).renderDay(flag('date', latest.date.iso), { log, only: 'stills' }); await site(); },
  async run() { const iso = await collectDay(); await site(); if (!flag('no-video')) { await video(iso); await site(); } log('done: dist/ is ready to deploy'); },
  async serve() { await site(); const { serve } = await import('../src/serve.mjs'); const { DIST } = await import('../src/site.mjs'); const s = await serve(DIST, +flag('port', 4173)); log('site: ' + s.url); },
  async studio() { await (await import('../src/studio.mjs')).studio({ port: +flag('port', 4174), log }); },
  async help() { log(`recap <command>

  run       collect today's data, build the site, render the clips   (--no-video to skip the render)
  collect   pull today's numbers from the CoinGecko API into data/days/
  site      build the static site into dist/
  video     render the clips, share cards and posters                (--date 2026-12-13, --clip top5, --all, --force, --fps 30)
  backfill  rebuild earlier days from price history and render them  (--days 10, --until 2026-12-12, --no-video)
  serve     build and preview the site at http://127.0.0.1:4173
  studio    open the Studio: edit the script, render, publish`); },
};
(commands[cmd] || commands.help)().catch((e) => { console.error('error: ' + (e.message || e)); process.exit(1); });
