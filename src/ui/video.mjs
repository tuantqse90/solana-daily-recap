// The 60 second vertical video: 1080x1920 scenes built from the day's recap. The same markup is the web player,
// the frames the MP4 is rendered from, and the scaled posters on the site.
import { C, F, M, logo, sol, chg, geom, tone, esc } from './base.mjs';

const API = {
  pulse: ['/coins/markets', '/coins/solana/market_chart'],
  gainers: ['/coins/megafilter', '/coins/{id}'],
  mover: ['/coins/{id}', '/coins/{id}/market_chart', '/onchain/networks/solana/tokens/{address}/pools', '/insights'],
  losers: ['/coins/megafilter', '/coins/{id}'],
  ghost: ['/onchain/networks/solana/pools'],
  pools: ['/onchain/pools/megafilter'],
};
export const TOTAL = 60;
const tc = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// which scenes run today, and for how long. A scene with no data is dropped and its seconds go to Pulse.
export function rundown(m) {
  const list = [
    { key: 'title', name: 'Title', dur: 4, slot: 0 },
    { key: 'pulse', name: 'Pulse', dur: 8, slot: 1 },
    m.gainers.length && { key: 'gainers', name: 'Gainers', dur: 10, slot: 2 },
    m.mover && { key: 'mover', name: m.mover.sym, dur: 6, slot: 3 },
    m.losers.length && { key: 'losers', name: 'Losers', dur: 8, slot: 4 },
    m.ghost.total && { key: 'ghost', name: 'Ghost volume', dur: 12, slot: 5 },
    m.pools.length && { key: 'pools', name: 'New pools', dur: 10, slot: 6 },
    { key: 'outro', name: 'Outro', dur: 2, slot: 7 },
  ].filter(Boolean);
  list[1].dur += TOTAL - list.reduce((a, s) => a + s.dur, 0);
  let acc = 0;
  for (const s of list) { s.start = acc; s.tc = tc(acc); s.line = m.lines[s.slot] || ''; s.api = API[s.key] || []; acc += s.dur; }
  return list;
}
export const leadScene = (m) => ({ ghost: 'ghost', mover: 'mover', sol: 'pulse' })[m.lead.kind];

const an = (name, dur, delay = 0, ease = 'cubic-bezier(.2,.8,.2,1)') => `animation: ${name} ${dur}s ${ease} ${delay.toFixed(2)}s both`;
const caption = (text) => `<p style="position: absolute; left: 72px; right: 72px; bottom: 150px; margin: 0; font-size: 46px; line-height: 1.2; font-weight: 600; letter-spacing: -0.01em; text-wrap: balance; ${an('up', 0.6, 0.5)}">${esc(text)}</p>`;
const body = (inner) => `<div style="position: absolute; left: 72px; right: 72px; top: 236px; display: flex; flex-direction: column">${inner}</div>`;
const stat = (label, value, delay) => `<div style="display: flex; flex-direction: column; gap: 6px; ${an('up', 0.6, delay)}"><span style="font-size: 34px; color: ${C.dim}">${label}</span>${value}</div>`;
const big = (text, size = 72) => `<span style="font-size: ${size}px; font-weight: 800; letter-spacing: -0.03em; font-variant-numeric: tabular-nums">${text}</span>`;
// big numbers shrink a step when they run long, so a 4 digit percent still fits the frame
const fit = (text, size, room) => Math.min(size, Math.floor(room / (String(text).length * 0.56)));

function chrome(list, i, m) {
  const segs = list.map((s, j) => `<div style="flex: ${s.dur} 1 0; height: 8px; border-radius: 4px; background: ${j < i ? C.text : 'rgba(244,242,236,.2)'}; overflow: hidden">${j === i ? `<div style="height: 100%; width: 100%; background: ${C.text}; animation: fill ${s.dur}s linear both"></div>` : ''}</div>`).join('');
  return `<div style="position: absolute; left: 56px; right: 56px; top: 64px; display: flex; gap: 10px">${segs}</div>
<div style="position: absolute; left: 56px; right: 56px; top: 104px; display: flex; justify-content: space-between; align-items: center">
<div style="display: flex; align-items: center; gap: 16px">${sol(48, 'Solana')}<span style="font-size: 34px; font-weight: 800; letter-spacing: -0.02em">Daily Recap</span></div>
<span style="font-family: ${M}; font-size: 30px; color: ${C.dim}">${m.date.short}</span>
</div>
<div style="position: absolute; left: 56px; right: 56px; bottom: 64px; display: flex; justify-content: space-between; align-items: center; font-size: 28px; color: ${C.mute}">
<span>Source: CoinGecko</span><span data-tc style="font-family: ${M}">${list[i].tc}</span>
</div>`;
}

