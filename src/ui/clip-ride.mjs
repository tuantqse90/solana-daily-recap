// Ride: 15 seconds. Thirty days of SOL as a road through space: the camera flies along the price, a gate marks each day,
// then the same month laid flat with its numbers.
import { C, M, logo, chg, tri, tone, geom } from './base.mjs';
import { an, num, rv, wipe, lineChart, frame, timeline, endCard } from './kit.mjs';

const TOTAL = 15, PER = 24, RUN = 8.6;
const days = (m) => m.history.slice().reverse();
const resample = (a, n) => Array.from({ length: n }, (_, i) => { const x = i / (n - 1) * (a.length - 1), k = Math.floor(x), b = Math.min(a.length - 1, k + 1); return a[k] + (a[b] - a[k]) * (x - k); });
const thin = (a, n) => Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]);
const track = (m) => days(m).flatMap((d) => resample(d.pts, PER)).map((v) => +v.toPrecision(5));
const label = (d) => d.mon + ' ' + d.day;
const usd = (v) => '$' + v.toFixed(v < 1 ? 4 : 2);
// the days that moved most carry their change on their gate
const loud = (m) => new Set(days(m).slice(1).sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg)).slice(0, 4).map((d) => d.iso));

function world(m, still) {
  const s = m.sol, list = days(m), pts = track(m), big = loud(m), col = tone(s.d30up), g = geom(thin(pts, 240), 1080, 780, 12);
  const cfg = { type: 'ride', at: 0.4, dur: RUN, w: 1080, h: 1920, per: PER, pts, end: s.price, endChg: s.d30, endUp: s.d30up, endN: (s.d30up ? 1 : -1) * parseFloat(s.d30),
    days: list.map((d, i) => ({ label: label(d), pct: d.pct, up: d.up, big: big.has(d.iso), mark: i % 7 === 0 })) };
  // without the script (a still on the site) the month is drawn flat in the same place
  return `<div${still ? '' : ` data-fx='${JSON.stringify(cfg).replace(/'/g, '&#39;')}'`} style="position: absolute; inset: 0">
<svg data-fallback aria-hidden="true" viewBox="0 0 1080 780" style="position: absolute; left: 0; top: 980px; width: 1080px; height: 780px"><path d="${g.area}" fill="${col}" fill-opacity=".14"/><path d="${g.d}" fill="none" stroke="${col}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/></svg>
${still ? '' : '<canvas width="1080" height="1920" style="position: absolute; inset: 0; width: 1080px; height: 1920px"></canvas>'}
<div style="position: absolute; left: 0; right: 0; top: 0; height: 860px; background: linear-gradient(${C.bg} 60%, rgba(10,10,11,0))"></div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 260px; background: linear-gradient(rgba(10,10,11,0), ${C.bg} 78%)"></div>
</div>`;
}

function ride(m) {
  const s = m.sol, list = days(m);
  return `<div style="position: absolute; left: 72px; right: 72px; top: 232px; display: flex; justify-content: space-between; align-items: baseline; ${an('up', 0.5)}">
<h2 style="margin: 0; font-size: 84px; line-height: 1; font-weight: 900; letter-spacing: -0.04em">30 days</h2>
<span data-ride-day style="font-family: ${M}; font-size: 44px; color: ${C.dim}">${label(list[list.length - 1])}</span>
</div>
<div style="position: absolute; left: 72px; right: 72px; top: 380px; ${an('up', 0.5, 0.1)}">
<div style="display: flex; align-items: center; gap: 22px">${logo(s.img, 92, '', 'SOL')}<span style="font-size: 64px; font-weight: 800; letter-spacing: -0.03em">SOL</span></div>
<div data-ride-price style="margin-top: 8px; font-size: 250px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums">${s.price}</div>
<div style="display: flex; align-items: baseline; gap: 26px; margin-top: 14px"><div style="display: inline-flex; align-items: center; gap: 22px; color: ${tone(s.d30up)}; font-size: 110px; line-height: 1; font-weight: 900; letter-spacing: -0.045em; font-variant-numeric: tabular-nums"><span data-tri="up"${s.d30up ? '' : ' hidden'}>${tri(true, 54)}</span><span data-tri="down"${s.d30up ? ' hidden' : ''}>${tri(false, 54)}</span><span data-ride-chg>${s.d30}</span></div><span style="font-size: 44px; color: ${C.dim}">since ${label(list[0])}</span></div>
</div>`;
}

function reveal(m) {
  const s = m.sol, list = days(m), pts = track(m), rest = list.slice(1), best = rest.reduce((a, d) => (d.chg > a.chg ? d : a)), worst = rest.reduce((a, d) => (d.chg < a.chg ? d : a));
  const cell = (k, v, d) => `<div style="${an('up', 0.5, d)}"><div style="font-size: 38px; color: ${C.dim}">${k}</div><div style="margin-top: 4px; font-size: 76px; line-height: 1.1; font-weight: 900; letter-spacing: -0.04em; font-variant-numeric: tabular-nums">${v}</div></div>`;
  const dayCell = (k, x, d) => cell(k, `<span style="display: inline-flex; align-items: baseline; gap: 20px">${chg(x.up, x.pct, 76, 900, 'letter-spacing: -0.04em')}<span style="font-size: 40px; font-weight: 600; color: ${C.dim}">${label(x)}</span></span>`, d);
  return `<h2 style="position: absolute; left: 72px; right: 72px; top: 232px; margin: 0; font-size: 84px; line-height: 1; font-weight: 900; letter-spacing: -0.04em">${rv('30 days', 0.05, 0.6)}</h2>
