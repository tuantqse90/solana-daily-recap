// Rebuilds past days from CoinGecko price history, so the History page starts with more than one day.
// What history can give is rebuilt exactly as the daily job computes it: SOL, the gainers and losers, the mover and its charts.
// What only exists as a live snapshot is left out: pool reserves (ghost volume), new pools and venue volumes.
// One caveat is stated wherever these days are shown: the token list is taken from today's market, so a token that
// fell out of it since then is missing from its old days.
import { RULES, SKIP, DETAIL } from './collect.mjs';

const H = 36e5, D = 864e5;
// how far below the mover bar a token may sit today and still be checked against the bar on each past day
export const FLOOR = { cap: RULES.moverMinCap / 4, vol: RULES.moverMinVolume / 10 };

const pool = async (items, n, fn) => { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; };
// the last point at or before t, when it is no older than `slack`
const at = (series, t, slack = 2 * H) => { let lo = 0, hi = series.length - 1, k = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (series[mid][0] <= t) { k = mid; lo = mid + 1; } else hi = mid - 1; } return k >= 0 && t - series[k][0] <= slack ? series[k] : null; };
const span = (series, from, to) => series.filter((p) => p[0] >= from && p[0] <= to);
const change = (now, then) => (then ? (now / then - 1) * 100 : 0);

// isos: the UTC days to rebuild, as YYYY-MM-DD. Returns one raw snapshot per day, in the shape model.mjs takes.
export async function backfill(cg, isos, log = () => {}) {
  const first = Date.parse(isos.slice().sort()[0] + 'T00:00:00Z'), reach = Math.ceil((Date.now() - first) / D) + 31;
  if (reach > 90) throw new Error('History is hourly for 90 days only: the oldest day can be at most 59 days back.');

  log('token list');
  const list = [];
  for (let page = 1; page <= 40; page++) {
    const r = await cg.get('/coins/megafilter', { vs_currency: 'usd', asset_platform_id: 'solana', market_cap_usd_min: FLOOR.cap, volume_usd_min: FLOOR.vol, order: 'market_cap_desc', page });
    list.push(...r);
    if (r.length < 20) break;
  }
  log(`${list.length} tokens on Solana above ${FLOOR.cap / 1e6}M cap today, checking which are native`);
  const details = await pool(list, 8, (c) => cg.get('/coins/' + c.id, DETAIL).catch(() => null));
  const natives = list.map((m, i) => ({ m, d: details[i] })).filter(({ d }) => d && d.asset_platform_id === 'solana' && !(d.categories || []).some((x) => SKIP.test(x)));
  log(`${natives.length} native tokens, pulling ${reach} days of hourly history`);
  const [solNow, solChart, charts] = await Promise.all([
    cg.get('/coins/markets', { vs_currency: 'usd', ids: 'solana' }),
    cg.get('/coins/solana/market_chart', { vs_currency: 'usd', days: reach }),
    pool(natives, 8, (x) => cg.get(`/coins/${x.m.id}/market_chart`, { vs_currency: 'usd', days: reach }).catch(() => null)),
  ]);
  const tokens = natives.map((x, i) => ({ ...x, c: charts[i] })).filter((x) => x.c && x.c.prices.length > 48);

  return isos.map((iso) => {
    // the same hour the daily job runs at
    const sp = at(solChart.prices, Date.parse(iso + 'T23:30:00Z'));
    if (!sp) throw new Error('No SOL price for ' + iso);
    const T = sp[0], day = span(solChart.prices, T - 24 * H, T), vals = day.map((p) => p[1]);
    const back = (series, ms) => (at(series, T - ms, 6 * H) || series[0])[1];
    const sol = {
      image: solNow[0].image, current_price: sp[1], price_change_percentage_24h: change(sp[1], back(solChart.prices, 24 * H)),
      price_change_percentage_7d_in_currency: change(sp[1], back(solChart.prices, 7 * D)), price_change_percentage_30d_in_currency: change(sp[1], back(solChart.prices, 30 * D)),
      total_volume: at(solChart.total_volumes, T)[1], market_cap: at(solChart.market_caps, T)[1], high_24h: Math.max(...vals), low_24h: Math.min(...vals),
    };
    // every token as it stood at T, held to the same bar as the live job
    const rows = tokens.map(({ m, d, c }) => {
      const p = at(c.prices, T), p24 = at(c.prices, T - 24 * H), cap = at(c.market_caps, T), vol = at(c.total_volumes, T);
      if (!p || !p24 || !cap || !vol || cap[1] < RULES.moverMinCap || vol[1] < RULES.moverMinVolume) return null;
      const path = span(c.prices, T - 24 * H, T), pv = path.map((x) => x[1]), chg = change(p[1], p24[1]);
      return {
        chg, path, month: span(c.prices, T - 30 * D, T),
        m: { id: m.id, symbol: m.symbol, name: m.name, image: m.image, current_price: p[1], price_change_percentage_24h: chg, total_volume: vol[1], market_cap: cap[1], sparkline_in_7d: { price: pv } },
        d: { asset_platform_id: d.asset_platform_id, platforms: d.platforms, categories: d.categories, description: d.description,
          market_data: { total_volume: { usd: vol[1] }, market_cap: { usd: cap[1] }, price_change_percentage_7d: change(p[1], back(c.prices, 7 * D)), price_change_percentage_30d: change(p[1], back(c.prices, 30 * D)), high_24h: { usd: Math.max(...pv) }, low_24h: { usd: Math.min(...pv) } } },
      };
    }).filter(Boolean);
    const gainers = rows.filter((r) => r.chg > 0).sort((a, b) => b.chg - a.chg).slice(0, 5), losers = rows.filter((r) => r.chg < 0).sort((a, b) => a.chg - b.chg).slice(0, 5);
    const lead = [gainers[0], losers[0]].filter(Boolean).sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg))[0] || null;
    return {
      snapshot: new Date(T).toISOString(), backfill: true, rules: RULES, universe: { tokens: tokens.length, eligible: rows.length },
      sol, sol1: { prices: day }, sol30: { prices: span(solChart.prices, T - 30 * D, T) }, btc: 0,
      gainers: gainers.map(({ m, d }) => ({ m, d })), losers: losers.map(({ m, d }) => ({ m, d })),
      mover: lead && { id: lead.m.id, address: (lead.d.platforms || {}).solana || null, chart1: { prices: lead.path }, chart30: { prices: lead.month }, insights: [], pools: { data: [] } },
      ghostPages: [], newPages: [], venues: [],
    };
  });
}