function lineChart(pts, h, color, label) {
  const g = geom(pts, 936, h, 18);
  return `<svg role="img" aria-label="${esc(label)}" viewBox="0 0 936 ${h}" style="width: 936px; height: ${h}px; display: block; overflow: visible"><path d="${g.area}" fill="${color}" fill-opacity=".12" style="${an('fade', 0.8, 0.9, 'ease')}"/><path d="${g.d}" pathLength="1" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1" style="${an('draw', 1.3, 0.3, 'ease-in-out')}"/><circle cx="${g.end[0].toFixed(1)}" cy="${g.end[1].toFixed(1)}" r="15" fill="${color}" style="transform-box: fill-box; transform-origin: center; ${an('pop', 0.4, 1.5)}"/></svg>`;
}

function title(m) {
  const cast = [m.gainers[0], m.gainers[1], m.losers[0], m.pools[0], m.pools[1], m.gainers[2], m.losers[1]].filter(Boolean).slice(0, 5)
    .map((t, j) => `<div style="margin-left: ${j ? -30 : 0}px; border-radius: 50%; border: 8px solid ${C.bg}; ${an('pop', 0.5, 0.1 + j * 0.08)}">${logo(t.img, 124, '', t.sym)}</div>`).join('');
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 52px">
<div style="display: flex; margin-left: -8px">${cast}</div>
<h2 style="margin: 0; font-size: 214px; line-height: .86; font-weight: 900; letter-spacing: -0.055em; ${an('up', 0.7, 0.2)}">Solana<br>in <span style="color: ${C.up}">60</span><br>seconds</h2>
<p style="margin: 0; font-size: 52px; font-weight: 500; color: ${C.dim}; ${an('up', 0.6, 0.45)}">${m.date.long}</p>
</div>`;
}

function pulse(m, line) {
  const s = m.sol;
  return body(`<div style="display: flex; align-items: center; gap: 24px; ${an('up', 0.6)}">${sol(96)}<h2 style="margin: 0; font-size: 72px; font-weight: 800; letter-spacing: -0.03em">SOL</h2></div>
<div style="margin-top: 12px; font-size: ${fit(s.price, 262, 936)}px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums; ${an('up', 0.7, 0.1)}">${s.price}</div>
<div style="display: flex; align-items: baseline; gap: 24px; margin-top: 4px; ${an('up', 0.6, 0.2)}">${chg(s.up, s.pct, 96, 800)}<span style="font-size: 48px; color: ${C.dim}">24h</span></div>
<div style="margin-top: 52px">${lineChart(s.pts, 520, tone(s.up), 'SOL price, last 24 hours')}</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; margin-top: 56px">${stat('7 days', chg(s.d7up, s.d7, 64, 800), 1.0)}${stat('30 days', chg(s.d30up, s.d30, 64, 800), 1.1)}${stat('Volume', big(s.vol, 64), 1.2)}</div>`) + caption(line);
}

function movers(list, name, line) {
  const max = Math.max(...list.map((t) => Math.abs(t.chg)));
  const rows = list.map((t, j) => `<div style="display: flex; flex-direction: column; gap: 22px; padding: 34px 0; border-top: 2px solid ${C.line}; ${an('up', 0.6, 0.15 + j * 0.12)}">
<div style="display: flex; align-items: center; gap: 28px">${logo(t.img, 120, '', t.sym)}<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: ${fit(t.sym, 64, 470)}px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em">${esc(t.sym)}</span><span style="font-family: ${M}; font-size: 34px; color: ${C.dim}">${t.price}</span></div>${chg(t.up, t.pct, 92, 800, 'letter-spacing: -0.03em')}</div>
<div style="height: 10px; border-radius: 5px; background: ${C.line}"><div style="height: 100%; width: ${(Math.abs(t.chg) / max * 100).toFixed(1)}%; border-radius: 5px; background: ${tone(t.up)}; transform-origin: left; ${an('grow', 0.8, 0.35 + j * 0.12)}"></div></div>
</div>`).join('\n');
  return body(`<h2 style="margin: 0 0 36px; font-size: 150px; line-height: 1; font-weight: 900; letter-spacing: -0.05em; ${an('up', 0.6)}">${name}</h2>
${rows}`) + caption(line);
}

function mover(m, line) {
  const f = m.mover;
  return body(`<div style="display: flex; align-items: center; gap: 32px; ${an('up', 0.6)}">${logo(f.img, 160, '', f.sym)}<div style="display: flex; flex-direction: column; min-width: 0"><h2 style="margin: 0; font-size: ${fit(f.sym, 96, 640)}px; line-height: 1; font-weight: 800; letter-spacing: -0.03em">${esc(f.sym)}</h2><span style="font-family: ${M}; font-size: 44px; color: ${C.dim}">${f.price}</span></div></div>
<div style="margin-top: 40px; ${an('up', 0.7, 0.1)}">${chg(f.up, f.pct, fit(f.pct, 236, 780), 900, 'letter-spacing: -0.055em; line-height: 1')}</div>
<div style="margin-top: 44px">${lineChart(f.pts, 470, tone(f.up), f.sym + ' price, last 24 hours')}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 56px">${stat('30 days', chg(f.d30up, f.d30, fit(f.d30, 84, 400), 800), 1.0)}${stat('On Solana DEXes', big(f.onShare, 84), 1.1)}</div>`) + caption(line);
}

