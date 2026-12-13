import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, px, usd, pct } from '../src/model.mjs';
import { rundown, TOTAL, leadScene } from '../src/ui/video.mjs';
import { setBase } from '../src/ui/base.mjs';
import { today, story, thread, archive, embed, widget, WIDGETS, watchPage } from '../src/ui/pages.mjs';
import { makeRaw } from './fixture.mjs';

test('number formats', () => {
  assert.equal(px(57.456), '$57.46');
  assert.equal(px(0.2), '$0.200');
  assert.equal(px(0.001345), '$0.00135');
  assert.equal(px(1234.5), '$1235');
  assert.equal(usd(459.4e6), '$459M');
  assert.equal(usd(85.94e6), '$85.9M');
  assert.equal(usd(1.66e9), '$1.66B');
  assert.equal(usd(999), '$999');
  assert.equal(pct(-6.54), '6.5%');
  assert.equal(pct(1003.4), '1,003%');
});

test('ghost volume is counted from the busiest pools', () => {
  const m = buildModel(makeRaw());
  assert.equal(m.ghost.total, 20);
  assert.equal(m.ghost.dead, 15);
  assert.equal(m.ghost.pct, '90%');
  assert.equal(m.ghost.deadVol, '$450M');
  assert.equal(m.ghost.totVol, '$500M');
  assert.equal(m.ghost.young, 15);
  assert.equal(m.lead.kind, 'ghost');
  assert.equal(m.lines[5], '15 of the 20 busiest pools are drained.');
});

test('mover of the day and its onchain share', () => {
  const m = buildModel(makeRaw());
  assert.equal(m.mover.sym, 'AAA');
  assert.equal(m.mover.onShare, '2.0%'); // 100K onchain of 5M total
  assert.equal(m.mover.buyPct, '75%');
  assert.equal(m.mover.off, '20.0%');
  assert.deepEqual(m.mover.insights.map((x) => x.title), ['AAA lists on a test venue']); // news older than 45 days is dropped
  assert.equal(m.lines[2], 'AAA leads the day, up 25.0%.');
  assert.equal(m.lines[3], 'Up 120% in 30 days. Only 2.0% of it traded on Solana DEXes.');
});

test('new pools: ranked by buyers, one per token, one sided and thin pools dropped', () => {
  const m = buildModel(makeRaw());
  assert.deepEqual(m.pools.map((p) => p.sym), ['TWO', 'THREE', 'ONE']);
  assert.equal(m.pools[0].buyers, '5,000');
});

test('venues merge sibling exchanges and convert from BTC', () => {
  const m = buildModel(makeRaw());
  assert.deepEqual(m.venues.map((v) => [v.name, v.usd]), [['Orca', '$80.0M'], ['Raydium', '$40.0M']]);
  assert.equal(m.venueTotal, '$120M');
});

test('the same input gives the same recap', () => {
  assert.deepEqual(buildModel(makeRaw()), buildModel(makeRaw()));
});

test('every post fits in 280 characters', () => {
  for (const p of buildModel(makeRaw(), { siteUrl: 'https://example.org/recap/' }).thread) assert.ok(p.text.length <= 280, p.text);
});

test('the rundown is always 60 seconds, with or without every scene', () => {
  const full = rundown(buildModel(makeRaw()));
  assert.equal(full.length, 8);
  assert.equal(full.reduce((a, s) => a + s.dur, 0), TOTAL);
  const quiet = buildModel(makeRaw({ gainers: [], losers: [], mover: null, newPages: [{ data: [], included: [] }] }));
  const list = rundown(quiet);
  assert.deepEqual(list.map((s) => s.key), ['title', 'pulse', 'ghost', 'outro']);
  assert.equal(list.reduce((a, s) => a + s.dur, 0), TOTAL);
  assert.equal(list[list.length - 1].start + list[list.length - 1].dur, TOTAL);
});

test('a calm day leads with SOL', () => {
  const m = buildModel(makeRaw({ gainers: [], losers: [], mover: null, ghostPages: [{ data: [] }] }));
  assert.equal(m.lead.kind, 'sol');
  assert.equal(leadScene(m), 'pulse');
});

test('pages render without holes', () => {
  setBase('');
  for (const raw of [makeRaw(), makeRaw({ gainers: [], losers: [], mover: null, newPages: [{ data: [], included: [] }] })]) {
    const m = buildModel(raw);
    m.latest = true;
    const html = [today(m), m.mover ? story(m) : '', thread(m), archive(m, { [m.date.iso]: m.lead }), embed(m), ...WIDGETS.map((w) => widget(m, w.id)), watchPage(m)].join('\n');
    for (const bad of ['undefined', 'NaN', '[object', 'null%', 'Infinity']) assert.ok(!html.includes(bad), `found "${bad}"`);
    assert.ok(html.includes('Powered by CoinGecko API'));
    assert.ok(html.includes('Source: CoinGecko'));
  }
});
