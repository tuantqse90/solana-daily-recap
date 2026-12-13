// Daily: the 60 second overview. Title, SOL, gainers, the mover, losers, ghost volume, new pools, outro.
import { C, M, logo, sol, chg, tone, esc } from './base.mjs';
import { an, rv, num, fit, stat, big, caption, body, lineChart, range, frame, timeline, endCard } from './kit.mjs';

const API = {
  pulse: ['/coins/markets', '/coins/solana/market_chart'],
  gainers: ['/coins/megafilter', '/coins/{id}'],
  mover: ['/coins/{id}', '/coins/{id}/market_chart', '/onchain/networks/solana/tokens/{address}/pools', '/insights'],
  losers: ['/coins/megafilter', '/coins/{id}'],
  ghost: ['/onchain/networks/solana/pools'],
  pools: ['/onchain/pools/megafilter'],
};
export const TOTAL = 60;

function title(m) {
  const cast = [m.gainers[0], m.gainers[1], m.losers[0], m.pools[0], m.pools[1], m.gainers[2], m.losers[1]].filter(Boolean).slice(0, 5)
    .map((t, j) => `<div style="margin-left: ${j ? -30 : 0}px; border-radius: 50%; border: 8px solid ${C.bg}; ${an('pop', 0.5, 0.1 + j * 0.08)}">${logo(t.img, 124, '', t.sym)}</div>`).join('');
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 52px">
<div style="display: flex; margin-left: -8px">${cast}</div>
<h2 style="margin: 0; font-size: 214px; line-height: .86; font-weight: 900; letter-spacing: -0.055em">${rv('Solana', 0.15)}${rv(`in <span style="color: ${C.up}">60</span>`, 0.27)}${rv('seconds', 0.39)}</h2>
<p style="margin: 0; font-size: 52px; font-weight: 500; color: ${C.dim}; ${an('up', 0.6, 0.6)}">${m.date.long}</p>
</div>`;
}

function pulse(m, line) {
  const s = m.sol;
  return body(`<div style="display: flex; align-items: center; gap: 24px; ${an('up', 0.6)}">${sol(96)}<h2 style="margin: 0; font-size: 72px; font-weight: 800; letter-spacing: -0.03em">SOL</h2></div>
<div data-tip="sol" style="margin-top: 12px; font-size: ${fit(s.price, 262, 936)}px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums; ${an('up', 0.7, 0.1)}">${s.price}</div>
<div style="display: flex; align-items: baseline; gap: 24px; margin-top: 4px; ${an('up', 0.6, 0.2)}">${chg(s.up, num(s.pct, 0.4, 1.4), 96, 800)}<span style="font-size: 48px; color: ${C.dim}">24h</span></div>
<div style="margin-top: 52px">${lineChart(s.pts, 936, 500, tone(s.up), 'SOL price, last 24 hours', { at: 0.4, dur: 1.8, tip: 'sol', end: s.price })}${range(s.lo, s.hi, 2.0)}</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; margin-top: 48px">${stat('7 days', chg(s.d7up, num(s.d7, 2.2, 0.9), 64, 800), 2.1)}${stat('30 days', chg(s.d30up, num(s.d30, 2.3, 0.9), 64, 800), 2.2)}${stat('Volume', big(num(s.vol, 2.4, 0.9), 64), 2.3)}</div>`) + caption(line);
}

function movers(list, name, line) {
  const max = Math.max(...list.map((t) => Math.abs(t.chg)));
  const rows = list.map((t, j) => `<div style="display: flex; flex-direction: column; gap: 22px; padding: 34px 0; border-top: 2px solid ${C.line}; ${an('up', 0.6, 0.2 + j * 0.12)}">
<div style="display: flex; align-items: center; gap: 28px">${logo(t.img, 120, '', t.sym)}<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: ${fit(t.sym, 64, 470)}px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em">${esc(t.sym)}</span><span style="font-family: ${M}; font-size: 34px; color: ${C.dim}">${t.price}</span></div>${chg(t.up, num(t.pct, 0.35 + j * 0.12, 0.9), 92, 800, 'letter-spacing: -0.03em')}</div>
<div style="height: 10px; border-radius: 5px; background: ${C.line}"><div style="height: 100%; width: ${(Math.abs(t.chg) / max * 100).toFixed(1)}%; border-radius: 5px; background: ${tone(t.up)}; transform-origin: left; ${an('grow', 0.9, 0.35 + j * 0.12)}"></div></div>
</div>`).join('\n');
  return body(`<h2 style="margin: 0 0 36px; font-size: 150px; line-height: 1; font-weight: 900; letter-spacing: -0.05em">${rv(name, 0)}</h2>
${rows}`) + caption(line);
}

function mover(m, line) {
  const f = m.mover;
  return body(`<div style="display: flex; align-items: center; gap: 32px; ${an('up', 0.6)}">${logo(f.img, 160, '', f.sym)}<div style="display: flex; flex-direction: column; min-width: 0"><h2 style="margin: 0; font-size: ${fit(f.sym, 96, 640)}px; line-height: 1; font-weight: 800; letter-spacing: -0.03em">${esc(f.sym)}</h2><span data-tip="mv" style="font-family: ${M}; font-size: 44px; color: ${C.dim}">${f.price}</span></div></div>
<div style="margin-top: 40px; ${an('up', 0.7, 0.1)}">${chg(f.up, num(f.pct, 0.3, 1.3), fit(f.pct, 236, 780), 900, 'letter-spacing: -0.055em; line-height: 1')}</div>
<div style="margin-top: 44px">${lineChart(f.pts, 936, 470, tone(f.up), f.sym + ' price, last 24 hours', { at: 0.3, dur: 1.6, tip: 'mv', end: f.price })}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 56px">${stat('30 days', chg(f.d30up, num(f.d30, 1.9, 0.9), fit(f.d30, 84, 400), 800), 1.8)}${f.onShare ? stat('On Solana DEXes', big(num(f.onShare, 2.0, 0.9), 84), 1.9) : stat('7 days', chg(f.d7up, num(f.d7, 2.0, 0.9), 84, 800), 1.9)}</div>`) + caption(line);
}