function ghost(m, line) {
  const g = m.ghost;
  const dots = g.cells.map((live, j) => `<div style="aspect-ratio: 1; border-radius: 50%; ${live ? `background: ${C.up}` : `border: 6px solid ${C.down}`}; ${an('pop', 0.4, 0.2 + j * 0.02)}"></div>`).join('');
  return body(`<h2 style="margin: 0; font-size: 124px; line-height: 1; font-weight: 900; letter-spacing: -0.05em; ${an('up', 0.6)}">Ghost volume</h2>
<div role="img" aria-label="${g.dead} of the ${g.total} busiest pools are drained" style="display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 18px; margin-top: 48px">${dots}</div>
<div style="margin-top: 60px; font-size: 226px; line-height: .9; font-weight: 900; letter-spacing: -0.055em; ${an('up', 0.7, 1.5)}"><span style="color: ${C.down}">${g.dead}</span> of ${g.total}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 52px">${stat('Through drained pools', big(g.deadVol, 84), 1.8)}${stat('Under 24h old', big(g.young + ' pools', 84), 1.9)}</div>`) + caption(line);
}

function pools(m, line) {
  const rows = m.pools.map((p, j) => `<div style="display: flex; align-items: center; gap: 28px; padding: 38px 0; border-top: 2px solid ${C.line}; ${an('up', 0.6, 0.15 + j * 0.12)}">${logo(p.img, 120, '', p.sym)}
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px"><span style="font-size: ${fit(p.sym, 60, 440)}px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em">${esc(p.sym)}</span><span style="display: flex; gap: 24px; font-size: 34px; color: ${C.dim}; white-space: nowrap"><span>${p.age} old</span><span>${p.liq} in pool</span></span></div>
<div style="display: flex; flex-direction: column; align-items: flex-end">${big(p.buyers, 80)}<span style="font-size: 32px; color: ${C.dim}">buyers</span></div>
</div>`).join('\n');
  return body(`<h2 style="margin: 0 0 36px; font-size: 150px; line-height: 1; font-weight: 900; letter-spacing: -0.05em; ${an('up', 0.6)}">New pools</h2>
${rows}`) + caption(line);
}

function outro() {
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 56px">
<div style="${an('pop', 0.5, 0.05)}; align-self: flex-start">${sol(150, 'Solana')}</div>
<h2 style="margin: 0; font-size: 190px; line-height: .88; font-weight: 900; letter-spacing: -0.055em; ${an('up', 0.6, 0.1)}">Back<br><span style="color: ${C.up}">tomorrow</span></h2>
</div>`;
}

// one full frame. cls: "still" shows the final state with no motion
export function scene(m, list, i, cls = '') {
  const s = list[i];
  const inner = { title: () => title(m), pulse: () => pulse(m, s.line), gainers: () => movers(m.gainers, 'Gainers', s.line), mover: () => mover(m, s.line), losers: () => movers(m.losers, 'Losers', s.line), ghost: () => ghost(m, s.line), pools: () => pools(m, s.line), outro }[s.key]();
  return `<div class="scene${cls ? ' ' + cls : ''}" data-scene="${s.key}" style="width: 1080px; height: 1920px; position: relative; overflow: hidden; background: ${C.bg}; color: ${C.text}; font-family: ${F}">
${chrome(list, i, m)}
${inner}
</div>`;
}
// every scene stacked in one stage; player.js shows one at a time and drives the clock
export function stage(m) {
  const list = rundown(m);
  return `<div class="stage" data-scenes='${JSON.stringify(list.map((s) => ({ key: s.key, name: s.name, start: s.start, dur: s.dur })))}'>
${list.map((_, i) => scene(m, list, i)).join('\n')}
</div>`;
}
// a scaled still of one scene, w px wide
export function mini(m, key, w) {
  const list = rundown(m), i = Math.max(0, list.findIndex((s) => s.key === key)), k = w / 1080;
  return `<div aria-hidden="true" style="width: ${w}px; height: ${Math.round(1920 * k)}px; overflow: hidden; position: relative; flex: none"><div style="width: 1080px; height: 1920px; transform: scale(${k.toFixed(5)}); transform-origin: 0 0">${scene(m, list, i, 'still')}</div></div>`;
}
