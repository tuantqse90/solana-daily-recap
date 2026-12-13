// Board: 15 seconds. Every mover of the day as a tile sized and coloured by its move, then the hottest and the coldest full frame.
import { C, M, logo, tri, tone, esc } from './base.mjs';
import { an, num, fit, letters, wipe, inkOn, frame, timeline, endCard } from './kit.mjs';

const TOTAL = 15, GAP = 14;
// rows of the board for n tiles, biggest move first: one wide tile on top, more and smaller ones below
const ROWS = { 4: [1, 3], 5: [1, 2, 2], 6: [1, 2, 3], 7: [1, 2, 4], 8: [1, 2, 2, 3], 9: [1, 2, 3, 3], 10: [1, 2, 3, 4] };
const tiles = (m) => [...m.gainers, ...m.losers].sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg)).slice(0, 10);
const hot = (m) => tiles(m).reduce((a, t) => (t.chg > a.chg ? t : a));
const cold = (m) => tiles(m).reduce((a, t) => (t.chg < a.chg ? t : a));
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, f) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };

function board(m) {
  const list = tiles(m), W = 936, H = 1210, rows = ROWS[list.length], max = Math.abs(list[0].chg) || 1, wt = (t) => Math.sqrt(Math.abs(t.chg) / max);
  let k = 0;
  const groups = rows.map((n) => list.slice(k, (k += n)));
  // a row is as tall as its moves are big, but never too short to read
  const rw = groups.map((g) => Math.max(0.5, g.reduce((a, t) => a + wt(t), 0) / g.length)), rsum = rw.reduce((a, b) => a + b, 0), free = H - GAP * (rows.length - 1);
  let y = 0, idx = 0;
  const html = groups.map((g, r) => {
    const h = free * rw[r] / rsum, cw = g.map((t) => Math.max(0.5, wt(t))), csum = cw.reduce((a, b) => a + b, 0), wfree = W - GAP * (g.length - 1);
    let x = 0;
    const row = g.map((t, c) => {
      const w = wfree * cw[c] / csum, f = 0.2 + 0.8 * Math.pow(Math.abs(t.chg) / max, 0.6), bg = mix('#141416', tone(t.up), f), ink = f > 0.55, delay = 0.25 + idx * 0.1, i = idx++;
      const px = i ? 22 : 36, py = i ? 20 : 34, inner = w - px * 2, small = Math.min(w, h * 1.3), lg = Math.round(Math.max(56, Math.min(150, small * 0.3))), lgap = Math.round(lg * 0.22);
      // the symbol sits beside the logo when it can stay readable there, and under it when it cannot
      const cap = Math.max(34, Math.min(120, small * 0.26)), beside = fit(t.sym, cap, inner - lg - lgap, 0.66), stack = beside < 40, fs = Math.round(stack ? Math.max(22, fit(t.sym, Math.min(cap, 44), inner, 0.66)) : beside);
      const ps = Math.round(Math.max(40, Math.min(170, fit(t.pct, small * 0.36, inner - small * 0.2), stack ? h - py * 2 - lg - fs * 1.2 - 14 : 999)));
      const mark = t === hot(m) || t === cold(m) ? `<div style="position: absolute; inset: 0; border-radius: 26px; box-shadow: inset 0 0 0 8px ${C.text}; ${an('fade', 0.35, 3.3 + (t === cold(m) ? 0.5 : 0), 'ease')}"></div>` : '';
      const el = `<div style="position: absolute; left: ${x.toFixed(1)}px; top: ${y.toFixed(1)}px; width: ${w.toFixed(1)}px; height: ${h.toFixed(1)}px; border-radius: 26px; background: ${bg}; color: ${ink ? C.ink : C.text}; padding: ${py}px ${px}px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; transform-origin: 50% 0; ${an('flip', 0.6, delay)}">
<div style="display: flex; ${stack ? 'flex-direction: column; align-items: flex-start; gap: 6px' : `align-items: center; gap: ${lgap}px`}; min-width: 0">${logo(t.img, lg, '', t.sym)}<span style="font-size: ${fs}px; line-height: 1.1; font-weight: 800; letter-spacing: -0.03em; white-space: nowrap">${esc(t.sym)}</span></div>
<div style="display: inline-flex; align-items: center; gap: ${Math.round(ps * 0.2)}px; font-size: ${ps}px; line-height: 1; font-weight: 900; letter-spacing: -0.05em; font-variant-numeric: tabular-nums">${tri(t.up, Math.round(ps * 0.45))}<span>${num(t.pct, delay + 0.2, 0.9)}</span></div>${mark}
</div>`;
      x += w + GAP;
      return el;
    }).join('');
    y += h + GAP;
    return row;
  }).join('');
  const ups = list.filter((t) => t.up).length, downs = list.length - ups;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 232px; display: flex; justify-content: space-between; align-items: baseline; ${an('up', 0.5)}">
<h2 style="margin: 0; font-size: 84px; line-height: 1; font-weight: 900; letter-spacing: -0.04em">Heat map</h2>
<span style="font-family: ${M}; font-size: 44px; color: ${C.dim}">24 hours</span>
</div>
<div style="position: absolute; left: 72px; top: 372px; width: ${W}px; height: ${H}px; perspective: 1600px">${html}</div>
<div style="position: absolute; left: 72px; right: 72px; top: 1626px; ${an('up', 0.5, 1.3)}">
<div style="display: flex; gap: 8px; height: 22px">${ups ? `<div style="flex: ${ups}; border-radius: 11px; background: ${C.up}; transform-origin: left; ${an('grow', 0.8, 1.4)}"></div>` : ''}${downs ? `<div style="flex: ${downs}; border-radius: 11px; background: ${C.down}; transform-origin: right; ${an('grow', 0.8, 1.4)}"></div>` : ''}</div>
<div style="display: flex; justify-content: space-between; margin-top: 16px; font-size: 60px; font-weight: 800; letter-spacing: -0.03em"><span style="color: ${C.up}">${ups} up</span><span style="color: ${C.down}">${downs} down</span></div>
</div>`;
}

// one token on a full frame of its colour
function hero(t, label) {
  const cell = (k, v, d) => `<div style="${an('up', 0.5, d)}"><div style="font-size: 38px; font-weight: 600; color: rgba(10,10,11,.62)">${k}</div><div style="font-size: 72px; line-height: 1.1; font-weight: 900; letter-spacing: -0.04em; font-variant-numeric: tabular-nums">${v}</div></div>`;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center">
<div style="font-size: 150px; line-height: 1; font-weight: 900; letter-spacing: -0.05em">${letters(label, 0.2)}</div>
<div style="align-self: flex-start; margin-top: 56px; ${an('slam', 0.45, 0.3)}">${logo(t.img, 300, '', t.sym)}</div>
<h2 style="margin: 36px 0 0; font-size: ${fit(t.sym, 250, 936, 0.62)}px; line-height: .9; font-weight: 900; letter-spacing: -0.055em">${letters(t.sym, 0.4)}</h2>
<div style="display: inline-flex; align-items: center; gap: 34px; margin-top: 20px; font-size: ${fit(t.pct, 360, 760)}px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums; ${an('up', 0.5, 0.55)}">${tri(t.up, 150)}<span>${num(t.pct, 0.55, 1.1)}</span></div>
<div style="display: flex; gap: 56px; margin-top: 56px">${cell('Price', t.price, 0.8)}${cell('Volume', t.vol, 0.88)}${cell('Cap', t.cap, 0.96)}</div>
</div>`;
}

