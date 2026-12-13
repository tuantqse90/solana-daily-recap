// Paper: 20 seconds. The day explained on a light page: one sentence per scene with its key number in a box of colour,
// and under it a diagram of outlined cards, a split bar, rows of dots and a list.
import { C, M, logo, tri, tone, spark, sol, esc } from './base.mjs';
import { an, fit, hl, say, letters, paper, paperGround, sheet, chip, tagRow, lineChart, frame, timeline, lockupEnd, siteOf } from './kit.mjs';

const TOTAL = 20, SOFT = 'rgba(10,10,11,.6)';
const thin = (a, n) => (a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]));
const month = (m) => m.history.slice(0, 30).reverse();
const rest = (m) => { const f = m.mover, not = (t) => t.id !== f.id; return [...m.gainers.filter(not).slice(0, 3), ...m.losers.filter(not).slice(0, 3)]; };
const head = (parts, at = 0.15) => `<h2 style="position: absolute; left: 60px; right: 60px; top: 240px; margin: 0; text-align: center; font-size: 94px; line-height: 1.16; font-weight: 800; letter-spacing: -0.035em; text-wrap: balance">${say(parts, at)}</h2>`;
const pct = (up, text, size) => chip(`${tri(up, Math.round(size * 0.46))}<span>${text}</span>`, tone(up), size);

function title(m) {
  const [dow, date] = m.date.long.split(', '), D = dow.toUpperCase();
  return `<div style="position: absolute; left: 0; right: 0; top: 520px; display: flex; flex-direction: column; align-items: center">
<div style="${an('pop', 0.45, 0.1)}">${sol(110, 'Solana')}</div>
<div style="margin-top: 14px; font-size: 204px; line-height: .92; font-weight: 900; letter-spacing: -0.045em">${letters('SOLANA', 0.2, 0.05)}</div>
<div style="margin-top: 20px; padding: 2px 40px 12px; border: 6px solid ${C.ink}; border-radius: 36px; background: ${C.up}; font-size: ${fit(D, 210, 840, 0.68)}px; line-height: 1; font-weight: 900; letter-spacing: -0.04em; ${an('slam', 0.4, 0.75)}">${D}</div>
<div style="margin-top: 44px; font-family: ${M}; font-size: 46px; ${an('up', 0.45, 1.1)}">${date}</div>
</div>`;
}

function solScene(m) {
  const s = m.sol, days = month(m), card = (label, pts, up, text, delay) => sheet(`<div style="font-size: 40px; font-weight: 600; color: ${SOFT}">${label}</div>
<div style="margin-top: 28px">${spark(thin(pts, 72), 370, 180, C.ink, 7)}</div>
<div style="margin-top: 32px; ${an('pop', 0.4, delay + 0.55)}">${pct(up, text, 62)}</div>`, `width: 450px; padding: 34px 38px 38px; ${an('up', 0.5, delay)}`);
  return `${head(['SOL closed at', { hl: s.price, tail: '.' }])}
<div style="position: absolute; left: 72px; right: 72px; top: 640px; display: flex; justify-content: space-between">${card('24 hours', s.pts, s.up, s.pct, 0.85)}${card('30 days', days.flatMap((d) => d.pts || []), s.d30up, s.d30, 1.05)}</div>
<div style="position: absolute; left: 72px; right: 72px; top: 1196px; display: flex; flex-direction: column; gap: 22px">${tagRow('7 days', `${s.d7up ? 'Up' : 'Down'} ${s.d7}`, 1.75, tone(s.d7up))}${tagRow('Range', `${s.lo} to ${s.hi}`, 1.9)}${tagRow('Volume', s.vol, 2.05)}${tagRow('Market cap', s.cap, 2.2)}</div>`;
}

function moverScene(m) {
  const f = m.mover;
  return `${head([f.sym, f.up ? 'led the day, up' : 'moved the most, down', { hl: f.pct, tail: '.', color: tone(f.up) }])}
<div style="position: absolute; left: 72px; right: 72px; top: 640px; display: flex; flex-direction: column; gap: 22px">
<div style="display: flex; align-items: center; gap: 24px; height: 164px; padding: 0 34px 0 28px; background: #fff; border: 4px solid ${C.ink}; border-radius: 82px; box-sizing: border-box; ${an('up', 0.5, 0.85)}">${logo(f.img, 108, '', f.sym)}<span style="font-size: ${fit(f.sym, 74, 300, 0.64)}px; font-weight: 800; letter-spacing: -0.03em">${esc(f.sym)}</span><span style="font-family: ${M}; font-size: 40px; color: ${SOFT}">${f.price}</span><span style="margin-left: auto; ${an('pop', 0.4, 1.4)}">${pct(f.up, f.pct, 54)}</span></div>
${sheet(lineChart(f.pts, 856, 320, C.ink, `${f.sym} price, last 24 hours`, { at: 1.2, dur: 1.4, rules: 0 }), `padding: 40px 36px 34px; ${an('up', 0.5, 1)}`)}
${tagRow('Volume', f.vol, 1.95)}${tagRow('Market cap', f.cap, 2.1)}${tagRow('30 days', `${f.d30up ? 'Up' : 'Down'} ${f.d30}`, 2.25, tone(f.d30up))}
</div>`;
}

