// Top 5: a 30 second countdown of the day's biggest gainers (or losers, on a day with fewer than three gainers).
import { C, M, logo, chg, tone, esc } from './base.mjs';
import { an, rv, num, fit, stat, big, lineChart, frame, timeline, endCard } from './kit.mjs';

const TOTAL = 30;
// the list this clip counts down: gainers when there are at least three, otherwise losers
const pick = (m) => (m.gainers.length >= 3 || m.gainers.length >= m.losers.length ? { list: m.gainers, word: 'gainers', up: true } : { list: m.losers, word: 'losers', up: false });

function intro(m) {
  const { list, word, up } = pick(m);
  const cast = list.map((t, j) => `<div style="margin-left: ${j ? -34 : 0}px; border-radius: 50%; border: 8px solid ${C.bg}; ${an('pop', 0.5, 0.5 + j * 0.09)}">${logo(t.img, 150, '', t.sym)}</div>`).join('');
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center">
<h2 style="margin: 0; font-size: 190px; line-height: .88; font-weight: 900; letter-spacing: -0.055em">${rv('Top', 0.05)}</h2>
<div style="font-size: 640px; line-height: .8; font-weight: 900; color: ${tone(up)}; margin-left: -18px">${rv(String(list.length), 0.15, 0.9)}</div>
<h2 style="margin: 12px 0 0; font-size: 190px; line-height: .9; font-weight: 900; letter-spacing: -0.055em">${rv(word, 0.3)}</h2>
<div style="display: flex; margin: 64px 0 0 -8px">${cast}</div>
<p style="margin: 44px 0 0; font-size: 52px; font-weight: 500; color: ${C.dim}; ${an('up', 0.6, 0.9)}">${m.date.long}</p>
</div>`;
}

// one rank. The winner gets the accent numeral, the mover's full 24h chart when it is the mover, and its 7 and 30 day changes.
function card(m, t, rank) {
  const first = rank === 1, f = first && m.mover && m.mover.id === t.id ? m.mover : null, pts = f ? f.pts : t.pts, col = tone(t.up);
  const stats = f
    ? stat('7 days', chg(f.d7up, num(f.d7, 1.6, 1.0), fit(f.d7, 76, 215), 800), 1.5) + stat('30 days', chg(f.d30up, num(f.d30, 1.7, 1.0), fit(f.d30, 76, 215), 800), 1.6) + stat('Volume', big(num(t.vol, 1.8, 1.0), fit(t.vol, 76, 270)), 1.7)
    : stat('Price', big(t.price, fit(t.price, 72, 270)), 1.1) + stat('Market cap', big(num(t.cap, 1.3, 0.9), fit(t.cap, 72, 270)), 1.2) + stat('Volume', big(num(t.vol, 1.4, 0.9), fit(t.vol, 72, 270)), 1.3);
  return `<div style="position: absolute; right: 40px; top: 150px; font-size: 620px; line-height: .8; font-weight: 900; color: ${first ? col : '#1C1C20'}; font-variant-numeric: tabular-nums">${rv(String(rank), 0, 0.7)}</div>
<div style="position: absolute; left: 72px; right: 72px; top: 520px; display: flex; flex-direction: column">
<div style="align-self: flex-start; ${an('pop', 0.5, 0.2)}">${logo(t.img, first ? 220 : 200, '', t.sym)}</div>
<h2 style="margin: 36px 0 0; font-size: ${fit(t.sym, first ? 180 : 168, 936, 0.62)}px; line-height: .95; font-weight: 900; letter-spacing: -0.05em">${rv(esc(t.sym), 0.3)}</h2>
<div style="margin-top: 6px; font-size: 44px; color: ${C.dim}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; ${an('up', 0.6, 0.4)}">${first ? t.price : t.name.toUpperCase() === t.sym ? '&nbsp;' : esc(t.name)}</div>
<div style="margin-top: 28px; ${an('up', 0.7, 0.5)}">${chg(t.up, num(t.pct, 0.55, first ? 1.6 : 1.1), fit(t.pct, first ? 230 : 210, 800), 900, 'letter-spacing: -0.055em; line-height: 1')}</div>
<div style="margin-top: 40px">${lineChart(pts, 936, first ? 270 : 250, col, t.sym + ' price, last 24 hours', { at: 0.7, dur: first ? 1.8 : 1.3, rules: 2 })}</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; margin-top: 48px">${stats}</div>
</div>`;
}

export default {
  id: 'top5', name: 'Top 5', file: 'top5', page: 'top5',
  ok: (m) => pick(m).list.length >= 3,
  subject: (m) => { const t = pick(m).list[0]; return { text: t.sym, value: t.pct, up: t.up }; },
  pick,
  rundown(m) {
    const { list, word } = pick(m), n = list.length, each = Math.min(6, 18 / (n - 1));
    const ranks = list.map((t, j) => ({ key: 'r' + (j + 1), name: `${j + 1}. ${t.sym}`, rank: j + 1, dur: each, line: `${t.sym} ${t.up ? 'up' : 'down'} ${t.pct}`, api: j ? ['/coins/megafilter', '/coins/{id}'] : ['/coins/megafilter', '/coins/{id}', '/coins/{id}/market_chart'] })).reverse();
    ranks[n - 1].dur = TOTAL - 5 - each * (n - 1);
    return timeline([{ key: 'intro', name: `Top ${n} ${word}`, dur: 3, api: ['/coins/megafilter'] }, ...ranks, { key: 'outro', name: 'Outro', dur: 2 }]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i], { list: tokens } = pick(m);
    const inner = s.key === 'intro' ? intro(m) : s.key === 'outro' ? endCard('Back', 'tomorrow') : card(m, tokens[s.rank - 1], s.rank);
    return frame(list, i, m, inner, { cls, exit: s.key === 'outro' ? '' : s.key === 'intro' ? 'x' : 'xl' });
  },
  // the winner, once its numbers have landed
  poster: (m, list) => list[list.length - 2].start + 4,
  sound(m, list) {
    const end = list[list.length - 1].start, ranks = list.filter((s) => s.rank), up = pick(m).up;
    const cues = [{ type: 'hit', t: 0.15, gain: 0.26 }, { type: 'rows', t: 0.5, n: pick(m).list.length, scale: up ? 'up' : 'down', gap: 0.09 }];
    ranks.forEach((s, j) => {
      const first = s.rank === 1;
      cues.push({ type: 'hit', t: s.start + 0.02, gain: first ? 0.32 : 0.2, low: first }, { type: 'step', t: s.start + 0.3, k: j, of: ranks.length, rising: up }, { type: 'count', t: s.start + 0.55, len: first ? 1.6 : 1.1, rising: up });
      if (first) cues.push({ type: 'riser', t: s.start - 1.2, len: 1.2 }, { type: 'chime', t: s.start + 2.2 });
    });
    cues.push({ type: 'chime', t: end + 0.1 });
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.5, arpTo: end - 0.1, kickFrom: list[1].start, kickTo: end, kickEvery: 0.5, hatFrom: list[1].start + 0.25, hatTo: end - 0.1 }, cues };
  },
};
