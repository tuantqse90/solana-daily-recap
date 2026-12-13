// Pulls everything one recap needs from the CoinGecko API. Returns raw responses; model.mjs turns them into numbers.
export const RULES = {
  moverMinCap: 20e6,        // movers: Solana native tokens above this market cap
  moverMinVolume: 1.5e6,    // and above this 24h volume
  ghostPages: 3,            // busiest pools: 3 pages of 20 = top 60 by 24h volume
  drainedBelow: 1000,       // a pool is drained when less than this many USD is left in it
  newPoolMaxAgeH: 48,       // new pools: created within the last 48 hours
  newPoolMinLiquidity: 10000, // that still hold at least this many USD
};

// Solana DEX venues on CoinGecko, grouped under the name people know them by.
export const VENUES = [
  ['Orca', ['orca']], ['Meteora', ['meteora', 'meteora-damm-v2', 'meteora-dlmm-pro']], ['Raydium', ['raydium2', 'raydium-clmm']],
  ['Manifest', ['manifest']], ['Humidifi', ['humidifi']], ['PumpSwap', ['pumpswap']], ['ZeroFi', ['zerofi']], ['Byreal', ['byreal']],
];

// tokens that track something else are not movers
export const SKIP = /stablecoin|wrapped|bridged|liquid stak|tokenized|rehypothecated|synthetic/i;
export const DETAIL = { localization: false, tickers: false, community_data: false, developer_data: false, sparkline: false };

export async function collect(cg, log = () => {}) {
  const snapshot = new Date().toISOString();
  const market = (order) => cg.get('/coins/megafilter', { vs_currency: 'usd', asset_platform_id: 'solana', market_cap_usd_min: RULES.moverMinCap, volume_usd_min: RULES.moverMinVolume, order, sparkline: true, price_change_percentage: '24h,7d,30d', page: 1 });

  log('SOL, movers, pools, venues');
  const [sol, sol1, sol30, up, down, btc, ghostPages, newPages, venues] = await Promise.all([
    cg.get('/coins/markets', { vs_currency: 'usd', ids: 'solana', price_change_percentage: '24h,7d,30d' }),
    cg.get('/coins/solana/market_chart', { vs_currency: 'usd', days: 1 }),
    cg.get('/coins/solana/market_chart', { vs_currency: 'usd', days: 30 }),
    market('price_change_percentage_24h_desc'),
    market('price_change_percentage_24h_asc'),
    cg.get('/simple/price', { ids: 'bitcoin', vs_currencies: 'usd' }),
    Promise.all(Array.from({ length: RULES.ghostPages }, (_, i) => cg.get('/onchain/networks/solana/pools', { sort: 'h24_volume_usd_desc', include: 'base_token,dex', page: i + 1 }))),
    // known honeypots are filtered out by the API; tokens it has not classified yet stay in (every pool this young is unclassified)
    Promise.all([1, 2, 3].map((page) => cg.get('/onchain/pools/megafilter', { networks: 'solana', pool_created_hour_max: RULES.newPoolMaxAgeH, reserve_in_usd_min: RULES.newPoolMinLiquidity, sort: 'h24_tx_count_desc', checks: 'no_honeypot', include_unknown_honeypot_tokens: true, include: 'base_token,dex', page }))),
    Promise.all(VENUES.flatMap(([, ids]) => ids).map((id) => cg.get('/exchanges/' + id).then((e) => ({ id, name: e.name, image: e.image, btc: e.trade_volume_24h_btc })).catch(() => null))),
  ]);

  // keep only tokens whose home chain is Solana: the megafilter platform filter also returns multichain tokens
  log('checking which movers are native to Solana');
  const native = async (list, positive) => {
    const pick = list.filter((c) => c.price_change_percentage_24h != null && (positive ? c.price_change_percentage_24h > 0 : c.price_change_percentage_24h < 0)).slice(0, 14);
    const details = await Promise.all(pick.map((c) => cg.get('/coins/' + c.id, DETAIL).catch(() => null)));
    return pick.map((m, i) => ({ m, d: details[i] })).filter(({ d }) => d && d.asset_platform_id === 'solana' && !(d.categories || []).some((x) => SKIP.test(x))).slice(0, 5);
  };
  const [gainers, losers] = await Promise.all([native(up, true), native(down, false)]);

  // the mover of the day: the biggest move in either direction, so a crash day leads with its biggest loser
  const lead = [gainers[0], losers[0]].filter(Boolean).sort((a, b) => Math.abs(b.m.price_change_percentage_24h) - Math.abs(a.m.price_change_percentage_24h))[0] || null;
  let mover = null;
  if (lead) {
    log('mover of the day: ' + lead.m.symbol.toUpperCase());
    const address = (lead.d.platforms || {}).solana || null;
    const [chart1, chart30, insights, pools] = await Promise.all([
      cg.get(`/coins/${lead.m.id}/market_chart`, { vs_currency: 'usd', days: 1 }),
      cg.get(`/coins/${lead.m.id}/market_chart`, { vs_currency: 'usd', days: 30 }),
      cg.get('/insights', { coin_id: lead.m.id, per_page: 3 }).catch(() => []),
      address ? cg.get(`/onchain/networks/solana/tokens/${address}/pools`, { include: 'dex', page: 1 }).catch(() => ({ data: [] })) : { data: [] },
    ]);
    mover = { id: lead.m.id, address, chart1, chart30, insights, pools };
  }

  // every mover's true last 24 hours: the megafilter sparkline lags by a few hours, too loose for a chart with a percent scale
  log('24 hour charts of the movers');
  const all = [...gainers, ...losers];
  const charts = await Promise.all(all.map((x) => (mover && x.m.id === mover.id ? mover.chart1 : cg.get(`/coins/${x.m.id}/market_chart`, { vs_currency: 'usd', days: 1 }).catch(() => null))));
  all.forEach((x, i) => { const p = charts[i] && charts[i].prices; if (p && p.length > 12) x.chart1 = p.map((q) => +q[1]); });

  return { snapshot, rules: RULES, sol: sol[0], sol1, sol30, btc: btc.bitcoin.usd, gainers, losers, mover, ghostPages, newPages, venues: venues.filter(Boolean) };
}
