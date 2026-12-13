// Race: 20 seconds. The day's movers as lines racing through their last 24 hours, then the podium.
import { C, M, logo, chg, tri, tone, esc } from './base.mjs';
import { an, rv, num, fit, letters, wipe, raceChart, frame, timeline, endCard } from './kit.mjs';

const TOTAL = 20, RUN = 8.6;
// every mover whose chart is its true last 24 hours (see model.mjs: a lagging sparkline cannot race on a percent scale)
export const field = (m) => [...m.gainers, ...m.losers].filter((t) => t.pts && t.pts.length > 12 && (t.exact || m.backfill));
// the podium: the three biggest gains, or the three biggest drops on a day with fewer than three gainers
const podiumOf = (m) => { const up = m.gainers.length >= 3 || m.gainers.length >= m.losers.length; return { up, list: (up ? m.gainers : m.losers).slice(0, 3) }; };
const ends = (tokens) => ({ top: tokens.reduce((a, t, i) => (t.chg > tokens[a].chg ? i : a), 0), last: tokens.reduce((a, t, i) => (t.chg < tokens[a].chg ? i : a), 0) });

function grid(m) {
  const tokens = field(m);
  const cast = tokens.map((t, j) => `<div style="margin-left: ${j ? -22 : 0}px; border-radius: 50%; border: 7px solid ${C.bg}; ${an('pop', 0.45, 0.75 + j * 0.06)}">${logo(t.img, 104, '', t.sym)}</div>`).join('');
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center">
<h2 style="margin: 0; font-size: 300px; line-height: .86; font-weight: 900; letter-spacing: -0.06em">${letters('The', 0.25)}<br><span style="color: ${C.up}">${letters('race', 0.4)}</span></h2>
<div style="display: flex; margin: 72px 0 0 -7px">${cast}</div>
<p style="margin: 48px 0 0; font-size: 56px; font-weight: 600; ${an('up', 0.6, 1.2)}">${tokens.length} tokens, 24 hours</p>
<p style="margin: 10px 0 0; font-size: 46px; font-weight: 500; color: ${C.dim}; ${an('up', 0.6, 1.3)}">${m.date.long}</p>
</div>`;
}

// who is in front (or at the back) right now: follows the race while it runs
const lead = (which, label, tokens, j, delay) => `<div data-lead="${which}" style="flex: 1; min-width: 0; ${an('up', 0.6, delay)}">
<div style="font-size: 36px; color: ${C.dim}">${label}</div>
<div style="display: flex; align-items: center; margin-top: 14px; height: 96px">${tokens.map((t, i) => `<div data-i="${i}"${i === j ? '' : ' hidden'} style="display: flex; align-items: center; gap: 20px; min-width: 0">${logo(t.img, 88, '', t.sym)}<span style="font-size: ${fit(t.sym, 60, 300)}px; font-weight: 800; letter-spacing: -0.03em">${esc(t.sym)}</span></div>`).join('')}</div>
<div style="display: inline-flex; align-items: center; gap: 16px; margin-top: 12px; color: ${tone(tokens[j].chg >= 0)}; font-size: 92px; line-height: 1; font-weight: 900; letter-spacing: -0.045em; font-variant-numeric: tabular-nums"><span data-tri="up"${tokens[j].chg >= 0 ? '' : ' hidden'}>${tri(true, 44)}</span><span data-tri="down"${tokens[j].chg >= 0 ? ' hidden' : ''}>${tri(false, 44)}</span><span data-lv>${Math.abs(tokens[j].chg).toFixed(1)}%</span></div>
</div>`;

function race(m) {
  const tokens = field(m), { top, last } = ends(tokens);
  return `<div style="position: absolute; left: 72px; right: 72px; top: 232px; display: flex; justify-content: space-between; align-items: baseline; ${an('up', 0.5)}">
<h2 style="margin: 0; font-size: 84px; line-height: 1; font-weight: 900; letter-spacing: -0.04em">24 hours</h2>
<span data-clock style="font-family: ${M}; font-size: 44px; color: ${C.dim}">Now</span>
</div>
<div style="position: absolute; left: 72px; top: 372px">${raceChart(tokens, 936, 1000, { at: 0.5, dur: RUN, gap: tokens.length > 8 ? 84 : 100 })}</div>
<div style="position: absolute; left: 72px; right: 72px; top: 1430px; display: flex; gap: 32px">${lead('top', 'In front', tokens, top, 0.3)}${lead('last', 'At the back', tokens, last, 0.4)}</div>`;
}

function podium(m) {
  const { up, list } = podiumOf(m), col = tone(up);
  // second, first, third: the winner stands in the middle
  const order = [1, 0, 2].filter((i) => list[i]), tall = [800, 590, 450], base = 1716, w = list.length === 3 ? 296 : 440;
  const cols = order.map((i) => {
    const t = list[i], first = i === 0, d = 0.25 + (2 - i) * 0.28;
    return `<div style="width: ${w}px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end">
<div style="${an('pop', 0.45, d + 0.45)}">${logo(t.img, first ? 168 : 128, '', t.sym)}</div>
<div style="margin-top: 18px; font-size: ${fit(t.sym, first ? 62 : 48, w - 8, 0.62)}px; font-weight: 800; letter-spacing: -0.03em; ${an('up', 0.5, d + 0.5)}">${esc(t.sym)}</div>
<div style="margin: 6px 0 22px; ${an('up', 0.5, d + 0.55)}">${chg(t.up, num(t.pct, d + 0.55, 0.9), fit(t.pct, first ? 84 : 62, w - 60), 900, 'letter-spacing: -0.04em')}</div>
<div style="width: 100%; height: ${tall[i]}px; border-radius: 28px 28px 0 0; background: ${first ? col : '#1C1C20'}; transform-origin: 50% 100%; display: flex; align-items: flex-end; justify-content: center; overflow: hidden; ${an('tall', 0.7, d)}"><span style="font-size: ${first ? 380 : 300}px; line-height: .86; font-weight: 900; color: ${first ? C.ink : '#2E2E33'}">${i + 1}</span></div>
</div>`;
  }).join('');
  return `<h2 style="position: absolute; left: 72px; right: 72px; top: 232px; margin: 0; font-size: 84px; line-height: 1; font-weight: 900; letter-spacing: -0.04em">${rv(up ? 'Biggest gains' : 'Biggest drops', 0.05, 0.6)}</h2>
<div style="position: absolute; left: 72px; right: 72px; top: 0; height: ${base}px; display: flex; justify-content: center; align-items: flex-end; gap: 24px">${cols}</div>`;
}

export default {
  id: 'race', name: 'Race', file: 'race', page: 'race',
  ok: (m) => field(m).length >= 4,
  subject: (m) => { const tokens = field(m), t = tokens[ends(tokens).top]; return { text: t.sym, value: t.pct, up: t.up }; },
  rundown(m) {
    const tokens = field(m), { top, last } = ends(tokens), { up, list } = podiumOf(m), a = tokens[top], z = tokens[last];
    return timeline([
      { key: 'grid', name: 'The race', dur: 3, api: ['/coins/megafilter', '/coins/{id}'] },
      { key: 'race', name: '24 hours', dur: 11, line: `${a.sym} finished in front, ${a.up ? 'up' : 'down'} ${a.pct}. ${z.sym} at the back, ${z.up ? 'up' : 'down'} ${z.pct}.`, api: ['/coins/{id}/market_chart'] },
      { key: 'podium', name: up ? 'Biggest gains' : 'Biggest drops', dur: TOTAL - 16, line: list.map((t) => `${t.sym} ${t.pct}`).join(', '), api: ['/coins/megafilter'] },
      { key: 'outro', name: 'Outro', dur: 2 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i], inner = { grid: () => grid(m), race: () => race(m), podium: () => podium(m), outro: () => endCard('Back', 'tomorrow') }[s.key]();
    return frame(list, i, m, inner, { cls, exit: s.key === 'outro' ? '' : s.key === 'race' ? 'xl' : 'x', over: s.key === 'grid' ? wipe(C.up) : s.key === 'podium' ? wipe(tone(podiumOf(m).up), 0, 0.45) : '' });
  },
  // the finished race
  poster: (m, list) => list[1].start + 10,
  sound(m, list) {
    const by = (k) => list.find((s) => s.key === k), r = by('race').start, p = by('podium').start, end = by('outro').start, up = podiumOf(m).up;
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.5, arpTo: end - 0.1, kickFrom: r, kickTo: end, kickEvery: 0.5, hatFrom: r + 0.25, hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.1, gain: 0.3 }, { type: 'rows', t: 0.75, n: Math.min(10, field(m).length), scale: 'up', gap: 0.06 }, { type: 'riser', t: r - 1.1, len: 1.1 }, { type: 'draw', t: r + 0.5, len: RUN, rising: true }, { type: 'chime', t: r + 0.5 + RUN },
        { type: 'hit', t: p + 0.02, gain: 0.3, low: true }, ...[0, 1, 2].map((k) => ({ type: 'step', t: p + 0.25 + k * 0.28, k, of: 3, rising: up })), { type: 'count', t: p + 0.9, len: 0.9, rising: up }, { type: 'chime', t: end + 0.1 }] };
  },
};
