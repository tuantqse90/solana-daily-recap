// Versus: 15 seconds. The day's biggest gainer against its biggest loser: face to face, then their 24 hours on one scale, then the tape.
import { C, M, logo, tri, tone, esc } from './base.mjs';
import { an, rv, num, fit, letters, wipe, inkOn, raceChart, frame, timeline, endCard } from './kit.mjs';

const TOTAL = 15, RUN = 3.6;
const exact = (m, t) => t && t.pts && t.pts.length > 12 && (t.exact || m.backfill);
const pair = (m) => [m.gainers[0], m.losers[0]];
// "$20.1M" back to a number, for bars that compare two amounts
const amount = (s) => { const x = /([\d.,]+)\s*([KMBT]?)/.exec(String(s)); return x ? +x[1].replace(/,/g, '') * ({ K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[x[2]] || 1) : 0; };

// one side of the face off: ink on a full block of its colour
const side = (t, top, delay) => `<div style="position: absolute; left: 72px; right: 72px; top: ${top}px; display: flex; flex-direction: column; color: ${C.ink}">
<div style="align-self: flex-start; ${an('slam', 0.5, delay)}">${logo(t.img, 150, '', t.sym)}</div>
<h2 style="margin: 24px 0 0; font-size: ${fit(t.sym, 200, 936, 0.62)}px; line-height: .9; font-weight: 900; letter-spacing: -0.055em">${letters(t.sym, delay + 0.15)}</h2>
<div style="display: inline-flex; align-items: center; gap: 30px; margin-top: 12px; font-size: ${fit(t.pct, 230, 780)}px; line-height: 1; font-weight: 900; letter-spacing: -0.055em; font-variant-numeric: tabular-nums; ${an('up', 0.6, delay + 0.35)}">${tri(t.up, 110)}<span>${num(t.pct, delay + 0.4, 1.1)}</span></div>
</div>`;

function face(m) {
  const [a, b] = pair(m);
  return `${side(a, 222, 0.2)}${side(b, 1100, 0.45)}
<div style="position: absolute; left: 50%; top: 960px; width: 168px; height: 168px; margin: -84px 0 0 -84px; border-radius: 50%; background: ${C.bg}; color: ${C.text}; display: flex; align-items: center; justify-content: center; font-size: 76px; font-weight: 900; letter-spacing: -0.04em; ${an('pop', 0.45, 0.75)}">vs</div>`;
}
// the green half arrives from the left over the red frame, cut on a slant
const halves = () => `<div style="position: absolute; inset: 0; background: ${C.up}; clip-path: polygon(0 0, 100% 0, 100% 46%, 0 54%); ${an('inl', 0.45, 0, 'cubic-bezier(.7,0,.2,1)')}"></div>`;

function chart(m) {
  const [a, b] = pair(m), gap = (a.chg - b.chg).toFixed(1);
  return `<div style="position: absolute; left: 72px; right: 72px; top: 232px; display: flex; justify-content: space-between; align-items: baseline; ${an('up', 0.5)}">
<h2 style="margin: 0; font-size: 84px; line-height: 1; font-weight: 900; letter-spacing: -0.04em">24 hours</h2>
<span data-clock style="font-family: ${M}; font-size: 44px; color: ${C.dim}">Now</span>
</div>
<div style="position: absolute; left: 72px; top: 380px">${raceChart([a, b], 936, 820, { at: 0.4, dur: RUN, gap: 120, r: 260 })}</div>
<div style="position: absolute; left: 72px; right: 72px; top: 1290px; ${an('up', 0.6, 0.3)}">
<div style="font-size: 44px; color: ${C.dim}">Gap between them</div>
<div style="display: flex; align-items: baseline; gap: 24px; margin-top: 4px"><span data-gap style="font-size: ${fit(gap, 330, 700)}px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums">${gap}</span><span style="font-size: 76px; font-weight: 700; color: ${C.dim}">points</span></div>
</div>`;
}

// two amounts as two bars on one scale
const bars = (label, a, b, key, delay) => {
  const va = amount(a[key]), vb = amount(b[key]), mx = Math.max(va, vb) || 1;
  const row = (t, v, d) => `<div style="display: flex; align-items: center; gap: 26px; margin-top: 26px">${logo(t.img, 100, '', t.sym)}<div style="flex: 1; min-width: 0"><div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 44px; font-weight: 700">${esc(t.sym)}</span><span style="font-size: 76px; font-weight: 900; letter-spacing: -0.03em; font-variant-numeric: tabular-nums">${num(t[key], d + 0.1, 0.9)}</span></div>
<div style="margin-top: 10px; height: 22px; border-radius: 11px; background: ${C.line}; overflow: hidden"><div style="height: 100%; width: ${Math.max(1.5, v / mx * 100).toFixed(1)}%; border-radius: 11px; background: ${tone(t.up)}; transform-origin: left; ${an('grow', 0.9, d + 0.1)}"></div></div></div></div>`;
  return `<div style="${an('up', 0.6, delay)}"><h3 style="margin: 0; font-size: 120px; line-height: 1; font-weight: 900; letter-spacing: -0.045em">${label}</h3>${row(a, va, delay + 0.1)}${row(b, vb, delay + 0.2)}</div>`;
};
function tape(m) {
  // turnover: how much of its market cap changed hands in the day
  const [a, b] = pair(m).map((t) => ({ ...t, turn: Math.round(amount(t.vol) / (amount(t.cap) || 1) * 100) + '%' }));
  return `<div style="position: absolute; left: 72px; right: 72px; top: 232px; bottom: 150px; display: flex; flex-direction: column; justify-content: space-between">${bars('Volume', a, b, 'vol', 0.05)}${bars('Market cap', a, b, 'cap', 0.4)}${bars('Turnover', a, b, 'turn', 0.75)}</div>`;
}

export default {
  id: 'versus', name: 'Versus', file: 'versus', page: 'versus',
  ok: (m) => pair(m).every((t) => exact(m, t)),
  subject: (m) => { const [a, b] = pair(m); return { text: `${a.sym} vs ${b.sym}`, value: (a.chg - b.chg).toFixed(1), up: true, arrow: false }; },
  rundown(m) {
    const [a, b] = pair(m);
    return timeline([
      { key: 'face', name: `${a.sym} vs ${b.sym}`, dur: 4, line: `${a.sym} up ${a.pct}, ${b.sym} down ${b.pct}.`, api: ['/coins/megafilter', '/coins/{id}'] },
      { key: 'chart', name: '24 hours', dur: 5.5, line: `${(a.chg - b.chg).toFixed(1)} points between the day's best and worst.`, api: ['/coins/{id}/market_chart'] },
      { key: 'tape', name: 'Volume', dur: TOTAL - 11.5, line: `${a.sym} traded ${a.vol}, ${b.sym} ${b.vol}.`, api: ['/coins/megafilter'] },
      { key: 'outro', name: 'Outro', dur: 2 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i];
    if (s.key === 'face') return frame(list, i, m, face(m), { cls, exit: 'xz', theme: inkOn(C.down), under: halves() });
    const inner = { chart: () => chart(m), tape: () => tape(m), outro: () => endCard('Back', 'tomorrow') }[s.key]();
    return frame(list, i, m, inner, { cls, exit: s.key === 'outro' ? '' : s.key === 'chart' ? 'xl' : 'x', over: s.key === 'chart' ? wipe(C.text, 0, 0.4) : '' });
  },
  poster: (m, list) => list[0].start + 3,
  sound(m, list) {
    const by = (k) => list.find((s) => s.key === k), c = by('chart').start, t = by('tape').start, end = by('outro').start;
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.4, arpTo: end - 0.1, kickFrom: 0.2, kickTo: end, kickEvery: 0.5, hatFrom: c + 0.25, hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.05, gain: 0.3, low: true }, { type: 'hit', t: 0.45, gain: 0.26 }, { type: 'count', t: 0.6, len: 1.1, rising: true }, { type: 'count', t: 0.85, len: 1.1, rising: false }, { type: 'chime', t: 0.8 },
        { type: 'riser', t: c - 0.9, len: 0.9 }, { type: 'draw', t: c + 0.4, len: RUN, rising: true }, { type: 'hit', t: t + 0.02, gain: 0.22 }, { type: 'rows', t: t + 0.25, n: 4, scale: 'up', gap: 0.12 }, { type: 'chime', t: end + 0.1 }] };
  },
};
