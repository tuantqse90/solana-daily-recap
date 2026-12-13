// Motion kit shared by every clip template: the frame, the progress chrome, masked type reveals,
// numbers that count up, and a line chart that draws with a moving head.
// Markup always holds the final state, so a still (or a browser without the player script) shows the finished frame;
// the player script drives the counting and the chart head from its own clock, which keeps renders exact.
import { C, F, M, sol, logo, geom, esc } from './base.mjs';
import '../../public/fx.js';

const FX = globalThis.RecapFX;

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

// a scene is dark by default; inkOn(colour) gives the theme for a scene that sits on a full block of colour
const DARK = { bg: C.bg, fg: C.text, soft: C.dim, mute: C.mute, seg: 'rgba(244,242,236,.2)' };
export const inkOn = (bg) => ({ bg, fg: C.ink, soft: 'rgba(10,10,11,.62)', mute: 'rgba(10,10,11,.62)', seg: 'rgba(10,10,11,.2)' });

export function chrome(list, i, m, th = DARK) {
  const segs = list.map((s, j) => `<div style="flex: ${s.dur} 1 0; height: 8px; border-radius: 4px; background: ${j < i ? th.fg : th.seg}; overflow: hidden">${j === i ? `<div style="height: 100%; width: 100%; background: ${th.fg}; animation: fill ${s.dur}s linear both"></div>` : ''}</div>`).join('');
  return `<div style="position: absolute; left: 56px; right: 56px; top: 64px; display: flex; gap: 10px">${segs}</div>
<div style="position: absolute; left: 56px; right: 56px; top: 104px; display: flex; justify-content: space-between; align-items: center">
<div style="display: flex; align-items: center; gap: 16px">${sol(48, 'Solana')}<span style="font-size: 34px; font-weight: 800; letter-spacing: -0.02em">Daily Recap</span></div>
<span style="font-family: ${M}; font-size: 30px; color: ${th.soft}">${m.date.short}</span>
</div>
<div style="position: absolute; left: 56px; right: 56px; bottom: 64px; display: flex; justify-content: space-between; align-items: center; font-size: 28px; color: ${th.mute}">
<span>Source: CoinGecko</span><span data-tc style="font-family: ${M}">${list[i].tc}</span>
</div>`;
}

// one full 1080x1920 frame. exit: how the content leaves at the end of the scene ("x" up, "xl" to the left, "xz" towards
// the camera, "" stays). theme: inkOn(colour) for a scene on a block of colour. under: full frame markup behind the chrome
// (panels of colour); over: in front of everything (a wipe).
export function frame(list, i, m, inner, { cls = '', exit = 'x', theme = DARK, under = '', over = '' } = {}) {
  const s = list[i];
  return `<div class="scene${cls ? ' ' + cls : ''}" data-scene="${s.key}" style="--d: ${s.dur}s; width: 1080px; height: 1920px; position: relative; overflow: hidden; background: ${theme.bg}; color: ${theme.fg}; font-family: ${F}; font-size: 16px; line-height: 1.3; text-align: left">
${under}${chrome(list, i, m, theme)}
<div${exit ? ` class="${exit}"` : ''} style="position: absolute; inset: 0">
${inner}
</div>${over}
</div>`;
}
// the closing card every clip ends on
export const endCard = (a, b) => `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 56px">
<div style="${an('pop', 0.5, 0.05)}; align-self: flex-start">${sol(150, 'Solana')}</div>
<h2 style="margin: 0; font-size: 190px; line-height: .88; font-weight: 900; letter-spacing: -0.055em">${rv(a, 0.1)}${rv(`<span style="color: ${C.up}">${b}</span>`, 0.2)}</h2>
</div>`;
/* motion for the newer templates */
// a block of colour that covers the frame on the first frame of a scene and leaves upward: a hard, bright cut
export const wipe = (color, delay = 0, dur = 0.5) => `<div style="position: absolute; inset: 0; z-index: 6; background: ${color}; transform: translateY(-101%); ${an('wipe', dur, delay, 'cubic-bezier(.7,0,.2,1)')}"></div>`;
// type that lands letter by letter, each one tipping up from the floor
export const letters = (text, delay = 0, step = 0.035, dur = 0.55) => `<span style="display: inline-block; perspective: 700px; white-space: nowrap">${[...String(text)].map((ch, i) => (ch === ' ' ? ' ' : `<span style="display: inline-block; transform-origin: 50% 100%; ${an('ltr', dur, delay + i * step)}">${esc(ch)}</span>`)).join('')}</span>`;
// a number whose digits roll into place like a counter wheel; everything that is not a digit stands still
export function odo(text, at = 0, dur = 1.1, spins = 1) {
  let k = 0;
  return `<span style="display: inline-flex; height: 1em; line-height: 1; overflow: hidden; font-variant-numeric: tabular-nums">${[...String(text)].map((ch) => {
    if (!/\d/.test(ch)) return `<span>${esc(ch)}</span>`;
    const n = spins * 10 + +ch;
    return `<span style="display: inline-block; height: 1em; overflow: hidden"><span style="display: block; transform: translateY(-${n}em); ${an('roll', dur, at + k++ * 0.08, 'cubic-bezier(.16,.84,.24,1)')}">${Array.from({ length: n + 1 }, (_, i) => i % 10).join('<br>')}</span></span>`;
  }).join('')}</span>`;
}

