// Swarm: 15 seconds. Every token, new pool and venue of the day as a card adrift in space; the cards fly together
// into the Solana mark, turn solid, and the mark becomes the sign-off.
import { C, M, logo, tri, tone, spark, sol, esc } from './base.mjs';
import { an, hl, frame, timeline, siteOf } from './kit.mjs';
import '../../public/fx.js';

const FX = globalThis.RecapFX;
const TOTAL = 15, RUN = 10.6, CELL = 60, PITCH = 66, COLS = 14, FACE = 150, GX = 81, GY = 500, TOP = -1900, SPAN = 3600;
const DRIFT = 5.3, GATHER = 1.7, SOLID = 8.0, SWAP = 9.3;
// the mark on a grid: three bars, each three rows that step along by one cell; the middle bar leans the other way
const STEP = [[2, 13], [1, 12], [0, 11]];
const cells = () => [0, 1, 2].flatMap((bar) => STEP.map((_, r) => (bar === 1 ? STEP[2 - r] : STEP[r])).flatMap(([a, b], r) => Array.from({ length: b - a + 1 }, (_, i) => ({ c: a + i, r: bar * 4 + r }))));
const thin = (a, n) => (a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]));
// the same day always scatters the same way
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (iso) => [...iso].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

// what the cards are: SOL, the movers, the new pools, the venues
function deck(m) {
  const tok = (t, kind) => ({ kind, img: t.img, sym: t.sym, pts: t.pts, text: t.pct, up: t.up });
  return [tok({ ...m.sol, sym: 'SOL' }, 'sol'), ...m.gainers.map((t) => tok(t, 'up')), ...m.losers.map((t) => tok(t, 'down')),
    ...m.pools.map((p) => ({ kind: 'pool', img: p.img, sym: p.sym, big: p.buyers, note: 'buyers' })), ...m.venues.map((v) => ({ kind: 'venue', img: v.img, sym: v.name, big: v.usd, note: 'volume' }))];
}
const counts = (m) => [[m.gainers.length + m.losers.length, 'movers'], ...(m.pools.length ? [[m.pools.length + ' new', 'pools']] : [[24, 'hours']]), ...(m.venues.length ? [[m.venues.length, 'venues']] : [])];

function face(t) {
  const dark = t.kind === 'sol' || t.kind === 'pool', green = t.kind === 'up', bg = green ? C.up : dark ? '#1C1C20' : '#F4F2EC', fg = dark ? C.text : C.ink;
  const mid = t.pts ? spark(thin(t.pts, 25), 122, 42, green ? C.ink : tone(t.up), 4) : `<div style="font-size: 34px; line-height: 1; font-weight: 800; letter-spacing: -0.03em; font-variant-numeric: tabular-nums">${esc(t.big)}</div>`;
  const foot = t.pts ? `<div style="display: flex; align-items: center; gap: 7px; font-size: 27px; line-height: 1; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums"><span style="color: ${green ? C.ink : tone(t.up)}">${tri(t.up, 17)}</span><span>${t.text}</span></div>` : `<div style="font-size: 22px; line-height: 1; font-weight: 600; opacity: .62">${t.note}</div>`;
  return `<div style="position: absolute; left: 0; top: 0; width: ${FACE}px; height: ${FACE}px; transform: scale(${CELL / FACE}); transform-origin: 0 0; border-radius: 26px; background: ${bg}; color: ${fg}; padding: 14px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
<div style="display: flex; align-items: center; gap: 8px; min-width: 0">${logo(t.img, 38, '', t.sym)}<span style="font-size: 24px; line-height: 1; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(t.sym)}</span></div>
${mid}${foot}
</div>`;
}

