# Solana Daily Recap

Solana in 60 seconds. One command pulls the day from the CoinGecko API and ships three things from the same numbers:

- a **web page** with the day's lead, SOL, movers, ghost volume, new pools and venues
- a **60 second vertical video** (1080 x 1920 MP4 with sound), rendered frame by frame from the same HTML
- a **thread** of six posts with two share cards, ready to paste

Nothing is typed by hand and no sentence is written by a language model. Every number on screen comes from a CoinGecko endpoint, every line of script is assembled from those numbers by plain code, and the full recap of each day is published as JSON next to its page.

<!-- LINKS -->

## The idea

A daily market recap is a format people already watch, but making one takes an hour of screenshots and editing, so most of them are late, sloppy or sponsored. This project turns the recap into a build step. A scheduled job runs once a day, reads the market, decides what the story is, and publishes the page, the video and the thread. A person can open the Studio, fix a line, and render again in about a minute.

The lead is picked by rule each day. The finding that started the project is **ghost volume**: on most days, most of the volume in Solana's busiest DEX pools runs through pools that have already been drained. On the first recorded day, 50 of the 60 busiest pools held under $1,000, and 81% of the volume of those 60 pools went through them.

## How the CoinGecko API is used

All data comes from the CoinGecko API (pro base URL, one key in `.env`). A daily run makes about 55 calls.

| Section | Endpoint | What it gives |
| --- | --- | --- |
| Pulse | `/coins/markets`, `/coins/solana/market_chart` | SOL price, 24h, 7d and 30d change, volume, market cap, the 24h line, 30 days of history for the archive |
| Movers | `/coins/megafilter` | Tokens on the Solana platform above $20M market cap and $1.5M daily volume, sorted by 24h change, both directions, with sparklines |
| Movers | `/coins/{id}` | Keeps only tokens whose home chain is Solana and drops stablecoins, wrapped and staked assets |
| Mover of the day | `/coins/{id}/market_chart` | 24h and 30 day price lines |
| Mover of the day | `/onchain/networks/solana/tokens/{address}/pools` | How much of the token's volume traded on Solana DEXes, pool liquidity, buys against sells |
| Mover of the day | `/insights` | Recent CoinGecko Coin Insights for context |
| Ghost volume | `/onchain/networks/solana/pools` | The 60 busiest Solana pools by 24h volume, with their reserves and age |
| New pools | `/onchain/pools/megafilter` | Solana pools under 48 hours old that still hold at least $10K, known honeypots removed |
| Venues | `/exchanges/{id}`, `/simple/price` | 24h volume of the Solana DEXes listed on CoinGecko |

Attribution is on every surface: "Powered by CoinGecko API" in the footer of every page and widget, "Source: CoinGecko" on every video frame and in the thread.

## The rules

The rules live in one place, `RULES` in `src/collect.mjs`, and the recap is a pure function of the API responses (`src/model.mjs`). The same input always gives the same recap.

- **Movers**: Solana native tokens with market cap above $20M and 24h volume above $1.5M. Top five up and top five down by 24h change. The mover of the day is the biggest gainer.
- **Ghost volume**: take the 60 busiest Solana pools by 24h volume. A pool is drained when its reserve is under $1,000. The headline is the share of those 60 pools' volume that went through drained pools.
- **New pools**: under 48 hours old, at least $10K in the pool, two sided trading (sells are at least a tenth of buys), one pool per token, ranked by unique buyers in 24 hours. The list is drawn from the 60 most traded new pools.
- **Lead**: each finding gets a score and the highest one leads. Ghost volume qualifies at a share of 50% or more and scores 60 plus 0.4 per point of share. The mover scores 2.5 per percent moved, capped at 100. SOL scores 10 per percent moved. So a token needs to move about 37% to outrank a typical ghost volume day, and SOL about 9%.
- **Rundown**: the video is always 60 seconds. A scene with no data is dropped and its seconds go to the SOL scene.

## Run it

Needs Node 20.12 or newer, ffmpeg, and Google Chrome (used headless for rendering).

```bash
npm install
cp .env.example .env        # add your CoinGecko API key
npm run daily               # collect, build the site, render the video (about 90 seconds)
npm run serve               # preview at http://127.0.0.1:4173
```

Other commands:

```bash
npm run collect             # only pull today's numbers into data/days/
npm run site                # only build the static site into dist/
npm run video               # only render the MP4, cards and poster
npm run studio              # open the Studio at http://127.0.0.1:4174/studio/
npm test
```

The megafilter and Coin Insights endpoints need a paid CoinGecko plan (Analyst or above).

## Studio

`npm run studio` opens a local page for the person running the recap. Pick a scene in the rundown, see it play, rewrite its line, and press Render. Publish builds `dist/`, and runs `PUBLISH_CMD` from `.env` if you set one. The Studio listens on 127.0.0.1 only.

## Deploy

The site is static. `.github/workflows/daily.yml` runs every day at 23:30 UTC: it collects, renders, commits the day's JSON and logos to `data/days/`, and publishes `dist/` to the `gh-pages` branch. Videos of earlier days stay on the branch, so only the new day is rendered.

1. Add the repository secret `COINGECKO_API_KEY`.
2. In Settings, Pages, serve from the `gh-pages` branch.
3. Run the workflow once from the Actions tab.

## Embeds

`/embed/` hands out an iframe snippet for three widgets (Today, Movers, Ghost volume) in a dark or a light theme. They always show the latest recap.

## Open data

Each day's full recap is public JSON at `/d/<date>/recap.json`, and the latest one at `/latest.json`.

## Layout

```
bin/recap.mjs       command line
src/cg.mjs          CoinGecko client (key from the environment, retries, call log)
src/collect.mjs     which endpoints are called, and the rules
src/model.mjs       responses to recap: numbers, lead, script, thread
src/images.mjs      copies token logos next to the recap
src/ui/             pages and video scenes as HTML
src/site.mjs        static site builder
src/render.mjs      headless Chrome to MP4, cards and poster
src/audio.mjs       the soundtrack, synthesised from the rundown
src/studio.mjs      the Studio server
public/             fonts, CSS, the player
data/days/          one folder per day: recap.json and its logos
test/               unit tests on a synthetic snapshot
```

## Limits

- Token logos come from CoinGecko and GeckoTerminal as listed there. New pool tokens are unvetted; the recap reports them, it does not endorse them.
- Ghost volume is measured on the 60 busiest pools, not on all of Solana.
- Venue volume covers the Solana DEXes that CoinGecko lists as exchanges.
- This is market data, not advice.

## License

MIT for the code. Geist typeface under the SIL Open Font License. Market data by the CoinGecko API.
