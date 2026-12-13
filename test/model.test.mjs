import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, px, usd, pct } from '../src/model.mjs';
import { CLIPS, clipsOf, clipById, mainClip, length, stage } from '../src/ui/clips.mjs';
import { soundtrack } from '../src/audio.mjs';
import { setBase } from '../src/ui/base.mjs';
import { today, story, thread, history, embed, widget, WIDGETS, watchPage, framePage } from '../src/ui/pages.mjs';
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
  assert.equal(m.lines[2], 'AAA leads the gainers, up 25.0%.');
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

const daily = clipById('daily'), spotlight = clipById('spotlight'), top5 = clipById('top5');
const race = clipById('race'), versus = clipById('versus'), flash = clipById('flash'), board = clipById('board'), ride = clipById('ride');
const sum = (list) => list.reduce((a, s) => a + s.dur, 0);
// a day rebuilt from price history: no pools, no venues, no all time high
const pastRaw = () => { const r = makeRaw({ backfill: true, ghostPages: [], newPages: [], venues: [], btc: 0 }); r.mover.pools = { data: [] }; r.mover.insights = []; for (const x of [...r.gainers, ...r.losers]) { delete x.d.market_data.ath; delete x.d.market_data.ath_date; delete x.d.market_data.ath_change_percentage; } return r; };

test('Daily is always 60 seconds, with or without every scene', () => {
  const full = daily.rundown(buildModel(makeRaw()));
  assert.equal(full.length, 8);
  assert.equal(sum(full), 60);
  const quiet = buildModel(makeRaw({ gainers: [], losers: [], mover: null, newPages: [{ data: [], included: [] }] }));
  const list = daily.rundown(quiet);
  assert.deepEqual(list.map((s) => s.key), ['title', 'pulse', 'ghost', 'outro']);
  assert.equal(sum(list), 60);
  assert.equal(list[list.length - 1].start + list[list.length - 1].dur, 60);
});

test('Spotlight runs 20 seconds and Top 5 runs 30, whatever the list length', () => {
  const m = buildModel(makeRaw());
  assert.equal(sum(spotlight.rundown(m)), 20);
  assert.equal(top5.ok(m), false); // two gainers and two losers: not enough for a countdown
  const five = (sign) => ['a', 'b', 'c', 'd', 'e'].map((x, i) => ({ ...makeRaw().gainers[0], m: { ...makeRaw().gainers[0].m, id: x + sign, symbol: x + x, price_change_percentage_24h: sign * (30 - i * 5) } }));
  for (const n of [3, 4, 5]) {
    const list = top5.rundown(buildModel(makeRaw({ gainers: five(1).slice(0, n), mover: { ...makeRaw().mover, id: 'a1' } })));
    assert.equal(list.length, n + 2);
    assert.ok(Math.abs(sum(list) - 30) < 1e-9);
    assert.deepEqual(list.slice(1, -1).map((s) => s.rank), Array.from({ length: n }, (_, i) => n - i)); // counts down to 1
  }
  // fewer than three gainers: the countdown switches to the losers
  const red = buildModel(makeRaw({ gainers: [], losers: five(-1), mover: { ...makeRaw().mover, id: 'a-1' } }));
  assert.equal(top5.pick(red).word, 'losers');
  assert.equal(top5.rundown(red)[0].name, 'Top 5 losers');
});

test('Race, Versus, Flash, Board and Ride keep their lengths', () => {
  const m = buildModel(makeRaw());
  assert.deepEqual([race, versus, flash, board, ride].map((c) => [c.ok(m), sum(c.rundown(m))]), [[true, 20], [true, 15], [true, 10], [true, 15], [true, 15]]);
  // every template names what it is about, for the card under its still
  for (const c of clipsOf(m)) { const x = c.subject(m); assert.ok(x.text && x.value, c.id); }
});

test('a percent scale only takes true 24 hour charts', () => {
  // a live day whose movers only have the lagging sparkline: no Race, no Versus; the others do not plot percent
  const raw = makeRaw();
  for (const x of [...raw.gainers, ...raw.losers]) delete x.chart1;
  const loose = buildModel(raw);
  assert.ok(loose.gainers.every((t) => !t.exact));
  assert.deepEqual([race.ok(loose), versus.ok(loose), board.ok(loose), flash.ok(loose), ride.ok(loose)], [false, false, true, true, true]);
  // with its own chart every line starts at zero and lands on the change the API reports
  const m = buildModel(makeRaw()), list = race.rundown(m), html = race.scene(m, list, 1), cfg = JSON.parse(/data-fx='([^']+)'/.exec(html)[1].replace(/&quot;/g, '"'));
  const tokens = [...m.gainers, ...m.losers];
  assert.equal(cfg.series.length, tokens.length);
  cfg.series.forEach((sr, j) => { assert.equal(sr.v[0], 0); assert.ok(Math.abs(sr.v[sr.v.length - 1] - tokens[j].chg) < 0.01, tokens[j].sym); });
  assert.equal(list[1].line, 'AAA finished in front, up 25.0%. ZZZ at the back, down 6.0%.');
});