// live days: how much of the volume ran through drained pools. Rebuilt days have no pools, so the month's up days against its down days
function splitScene(m) {
  const g = m.ghost, live = g.total > 0, days = month(m), ups = days.filter((d) => d.up).length;
  const best = days.reduce((a, d) => (d.chg > a.chg ? d : a)), worst = days.reduce((a, d) => (d.chg < a.chg ? d : a));
  const v = live
    ? { say: [{ hl: `${g.dead} of ${g.total}` }, 'busy pools are almost empty.'], tag: `Volume in the ${g.total} busiest pools`, a: Math.round(g.share * 100), aName: 'Drained', bName: 'Live',
      dots: g.cells.map((on) => (on ? `background: ${C.up}; border: 4px solid ${C.ink}` : 'border: 4px solid rgba(10,10,11,.3)')), rows: tagRow('Through them', `${g.deadVol} of ${g.totVol}`, 2.3) + tagRow('Under 24h old', `${g.young} pools`, 2.45) }
    : { say: [{ hl: `${ups} of ${days.length}` }, 'days closed up.'], tag: `SOL, last ${days.length} days`, a: Math.round((days.length - ups) / days.length * 100), aName: 'Down', bName: 'Up',
      dots: days.map((d) => (d.up ? `background: ${C.up}; border: 4px solid ${C.ink}` : `background: ${C.ink}; border: 4px solid ${C.ink}`)), rows: tagRow('Best day', `${best.mon} ${best.day}, up ${best.pct}`, 2.3, C.up) + tagRow('Worst day', `${worst.mon} ${worst.day}, down ${worst.pct}`, 2.45, C.down) };
  const wide = (share) => 928 * share / 100 > 300;
  return `${head(v.say)}
<div style="position: absolute; left: 72px; right: 72px; top: 624px">
<div style="font-size: 40px; font-weight: 600; color: ${SOFT}; ${an('up', 0.45, 0.8)}">${v.tag}</div>
<div style="display: flex; height: 136px; margin-top: 18px; border: 4px solid ${C.ink}; border-radius: 68px; background: ${C.ink}; overflow: hidden; transform-origin: 0 50%; font-size: 46px; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; ${an('grow', 0.6, 0.9, 'cubic-bezier(.7,0,.2,1)')}">
<div style="flex: ${v.a} 1 0; display: flex; align-items: center; justify-content: center; color: #fff"><span style="${an('fade', 0.4, 1.9, 'ease')}">${wide(v.a) ? v.aName + ' ' : ''}${v.a}%</span></div>
<div style="flex: ${100 - v.a} 1 0; display: flex; align-items: center; justify-content: center; background: ${C.up}; border-left: 4px solid ${C.ink}; color: ${C.ink}; ${an('inr', 0.6, 1.5)}"><span>${wide(100 - v.a) ? v.bName + ' ' : ''}${100 - v.a}%</span></div>
</div>
${sheet(`<div style="display: grid; grid-template-columns: repeat(10, 62px); gap: 22px; justify-content: center">${v.dots.map((st, j) => `<div style="width: 62px; height: 62px; border-radius: 50%; box-sizing: border-box; ${st}; ${an('pop', 0.35, 1.3 + j * 0.016)}"></div>`).join('')}</div>`, `margin-top: 30px; padding: 40px 0; ${an('up', 0.5, 1.1)}`)}
<div style="display: flex; flex-direction: column; gap: 22px; margin-top: 30px">${v.rows}</div>
</div>`;
}

