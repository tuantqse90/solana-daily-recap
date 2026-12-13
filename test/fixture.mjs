// A small synthetic CoinGecko snapshot with round numbers, so the expected results can be checked by hand.
const T = Date.parse('2026-12-13T16:00:00Z');
const coin = (id, sym, chg, cap = 50e6, vol = 5e6) => ({
  m: { id, symbol: sym.toLowerCase(), name: sym[0] + sym.slice(1).toLowerCase(), image: null, current_price: 2, price_change_percentage_24h: chg, total_volume: vol, market_cap: cap, sparkline_in_7d: { price: Array.from({ length: 168 }, (_, i) => 1 + i / 168) } },
  d: { asset_platform_id: 'solana', platforms: { solana: 'Addr' + sym }, categories: ['Solana Ecosystem'], description: { en: 'A token used in the tests of this project, with a long enough line.' }, market_data: { total_volume: { usd: vol }, market_cap: { usd: cap }, price_change_percentage_7d: 40, price_change_percentage_30d: 120, ath: { usd: 2.5 }, ath_date: { usd: '2026-12-10T00:00:00Z' }, ath_change_percentage: { usd: -20 }, high_24h: { usd: 2.1 }, low_24h: { usd: 1.5 } } },
  // the token's own last 24 hours, ending at 2: the collector pulls this for every mover
  chart1: Array.from({ length: 288 }, (_, i) => 2 / (1 + chg / 100) * (1 + chg / 100 * i / 287)),
});
const pool = (vol, liq, ageH) => ({ attributes: { volume_usd: { h24: String(vol) }, reserve_in_usd: String(liq), pool_created_at: new Date(T - ageH * 36e5).toISOString() } });
const fresh = (sym, buyers, liq = 20000, ageH = 10, buys = 1000, sells = 800) => ({
  data: { attributes: { address: 'Pool' + sym, pool_created_at: new Date(T - ageH * 36e5).toISOString(), reserve_in_usd: String(liq), volume_usd: { h24: '500000' }, transactions: { h24: { buys, sells, buyers } }, price_change_percentage: { h24: '12.5' } }, relationships: { base_token: { data: { id: 'tok_' + sym } }, dex: { data: { id: 'pumpswap' } } } },
  inc: { type: 'token', id: 'tok_' + sym, attributes: { symbol: sym, name: sym + ' Coin', image_url: null } },
});
const chart = (from, to, n, spanH) => ({ prices: Array.from({ length: n }, (_, i) => [T - spanH * 36e5 * (1 - i / (n - 1)), from + (to - from) * i / (n - 1)]) });

export function makeRaw(over = {}) {
  const gainers = [coin('aaa', 'AAA', 25), coin('bbb', 'BBB', 8)], losers = [coin('zzz', 'ZZZ', -6), coin('yyy', 'YYY', -2)];
  // 20 busiest pools: 15 drained ones carrying 30M each, 5 live ones carrying 10M each -> 450M of 500M = 90%
  const busy = [...Array.from({ length: 15 }, () => pool(30e6, 400, 5)), ...Array.from({ length: 5 }, () => pool(10e6, 2e6, 900))];
  const news = [fresh('ONE', 900), fresh('TWO', 5000), fresh('THREE', 2500), fresh('TWO', 100), fresh('BOT', 9000, 20000, 10, 5000, 3), fresh('THIN', 8000, 9000)];
  return {
    snapshot: new Date(T).toISOString(),
    sol: { image: null, current_price: 100, price_change_percentage_24h: -2, price_change_percentage_7d_in_currency: -5, price_change_percentage_30d_in_currency: -20, total_volume: 2e9, market_cap: 50e9, high_24h: 103, low_24h: 99 },
    sol1: chart(102, 100, 288, 24), sol30: chart(125, 100, 720, 720), btc: 100000,
    gainers, losers,
    mover: { id: 'aaa', address: 'AddrAAA', chart1: chart(1.6, 2, 288, 24), chart30: chart(0.9, 2, 720, 720), insights: [{ title: 'AAA lists on a test venue', description: 'Listing news.', posted_at: '2026-12-10T00:00:00Z' }, { title: 'Old news', description: 'Too old.', posted_at: '2026-01-01T00:00:00Z' }],
      pools: { data: [{ attributes: { volume_usd: { h24: '100000' }, reserve_in_usd: '250000', transactions: { h24: { buys: 300, sells: 100 } } } }] } },
    ghostPages: [{ data: busy }],
    newPages: [{ data: news.map((x) => x.data), included: [...news.map((x) => x.inc), { type: 'dex', id: 'pumpswap', attributes: { name: 'PumpSwap' } }] }],
    venues: [{ id: 'orca', name: 'Orca', image: null, btc: 800 }, { id: 'raydium2', name: 'Raydium', image: null, btc: 300 }, { id: 'raydium-clmm', name: 'Raydium (CLMM)', image: null, btc: 100 }],
    ...over,
  };
}