test('the ride carries 30 days of SOL and a still of it needs no script', () => {
  const m = buildModel(makeRaw()), list = ride.rundown(m), live = ride.scene(m, list, 0), still = ride.scene(m, list, 0, 'still');
  const cfg = JSON.parse(/data-fx='([^']+)'/.exec(live)[1]);
  assert.equal(cfg.pts.length, cfg.days.length * cfg.per);
  assert.equal(cfg.days.length, m.history.length);
  assert.equal(cfg.days.filter((d) => d.big).length, 4);
  assert.ok(live.includes('<canvas') && !still.includes('<canvas') && !still.includes('data-fx'));
  assert.ok(still.includes('data-fallback'));
});

test('Swarm, Chat and Paper keep their lengths and tell the day from its own numbers', () => {
  const [swarm, chat, paper] = ['swarm', 'chat', 'paper'].map(clipById);
  const m = buildModel(makeRaw(), { siteUrl: 'https://example.org' }), past = buildModel(pastRaw());
  for (const d of [m, past]) assert.deepEqual([swarm, chat, paper].map((c) => [c.ok(d), sum(c.rundown(d))]), [[true, 15], [true, 16], [true, 20]]);
  // the swarm: 108 cards land on the mark; a still shows the field and needs no script
  const sl = swarm.rundown(m), live = swarm.scene(m, sl, 0), still = swarm.scene(m, sl, 0, 'still'), cfg = JSON.parse(/data-fx='([^']+)'/.exec(live)[1]);
  assert.equal(cfg.cards.length, 108);
  assert.equal((live.match(/data-c /g) || []).length, 108);
  assert.ok(cfg.cards.every((k) => k.d + cfg.drift + cfg.gather < cfg.solid && Math.abs(k.z) <= 1));
  assert.ok(!still.includes('data-fx') && still.includes('translate('));
  assert.equal(live, swarm.scene(m, sl, 0)); // the same day always scatters the same way
  assert.ok(swarm.scene(m, sl, 1).includes('example.org') && swarm.scene(past, swarm.rundown(past), 1).includes(past.date.short));
  // the chat carries every post of the thread, half in each scene, and never the sign-off lines
  const cl = chat.rundown(m), n = m.thread.length, a = chat.scene(m, cl, 1), b = chat.scene(m, cl, 2);
  assert.equal((a.match(/\/\d+<\/div>/g) || []).length, Math.ceil(n / 2));
  assert.equal((b.match(/\/\d+<\/div>/g) || []).length, n);
  assert.ok(b.includes(`${n}/${n}`) && !b.includes('https://example.org') && a.includes(`${n} posts`));
  // paper: a live day splits the pool volume, a rebuilt day splits the month into up and down days
  const pl = paper.rundown(m), pp = paper.rundown(past), key = (l) => l.find((s) => s.key === 'split');
  assert.equal(key(pl).line, '15 of the 20 busiest pools are almost empty, yet 90% of the volume ran through them.');
  assert.ok(paper.scene(m, pl, 3).includes('Drained 90%'));
  const ups = past.history.slice(0, 30).filter((d) => d.up).length;
  assert.equal(key(pp).line, `${ups} of the last ${Math.min(30, past.history.length)} days closed up.`);
  assert.ok(!/pools|Ghost/.test(paper.scene(past, pp, 3)));
});

test('every clip has a cue sheet that fits its length', () => {
  const m = buildModel(makeRaw());
  for (const c of clipsOf(m)) {
    const list = c.rundown(m), spec = c.sound(m, list), total = sum(list);
    assert.ok(Math.abs(spec.dur - total) < 1e-9, c.id);
    assert.deepEqual(spec.cuts, list.slice(1).map((s) => s.start));
    for (const cue of spec.cues) assert.ok(cue.t >= -1.5 && cue.t < total, `${c.id} ${cue.type} at ${cue.t}`);
    const poster = c.poster(m, list);
    assert.ok(poster > 0 && poster < total);
  }
  const wav = soundtrack(spotlight.sound(m, spotlight.rundown(m)))();
  assert.equal(wav.buf.length, 44 + 20 * 48000 * 4);
});

