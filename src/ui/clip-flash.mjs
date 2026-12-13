// Flash: 10 seconds. The whole day in four hard cuts of big type: the date, SOL, the mover, the week.
import { C, logo, chg, tri, tone, esc } from './base.mjs';
import { an, num, fit, letters, odo, wipe, inkOn, lineChart, frame, timeline, endCard } from './kit.mjs';

const TOTAL = 10;
const week = (m) => m.history.slice(0, 7).reverse();

function date(m) {
  const [dow, rest] = m.date.long.split(', '), [month, day] = rest.split(' ');
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center">
<div style="font-size: 120px; line-height: 1; font-weight: 800; letter-spacing: -0.04em">${letters(dow, 0.1)}</div>
<div style="margin: 34px 0 0 -18px; font-size: 760px; line-height: .86; font-weight: 900; letter-spacing: -0.07em">${odo(day, 0.1, 0.9)}</div>
<div style="font-size: ${fit(month, 190, 936, 0.6)}px; line-height: 1; font-weight: 900; letter-spacing: -0.05em">${letters(month, 0.3)}</div>
<p style="margin: 64px 0 0; font-size: 60px; font-weight: 700; ${an('up', 0.5, 0.55)}">Solana in 10 seconds</p>
</div>`;
}

function solScene(m) {
  const s = m.sol;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 250px; display: flex; flex-direction: column">
<div style="display: flex; align-items: center; gap: 28px">${`<div style="${an('slam', 0.45, 0.25)}">${logo(s.img, 150, '', 'SOL')}</div>`}<span style="font-size: 170px; line-height: 1; font-weight: 900; letter-spacing: -0.05em">${letters('SOL', 0.3)}</span></div>
<div style="margin-top: 40px; font-size: ${fit(s.price, 330, 936)}px; font-weight: 900; letter-spacing: -0.06em">${odo(s.price, 0.35, 1)}</div>
<div style="margin-top: 26px; ${an('up', 0.5, 0.6)}">${chg(s.up, num(s.pct, 0.6, 0.9), 170, 900, 'letter-spacing: -0.05em')}</div>
</div>
<div style="position: absolute; left: 72px; top: 1090px">${lineChart(s.pts, 936, 640, tone(s.up), 'SOL price, last 24 hours', { at: 0.4, dur: 1.5, rules: 0 })}</div>`;
}