<div style="position: absolute; left: 72px; right: 72px; top: 372px; display: flex; align-items: center; gap: 30px; ${an('up', 0.5, 0.15)}">${logo(s.img, 150, '', 'SOL')}${chg(s.d30up, num(s.d30, 0.2, 1), Math.min(250, Math.floor(756 / (0.72 + s.d30.length * 0.6))), 900, 'letter-spacing: -0.055em')}</div>
<div style="position: absolute; left: 72px; top: 720px">${lineChart(thin(pts, 145), 936, 560, tone(s.d30up), 'SOL price, last 30 days', { at: 0.3, dur: 1.6 })}
<div style="display: flex; justify-content: space-between; margin-top: 14px; font-family: ${M}; font-size: 30px; color: ${C.mute}; ${an('fade', 0.5, 0.4, 'ease')}"><span>${label(list[0])}</span><span>${label(list[list.length - 1])}</span></div></div>
<div style="position: absolute; left: 72px; right: 72px; top: 1400px; display: grid; grid-template-columns: 1fr 1fr; gap: 44px 40px">${cell('High', usd(Math.max(...pts)), 0.9)}${cell('Low', usd(Math.min(...pts)), 0.98)}${dayCell('Best day', best, 1.06)}${dayCell('Worst day', worst, 1.14)}</div>`;
}

export default {
  id: 'ride', name: 'Ride', file: 'ride', page: 'ride',
  ok: (m) => m.history.length >= 14 && m.history.every((d) => d.pts && d.pts.length > 3),
  subject: (m) => ({ text: 'SOL, 30 days', value: m.sol.d30, up: m.sol.d30up }),
  rundown(m) {
    const s = m.sol, list = days(m);
    return timeline([
      { key: 'ride', name: 'The ride', dur: 9.5, line: `SOL from ${list[0].close} to ${s.price} in 30 days.`, api: ['/coins/{id}/market_chart'] },
      { key: 'reveal', name: '30 days', dur: 3.5, line: `SOL ${s.d30up ? 'up' : 'down'} ${s.d30} over the month.`, api: ['/coins/markets', '/coins/{id}/market_chart'] },
      { key: 'outro', name: 'Outro', dur: TOTAL - 13 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i];
    if (s.key === 'ride') return frame(list, i, m, ride(m), { cls, exit: 'xz', under: world(m, /\bstill\b/.test(cls)) });
    if (s.key === 'reveal') return frame(list, i, m, reveal(m), { cls, exit: 'x', over: wipe(tone(m.sol.d30up), 0, 0.4) });
    return frame(list, i, m, endCard('Back', 'tomorrow'), { cls, exit: '' });
  },
  poster: (m, list) => list[0].start + 6.2,
  sound(m, list) {
    const at = (k) => list.find((s) => s.key === k).start, end = at('outro'), up = m.sol.d30up;
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.4, arpTo: end - 0.1, kickFrom: 0.4, kickTo: end, kickEvery: 0.5, hatFrom: 0.65, hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.05, gain: 0.26, low: true }, { type: 'draw', t: 0.4, len: RUN, rising: up }, { type: 'riser', t: at('reveal') - 1.2, len: 1.2 },
        { type: 'hit', t: at('reveal') + 0.02, gain: 0.3, low: true }, { type: 'count', t: at('reveal') + 0.2, len: 1, rising: up }, { type: 'rows', t: at('reveal') + 0.9, n: 4, scale: up ? 'up' : 'down', gap: 0.08 }, { type: 'chime', t: end + 0.1 }] };
  },
};
