// Spotlight: 20 seconds on the mover of the day. The move, the day, the month, how much traded.
import { C, M, logo, chg, tone, esc } from './base.mjs';
import { an, rv, num, fit, stat, big, caption, body, lineChart, range, frame, timeline, endCard } from './kit.mjs';

const head = (f, right = '') => `<div style="display: flex; align-items: center; gap: 28px; ${an('up', 0.6)}">${logo(f.img, 112, '', f.sym)}<h2 style="flex: 1; min-width: 0; margin: 0; font-size: ${fit(f.sym, 84, 520)}px; line-height: 1; font-weight: 800; letter-spacing: -0.03em">${esc(f.sym)}</h2>${right}</div>`;

function hook(m) {
  const f = m.mover;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center">
<div style="font-size: 52px; font-weight: 600; color: ${C.dim}">${rv('Mover of the day', 0.05, 0.6)}</div>
<div style="margin-top: 56px; align-self: flex-start; ${an('pop', 0.5, 0.15)}">${logo(f.img, 232, '', f.sym)}</div>
<h2 style="margin: 44px 0 0; font-size: ${fit(f.sym, 250, 936, 0.62)}px; line-height: .9; font-weight: 900; letter-spacing: -0.055em">${rv(esc(f.sym), 0.25)}</h2>
<div style="margin-top: 28px; ${an('up', 0.7, 0.45)}">${chg(f.up, num(f.pct, 0.5, 1.5), fit(f.pct, 300, 800), 900, 'letter-spacing: -0.06em; line-height: .95')}</div>
<div style="margin-top: 28px; font-size: 52px; font-weight: 500; color: ${C.dim}; ${an('up', 0.6, 0.6)}">in 24 hours</div>
</div>`;
}

function day(m, line) {
  const f = m.mover;
  return body(`${head(f, chg(f.up, f.pct, 72, 800))}
<div data-tip="sp1" style="margin-top: 36px; font-size: ${fit(f.price, 216, 936)}px; line-height: 1; font-weight: 900; letter-spacing: -0.055em; font-variant-numeric: tabular-nums; ${an('up', 0.7, 0.1)}">${f.price}</div>
<div style="margin-top: 8px; font-size: 44px; color: ${C.dim}; ${an('up', 0.6, 0.2)}">24 hours</div>
<div style="margin-top: 44px">${lineChart(f.pts, 936, 720, tone(f.up), f.sym + ' price, last 24 hours', { at: 0.3, dur: 2.6, tip: 'sp1', end: f.price, rules: 4 })}${range(f.lo, f.hi, 2.9)}</div>`) + caption(line);
}

function month(m, line) {
  const f = m.mover;
  return body(`${head(f)}
<h2 style="margin: 40px 0 0; font-size: 190px; line-height: .9; font-weight: 900; letter-spacing: -0.055em">${rv('30 days', 0.05)}</h2>
<div style="margin-top: 48px">${lineChart(f.pts30, 936, 520, tone(f.d30up), f.sym + ' price, last 30 days', { at: 0.3, dur: 2.2 })}${range(f.lo30, f.hi30, 2.5)}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 56px">${stat('30 days', chg(f.d30up, num(f.d30, 0.9, 1.4), fit(f.d30, 100, 330), 800, 'letter-spacing: -0.04em'), 0.8)}${stat('7 days', chg(f.d7up, num(f.d7, 1.0, 1.4), fit(f.d7, 100, 330), 800, 'letter-spacing: -0.04em'), 0.9)}</div>`) + caption(line);
}

function tape(m, line) {
  const f = m.mover, on = f.onShare != null;
  const split = on ? `<div style="margin-top: 64px; ${an('up', 0.6, 0.9)}">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 40px; color: ${C.dim}">On Solana DEXes</span>${big(num(f.onShare, 1.0, 1.0), 84)}</div>
<div style="margin-top: 18px; height: 16px; border-radius: 8px; background: ${C.line}; overflow: hidden"><div style="height: 100%; width: ${Math.max(1.5, Math.min(100, f.onShareN)).toFixed(1)}%; border-radius: 8px; background: ${C.up}; transform-origin: left; ${an('grow', 0.9, 1.0)}"></div></div>
</div>` : '';
  return body(`${head(f)}
<div style="margin-top: ${on ? 56 : 250}px; font-size: 48px; color: ${C.dim}; ${an('up', 0.6, 0.1)}">Volume, 24 hours</div>
<div style="margin-top: 4px; font-size: ${fit(f.vol, 280, 936)}px; line-height: 1; font-weight: 900; letter-spacing: -0.06em; font-variant-numeric: tabular-nums; ${an('up', 0.7, 0.15)}">${num(f.vol, 0.2, 1.3)}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 64px">${stat('Market cap', big(num(f.cap, 0.6, 1.0), 96), 0.5)}${stat('Volume to cap', big(num(f.volCap, 0.7, 1.0), 96), 0.6)}</div>
${split}`) + caption(line);
}

export default {
  id: 'spotlight', name: 'Spotlight', file: 'spotlight', page: 'spotlight',
  ok: (m) => !!m.mover,
  subject: (m) => ({ text: m.mover.sym, value: m.mover.pct, up: m.mover.up }),
  rundown(m) {
    const f = m.mover, on = f.onShare != null;
    return timeline([
      { key: 'hook', name: f.sym, dur: 3.5, api: ['/coins/megafilter', '/coins/{id}'] },
      { key: 'day', name: '24 hours', dur: 6, line: `${f.sym} ${f.up ? 'gained' : 'lost'} ${f.pct} in 24 hours.`, api: ['/coins/{id}/market_chart'] },
      { key: 'month', name: '30 days', dur: 5, line: `${f.d30up ? 'Up' : 'Down'} ${f.d30} in 30 days.`, api: ['/coins/{id}/market_chart'] },
      { key: 'tape', name: 'Volume', dur: 3.5, line: on ? (f.onShareN < 5 ? `Only ${f.onShare} of it traded on Solana DEXes.` : `${f.onShare} of it traded on Solana DEXes.`) : `A day of volume worth ${f.volCap} of its market cap.`, api: on ? ['/coins/{id}', '/onchain/networks/solana/tokens/{address}/pools'] : ['/coins/{id}/market_chart'] },
      { key: 'outro', name: 'Outro', dur: 2 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i];
    const inner = { hook: () => hook(m), day: () => day(m, s.line), month: () => month(m, s.line), tape: () => tape(m, s.line), outro: () => endCard('Back', 'tomorrow') }[s.key]();
    return frame(list, i, m, inner, { cls, exit: s.key === 'outro' ? '' : 'x' });
  },
  poster: (m, list) => list[0].start + 3,
  sound(m, list) {
    const by = (k) => list.find((s) => s.key === k), end = by('outro').start, up = m.mover.up;
    return { dur: end + 2, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: 0.5, arpTo: end - 0.1, kickFrom: by('day').start, kickTo: end, kickEvery: 1, hatFrom: by('day').start + 0.25, hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.15, gain: 0.26 }, { type: 'count', t: 0.5, len: 1.5, rising: up }, { type: 'draw', t: by('day').start + 0.3, len: 2.6, rising: up }, { type: 'draw', t: by('month').start + 0.3, len: 2.2, rising: m.mover.d30up }, { type: 'count', t: by('tape').start + 0.2, len: 1.3, rising: true }, { type: 'chime', t: end + 0.1 }] };
  },
};
