# Solana Daily Recap

Solana in 60 seconds. One command pulls the day from the CoinGecko API and ships the same numbers four ways:

- a **web page** with the day's lead, SOL, movers, ghost volume, new pools and venues
- **eleven vertical clips** (1080 x 1920 MP4 with sound), rendered frame by frame from the same HTML
- a **thread** of six posts with two share cards, ready to paste
- **embeds** and open JSON for anyone who wants the numbers on their own page

Nothing is typed by hand and no sentence is written by a language model. Every number on screen comes from a CoinGecko endpoint, every line of script is assembled from those numbers by plain code, and the full recap of each day is published as JSON next to its page.

**Live: https://recap.nerfdev.com** (a new recap every day at 23:30 UTC, made by a timer, with nobody at the keyboard)

<!-- DEMO -->

[![Today on Solana Daily Recap](docs/today.jpg)](https://recap.nerfdev.com)

| Open | Link |
| --- | --- |
| Today | https://recap.nerfdev.com |
| The 60 second recap | https://recap.nerfdev.com/d/2026-12-13/watch.html |
| Every clip of every day | https://recap.nerfdev.com/history/ |
| The mover's page | https://recap.nerfdev.com/d/2026-12-13/story.html |
| The thread, ready to paste | https://recap.nerfdev.com/d/2026-12-13/thread.html |
| Embeds | https://recap.nerfdev.com/embed/ |
| The day as JSON | https://recap.nerfdev.com/latest.json |

## How it meets the brief

- **CoinGecko API is the only source.** Ten endpoints, market and onchain, about 65 calls a day. Each day's JSON lists the endpoints it was built from, and every page, widget, video frame and post carries the attribution.
- **Solana is the subject.** Native Solana tokens only, Solana DEX pools, Solana venues, SOL itself.
- **It is media, built as data.** The output is something people watch and share: clips for a phone, a thread, cards, embeds. All of it is a pure function of the API responses, so nothing can be made up and any number can be traced back.
- **It runs by itself.** The live site has been publishing from a server timer; the last run took 64 API calls and 12 and a half minutes to collect, render eleven clips and publish.

## The clips

Each clip is a template: a list of scenes, a cue sheet for the soundtrack and a poster frame. A day gets every template its data can fill. The names below open the clips of December 13.

![Six of the eleven clips: Swarm, Paper, Ride, Race, Board, Chat](docs/clips.jpg)

| Clip | Length | What it shows |
| --- | --- | --- |
| [Daily](https://recap.nerfdev.com/d/2026-12-13/watch.html) | 1:00 | Title, SOL, gainers, the mover, losers, ghost volume, new pools |
| [Spotlight](https://recap.nerfdev.com/d/2026-12-13/watch-spotlight.html) | 0:20 | The mover of the day: the move, its 24 hours, its 30 days, how much traded |
| [Top 5](https://recap.nerfdev.com/d/2026-12-13/watch-top5.html) | 0:30 | A countdown of the five biggest gainers (the losers, on a day with fewer than three gainers) |
| [Race](https://recap.nerfdev.com/d/2026-12-13/watch-race.html) | 0:20 | Every mover's last 24 hours as lines racing on one percent scale, logos on the heads, then the podium |
| [Versus](https://recap.nerfdev.com/d/2026-12-13/watch-versus.html) | 0:15 | The biggest gainer against the biggest loser: face to face, their two lines and the gap, then volume, cap and turnover |
| [Flash](https://recap.nerfdev.com/d/2026-12-13/watch-flash.html) | 0:10 | The day in four hard cuts of big type: the date, SOL, the mover, the week |
| [Board](https://recap.nerfdev.com/d/2026-12-13/watch-board.html) | 0:15 | A heat map: one tile per mover, sized and coloured by its move, then the hottest and the coldest full frame |
| [Ride](https://recap.nerfdev.com/d/2026-12-13/watch-ride.html) | 0:15 | Thirty days of SOL as a road in 3D: the camera flies along the price, a gate marks each day, then the month laid flat |
| [Swarm](https://recap.nerfdev.com/d/2026-12-13/watch-swarm.html) | 0:15 | SOL, the movers, the new pools and the venues as 108 cards adrift in depth; they fly together into the Solana mark and turn solid |
| [Chat](https://recap.nerfdev.com/d/2026-12-13/watch-chat.html) | 0:16 | A dark title card for the mover, then the day's thread arriving post by post in a chat window on a light page |
| [Paper](https://recap.nerfdev.com/d/2026-12-13/watch-paper.html) | 0:20 | The day explained on a light page: one sentence per scene with its key number boxed, over a diagram of cards, a split bar, dots and a list |

One clock drives everything in a scene: CSS keyframes, numbers that count up, and charts that draw behind a moving head while the price above follows it. The web player and the renderer use the same clock, so the MP4 is the page, frame for frame. The soundtrack is synthesised per clip from its cue sheet, with no samples.

Three effects draw themselves from that same clock (`public/fx.js` holds the math both the page and the build use). The race chart grows each line behind its head while the scale opens as the field spreads. The swarm moves every card from a seeded place in the field to its cell of the mark, so the same day always scatters the same way and a still shows the field without any script. The ride is a plain 2D canvas with its own perspective projection, no WebGL, so it renders the same on a laptop and on the server; a still of it on the site falls back to the flat chart.

Adding a template is one file in `src/ui/` that exports `rundown`, `scene`, `poster` and `sound`, plus one line in `src/ui/clips.mjs`.

## The idea

A daily market recap is a format people already watch, but making one takes an hour of screenshots and editing, so most of them are late, sloppy or sponsored. This project turns the recap into a build step. A scheduled job runs once a day, reads the market, decides what the story is, and publishes the page, the video and the thread. A person can open the Studio, fix a line, and render again in about a minute.

The lead is picked by rule each day. The finding that started the project is **ghost volume**: on most days, most of the volume in Solana's busiest DEX pools runs through pools that have already been drained. On December 13, 49 of the 60 busiest pools held under $1,000, and 78% of the volume of those 60 pools ($448M of $577M) went through them.

## How the CoinGecko API is used

All data comes from the CoinGecko API (pro base URL, one key in `.env`). A daily run makes about 65 calls; rebuilding ten past days makes about 330, once.

| Section | Endpoint | What it gives |
| --- | --- | --- |
| Pulse | `/coins/markets`, `/coins/solana/market_chart` | SOL price, 24h, 7d and 30d change, volume, market cap, the 24h line, 30 days of history |
| Movers | `/coins/megafilter` | Tokens on the Solana platform above $20M market cap and $1.5M daily volume, sorted by 24h change, both directions, with sparklines |
| Movers | `/coins/{id}` | Keeps only tokens whose home chain is Solana and drops stablecoins, wrapped and staked assets |
| Mover of the day | `/coins/{id}/market_chart` | 24h and 30 day price lines |
| Race, Versus | `/coins/{id}/market_chart` | The true last 24 hours of each of the ten movers |
| Mover of the day | `/onchain/networks/solana/tokens/{address}/pools` | How much of the token's volume traded on Solana DEXes, pool liquidity, buys against sells |
| Mover of the day | `/insights` | Recent CoinGecko Coin Insights for context |
| Ghost volume | `/onchain/networks/solana/pools` | The 60 busiest Solana pools by 24h volume, with their reserves and age |
| New pools | `/onchain/pools/megafilter` | Solana pools under 48 hours old that still hold at least $10K, known honeypots removed |
| Venues | `/exchanges/{id}`, `/simple/price` | 24h volume of the Solana DEXes listed on CoinGecko |
| History | `/coins/megafilter`, `/coins/{id}`, `/coins/{id}/market_chart` | Hourly price, market cap and volume for every native Solana token, to rebuild past days |

Attribution is on every surface: "Powered by CoinGecko API" in the footer of every page and widget, "Source: CoinGecko" on every video frame and in the thread.

## The rules

The rules live in one place, `RULES` in `src/collect.mjs`, and the recap is a pure function of the API responses (`src/model.mjs`). The same input always gives the same recap.

- **Movers**: Solana native tokens with market cap above $20M and 24h volume above $1.5M. Top five up and top five down by 24h change. The mover of the day is the biggest move in either direction, so a crash day leads with its biggest loser.
- **Ghost volume**: take the 60 busiest Solana pools by 24h volume. A pool is drained when its reserve is under $1,000. The headline is the share of those 60 pools' volume that went through drained pools.
- **New pools**: under 48 hours old, at least $10K in the pool, two sided trading (sells are at least a tenth of buys), one pool per token, ranked by unique buyers in 24 hours. The list is drawn from the 60 most traded new pools.
- **Lead**: each finding gets a score and the highest one leads. Ghost volume qualifies at a share of 50% or more and scores 60 plus 0.4 per point of share. The mover scores 2.5 per percent moved, capped at 100. SOL scores 10 per percent moved. So a token needs to move about 37% to outrank a typical ghost volume day, and SOL about 9%.
- **Rundown**: Daily is always 60 seconds. A scene with no data is dropped and its seconds go to the SOL scene. Spotlight is always 20 seconds and Top 5 always 30; Race and Paper are 20, Chat 16, Versus, Board, Ride and Swarm 15, Flash 10. A day rebuilt from price history has no pools, so Swarm shows only SOL and the movers there and Paper splits the month into up and down days instead of the pool volume.
- **Percent charts**: Race and Versus plot change in percent, so they only take a token's own 24 hour chart. The megafilter sparkline lags by a few hours (on one day it implied 33.8% for a token the API reported at 21.3%), so it is used for shapes only. Each line is the token's real path, pinned at its end to the 24 hour change the API reports, so a clip never shows two numbers for one move. A day whose movers lack that chart gets no Race and no Versus.

## History

`/history/` lists every clip of every day, with a filter per template, above 30 days of SOL.

The daily job only knows the day it runs on, so `npm run backfill` rebuilds the days before the first recap from CoinGecko's hourly history. For each past day it takes every native Solana token as it stood at 23:00 UTC, applies the same bar as the live job, and ranks the same way. Those days get every clip except Daily.

What history cannot give is left out, not estimated: pool reserves (ghost volume), new pools and venue volumes only exist as a live snapshot, so a rebuilt day has no Daily clip and no pool sections. Every rebuilt day is marked "Rebuilt from price history" on its page and carries `"backfill": true` in its JSON.

One caveat: the token list comes from today's market (tokens above $5M market cap and $150K volume now). A token that has fallen below that since then is missing from its old days.

## Run it

Needs Node 20.12 or newer, ffmpeg, and Google Chrome (used headless for rendering).

```bash
npm install
cp .env.example .env        # add your CoinGecko API key
npm run daily               # collect, build the site, render the clips (about 5 minutes on a laptop)
npm run serve               # preview at http://127.0.0.1:4173
```

Other commands:

```bash
npm run collect             # only pull today's numbers into data/days/
npm run site                # only build the static site into dist/
npm run video               # only render clips, cards and posters (-- --date 2026-12-13, --clip race,ride, --all)
npm run backfill            # rebuild earlier days from price history and render them (-- --days 10)
npm run studio              # open the Studio at http://127.0.0.1:4174/studio/
npm test                    # 19 tests on a synthetic snapshot, no key and no network needed
```

The megafilter and Coin Insights endpoints need a paid CoinGecko plan (Analyst or above). The key is read from `.env` or the environment only; `.env` is ignored by git and the key never reaches the site, the JSON or the logs.

The walkthrough video is made the same way as everything else, by a script: `node scripts/demo.mjs` drives the real pages, records them frame by frame and narrates them. The voice is Kokoro, a small neural voice that runs locally (`scripts/tts.py`, through `uv`; the model is downloaded once into `.cache/tts/`). The script renders the latest day again from the Studio, so run `npm run video` after it.

## Studio

`npm run studio` opens a local page for the person running the recap. Pick a clip and a scene, see it play, rewrite a line of the Daily script, and press Render. Publish builds `dist/`, and runs `PUBLISH_CMD` from `.env` if you set one. The Studio listens on 127.0.0.1 only.

## Deploy

The site is static files; only the nightly job needs a machine.

**A server with Docker and Caddy** (how the live site runs). `deploy/deploy.sh` copies the code, the days and their media to the server, builds one image (Node, the Chromium that matches playwright-core, ffmpeg), rebuilds the site inside it, adds the site to Caddy, and installs a systemd timer. Every day at 23:30 UTC the timer runs the job in a container: snapshot, render, publish. On a small shared server, held to one and a half cores, the whole run takes about 13 minutes. The API key lives in the server's own `.env`, mode 600.

```bash
RECAP_HOST=my-server RECAP_DOMAIN=recap.example.com deploy/deploy.sh
RECAP_HOST=my-server deploy/pull.sh     # bring the server's days and media back before working on them locally
```

**GitHub Pages**. `.github/workflows/daily.yml` does the same on a schedule: it collects, renders, commits the day's JSON and logos to `data/days/`, and publishes `dist/` to the `gh-pages` branch. Add the repository secret `COINGECKO_API_KEY`, serve Pages from `gh-pages`, and run the workflow once.

## Embeds

`/embed/` hands out an iframe snippet for three widgets (Today, Movers, Ghost volume) in a dark or a light theme. They always show the latest recap.

## Open data

Each day's full recap is public JSON at `/d/<date>/recap.json`, and the latest one at `/latest.json`.

## Layout

```
bin/recap.mjs         command line
src/cg.mjs            CoinGecko client (key from the environment, retries, call log)
src/collect.mjs       which endpoints are called, and the rules
src/backfill.mjs      past days rebuilt from hourly history
src/model.mjs         responses to recap: numbers, lead, script, thread
src/images.mjs        copies token logos next to the recap
src/ui/kit.mjs        the motion kit the clips share
src/ui/clip-*.mjs     one file per clip template
src/ui/clips.mjs      the template registry
src/ui/pages.mjs      every page of the site
src/site.mjs          static site builder
src/render.mjs        headless Chrome to MP4, posters and cards
src/audio.mjs         the soundtrack, synthesised from a cue sheet
src/studio.mjs        the Studio server
public/               fonts, CSS, the player (app.js) and the effect math (fx.js)
scripts/              the walkthrough video: recorder and voice
deploy/               server image, nightly timer, Caddy block
data/days/            one folder per day: recap.json and its logos
test/                 unit tests on a synthetic snapshot
docs/                 the two pictures in this file
```

## Limits

- Token logos come from CoinGecko and GeckoTerminal as listed there. New pool tokens are unvetted; the recap reports them, it does not endorse them.
- Ghost volume is measured on the 60 busiest pools, not on all of Solana.
- Rebuilt days use hourly prices, so their 24 hour lines have 25 points where a live day has 288, and their token list is today's (see History).
- Venue volume covers the Solana DEXes that CoinGecko lists as exchanges.
- This is market data, not advice.

## License

MIT for the code. Geist typeface under the SIL Open Font License. Market data by the CoinGecko API.
