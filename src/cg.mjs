// Minimal CoinGecko API client: pro base URL, key from the environment, retries, and a log of what was called.
const BASE = process.env.COINGECKO_API_BASE || 'https://pro-api.coingecko.com/api/v3';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function client({ key = process.env.COINGECKO_API_KEY, quiet = false } = {}) {
  if (!key) throw new Error('COINGECKO_API_KEY is not set. Copy .env.example to .env and add your key.');
  const calls = [];
  // endpoint shape for reporting: ids and addresses become placeholders
  const shape = (path) => path.replace(/\/coins\/(?!markets|megafilter|top_gainers_losers|list|categories)[^/]+/, '/coins/{id}').replace(/\/exchanges\/[^/]+$/, '/exchanges/{id}').replace(/\/tokens\/[^/]+/, '/tokens/{address}');
  async function get(path, params = {}) {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    for (let attempt = 0; ; attempt++) {
      let res;
      try { res = await fetch(url, { headers: { accept: 'application/json', 'x-cg-pro-api-key': key }, signal: AbortSignal.timeout(30000) }); }
      catch (e) { if (attempt >= 3) throw new Error(`CoinGecko ${path}: ${e.message}`); await wait(1500 * (attempt + 1)); continue; }
      if (res.ok) { calls.push(shape(path)); return res.json(); }
      if ((res.status === 429 || res.status >= 500) && attempt < 4) { if (!quiet) console.error(`  retry ${res.status} ${path}`); await wait(2000 * (attempt + 1)); continue; }
      throw new Error(`CoinGecko ${path}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    }
  }
  return { get, calls, endpoints: () => [...new Set(calls)].sort() };
}