function moverScene(m) {
  const f = m.mover, cell = (label, value) => `<div><div style="font-size: 40px; font-weight: 600; color: rgba(10,10,11,.62)">${label}</div><div style="font-size: 84px; line-height: 1.1; font-weight: 900; letter-spacing: -0.04em; font-variant-numeric: tabular-nums">${value}</div></div>`;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center">
<div style="font-size: 64px; font-weight: 800; letter-spacing: -0.02em; ${an('up', 0.45, 0.2)}">Mover of the day</div>
<div style="align-self: flex-start; margin-top: 48px; ${an('slam', 0.45, 0.25)}">${logo(f.img, 280, '', f.sym)}</div>
<h2 style="margin: 36px 0 0; font-size: ${fit(f.sym, 260, 936, 0.62)}px; line-height: .9; font-weight: 900; letter-spacing: -0.055em">${letters(f.sym, 0.35)}</h2>
<div style="display: inline-flex; align-items: center; gap: 34px; margin-top: 20px; font-size: ${fit(f.pct, 360, 760)}px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums; ${an('up', 0.5, 0.5)}">${tri(f.up, 150)}<span>${num(f.pct, 0.5, 1)}</span></div>
<div style="display: flex; gap: 72px; margin-top: 56px; ${an('up', 0.5, 0.75)}">${cell('Price', f.price)}${cell('Volume', f.vol)}</div>
</div>`;
}

// seven days of SOL as bars around a zero line: up days rise from it, down days hang from it
function weekScene(m) {
  const days = week(m), s = m.sol, H = 620, upMax = Math.max(0.01, ...days.map((d) => d.chg)), dnMax = Math.max(0.01, ...days.map((d) => -d.chg)), k = H / (upMax + dnMax), zero = upMax * k, w = 108, gap = (936 - 7 * w) / 6;
  const bars = days.map((d, i) => {
    const h = Math.max(6, Math.abs(d.chg) * k), x = i * (w + gap), delay = 0.4 + i * 0.07, last = i === days.length - 1;
    return `<div style="position: absolute; left: ${x.toFixed(1)}px; top: ${(d.up ? zero - h : zero).toFixed(1)}px; width: ${w}px; height: ${h.toFixed(1)}px; border-radius: 14px; background: ${tone(d.up)}; opacity: ${last ? 1 : 0.55}; transform-origin: 50% ${d.up ? '100%' : '0'}; ${an('tall', 0.5, delay)}"></div>
<div style="position: absolute; left: ${(x - 20).toFixed(1)}px; width: ${w + 40}px; top: ${(d.up ? zero - h - 50 : zero + h + 10).toFixed(1)}px; text-align: center; font-size: 34px; font-weight: 800; font-variant-numeric: tabular-nums; color: ${tone(d.up)}; ${an('fade', 0.4, delay + 0.3, 'ease')}">${d.pct}</div>
<div style="position: absolute; left: ${(x - 20).toFixed(1)}px; width: ${w + 40}px; top: ${H + 76}px; text-align: center; font-size: 40px; font-weight: ${last ? 800 : 500}; color: ${last ? C.text : C.dim}">${d.dow}</div>`;
  }).join('');
  return `<div style="position: absolute; left: 72px; right: 72px; top: 250px">
<h2 style="margin: 0; font-size: 250px; line-height: .9; font-weight: 900; letter-spacing: -0.06em">${letters('7 days', 0.2)}</h2>
<div style="display: flex; align-items: center; gap: 28px; margin-top: 30px; ${an('up', 0.5, 0.4)}">${logo(s.img, 110, '', 'SOL')}${chg(s.d7up, num(s.d7, 0.4, 0.9), 190, 900, 'letter-spacing: -0.05em')}</div>
</div>
<div style="position: absolute; left: 72px; top: 940px; width: 936px; height: ${H + 140}px">
<div style="position: absolute; left: 0; right: 0; top: ${zero.toFixed(1)}px; height: 3px; margin-top: -1.5px; background: ${C.line}"></div>
${bars}
</div>`;
}

export default {
  id: 'flash', name: 'Flash', file: 'flash', page: 'flash',
  ok: (m) => !!m.mover && m.history.length >= 7,
  subject: (m) => ({ text: 'SOL', value: m.sol.pct, up: m.sol.up }),
  rundown(m) {
    const s = m.sol, f = m.mover;
    return timeline([
      { key: 'date', name: m.date.day, dur: 1.6 },
      { key: 'sol', name: 'SOL', dur: 2.4, line: `SOL at ${s.price}, ${s.up ? 'up' : 'down'} ${s.pct} in 24 hours.`, api: ['/coins/markets', '/coins/{id}/market_chart'] },
      { key: 'mover', name: f.sym, dur: 2.4, line: `${f.sym} ${f.up ? 'up' : 'down'} ${f.pct}, the day's biggest move.`, api: ['/coins/megafilter', '/coins/{id}'] },
      { key: 'week', name: '7 days', dur: 2.1, line: `SOL ${s.d7up ? 'up' : 'down'} ${s.d7} over the week.`, api: ['/coins/{id}/market_chart'] },
      { key: 'outro', name: 'Outro', dur: TOTAL - 8.5 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i], col = tone(m.mover.up);
    if (s.key === 'date') return frame(list, i, m, date(m), { cls, exit: 'xz', theme: inkOn(C.up) });
    if (s.key === 'sol') return frame(list, i, m, solScene(m), { cls, exit: 'xl', over: wipe(C.up, 0, 0.35) });
    if (s.key === 'mover') return frame(list, i, m, moverScene(m), { cls, exit: 'xz', theme: inkOn(col), over: wipe(C.bg, 0, 0.35) });
    if (s.key === 'week') return frame(list, i, m, weekScene(m), { cls, exit: 'x', over: wipe(col, 0, 0.35) });
    return frame(list, i, m, endCard('Back', 'tomorrow'), { cls, exit: '' });
  },
  poster: (m, list) => list[2].start + 2,
  sound(m, list) {
    const at = (k) => list.find((s) => s.key === k).start, end = at('outro');
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.2, arpTo: end - 0.1, kickFrom: 0, kickTo: end, kickEvery: 0.4, hatFrom: 0.2, hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.05, gain: 0.32, low: true }, { type: 'count', t: 0.15, len: 0.9, rising: true },
        { type: 'hit', t: at('sol') + 0.02, gain: 0.28 }, { type: 'draw', t: at('sol') + 0.4, len: 1.5, rising: m.sol.up },
        { type: 'hit', t: at('mover') + 0.02, gain: 0.32, low: true }, { type: 'count', t: at('mover') + 0.5, len: 1, rising: m.mover.up },
        { type: 'hit', t: at('week') + 0.02, gain: 0.28 }, { type: 'rows', t: at('week') + 0.4, n: 7, scale: m.sol.d7up ? 'up' : 'down', gap: 0.07 }, { type: 'chime', t: end + 0.05 }] };
  },
};