export default {
  id: 'board', name: 'Board', file: 'board', page: 'board',
  ok: (m) => tiles(m).length >= 4,
  subject: (m) => { const t = hot(m); return { text: t.sym, value: t.pct, up: t.up }; },
  rundown(m) {
    const a = hot(m), z = cold(m), list = tiles(m), ups = list.filter((t) => t.up).length;
    return timeline([
      { key: 'board', name: 'Heat map', dur: 6.5, line: `${ups} up, ${list.length - ups} down among the day's biggest moves.`, api: ['/coins/megafilter', '/coins/{id}'] },
      { key: 'hot', name: 'Hottest', dur: 3.25, line: `${a.sym} ${a.up ? 'up' : 'down'} ${a.pct} at ${a.price}.`, api: ['/coins/megafilter'] },
      { key: 'cold', name: 'Coldest', dur: 3.25, line: `${z.sym} ${z.up ? 'up' : 'down'} ${z.pct} at ${z.price}.`, api: ['/coins/megafilter'] },
      { key: 'outro', name: 'Outro', dur: TOTAL - 13 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i], a = hot(m), z = cold(m);
    if (s.key === 'board') return frame(list, i, m, board(m), { cls, exit: 'xz' });
    if (s.key === 'hot') return frame(list, i, m, hero(a, 'Hottest'), { cls, exit: 'xz', theme: inkOn(tone(a.up)), over: wipe(C.bg, 0, 0.4) });
    if (s.key === 'cold') return frame(list, i, m, hero(z, 'Coldest'), { cls, exit: 'xz', theme: inkOn(tone(z.up)), over: wipe(tone(a.up), 0, 0.4) });
    return frame(list, i, m, endCard('Back', 'tomorrow'), { cls, exit: '', over: wipe(tone(z.up), 0, 0.4) });
  },
  poster: (m, list) => list[0].start + 5.5,
  sound(m, list) {
    const at = (k) => list.find((s) => s.key === k).start, end = at('outro'), n = tiles(m).length;
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.3, arpTo: end - 0.1, kickFrom: 1.5, kickTo: end, kickEvery: 0.5, hatFrom: 3.3, hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.05, gain: 0.24 }, { type: 'rows', t: 0.25, n, scale: 'up', gap: 0.1 }, { type: 'chime', t: 3.3 }, { type: 'chime', t: 3.8 }, { type: 'riser', t: at('hot') - 1, len: 1 },
        { type: 'hit', t: at('hot') + 0.02, gain: 0.32, low: true }, { type: 'count', t: at('hot') + 0.55, len: 1.1, rising: true },
        { type: 'hit', t: at('cold') + 0.02, gain: 0.32, low: true }, { type: 'count', t: at('cold') + 0.55, len: 1.1, rising: false }, { type: 'chime', t: end + 0.1 }] };
  },
};