function ghost(m, line) {
  const g = m.ghost;
  const dots = g.cells.map((live, j) => `<div style="aspect-ratio: 1; border-radius: 50%; ${live ? `background: ${C.up}` : `border: 6px solid ${C.down}`}; ${an('pop', 0.4, 0.2 + j * 0.02)}"></div>`).join('');
  return body(`<h2 style="margin: 0; font-size: 124px; line-height: 1; font-weight: 900; letter-spacing: -0.05em">${rv('Ghost volume', 0)}</h2>
<div role="img" aria-label="${g.dead} of the ${g.total} busiest pools are drained" style="display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 18px; margin-top: 48px">${dots}</div>
<div style="margin-top: 60px; font-size: 226px; line-height: .9; font-weight: 900; letter-spacing: -0.055em; font-variant-numeric: tabular-nums; ${an('up', 0.7, 1.5)}"><span style="color: ${C.down}">${num(g.dead, 1.6, 1.0)}</span> of ${g.total}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 52px">${stat('Through drained pools', big(num(g.deadVol, 2.0, 1.0), 84), 1.9)}${stat('Under 24h old', big(num(g.young + ' pools', 2.1, 1.0), 84), 2.0)}</div>`) + caption(line);
}

function pools(m, line) {
  const rows = m.pools.map((p, j) => `<div style="display: flex; align-items: center; gap: 28px; padding: 38px 0; border-top: 2px solid ${C.line}; ${an('up', 0.6, 0.2 + j * 0.12)}">${logo(p.img, 120, '', p.sym)}
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px"><span style="font-size: ${fit(p.sym, 60, 440)}px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em">${esc(p.sym)}</span><span style="display: flex; gap: 24px; font-size: 34px; color: ${C.dim}; white-space: nowrap"><span>${p.age} old</span><span>${p.liq} in pool</span></span></div>
<div style="display: flex; flex-direction: column; align-items: flex-end">${big(num(p.buyers, 0.35 + j * 0.12, 0.9), 80)}<span style="font-size: 32px; color: ${C.dim}">buyers</span></div>
</div>`).join('\n');
  return body(`<h2 style="margin: 0 0 36px; font-size: 150px; line-height: 1; font-weight: 900; letter-spacing: -0.05em">${rv('New pools', 0)}</h2>
${rows}`) + caption(line);
}

const outro = () => endCard('Back', 'tomorrow');

export default {
  id: 'daily', name: 'Daily', file: 'recap', page: '',
  // the pool scenes need a live snapshot, so a day rebuilt from price history has no Daily
  ok: (m) => !m.backfill,
  subject: (m) => ({ text: m.lead.title, value: m.lead.big, up: m.lead.tone === 'up', arrow: false }),
  // which scenes run today, and for how long. A scene with no data is dropped and its seconds go to Pulse.
  rundown(m) {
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
    for (const s of list) { s.line = m.lines[s.slot] || ''; s.api = API[s.key] || []; }
    return timeline(list);
  },
  scene(m, list, i, cls = '') {
    const s = list[i];
    const inner = { title: () => title(m), pulse: () => pulse(m, s.line), gainers: () => movers(m.gainers, 'Gainers', s.line), mover: () => mover(m, s.line), losers: () => movers(m.losers, 'Losers', s.line), ghost: () => ghost(m, s.line), pools: () => pools(m, s.line), outro }[s.key]();
    return frame(list, i, m, inner, { cls, exit: s.key === 'outro' ? '' : 'x' });
  },
  // the still that stands for this clip: the scene that carries the day's lead, once it has settled
  poster(m, list) { const s = list.find((x) => x.key === ({ ghost: 'ghost', mover: 'mover', sol: 'pulse' })[m.lead.kind]) || list[1]; return s.start + Math.min(s.dur - 0.5, 4.5); },
  sound(m, list) {
    const by = (k) => list.find((s) => s.key === k), end = by('outro').start, cues = [{ type: 'hit', t: 0.15, gain: 0.24 }];
    if (by('pulse')) cues.push({ type: 'draw', t: by('pulse').start + 0.4, len: 1.8, rising: m.sol.up });
    if (by('gainers')) cues.push({ type: 'rows', t: by('gainers').start + 0.2, n: m.gainers.length, scale: 'up' });
    if (by('mover')) cues.push({ type: 'draw', t: by('mover').start + 0.3, len: 1.6, rising: m.mover.up });
    if (by('losers')) cues.push({ type: 'rows', t: by('losers').start + 0.2, n: m.losers.length, scale: 'down' });
    if (by('ghost')) cues.push({ type: 'dots', t: by('ghost').start + 0.2, cells: m.ghost.cells }, { type: 'hit', t: by('ghost').start + 1.5, gain: 0.3, low: true });
    if (by('pools')) cues.push({ type: 'rows', t: by('pools').start + 0.2, n: m.pools.length, scale: 'flat' });
    cues.push({ type: 'chime', t: end + 0.1 });
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.5, arpTo: end - 0.1, kickFrom: by('pulse').start, kickTo: end, kickEvery: 1, hatFrom: (list[2] || list[1]).start + 0.25, hatTo: end - 0.1 }, cues };
  },
};
