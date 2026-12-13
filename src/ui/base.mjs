// Shared tokens, small markup helpers and the page shell.
export const C = { bg: '#0A0A0B', panel: '#131316', line: '#26262A', text: '#F4F2EC', dim: '#A3A19A', mute: '#8A8882', up: '#14F195', down: '#FF6B4A', ink: '#0A0A0B' };
export const F = "'Geist', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const M = "'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace";
// pages run edge to edge: the gutter grows a little with the screen, the content takes the rest
export const WRAP = 'padding-left: clamp(20px, 3vw, 56px); padding-right: clamp(20px, 3vw, 56px)';

// pages live at different depths; every local URL is written relative to the site root and prefixed with BASE
let BASE = '';
export const setBase = (b) => (BASE = b);
export const url = (p) => (/^(https?:|data:|#)/.test(p) ? p : BASE + p);
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// token logo, or its first letter on a plain disc when the source has no image
export const logo = (img, size, alt = '', name = '') => img
  ? `<img src="${url(img)}" alt="${esc(alt)}" width="${size}" height="${size}" style="width: ${size}px; height: ${size}px; border-radius: 50%; object-fit: cover; flex: none; background: #1C1C20">`
  : `<span aria-hidden="true" style="width: ${size}px; height: ${size}px; border-radius: 50%; flex: none; background: #1C1C20; color: ${C.dim}; display: inline-flex; align-items: center; justify-content: center; font-size: ${Math.round(size * 0.42)}px; font-weight: 700">${esc((name || alt || '?').slice(0, 1).toUpperCase())}</span>`;
export const sol = (size, alt = '') => logo('img/sol.png', size, alt);

// direction mark: shape and colour both carry up or down, so the number itself stays unsigned
export const tri = (up, size) => `<svg role="img" aria-label="${up ? 'up' : 'down'}" viewBox="0 0 10 10" style="width: ${size}px; height: ${size}px; flex: none; display: block"><path d="${up ? 'M5 1.2 9.4 8.8H.6Z' : 'M5 8.8.6 1.2h8.8Z'}" fill="currentColor"/></svg>`;
export const chg = (up, text, size, weight = 700, extra = '') => `<span style="display: inline-flex; align-items: center; gap: ${Math.max(3, Math.round(size * 0.22))}px; color: ${up ? C.up : C.down}; font-size: ${size}px; font-weight: ${weight}; font-variant-numeric: tabular-nums; white-space: nowrap; ${extra}">${tri(up, Math.round(size * 0.5))}<span>${text}</span></span>`;
export const tone = (up) => (up ? C.up : C.down);

export function geom(pts, w, h, pad = 3) {
  if (!pts || pts.length < 2) pts = [1, 1];
  const mn = Math.min(...pts), mx = Math.max(...pts), r = mx - mn || 1;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, pad + (1 - (p - mn) / r) * (h - pad * 2)]);
  const d = xy.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('');
  return { d, area: d + `L${w} ${h}L0 ${h}Z`, end: xy[xy.length - 1] };
}
export function spark(pts, w, h, color, sw = 2) {
  const g = geom(pts, w, h, sw);
  return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" style="width: ${w}px; height: ${h}px; flex: none; display: block"><path d="${g.d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
// fluid chart: stretches to its box, stroke keeps its weight, end dot is a positioned element
export function chart(pts, height, color, label, attrs = '') {
  const g = geom(pts, 1000, 300, 8), y = (g.end[1] / 300 * 100).toFixed(1);
  return `<div ${attrs} style="position: relative; height: ${height}px">
<svg role="img" aria-label="${esc(label)}" viewBox="0 0 1000 300" preserveAspectRatio="none" style="position: absolute; inset: 0; width: 100%; height: 100%; display: block"><path d="${g.area}" fill="${color}" fill-opacity=".1"/><path d="${g.d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
<div style="position: absolute; right: -5px; top: calc(${y}% - 5px); width: 10px; height: 10px; border-radius: 50%; background: ${color}"></div>
</div>`;
}

const svg = (s, inner) => `<svg aria-hidden="true" viewBox="0 0 24 24" style="width: ${s}px; height: ${s}px; display: block; flex: none">${inner}</svg>`;
const stroke = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
export const ico = {
  play: (s) => svg(s, '<path d="M8 5.2v13.6a.6.6 0 0 0 .9.5l11-6.8a.6.6 0 0 0 0-1L8.9 4.7a.6.6 0 0 0-.9.5Z" fill="currentColor"/>'),
  pause: (s) => svg(s, '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>'),
  prev: (s) => svg(s, `<path d="M14.5 5.5 8 12l6.5 6.5" ${stroke}/>`),
  next: (s) => svg(s, `<path d="M9.5 5.5 16 12l-6.5 6.5" ${stroke}/>`),
  copy: (s) => svg(s, '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 5.5v-.2A1.8 1.8 0 0 0 13.7 3.5H6.3A1.8 1.8 0 0 0 4.5 5.3v7.4a1.8 1.8 0 0 0 1.8 1.8h.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  down: (s) => svg(s, `<path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19.5h14" ${stroke}/>`),
  check: (s) => svg(s, '<path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  sound: (s) => svg(s, `<path d="M4.5 9.5v5h3.2l4.3 3.6V5.9L7.7 9.5H4.5Z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" ${stroke}/>`),
  mute: (s) => svg(s, `<path d="M4.5 9.5v5h3.2l4.3 3.6V5.9L7.7 9.5H4.5Z" fill="currentColor"/><path d="m16 9.5 5 5m0-5-5 5" ${stroke}/>`),
};
// a button that copies text and shows a check for a moment (wired up in app.js)
export const copyBtn = (text, inner, style, label = '') => `<button type="button" data-copy="${esc(text)}"${label ? ` aria-label="${esc(label)}"` : ''} style="${style}"><span class="c0" style="display: inline-flex; align-items: center; gap: 10px">${inner}</span><span class="c1" style="display: none; align-items: center; gap: 10px">${ico.check(18)}${label ? '' : '<span>Copied</span>'}</span></button>`;

export const lockup = (size = 18, href = 'index.html') => `<a href="${url(href)}" style="display: inline-flex; align-items: center; gap: ${Math.round(size * 0.5)}px; min-height: 44px">${sol(Math.round(size * 1.35), 'Solana')}<span style="font-size: ${size}px; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap">Daily Recap</span></a>`;

// site header. watch = { href, len }: the clip the Watch button plays and how long it runs
export function header(active, watch) {
  const nav = [['Today', 'index.html'], ['History', 'history/'], ['Embed', 'embed/']]
    .map(([n, h]) => `<a class="lk" href="${url(h)}"${n === active ? ' aria-current="page"' : ''} style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; font-size: 15px; font-weight: 600; color: ${n === active ? C.text : C.dim}">${n}</a>`).join('');
  return `<header class="hd" style="${WRAP}; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 24px; padding-top: 16px; padding-bottom: 16px">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 32px">${lockup(18)}
<nav aria-label="Main" style="display: flex; flex-wrap: wrap; gap: 4px">${nav}</nav></div>
<a href="${watch.href}" style="display: inline-flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 18px; border-radius: 22px; background: ${C.up}; color: ${C.ink}; font-size: 15px; font-weight: 700">${ico.play(16)}<span>Watch</span><span style="font-family: ${M}; font-weight: 500">${watch.len}</span></a>
</header>`;
}
export const footer = (m) => `<footer style="${WRAP}; margin-top: 96px"><div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; padding: 20px 0 40px; border-top: 1px solid ${C.line}; font-size: 14px; color: ${C.dim}">
<a class="lk" href="https://www.coingecko.com/en/api" rel="noopener" style="display: inline-flex; align-items: center; min-height: 44px">Powered by CoinGecko API</a>
<a class="lk" href="${url(`d/${m.date.iso}/recap.json`)}" style="display: inline-flex; align-items: center; min-height: 44px; font-family: ${M}">${m.backfill ? 'Rebuilt from price history, ' : 'Snapshot '}${m.date.time}</a>
</div></footer>`;

export const kv = (label, value) => `<div style="display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 15px 0; border-top: 1px solid ${C.line}"><dt style="font-size: 15px; color: ${C.dim}">${label}</dt><dd style="margin: 0; font-family: ${M}; font-size: 16px; font-variant-numeric: tabular-nums">${value}</dd></div>`;
export const root = (inner) => `<div class="root" style="background: ${C.bg}; color: ${C.text}; font-family: ${F}; font-size: 16px; line-height: 1.4; min-height: calc(100vh / var(--z, 1))">
${inner}
</div>`;

// full HTML document
export function doc({ title, desc = '', body, image = '', path = '', siteUrl = '', scripts = true, head = '' }) {
  const abs = (p) => (siteUrl ? siteUrl.replace(/\/$/, '') + '/' + p : '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">${siteUrl ? `\n<meta property="og:url" content="${esc(abs(path))}">` : ''}${image && siteUrl ? `\n<meta property="og:image" content="${esc(abs(image))}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="${C.bg}">
<link rel="icon" href="${url('img/sol.png')}">
<link rel="preload" href="${url('fonts/geist-latin.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${url('site.css')}">
${head}</head>
<body>
${body}
${scripts ? `<script src="${url('fx.js')}" defer></script>
<script src="${url('app.js')}" defer></script>` : ''}
</body>
</html>
`;
}