test('a calm day leads with SOL', () => {
  const m = buildModel(makeRaw({ gainers: [], losers: [], mover: null, ghostPages: [{ data: [] }] }));
  assert.equal(m.lead.kind, 'sol');
  // no movers: only the clips that are about SOL itself
  assert.deepEqual(clipsOf(m).map((c) => c.id), ['daily', 'ride']);
});

test('a day rebuilt from price history carries no pool numbers', () => {
  const m = buildModel(pastRaw(), { siteUrl: 'https://example.org' });
  assert.equal(m.backfill, true);
  assert.equal(m.ghost.total, 0);
  assert.deepEqual([m.pools.length, m.venues.length], [0, 0]);
  assert.equal(m.mover.onShare, undefined);
  assert.equal(m.mover.ath, undefined);
  assert.equal(m.lead.kind, 'mover');
  assert.equal(m.lines[3], 'Up 120% in 30 days.');
  assert.equal(m.lines[5], '');
  assert.ok(!m.thread.some((p) => /Ghost|pools|DEX|under its high/.test(p.text)));
  assert.ok(m.thread[m.thread.length - 1].text.endsWith('Source: CoinGecko\nhttps://example.org'));
  // no Daily without a live pool snapshot; Spotlight stands in as the main clip
  assert.deepEqual(clipsOf(m).map((c) => c.id), ['spotlight', 'race', 'versus', 'flash', 'board', 'ride', 'swarm', 'chat', 'paper']);
  assert.equal(mainClip(m).id, 'spotlight');
  assert.equal(spotlight.rundown(m).find((s) => s.key === 'tape').line, 'A day of volume worth 10% of its market cap.');
});

test('the mover of the day is the biggest move in either direction', async () => {
  const { collect } = await import('../src/collect.mjs');
  const coin = (id, chg) => ({ id, symbol: id, name: id, image: null, current_price: 1, price_change_percentage_24h: chg, total_volume: 5e6, market_cap: 5e7 });
  const calls = [];
  const cg = { get: async (path, q = {}) => {
    calls.push(path);
    if (path === '/coins/megafilter') return q.order.endsWith('desc') ? [coin('up1', 4), coin('up2', 2)] : [coin('dn1', -30), coin('dn2', -3)];
    if (path === '/coins/markets') return [{ id: 'solana' }];
    if (path === '/simple/price') return { bitcoin: { usd: 1 } };
    if (path.startsWith('/exchanges/')) throw new Error('skip');
    if (path.startsWith('/onchain/')) return { data: [] };
    if (path === '/insights') return [];
    if (/market_chart$/.test(path)) return { prices: [] };
    return { asset_platform_id: 'solana', categories: [], platforms: { solana: 'Addr' } };
  } };
  const raw = await collect(cg);
  assert.equal(raw.mover.id, 'dn1');
});

test('pages render without holes', () => {
  setBase('');
  const quiet = makeRaw({ gainers: [], losers: [], mover: null, newPages: [{ data: [], included: [] }] });
  for (const raw of [makeRaw(), quiet, pastRaw()]) {
    const m = buildModel(raw);
    m.latest = true;
    const html = [today(m), m.mover && !m.backfill ? story(m) : '', thread(m), history(m, [m]), embed(m), ...WIDGETS.filter((w) => w.id !== 'ghost' || m.ghost.total).map((w) => widget(m, w.id)), ...clipsOf(m).flatMap((c) => [watchPage(m, c), framePage(m, c)])].join('\n');
    for (const bad of ['undefined', 'NaN', '[object', 'null%', 'Infinity']) assert.ok(!html.includes(bad), `found "${bad}"`);
    assert.ok(html.includes('Powered by CoinGecko API'));
    assert.ok(html.includes('Source: CoinGecko'));
  }
});

test('every clip template is registered once and names its own files', () => {
  assert.deepEqual(CLIPS.map((c) => c.id), ['daily', 'spotlight', 'top5', 'race', 'versus', 'flash', 'board', 'ride', 'swarm', 'chat', 'paper']);
  assert.equal(new Set(CLIPS.map((c) => c.file)).size, CLIPS.length);
  const m = buildModel(makeRaw());
  assert.equal(length(m, daily), 60);
  assert.ok(stage(m, spotlight).includes('data-count='));
});
