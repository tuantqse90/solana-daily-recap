// Motion kit shared by every clip template: the frame, the progress chrome, masked type reveals,
// numbers that count up, and a line chart that draws with a moving head.
// Markup always holds the final state, so a still (or a browser without the player script) shows the finished frame;
// the player script drives the counting and the chart head from its own clock, which keeps renders exact.
import { C, F, M, sol, geom, esc } from './base.mjs';

export const EASE = 'cubic-bezier(.2,.8,.2,1)';
export const an = (name, dur, delay = 0, ease = EASE) => `animation: ${name} ${dur}s ${ease} ${delay.toFixed(2)}s both`;
export const tc = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
// big type shrinks a step when it runs long, so a 4 digit percent or a long ticker still fits the frame
export const fit = (text, size, room, k = 0.56) => Math.min(size, Math.floor(room / (String(text).length * k)));

// a line of type that rises out of a mask
export const rv = (html, delay = 0, dur = 0.8) => `<span class="rv"><span style="${an('rise', dur, delay)}">${html}</span></span>`;

// a formatted number ("$459M", "1,005%", "12,684") that counts up from zero when its scene plays
export function num(text, at = 0, dur = 1.1) {
  const s = String(text), x = /^([^\d]*)([\d,]*\.?\d+)(.*)$/.exec(s);
  if (!x) return esc(s);
  return `<span data-count="${x[2].replace(/,/g, '')}" data-dec="${(x[2].split('.')[1] || '').length}" data-pre="${esc(x[1])}" data-suf="${esc(x[3])}" data-at="${at}" data-dur="${dur}">${esc(s)}</span>`;
}

export const stat = (label, value, delay) => `<div style="display: flex; flex-direction: column; gap: 6px; ${an('up', 0.6, delay)}"><span style="font-size: 34px; color: ${C.dim}">${label}</span>${value}</div>`;
export const big = (text, size = 72) => `<span style="font-size: ${size}px; font-weight: 800; letter-spacing: -0.03em; font-variant-numeric: tabular-nums">${text}</span>`;
export const caption = (text) => `<p style="position: absolute; left: 72px; right: 72px; bottom: 150px; margin: 0; font-size: 46px; line-height: 1.2; font-weight: 600; letter-spacing: -0.01em; text-wrap: balance; ${an('up', 0.6, 0.5)}">${esc(text)}</p>`;
export const body = (inner, top = 236) => `<div style="position: absolute; left: 72px; right: 72px; top: ${top}px; display: flex; flex-direction: column">${inner}</div>`;

let uid = 0;
// line chart, w x h px. While playing, the line draws left to right behind a head dot, the area follows it,
// and the element matched by `tip` shows the value under the head. `end` is the text the tip settles on.
export function lineChart(pts, w, h, color, label, { at = 0.3, dur = 1.4, tip = '', end = '', rules = 3 } = {}) {
  const g = geom(pts, w, h, 18), id = 'c' + (++uid);
  const grid = Array.from({ length: rules }, (_, i) => { const y = (h * (i + 0.5) / rules).toFixed(1); return `<line x1="0" x2="${w}" y1="${y}" y2="${y}" stroke="${C.line}" stroke-width="2"/>`; }).join('');
  const cfg = { at, dur, w, h, pad: 18, pts: pts.map((p) => +p.toPrecision(6)), tip, end };
  return `<div data-chart='${esc(JSON.stringify(cfg))}' style="width: ${w}px; height: ${h}px">
<svg role="img" aria-label="${esc(label)}" viewBox="0 0 ${w} ${h}" style="width: ${w}px; height: ${h}px; display: block; overflow: visible">
<defs><clipPath id="${id}"><rect data-clip x="0" y="0" width="${w}" height="${h}"/></clipPath></defs>
<g style="${an('fade', 0.5, Math.max(0, at - 0.1), 'ease')}">${grid}</g>
<path d="${g.area}" fill="${color}" fill-opacity=".12" clip-path="url(#${id})"/>
<path data-line d="${g.d}" pathLength="1" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1 2" stroke-dashoffset="0"/>
<circle data-head cx="${g.end[0].toFixed(1)}" cy="${g.end[1].toFixed(1)}" r="15" fill="${color}"/>
</svg>
</div>`;
}
export const range = (lo, hi, delay = 0) => `<div style="display: flex; justify-content: space-between; margin-top: 14px; font-family: ${M}; font-size: 30px; color: ${C.mute}; ${an('fade', 0.6, delay, 'ease')}"><span>Low ${lo}</span><span>High ${hi}</span></div>`;

export function chrome(list, i, m) {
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

// one full 1080x1920 frame. exit: how the content leaves at the end of the scene ("x" up, "xl" to the left, "" stays)
export function frame(list, i, m, inner, { cls = '', exit = 'x' } = {}) {
  const s = list[i];
  return `<div class="scene${cls ? ' ' + cls : ''}" data-scene="${s.key}" style="--d: ${s.dur}s; width: 1080px; height: 1920px; position: relative; overflow: hidden; background: ${C.bg}; color: ${C.text}; font-family: ${F}; font-size: 16px; line-height: 1.3; text-align: left">
${chrome(list, i, m)}
<div${exit ? ` class="${exit}"` : ''} style="position: absolute; inset: 0">
${inner}
</div>
</div>`;
}
// the closing card every clip ends on
export const endCard = (a, b) => `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 56px">
<div style="${an('pop', 0.5, 0.05)}; align-self: flex-start">${sol(150, 'Solana')}</div>
<h2 style="margin: 0; font-size: 190px; line-height: .88; font-weight: 900; letter-spacing: -0.055em">${rv(a, 0.1)}${rv(`<span style="color: ${C.up}">${b}</span>`, 0.2)}</h2>
</div>`;
// lays scenes end to end and stamps start times and timecodes
export function timeline(list) {
  let acc = 0;
  for (const s of list) { s.start = acc; s.tc = tc(acc); s.line = s.line || ''; s.api = s.api || []; acc = +(acc + s.dur).toFixed(2); }
  return list;
}