// where every card starts: its place in the field, as an offset from its place in the grid
function layout(m) {
  const rnd = rng(seedOf(m.date.iso)), grid = cells(), n = grid.length, FC = 6, FR = Math.ceil(n / FC), slots = grid.map((_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  return grid.map((g, i) => {
    const sl = slots[i], fx = -110 + (sl % FC + 0.5 + (rnd() - 0.5) * 0.7) * (1300 / FC), fy = (Math.floor(sl / FC) + 0.5 + (rnd() - 0.5) * 0.7) * (SPAN / FR);
    const z = +(rnd() * 2 - 1).toFixed(2), gx = GX + g.c * PITCH, gy = GY + g.r * PITCH, y0 = fy - (gy + CELL / 2);
    return { gx, gy, slot: sl, k: { x: +(fx - (gx + CELL / 2)).toFixed(1), y: +(((y0 - TOP) % SPAN + SPAN) % SPAN + TOP).toFixed(1), z, r: +((rnd() - 0.5) * 10).toFixed(1), s: +(1.5 + 0.7 * (z + 1)).toFixed(2), d: +(rnd() * 0.8).toFixed(2), w: +(g.c / COLS * 0.45).toFixed(2) } };
  });
}

const word = (n, w, delay) => `<span style="display: inline-block; padding: 14px 34px 20px; border-radius: 34px; background: rgba(10,10,11,.9)">${n} ${hl(w, delay)}.</span>`;
// faint cards far behind everything, drifting through both scenes
const dust = (m, to) => { const rnd = rng(seedOf(m.date.iso) + 9); return Array.from({ length: 16 }, () => { const w = 34 + Math.round(rnd() * 26); return `<div style="position: absolute; left: ${Math.round(rnd() * 1040)}px; top: ${Math.round(rnd() * 1880)}px; ${an(to ? 'driftto' : 'drift', to ? TOTAL - RUN : RUN, 0, 'linear')}"><div style="width: ${w}px; height: ${w}px; border-radius: 8px; background: rgba(244,242,236,${(0.04 + rnd() * 0.05).toFixed(3)}); transform: rotate(${Math.round(rnd() * 30 - 15)}deg)"></div></div>`; }).join(''); };

function swarm(m, still) {
  const cards = layout(m), d = deck(m), cfg = { type: 'swarm', at: 0, drift: DRIFT, gather: GATHER, vy: 90, top: TOP, span: SPAN, tilt: -7, blur: 16, solid: SOLID, swap: SWAP, cards: cards.map((c) => c.k) };
  const caps = counts(m), slot = (DRIFT - 0.3) / caps.length;
  const html = cards.map((c) => {
    // a still has no script: it shows the field two seconds in
    const g = still ? FX.swarmAt(cfg, c.k, 2) : null, far = Math.max(0, Math.abs(c.k.z) - 0.7);
    const st = still ? `; z-index: ${20 + Math.round(c.k.z * 10)}; transform: translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px) rotate(${g.r.toFixed(2)}deg) scale(${g.s.toFixed(3)}); opacity: ${(1 - Math.max(0, -c.k.z) * 0.45).toFixed(3)}${far > 0.02 ? `; filter: blur(${(far * cfg.blur).toFixed(1)}px)` : ''}` : '';
    return `<div data-c style="position: absolute; left: ${c.gx}px; top: ${c.gy}px; width: ${CELL}px; height: ${CELL}px${st}">${face(d[c.slot % d.length])}<div data-b style="position: absolute; inset: 0; border-radius: 10px; background: ${C.up}; opacity: 0"></div></div>`;
  }).join('');
  const W = COLS * PITCH - 6, H = 11 * PITCH - 6, bar = (y, flip) => `<polygon points="${flip ? `0,${y} ${W - 132},${y} ${W},${y + 192} 132,${y + 192}` : `132,${y} ${W},${y} ${W - 132},${y + 192} 0,${y + 192}`}"/>`;
  const cap = (inner, at, dur) => `<div style="position: absolute; left: 0; right: 0; top: 1390px; z-index: 60; text-align: center; font-size: 118px; line-height: 1.1; font-weight: 800; letter-spacing: -0.04em; ${still ? '' : `opacity: 0; animation: show ${dur.toFixed(2)}s linear ${at.toFixed(2)}s both`}">${inner}</div>`;
  return `<div${still ? '' : ` data-fx='${JSON.stringify(cfg)}'`} style="position: absolute; inset: 0">
<div data-grid style="position: absolute; inset: 0">${html}</div>
<svg data-mark aria-hidden="true" viewBox="-12 -12 ${W + 24} ${H + 24}" style="position: absolute; left: ${GX - 12}px; top: ${GY - 12}px; width: ${W + 24}px; height: ${H + 24}px; opacity: 0" fill="${C.up}" stroke="${C.up}" stroke-width="20" stroke-linejoin="round">${bar(0)}${bar(264, true)}${bar(528)}</svg>
${still ? cap(word(caps[0][0], caps[0][1], 0), 0, 0) : caps.map((c, i) => cap(word(c[0], c[1], 0.3 + i * slot + 0.3), 0.3 + i * slot, slot - 0.08)).join('') + cap(word('One', 'day', SOLID - 0.1), SOLID - 0.4, RUN - SOLID + 0.1)}
</div>`;
}

function lockup(m) {
  const d = deck(m).slice(0, 12), caps = counts(m);
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center">
<div style="display: flex; align-items: center; gap: 26px; ${an('near', 0.7, 0)}"><div style="${an('pop', 0.5, 0.05)}">${sol(132, 'Solana')}</div><span style="font-size: 122px; line-height: 1; font-weight: 800; letter-spacing: -0.05em; white-space: nowrap; ${an('blurin', 0.6, 0.15, 'ease')}">Daily Recap</span></div>
<div style="margin-top: 48px; font-size: 58px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; text-wrap: balance; ${an('up', 0.5, 0.6)}">${caps.map((c) => `${c[0]} ${c[1]}.`).join(' ')} <span style="color: ${C.up}">One day.</span></div>
<div style="display: flex; justify-content: center; gap: 14px; margin-top: 48px">${d.map((t, i) => `<div style="${an('pop', 0.35, 1 + i * 0.06)}">${logo(t.img, 58, '', t.sym)}</div>`).join('')}</div>
<div style="margin-top: 48px; padding: 12px 34px; border-radius: 40px; background: ${C.up}; color: ${C.ink}; font-family: ${M}; font-size: 40px; font-weight: 600; ${an('pop', 0.45, 1.9)}">${esc(siteOf(m))}</div>
</div>`;
}

export default {
  id: 'swarm', name: 'Swarm', file: 'swarm', page: 'swarm',
  ok: (m) => m.gainers.length + m.losers.length >= 4,
  subject: (m) => ({ text: counts(m)[0][0] + ' movers', value: m.sol.pct, up: m.sol.up }),
  rundown(m) {
    const s = m.sol, f = m.mover, n = deck(m).length;
    return timeline([
      { key: 'swarm', name: 'The swarm', dur: RUN, line: `${n} cards: SOL, the movers${m.pools.length ? ', the new pools and the venues' : ''} of the day.`, api: ['/coins/megafilter', '/coins/{id}/market_chart', ...(m.pools.length ? ['/onchain/pools/megafilter', '/onchain/networks/solana/dexes'] : [])] },
      { key: 'lockup', name: 'One day', dur: TOTAL - RUN, line: `SOL ${s.up ? 'up' : 'down'} ${s.pct}${f ? `, ${f.sym} ${f.up ? 'up' : 'down'} ${f.pct}` : ''}.`, api: ['/coins/markets'] },
    ]);
  },
  scene(m, list, i, cls = '') {
    const still = cls.includes('still');
    if (list[i].key === 'swarm') return frame(list, i, m, '', { cls, exit: '', under: `<div style="position: absolute; inset: 0; isolation: isolate">${dust(m, false)}<div class="xz" style="position: absolute; inset: 0">${swarm(m, still)}</div>
<div style="position: absolute; left: 0; right: 0; top: 0; height: 250px; z-index: 70; background: linear-gradient(${C.bg} 30%, rgba(10,10,11,0))"></div><div style="position: absolute; left: 0; right: 0; bottom: 0; height: 190px; z-index: 70; background: linear-gradient(rgba(10,10,11,0), ${C.bg} 70%)"></div></div>` });
    return frame(list, i, m, lockup(m), { cls, exit: '', under: `<div style="position: absolute; inset: 0">${dust(m, true)}</div>` });
  },
  poster: () => 2,
  sound(m, list) {
    const end = list[1].start, n = counts(m).length, slot = (DRIFT - 0.3) / n;
    return { dur: TOTAL, cuts: [end], bed: { padTo: TOTAL - 1.2, arpFrom: 0.3, arpTo: DRIFT, kickFrom: SOLID, kickTo: TOTAL - 1.5, kickEvery: 0.5, hatFrom: 0.3, hatTo: DRIFT },
      cues: [{ type: 'hit', t: 0.05, gain: 0.22 }, ...Array.from({ length: n }, (_, i) => ({ type: 'chime', t: 0.6 + i * slot })), { type: 'riser', t: DRIFT, len: GATHER + 0.8 },
        { type: 'rows', t: DRIFT + 0.9, n: 10, scale: 'up', gap: 0.15 }, { type: 'hit', t: SOLID, gain: 0.3, low: true }, { type: 'count', t: SOLID, len: 0.7, rising: true },
        { type: 'hit', t: SWAP + 0.05, gain: 0.26 }, { type: 'hit', t: end + 0.02, gain: 0.3, low: true }, { type: 'rows', t: end + 1, n: 5, scale: 'up', gap: 0.12 }, { type: 'chime', t: end + 1.9 }] };
  },
};