function listScene(m) {
  const rows = rest(m).map((t, i) => `<div style="display: flex; align-items: center; gap: 24px; height: 132px; border-top: 3px solid rgba(10,10,11,.12); ${an('up', 0.4, 1 + i * 0.12)}">
<span style="display: inline-flex; align-items: center; justify-content: center; width: 64px; height: 64px; flex: none; border-radius: 50%; border: 3px solid ${C.ink}; background: ${tone(t.up)}; color: ${C.ink}">${tri(t.up, 28)}</span>
${logo(t.img, 76, '', t.sym)}<span style="font-size: ${fit(t.sym, 56, 380, 0.64)}px; font-weight: 800; letter-spacing: -0.03em; white-space: nowrap">${esc(t.sym)}</span>
<span style="margin-left: auto; font-size: 58px; font-weight: 800; letter-spacing: -0.03em; font-variant-numeric: tabular-nums">${t.pct}</span>
</div>`).join('');
  return `${head(['The rest of', { hl: 'the board', tail: '.' }])}
${sheet(`<div style="display: flex; justify-content: space-between; align-items: center; height: 92px; font-size: 38px; font-weight: 600; color: ${SOFT}"><span>Movers</span><span>24 hours</span></div>${rows}`, `position: absolute; left: 72px; right: 72px; top: 640px; padding: 8px 40px 10px; ${an('up', 0.5, 0.8)}`)}`;
}

export default {
  id: 'paper', name: 'Paper', file: 'paper', page: 'paper',
  ok: (m) => !!m.mover && m.history.length >= 14 && rest(m).length >= 3,
  subject: (m) => ({ text: m.mover.sym, value: m.mover.pct, up: m.mover.up }),
  rundown(m) {
    const s = m.sol, f = m.mover, g = m.ghost, live = g.total > 0, days = month(m), ups = days.filter((d) => d.up).length, r = rest(m);
    return timeline([
      { key: 'title', name: m.date.day, dur: 2.6 },
      { key: 'sol', name: 'SOL', dur: 3.7, line: `SOL closed at ${s.price}, ${s.up ? 'up' : 'down'} ${s.pct} on the day.`, api: ['/coins/markets', '/coins/{id}/market_chart'] },
      { key: 'mover', name: f.sym, dur: 3.9, line: `${f.sym} ${f.up ? 'led the day, up' : 'moved the most, down'} ${f.pct}.`, api: ['/coins/megafilter', '/coins/{id}'] },
      live ? { key: 'split', name: 'Ghost volume', dur: 3.8, line: `${g.dead} of the ${g.total} busiest pools are almost empty, yet ${g.pct} of the volume ran through them.`, api: ['/onchain/pools/megafilter'] }
        : { key: 'split', name: '30 days', dur: 3.8, line: `${ups} of the last ${days.length} days closed up.`, api: ['/coins/{id}/market_chart'] },
      { key: 'list', name: 'The board', dur: 3.5, line: `Behind it: ${r.slice(0, 2).map((t) => `${t.sym} ${t.up ? 'up' : 'down'} ${t.pct}`).join(', ')}.`, api: ['/coins/megafilter'] },
      { key: 'outro', name: 'Outro', dur: TOTAL - 17.5 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const k = list[i].key, opt = (ring, exit = 'x', cy = 900) => ({ cls, exit, theme: paper, under: paperGround(ring, cy) });
    if (k === 'title') return frame(list, i, m, title(m), { cls, exit: 'xz', theme: paper, under: paperGround(1, 860, true) });
    if (k === 'sol') return frame(list, i, m, solScene(m), opt(0.16));
    if (k === 'mover') return frame(list, i, m, moverScene(m), opt(0.16));
    if (k === 'split') return frame(list, i, m, splitScene(m), opt(0.16));
    if (k === 'list') return frame(list, i, m, listScene(m), opt(0.16, 'xz'));
    return frame(list, i, m, lockupEnd(`Solana, ${hl('every day', 0.9)}.`, esc(siteOf(m)), { ink: true }), opt(0.4, '', 960));
  },
  poster: (m, list) => list[2].start + 3,
  sound(m, list) {
    const at = (k) => list.find((s) => s.key === k).start, end = at('outro');
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: at('sol'), arpTo: end - 0.1, kickFrom: at('sol'), kickTo: end, kickEvery: 0.5, hatFrom: at('mover'), hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.2, gain: 0.26, low: true }, { type: 'hit', t: 0.75, gain: 0.3 },
        { type: 'chime', t: at('sol') + 0.5 }, { type: 'rows', t: at('sol') + 1.75, n: 4, scale: m.sol.d7up ? 'up' : 'down', gap: 0.15 },
        { type: 'chime', t: at('mover') + 0.6 }, { type: 'draw', t: at('mover') + 1.2, len: 1.4, rising: m.mover.up }, { type: 'rows', t: at('mover') + 1.95, n: 3, scale: 'up', gap: 0.15 },
        { type: 'chime', t: at('split') + 0.4 }, { type: 'hit', t: at('split') + 1.5, gain: 0.26, low: true }, { type: 'rows', t: at('split') + 2.3, n: 2, scale: 'flat', gap: 0.15 },
        { type: 'chime', t: at('list') + 0.5 }, { type: 'rows', t: at('list') + 1, n: rest(m).length, scale: 'down', gap: 0.12 }, { type: 'chime', t: end + 0.9 }] };
  },
};