// The race chart: percent change of each token through its last 24 hours. While playing, every line grows behind its head,
// the head carries the token's logo and live change, and the scale opens as the field spreads (public/fx.js holds the math).
// tokens: [{ sym, img, pts, chg, up }]. opts.live: selectors of elements outside the chart that follow the race.
export function raceChart(tokens, w, h, { at = 0.4, dur = 8, r = 250, gap = 82, min = 2, id = 'race' } = {}) {
  const n = 49, at2 = (pts, x) => { const a = Math.floor(x), b = Math.min(pts.length - 1, a + 1); return pts[a] + (pts[b] - pts[a]) * (x - a); };
  // the path is the token's own, pinned at the end to the 24 hour change the API reports, so every clip shows one number
  const series = tokens.map((t) => { const raw = Array.from({ length: n }, (_, i) => (at2(t.pts, i / (n - 1) * (t.pts.length - 1)) / t.pts[0] - 1) * 100), drift = t.chg - raw[n - 1]; return { v: raw.map((x, i) => +(x + drift * i / (n - 1)).toFixed(3)) }; });
  const cfg = { type: 'race', id, at, dur, w, h, r, t: 24, b: 24, gap, min, n, series }, g = FX.raceAt(cfg, n - 1), W = w - r;
  const col = (v) => (v >= 0 ? C.up : C.down), top = g.order[0], last = g.order[g.order.length - 1];
  // the leader and the last get the full line, the field between them a quieter one
  const weight = (j) => (j === top || j === last ? { sw: 8, op: 1 } : { sw: 5, op: 0.5 });
  const svg = tokens.map((t, j) => `<polyline data-l points="${g.lines[j]}" fill="none" stroke="${col(g.now[j])}" stroke-width="${weight(j).sw}" stroke-opacity="${weight(j).op}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')
    + tokens.map((t, j) => `<line data-k x1="${g.hx.toFixed(1)}" y1="${g.headY[j].toFixed(1)}" x2="${(g.hx + 30).toFixed(1)}" y2="${g.tagY[j].toFixed(1)}" stroke="${col(g.now[j])}" stroke-width="2" stroke-opacity=".45"/>`).join('')
    + tokens.map((t, j) => `<circle data-d cx="${g.hx.toFixed(1)}" cy="${g.headY[j].toFixed(1)}" r="${j === top || j === last ? 13 : 9}" fill="${col(g.now[j])}"/>`).join('');
  const tags = tokens.map((t, j) => `<div data-t style="position: absolute; left: 0; top: 0; height: 64px; margin-top: -32px; display: flex; align-items: center; gap: 12px; transform: translate(${(g.hx + 30).toFixed(1)}px, ${g.tagY[j].toFixed(1)}px)">${logo(t.img, 60, '', t.sym)}<div style="display: flex; flex-direction: column; line-height: 1.05"><span style="font-size: 25px; font-weight: 700; color: ${C.dim}; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(t.sym)}</span><span data-v style="font-size: 31px; font-weight: 800; font-variant-numeric: tabular-nums; color: ${col(g.now[j])}">${Math.abs(g.now[j]).toFixed(1)}%</span></div></div>`).join('');
  return `<div data-fx='${esc(JSON.stringify(cfg))}' style="position: relative; width: ${w}px; height: ${h}px; ${an('fade', 0.5, Math.max(0, at - 0.3), 'ease')}">
<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" style="position: absolute; inset: 0; width: ${w}px; height: ${h}px; overflow: visible">
<line data-zero x1="0" x2="${W}" y1="${g.zeroY.toFixed(1)}" y2="${g.zeroY.toFixed(1)}" stroke="${C.mute}" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round"/>
${svg}
</svg>
${tags}
</div>`;
}

/* the light, explainer look: paper ground, ink type, a key phrase in a box of colour, outlined cards */
export const PAPER = '#F4F2EC';
export const paper = { bg: PAPER, fg: C.ink, soft: 'rgba(10,10,11,.6)', mute: 'rgba(10,10,11,.6)', seg: 'rgba(10,10,11,.18)' };
// a phrase in a box of colour that sweeps in behind it
export const hl = (text, delay = 0, color = C.up) => `<span style="position: relative; display: inline-block; padding: 0 .16em; margin: 0 .03em; white-space: nowrap"><span style="position: absolute; inset: .04em 0 0; border-radius: .14em; background: ${color}; transform-origin: 0 50%; ${an('grow', 0.4, delay, 'cubic-bezier(.7,0,.2,1)')}"></span><span style="position: relative; color: ${C.ink}">${text}</span></span>`;
// a marker stroke through the lower half of a phrase
export const marker = (text, delay = 0, color = C.up) => `<span style="position: relative; display: inline-block; white-space: nowrap"><span style="position: absolute; left: -.08em; right: -.08em; top: 52%; bottom: 2%; border-radius: .12em; background: ${color}; transform-origin: 0 50%; ${an('grow', 0.5, delay, 'cubic-bezier(.7,0,.2,1)')}"></span><span style="position: relative">${text}</span></span>`;
// a sentence whose words come out of a blur one after the other. parts: plain strings, or { hl: 'phrase', color, tail: '.' } for a boxed phrase
export function say(parts, delay = 0, step = 0.07) {
  let t = delay;
  return parts.map((p) => {
    if (typeof p === 'string') return p.split(' ').filter(Boolean).map((w) => { const h = `<span style="display: inline-block; ${an('blurin', 0.5, t, 'ease')}">${esc(w)}</span>`; t += step; return h; }).join(' ');
    const h = `<span style="display: inline-block; white-space: nowrap; ${an('blurin', 0.5, t, 'ease')}">${hl(esc(p.hl), t + 0.25, p.color || C.up)}${esc(p.tail || '')}</span>`;
    t += step * 2;
    return h;
  }).join(' ');
}
// the ground of a light scene: a dotted grid and rings around the middle; `ring` is how strong the thick ring is (0 to 1)
export const paperGround = (ring = 0.2, cy = 900, pop = false) => `<div style="position: absolute; inset: 0; background-image: radial-gradient(rgba(10,10,11,.13) 2px, transparent 2.4px); background-size: 30px 30px"></div>
<svg aria-hidden="true" viewBox="0 0 1080 1920" style="position: absolute; inset: 0; width: 1080px; height: 1920px">
<circle cx="540" cy="${cy}" r="640" fill="none" stroke="rgba(10,10,11,.12)" stroke-width="2" stroke-dasharray="3 9"/>
<circle cx="540" cy="${cy}" r="470" fill="none" stroke="rgba(10,10,11,.14)" stroke-width="2"/>
<circle cx="540" cy="${cy}" r="300" fill="none" stroke="${C.up}" stroke-opacity="${ring}" stroke-width="58"${pop ? ` style="transform-origin: 540px ${cy}px; ${an('pop', 0.6, 0)}"` : ''}/>
<circle cx="540" cy="${cy}" r="150" fill="none" stroke="rgba(10,10,11,.1)" stroke-width="2"/>
</svg>`;
// an outlined card and a chip, the two shapes every diagram of a light scene is made of
export const sheet = (inner, style = '') => `<div style="background: #fff; border: 4px solid ${C.ink}; border-radius: 32px; box-sizing: border-box; ${style}">${inner}</div>`;
export const chip = (inner, color = C.up, size = 44) => `<span style="display: inline-flex; align-items: center; gap: ${Math.round(size * 0.22)}px; padding: ${Math.round(size * 0.18)}px ${Math.round(size * 0.42)}px; border: 3px solid ${C.ink}; border-radius: ${Math.round(size * 0.42)}px; background: ${color}; color: ${C.ink}; font-size: ${size}px; line-height: 1.1; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; white-space: nowrap">${inner}</span>`;
// the closing lockup of a light or dark scene: the mark, the name, one line, a pill
export const lockupEnd = (line, pill, { ink = false, at = 0.1 } = {}) => `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center">
<div style="display: flex; align-items: center; gap: 26px; ${an('near', 0.6, at)}"><div style="${an('pop', 0.5, at)}">${sol(132, 'Solana')}</div><span style="font-size: 122px; line-height: 1; font-weight: 800; letter-spacing: -0.05em; white-space: nowrap; ${an('blurin', 0.6, at + 0.1, 'ease')}">Daily Recap</span></div>
<div style="margin-top: 44px; font-size: 62px; font-weight: 700; letter-spacing: -0.02em; ${an('up', 0.5, at + 0.5)}">${line}</div>
<div style="margin-top: 40px; padding: 12px 34px; border-radius: 40px; background: ${C.up}; color: ${C.ink}; border: ${ink ? `3px solid ${C.ink}` : '0'}; font-family: ${M}; font-size: 40px; font-weight: 600; ${an('pop', 0.45, at + 0.9)}">${pill}</div>
</div>`;

// where the recap lives, as its thread signs off; a day built without a site address shows its date instead
export const siteOf = (m) => { const x = /https?:\/\/([^\s/]+)/.exec(m.thread.map((t) => t.text).join('\n')); return x ? x[1] : m.date.short; };
// a row of a light diagram: a tag and what it says
export const tagRow = (tag, text, delay = 0, color = C.ink) => `<div style="display: flex; align-items: center; gap: 28px; height: 116px; padding: 0 28px; background: #fff; border: 4px solid ${C.ink}; border-radius: 30px; box-sizing: border-box; ${an('up', 0.45, delay)}"><span style="padding: 8px 22px; border-radius: 16px; background: ${color}; color: ${color === C.ink ? '#fff' : C.ink}; font-size: 34px; font-weight: 700; white-space: nowrap">${tag}</span><span style="font-size: 50px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; white-space: nowrap">${text}</span></div>`;

// lays scenes end to end and stamps start times and timecodes
export function timeline(list) {
  let acc = 0;
  for (const s of list) { s.start = acc; s.tc = tc(acc); s.line = s.line || ''; s.api = s.api || []; acc = +(acc + s.dur).toFixed(2); }
  return list;
}
