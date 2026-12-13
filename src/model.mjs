// Turns raw CoinGecko responses into the recap for one day: every number, the lead insight, the script and the thread.
// Pure and deterministic: the same raw input always gives the same recap, and no sentence is written by a model.
import { RULES, VENUES } from './collect.mjs';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const usd = (n) => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e8 ? '$' + Math.round(n / 1e6) + 'M' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);
// prices keep three significant digits below a dollar, trailing zeros included
export const px = (n) => n >= 100 ? '$' + n.toFixed(0) : n >= 1 ? '$' + n.toFixed(2) : n > 0 ? '$' + n.toFixed(Math.min(12, 2 - Math.floor(Math.log10(n)))) : '$0';
export const pct = (n) => Math.abs(n) >= 100 ? Math.round(Math.abs(n)).toLocaleString('en-US') + '%' : Math.abs(n).toFixed(1) + '%';
export const int = (n) => Math.round(n).toLocaleString('en-US');
const thin = (a, n) => a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]);
const dayLabel = (iso) => { const d = new Date(iso); return MON[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
const word = (up) => (up ? 'up' : 'down');

// token names we will not put on a public page or in a video
const BLOCK = /\b(nigg|fag|rape|porn|penis|cock|cum|pussy|nazi|hitler|kkk|tits|boob|sex|whore|slut|retard)/i;

export function buildModel(raw, { siteUrl = '' } = {}) {
  const snap = new Date(raw.snapshot), t = snap.getTime();
  const date = {
    iso: raw.snapshot.slice(0, 10), long: `${DOWL[snap.getUTCDay()]}, ${MONL[snap.getUTCMonth()]} ${snap.getUTCDate()}`,
    short: `${DOW[snap.getUTCDay()]}, ${MON[snap.getUTCMonth()]} ${snap.getUTCDate()}`, day: `${MON[snap.getUTCMonth()]} ${snap.getUTCDate()}`,
    time: `${String(snap.getUTCHours()).padStart(2, '0')}:${String(snap.getUTCMinutes()).padStart(2, '0')} UTC`,
  };

  /* SOL */
  const s = raw.sol, c7 = s.price_change_percentage_7d_in_currency, c30 = s.price_change_percentage_30d_in_currency;
  const sol = {
    img: s.image, price: px(s.current_price), chg: s.price_change_percentage_24h, pct: pct(s.price_change_percentage_24h), up: s.price_change_percentage_24h >= 0,
    d7: pct(c7), d7up: c7 >= 0, d30: pct(c30), d30up: c30 >= 0, vol: usd(s.total_volume), cap: '$' + (s.market_cap / 1e9).toFixed(1) + 'B', hi: px(s.high_24h), lo: px(s.low_24h),
    pts: thin(raw.sol1.prices.map((p) => p[1]), 145),
  };

  /* movers */
  // pts: the last 24 hours. exact: they are the true window (its own chart, or a rebuilt day's hourly history);
  // without it they come from the megafilter sparkline, which lags a few hours and is only good for a shape
  const item = ({ m, d, chart1 }) => ({
    id: m.id, sym: m.symbol.toUpperCase(), name: m.name, img: m.image, address: (d.platforms || {}).solana || null,
    price: px(m.current_price), chg: m.price_change_percentage_24h, pct: pct(m.price_change_percentage_24h), up: m.price_change_percentage_24h >= 0,
    vol: usd(m.total_volume), cap: usd(m.market_cap), pts: chart1 ? thin(chart1, 49) : ((m.sparkline_in_7d || {}).price || []).slice(-25), exact: !!(chart1 || raw.backfill),
  });
  const gainers = raw.gainers.map(item), losers = raw.losers.map(item);

  /* mover of the day */
  let mover = null;
  if (raw.mover) {
    const src = raw.gainers.find((x) => x.m.id === raw.mover.id) || raw.losers.find((x) => x.m.id === raw.mover.id), md = src.d.market_data;
    const p1 = raw.mover.chart1.prices.map((p) => p[1]), p30 = raw.mover.chart30.prices.map((p) => p[1]), pools = raw.mover.pools.data || [];
    const onVol = pools.reduce((a, p) => a + +p.attributes.volume_usd.h24, 0), onLiq = pools.reduce((a, p) => a + +p.attributes.reserve_in_usd, 0);
    const buys = pools.reduce((a, p) => a + p.attributes.transactions.h24.buys, 0), sells = pools.reduce((a, p) => a + p.attributes.transactions.h24.sells, 0);
    const share = md.total_volume.usd ? onVol / md.total_volume.usd * 100 : 0, d7 = md.price_change_percentage_7d, d30 = md.price_change_percentage_30d;
    const about = ((src.d.description || {}).en || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/)[0] || '';
    const insights = (Array.isArray(raw.mover.insights) ? raw.mover.insights : []).filter((x) => t - Date.parse(x.posted_at) < 45 * 864e5).slice(0, 2).map((x) => ({ title: x.title, text: x.description, day: dayLabel(x.posted_at) }));
    mover = {
      ...item(src), d7: pct(d7), d7up: d7 >= 0, d30: pct(d30), d30up: d30 >= 0,
      volCap: Math.round(md.total_volume.usd / md.market_cap.usd * 100) + '%', hi: px(md.high_24h.usd), lo: px(md.low_24h.usd), lo30: px(Math.min(...p30)), hi30: px(Math.max(...p30)),
      pts: thin(p1, 145), pts30: thin(p30, 145), about: about.length > 30 && about.length <= 240 ? about : '', insights,
    };
    // a day rebuilt from price history has no pool snapshot and no all time high as of that day
    if (!raw.backfill) Object.assign(mover, {
      ath: px(md.ath.usd), athDay: dayLabel(md.ath_date.usd), athYear: md.ath_date.usd.slice(0, 4), off: pct(md.ath_change_percentage.usd),
      onVol: usd(onVol), onShareN: share, onShare: (share < 10 ? share.toFixed(1) : Math.round(share)) + '%', onLiq: usd(onLiq), buys: int(buys), sells: int(sells),
      buyW: (buys + sells ? buys / (buys + sells) * 100 : 50).toFixed(1) + '%', buyPct: Math.round(buys + sells ? buys / (buys + sells) * 100 : 50) + '%',
    });
  }

  /* ghost volume: the busiest pools by 24h volume, drained = almost nothing left in the pool */
  const top = raw.ghostPages.flatMap((p) => p.data).map((p) => ({ vol: +p.attributes.volume_usd.h24, liq: +p.attributes.reserve_in_usd, age: (t - Date.parse(p.attributes.pool_created_at)) / 36e5 }));
  const dead = top.filter((p) => p.liq < RULES.drainedBelow), totVol = top.reduce((a, p) => a + p.vol, 0), deadVol = dead.reduce((a, p) => a + p.vol, 0), ghostShare = totVol ? deadVol / totVol : 0;
  const ghost = { cells: top.map((p) => p.liq >= RULES.drainedBelow), total: top.length, dead: dead.length, live: top.length - dead.length, totVol: usd(totVol), deadVol: usd(deadVol), share: ghostShare, pct: Math.round(ghostShare * 100) + '%', young: top.filter((p) => p.age < 24).length };

  /* new pools that kept liquidity, ranked by unique buyers; one pool per token, two way trading only */
  const seen = new Set();
  const pools = raw.newPages.flatMap((pg) => { const inc = {}; (pg.included || []).forEach((x) => (inc[x.type + ':' + x.id] = x.attributes)); return (pg.data || []).map((p) => ({ a: p.attributes, b: inc['token:' + p.relationships.base_token.data.id] || {}, dex: (inc['dex:' + p.relationships.dex.data.id] || {}).name || '' })); })
    .map(({ a, b, dex }) => ({ sym: String(b.symbol || '').toUpperCase(), name: b.name || '', img: b.image_url && !/missing/.test(b.image_url) ? b.image_url : null, dex, address: a.address, ageH: (t - Date.parse(a.pool_created_at)) / 36e5, liqN: +a.reserve_in_usd, volN: +a.volume_usd.h24, tx: a.transactions.h24, chg: +a.price_change_percentage.h24 }))
    .filter((p) => p.sym && p.ageH < RULES.newPoolMaxAgeH && p.liqN >= RULES.newPoolMinLiquidity && p.tx.sells >= p.tx.buys * 0.1 && !BLOCK.test(p.sym + ' ' + p.name) && /^[\x20-\x7E]+$/.test(p.sym + p.name))
    .sort((x, y) => y.tx.buyers - x.tx.buyers).filter((p) => !seen.has(p.sym) && seen.add(p.sym)).slice(0, 5)
    .map((p) => ({ sym: p.sym, name: p.name, img: p.img, dex: p.dex, address: p.address, age: Math.max(1, Math.round(p.ageH)) + 'h', liq: usd(p.liqN), vol: usd(p.volN), buyers: int(p.tx.buyers), chg: p.chg, pct: pct(p.chg), up: p.chg >= 0 }));

  /* venues */
  const vol = (ids) => ids.reduce((a, id) => a + ((raw.venues.find((e) => e.id === id) || {}).btc || 0) * raw.btc, 0);
  const vraw = VENUES.map(([name, ids]) => ({ name, v: vol(ids), img: ((raw.venues.find((e) => e.id === ids[0]) || {}).image || '').replace('/small/', '/large/') })).filter((v) => v.v > 0).sort((a, b) => b.v - a.v);
  const venues = vraw.map((v) => ({ name: v.name, img: v.img, usd: usd(v.v), w: (v.v / vraw[0].v * 100).toFixed(1) + '%' }));
  const venueTotal = usd(vraw.reduce((a, v) => a + v.v, 0));

  /* 30 days of SOL, one entry per UTC day, newest first */
  const byDay = {};
  for (const [ts, p] of raw.sol30.prices) { const d = new Date(ts).toISOString().slice(0, 10); (byDay[d] = byDay[d] || []).push(p); }
  const days = Object.keys(byDay).sort().filter((d) => byDay[d].length >= 12);
  const history = days.map((d, i) => { const a = byDay[d], dt = new Date(d + 'T00:00:00Z'), prev = i ? byDay[days[i - 1]].slice(-1)[0] : a[0], c = (a[a.length - 1] / prev - 1) * 100; return { iso: d, day: String(dt.getUTCDate()), mon: MON[dt.getUTCMonth()], dow: DOW[dt.getUTCDay()], close: px(a[a.length - 1]), chg: c, pct: pct(c), up: c >= 0, pts: thin(a, 24) }; }).reverse().slice(0, 30);
  // today's tile carries the same 24h figure as the rest of the recap
  if (history[0] && history[0].iso === date.iso) Object.assign(history[0], { close: sol.price, chg: sol.chg, pct: sol.pct, up: sol.up });

  /* the lead: which of today's findings is the story */
  const cands = [];
  if (ghost.total && ghostShare >= 0.5) cands.push({ kind: 'ghost', score: 60 + 40 * ghostShare, scene: 5, title: 'Ghost volume', big: ghost.pct, tone: 'down', arrow: false, lede: `of the volume in Solana's ${ghost.total} busiest pools ran through pools with under ${usd(RULES.drainedBelow)} left in them.` });
  if (mover) cands.push({ kind: 'mover', score: Math.min(100, Math.abs(mover.chg) * 2.5), scene: 3, title: mover.sym, big: mover.pct, tone: word(mover.up), arrow: true, lede: `in 24 hours, the biggest move among Solana tokens above ${usd(RULES.moverMinCap).replace('.0M', 'M')} in market cap.` });
  cands.push({ kind: 'sol', score: Math.abs(sol.chg) * 10, scene: 1, title: 'SOL', big: sol.pct, tone: word(sol.up), arrow: true, lede: `on the day, to ${sol.price}.` });
  const lead = cands.sort((a, b) => b.score - a.score)[0];

  /* the script: one line per scene, written from the numbers */
  const g0 = gainers[0], l0 = losers[0];
  const onchainLine = !mover || mover.onShare == null ? '' : mover.onShareN < 5 ? `Only ${mover.onShare} of it traded on Solana DEXes.` : `${mover.onShare} of it traded on Solana DEXes.`;
  const lines = [
    `Solana in 60 seconds. ${date.long}.`,
    `SOL is ${word(sol.up)} ${sol.pct} today and ${word(sol.d30up)} ${sol.d30} this month.`,
    g0 ? `${g0.sym} leads the gainers, up ${g0.pct}.` : 'No Solana token above the bar gained today.',
    mover ? `${mover.d30up ? 'Up' : 'Down'} ${mover.d30} in 30 days. ${onchainLine}`.trim() : '',
    !l0 ? 'No Solana token above the bar fell today.' : Math.abs(l0.chg) < 5 ? `Losses stayed small. ${l0.sym} fell the most.` : `${l0.sym} fell the most, down ${l0.pct}.`,
    ghost.total ? `${ghost.dead} of the ${ghost.total} busiest pools are drained.` : '',
    pools.length ? 'These new pools still hold liquidity.' : raw.backfill ? '' : 'No new pool kept its liquidity today.',
    'Back tomorrow.',
  ];

  /* the thread */
  const ghostLine = !ghost.total ? '' : lead.kind === 'mover' ? `\n${ghost.dead} of the ${ghost.total} busiest pools are drained.` : `\n${ghost.pct} of top pool volume was ghost volume.`;
  const thread = [
    { text: `${raw.backfill ? 'Solana Daily Recap' : 'Solana in 60 seconds'}, ${date.short}.\n\nSOL ${sol.price}, ${word(sol.up)} ${sol.pct} on the day.` + (g0 ? `\n${g0.sym} led the gainers, up ${g0.pct}.` : '') + ghostLine, card: 'lead' },
    gainers.length ? { text: 'Gainers\n\n' + gainers.map((m) => `${m.sym} up ${m.pct}`).join('\n') } : null,
    mover ? { text: `${mover.sym} is ${word(mover.d30up)} ${mover.d30} in 30 days` + (mover.off ? ` and sits ${mover.off} under its high.` : '.') + (onchainLine ? `\n\n${onchainLine}` : '') } : null,
    losers.length ? { text: 'Losers\n\n' + losers.map((m) => `${m.sym} down ${m.pct}`).join('\n') } : null,
    ghost.total ? { text: `Ghost volume\n\n${ghost.dead} of the ${ghost.total} busiest Solana pools hold under ${usd(RULES.drainedBelow)}. ${ghost.deadVol} of ${ghost.totVol} went through them.`, card: 'ghost' } : null,
    pools.length ? { text: 'New pools that still hold liquidity\n\n' + pools.map((p) => `${p.sym}, ${p.buyers} buyers`).join('\n') } : null,
  ].filter(Boolean);
  // the last post names the source and, when the site has an address, links to it
  thread[thread.length - 1].text += '\n\nSource: CoinGecko' + (siteUrl ? `\n${siteUrl}` : '');

  return { v: 1, snapshot: raw.snapshot, ...(raw.backfill ? { backfill: true } : {}), date, lead, sol, gainers, losers, mover, ghost, pools, venues, venueTotal, history, lines, thread, rules: RULES };
}
