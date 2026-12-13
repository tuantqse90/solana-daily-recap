// Every page of the site, as functions of the day's recap.
import { C, F, M, WRAP, url, esc, logo, sol, tri, chg, tone, geom, spark, chart, ico, copyBtn, lockup, header, footer, kv, root } from './base.mjs';
import { CLIPS, clipsOf, mainClip, clipById, files, lengthLabel, mini, fluid, stage } from './clips.mjs';

const H1 = 'margin: 0; font-size: clamp(56px, 7vw, 96px); line-height: .92; font-weight: 900; letter-spacing: -0.035em';
const H2 = 'margin: 0 0 20px; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.035em';
const CTA = `display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 0 24px; border-radius: 26px; background: ${C.up}; color: ${C.ink}; font-size: 16px; font-weight: 700`;
const GHOSTBTN = `display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 0 24px; border-radius: 26px; border: 1px solid ${C.line}; font-size: 16px; font-weight: 600`;
const day = (m, file = '') => `d/${m.date.iso}/${file}`;
const watch = (m, c = mainClip(m), at = 0) => url(day(m, files(c).watch)) + (at ? '#t=' + at : '');
const hd = (active, m) => header(active, { href: watch(m), len: lengthLabel(m, mainClip(m)) });
const seg = (label, attrs, on) => `<button type="button" ${attrs} aria-pressed="${on}" class="seg" style="flex: none; min-height: 44px; padding: 0 18px; border-radius: 22px; font-size: 14px; font-weight: 600; white-space: nowrap">${label}</button>`;
const segWrap = (label, inner, extra = '') => `<div role="group" aria-label="${label}" style="display: inline-flex; max-width: 100%; overflow-x: auto; scrollbar-width: none; gap: 4px; padding: 4px; border-radius: 26px; background: ${C.panel}; ${extra}">${inner}</div>`;
const playMark = (text, size = 16) => `<span style="display: inline-flex; align-items: center; gap: 8px; min-width: 0; font-size: ${size}px; font-weight: 700"><span style="color: ${C.up}; flex: none">${ico.play(Math.round(size * 0.8))}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${text}</span></span>`;
// what a clip is about, in a few words
// what a clip is about, under its still: each template names its own subject
const subject = (m, c) => { const x = c.subject(m); return `<span>${esc(x.text)}</span>` + (x.arrow === false ? `<span style="color: ${x.up ? C.up : C.down}; font-weight: 700">${x.value}</span>` : chg(x.up, x.value, 14)); };
// a clip as a card: a still of its poster frame, then its name and length
const clipCard = (m, c) => `<a class="clip" href="${watch(m, c)}" aria-label="Play ${c.name}, ${m.date.short}" style="min-width: 0">
<div style="border-radius: 18px; overflow: hidden; border: 1px solid ${C.line}">${fluid(m, c)}</div>
<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 12px">${playMark(c.name)}<span style="font-family: ${M}; font-size: 14px; color: ${C.dim}">${lengthLabel(m, c)}</span></div>
</a>`;

/* ---------- Today ---------- */
const sec = (title, m, at, right = '') => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px"><h2 style="margin: 0; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.035em">${title}</h2>${right || (at ? `<a class="lk" href="${watch(m, clipById('daily'), at.start)}" aria-label="Play from ${at.tc}" style="display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-family: ${M}; font-size: 14px; color: ${C.dim}">${ico.play(12)}<span>${at.tc}</span></a>` : '')}</div>`;

function moverRow(t, href = '') {
  const inner = `${logo(t.img, 40, '', t.sym)}<div style="flex: 1; min-width: 0"><div style="font-size: 16px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(t.sym)}</div><div style="font-size: 13px; color: ${C.dim}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${t.name.toUpperCase() === t.sym ? t.cap + ' cap' : esc(t.name)}</div></div>${spark(t.pts, 72, 28, tone(t.up))}<div style="width: 88px; display: flex; flex-direction: column; align-items: flex-end; gap: 2px">${chg(t.up, t.pct, 17)}<span style="font-family: ${M}; font-size: 13px; color: ${C.mute}">${t.price}</span></div>`;
  const st = `display: flex; align-items: center; gap: 14px; min-height: 68px; border-top: 1px solid ${C.line}`;
  return href ? `<a href="${href}" style="${st}">${inner}</a>` : `<div style="${st}">${inner}</div>`;
}
const moverList = (name, list, m, storyUrl) => `<div><h3 style="margin: 0 0 12px; font-size: 18px; font-weight: 700">${name}</h3>
${list.length ? list.map((t) => moverRow(t, m.mover && t.id === m.mover.id ? storyUrl : '')).join('\n') : `<div style="min-height: 68px; display: flex; align-items: center; border-top: 1px solid ${C.line}; color: ${C.dim}">None today</div>`}
</div>`;

const ghostDots = (g, cols, gap, ring, up = C.up, down = C.down) => `<div role="img" aria-label="${g.dead} of the ${g.total} busiest pools are drained" style="display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: ${gap}">${g.cells.map((live) => `<div style="aspect-ratio: 1; border-radius: 50%; ${live ? `background: ${up}` : `border: ${ring}px solid ${down}`}"></div>`).join('')}</div>`;
const ghostLegend = () => `<div style="display: flex; flex-wrap: wrap; gap: 8px 24px; font-size: 14px; color: ${C.dim}"><span style="display: inline-flex; align-items: center; gap: 8px"><span style="width: 12px; height: 12px; border-radius: 50%; background: ${C.up}"></span>Has liquidity</span><span style="display: inline-flex; align-items: center; gap: 8px"><span style="width: 12px; height: 12px; border-radius: 50%; border: 2px solid ${C.down}"></span>Drained</span></div>`;

function poolsTable(m) {
  const th = (t, w, a = 'right') => `<th scope="col" style="width: ${w}%; text-align: ${a}; padding: 0 0 12px; font-size: 13px; font-weight: 500; color: ${C.dim}; border-bottom: 1px solid ${C.line}">${t}</th>`;
  const td = (t) => `<td style="text-align: right; padding: 14px 0; border-bottom: 1px solid ${C.line}; font-family: ${M}; font-variant-numeric: tabular-nums">${t}</td>`;
  return `<div style="overflow-x: auto"><table class="t" style="width: 100%; min-width: 760px; font-size: 15px">
<thead><tr>${th('Pool', 30, 'left')}${th('Venue', 14, 'left')}${th('Age', 9)}${th('Liquidity', 12)}${th('Volume', 12)}${th('Buyers', 12)}${th('24h', 11)}</tr></thead>
<tbody>
${m.pools.map((p) => `<tr><th scope="row" style="text-align: left; font-weight: 400; padding: 14px 0; border-bottom: 1px solid ${C.line}"><a class="lk" href="https://www.geckoterminal.com/solana/pools/${esc(p.address)}" rel="noopener" style="display: flex; align-items: center; gap: 12px">${logo(p.img, 36, '', p.sym)}<div style="min-width: 0"><div style="font-weight: 700">${esc(p.sym)}</div><div style="font-size: 13px; color: ${C.dim}">${esc(p.name)}</div></div></a></th><td style="text-align: left; padding: 14px 0; border-bottom: 1px solid ${C.line}; color: ${C.dim}">${esc(p.dex)}</td>${td(p.age)}${td(p.liq)}${td(p.vol)}${td(p.buyers)}<td style="padding: 14px 0; border-bottom: 1px solid ${C.line}"><div style="display: flex; justify-content: flex-end">${chg(p.up, p.pct, 15)}</div></td></tr>`).join('\n')}
</tbody>
</table></div>`;
}

export function today(m) {
  const s = m.sol, f = m.mover, g = m.ghost, L = m.lead, daily = clipById('daily'), list = daily.ok(m) ? daily.rundown(m) : [], at = (k) => list.find((x) => x.key === k);
  // a day rebuilt from price history has no story page: its mover links to the Spotlight clip instead
  const storyUrl = f && !m.backfill ? url(day(m, 'story.html')) : f ? watch(m, clipById('spotlight')) : '';
  const jump = { pulse: '#pulse', gainers: '#movers', mover: storyUrl, losers: '#movers', ghost: '#ghost', pools: '#pools' };
  const run = list.filter((x) => jump[x.key]).map((x) => `<a class="lk" href="${jump[x.key]}" style="flex: ${x.dur} 1 120px; min-height: 64px; display: flex; flex-direction: column; gap: 2px; padding-top: 12px; border-top: 3px solid ${C.line}"><span style="font-family: ${M}; font-size: 13px; color: ${C.dim}">${x.tc}</span><span style="font-size: 16px; font-weight: 600">${esc(x.name)}</span></a>`).join('');
  const bigCol = L.tone === 'up' ? C.up : C.down, clips = clipsOf(m);
  return root(`${hd(m.latest ? 'Today' : '', m)}
<main>
<section style="${WRAP}; display: flex; flex-wrap: wrap; align-items: center; gap: 48px 64px; padding-top: 40px">
<div style="flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start">
<div style="display: flex; flex-wrap: wrap; gap: 4px 16px; font-family: ${M}; font-size: 15px; color: ${C.dim}"><span>${m.date.short}</span><span>${m.date.time}</span>${m.backfill ? '<span>Rebuilt from price history</span>' : ''}</div>
<h1 style="margin: 24px 0 0; font-size: clamp(44px, 6vw, 84px); line-height: 1; font-weight: 800; letter-spacing: -0.04em">${esc(L.title)}</h1>
<div style="margin-top: 12px; display: flex; align-items: center; gap: .08em; font-size: clamp(${L.big.length > 4 ? 92 : 132}px, ${L.big.length > 4 ? 14 : 20}vw, ${L.big.length > 4 ? 200 : 280}px); line-height: .84; font-weight: 900; letter-spacing: -0.06em; color: ${bigCol}; font-variant-numeric: tabular-nums">${L.arrow ? `<span style="width: .42em; display: block">${tri(L.tone === 'up', 10).replace('width: 10px; height: 10px', 'width: 100%; height: auto')}</span>` : ''}<span>${L.big}</span></div>
<p style="margin: 28px 0 0; max-width: 540px; font-size: 20px; line-height: 1.45; color: ${C.dim}; text-wrap: pretty">${esc(L.lede)}</p>
<div style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px">
<a href="${watch(m)}" style="${CTA}">${ico.play(18)}<span>Watch the recap</span></a>
<a class="lk" href="${url(day(m, 'thread.html'))}" style="${GHOSTBTN}">${ico.copy(18)}<span>Copy thread</span></a>
</div>
</div>
<div class="rail" style="flex: 1 1 100%; min-width: 0; display: grid; grid-template-columns: repeat(${clips.length}, minmax(0, 1fr)); gap: 20px">
${clips.map((c) => clipCard(m, c)).join('\n')}
</div>
</section>
${run ? `<nav aria-label="Rundown" style="${WRAP}; margin-top: 64px"><div style="display: flex; flex-wrap: wrap; gap: 6px">${run}</div></nav>` : ''}

<section id="pulse" style="${WRAP}; margin-top: 80px">
${sec('Pulse', m, at('pulse'))}
<div style="display: flex; flex-wrap: wrap; gap: 40px 72px">
<div style="flex: 999 1 560px; min-width: 0">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px">${sol(44)}<span style="font-size: 22px; font-weight: 700">SOL</span><span style="font-size: 72px; line-height: 1; font-weight: 800; letter-spacing: -0.04em; font-variant-numeric: tabular-nums">${s.price}</span>${chg(s.up, s.pct, 28)}</div>
<div style="margin-top: 24px">${chart(s.pts, 300, tone(s.up), 'SOL price, last 24 hours')}</div>
<div style="display: flex; justify-content: space-between; margin-top: 10px; font-family: ${M}; font-size: 13px; color: ${C.mute}"><span>24h earlier</span><span>${m.date.time}</span></div>
</div>
<dl style="flex: 1 1 320px; margin: 0; display: flex; flex-direction: column; justify-content: flex-end">
${kv('7 days', chg(s.d7up, s.d7, 16, 600))}
${kv('30 days', chg(s.d30up, s.d30, 16, 600))}
${kv('Day range', `${s.lo} to ${s.hi}`)}
${kv('Volume', s.vol)}
${kv('Market cap', s.cap)}
</dl>
</div>
</section>

<section id="movers" style="${WRAP}; margin-top: 88px">
${sec('Movers', m, at('gainers') || at('losers'))}
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap: 32px 56px; align-items: start">
${f ? `<a href="${storyUrl}" style="display: flex; flex-direction: column; gap: 20px; padding: 28px; border-radius: 24px; background: ${C.panel}">
<div style="display: flex; align-items: center; gap: 14px">${logo(f.img, 52, '', f.sym)}<div><div style="font-size: 22px; font-weight: 800">${esc(f.sym)}</div><div style="font-family: ${M}; font-size: 14px; color: ${C.dim}">${f.price}</div></div></div>
${chg(f.up, f.pct, f.pct.length > 5 ? 56 : 72, 800, 'letter-spacing: -0.04em; line-height: 1')}
${chart(f.pts, 110, tone(f.up), f.sym + ' price, last 24 hours')}
<dl style="margin: 0">
${kv('30 days', chg(f.d30up, f.d30, 16, 600))}
${f.onShare != null ? kv('On Solana DEXes', f.onShare) : kv('Volume to cap', f.volCap)}
</dl>
</a>` : ''}
${moverList('Gainers', m.gainers, m, storyUrl)}
${moverList('Losers', m.losers, m, storyUrl)}
</div>
</section>
${g.total || m.venues.length ? `
<div style="${WRAP}; margin-top: 88px; display: flex; flex-wrap: wrap; gap: 88px 96px">
${g.total ? `<section id="ghost" style="flex: 3 1 620px; min-width: 0">
${sec('Ghost volume', m, at('ghost'))}
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 40px 56px">
<div style="flex: 999 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
${ghostDots(g, 12, 'clamp(6px, .7vw, 12px)', 3)}
${ghostLegend()}
</div>
<div style="flex: 1 1 280px">
<div style="font-size: clamp(72px, 7vw, 104px); line-height: .9; font-weight: 900; letter-spacing: -0.05em; white-space: nowrap"><span style="color: ${C.down}">${g.dead}</span> of ${g.total}</div>
<dl style="margin: 28px 0 0">
${kv('Through drained pools', g.deadVol)}
${kv(`Top ${g.total} volume`, g.totVol)}
${kv('Under 24h old', g.young + ' pools')}
</dl>
</div>
</div>
</section>` : ''}
${m.venues.length ? `<section id="venues" style="flex: 2 1 420px; min-width: 0">
${sec('Venues', m, null, `<span style="font-family: ${M}; font-size: 14px; color: ${C.dim}">${m.venueTotal} total</span>`)}
<div style="display: flex; flex-direction: column">
${m.venues.map((v) => `<div style="display: flex; align-items: center; gap: 16px; min-height: 52px">${logo(v.img, 32, '', v.name)}<span style="width: 92px; font-weight: 600">${esc(v.name)}</span><div style="flex: 1; height: 10px; border-radius: 5px; background: ${C.line}"><div style="width: ${v.w}; height: 100%; border-radius: 5px; background: ${C.text}"></div></div><span style="width: 72px; text-align: right; font-family: ${M}; font-variant-numeric: tabular-nums">${v.usd}</span></div>`).join('\n')}
</div>
</section>` : ''}
</div>` : ''}
${m.pools.length ? `
<section id="pools" style="${WRAP}; margin-top: 88px">
${sec('New pools', m, at('pools'))}
${poolsTable(m)}
</section>` : ''}
</main>
${footer(m)}`);
}

/* ---------- Story: the mover of the day ---------- */
export function story(m) {
  const f = m.mover, col = tone(f.up);
  const fact = (label, value) => `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 16px; border-top: 1px solid ${C.line}"><span style="font-size: 15px; color: ${C.dim}">${label}</span>${value}</div>`;
  const num = (t) => `<span style="font-size: 56px; line-height: 1; font-weight: 800; letter-spacing: -0.04em; font-variant-numeric: tabular-nums">${t}</span>`;
  const bigChg = (up, t) => chg(up, t, t.length > 6 ? 44 : 56, 800, 'letter-spacing: -0.04em; line-height: 1');
  const lead = f.onShareN < 5 ? `Almost none of the move happened onchain. Solana DEX pools carried ${f.onVol} of its ${f.vol} in volume.` : `Solana DEX pools carried ${f.onVol} of its ${f.vol} in volume, ${f.onShare} of the total.`;
  return root(`${hd(m.latest ? 'Today' : '', m)}
<main>
<section style="${WRAP}; padding-top: 24px">
<a class="lk" href="${url(m.latest ? 'index.html' : day(m))}" style="display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-size: 15px; color: ${C.dim}">${ico.prev(16)}<span>${m.date.short}</span></a>
<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px 48px; margin-top: 20px">
<div style="display: flex; align-items: center; gap: 24px; min-width: 0">${logo(f.img, 104, '', f.sym)}<div style="min-width: 0"><h1 style="${H1}">${esc(f.sym)}</h1><div style="margin-top: 8px; font-family: ${M}; font-size: 18px; color: ${C.dim}">${f.price}</div></div></div>
${chg(f.up, f.pct, f.pct.length > 5 ? 84 : 112, 900, 'letter-spacing: -0.05em; line-height: 1')}
</div>
<div data-ranges style="margin-top: 48px">
<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px">
${segWrap('Range', seg('24h', 'data-range="day"', true) + seg('30 days', 'data-range="month"', false))}
<span style="font-family: ${M}; font-size: 14px; color: ${C.dim}"><span data-show="day">${f.lo} to ${f.hi}</span><span data-show="month" hidden>${f.lo30} to ${f.hi30}</span></span>
</div>
<div style="margin-top: 20px">
${chart(f.pts, 360, col, f.sym + ' price, last 24 hours', 'data-show="day"')}
${chart(f.pts30, 360, tone(f.d30up), f.sym + ' price, last 30 days', 'data-show="month" hidden')}
</div>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 32px 40px; margin-top: 56px">
${fact('30 days', bigChg(f.d30up, f.d30))}
${fact('7 days', bigChg(f.d7up, f.d7))}
${fact('Under its high', num(f.off))}
${fact('Volume to cap', num(f.volCap))}
</div>
</section>
<section style="${WRAP}; margin-top: 88px; display: flex; flex-wrap: wrap; gap: 48px 72px">
<div style="flex: 999 1 480px; min-width: 0">
<h2 style="${H2}">Context</h2>
<p style="margin: 0; max-width: 620px; font-size: 20px; line-height: 1.5; text-wrap: pretty">${lead}</p>
<p style="margin: 16px 0 0; max-width: 620px; font-size: 20px; line-height: 1.5; color: ${C.dim}; text-wrap: pretty">${f.about ? esc(f.about) + ' ' : ''}It set a high of ${f.ath} on ${f.athDay}${f.athYear === m.date.iso.slice(0, 4) ? '' : ', ' + f.athYear} and sits ${f.off} under it now.</p>
${f.insights.map((x) => `<div style="max-width: 620px; margin-top: 28px; padding-top: 20px; border-top: 1px solid ${C.line}"><div style="font-family: ${M}; font-size: 13px; color: ${C.dim}">${x.day}</div><div style="margin-top: 6px; font-size: 18px; font-weight: 700">${esc(x.title)}</div><p style="margin: 6px 0 0; font-size: 16px; line-height: 1.5; color: ${C.dim}; text-wrap: pretty">${esc(x.text)}</p></div>`).join('\n')}
</div>
<div style="flex: 1 1 360px">
<h2 style="${H2}">Onchain</h2>
<div role="img" aria-label="${f.buyPct} of trades were buys" style="display: flex; gap: 3px; height: 14px"><div style="width: ${f.buyW}; border-radius: 7px; background: ${C.up}"></div><div style="flex: 1; border-radius: 7px; background: ${C.down}"></div></div>
<div style="display: flex; justify-content: space-between; margin-top: 10px; font-family: ${M}; font-size: 14px"><span>${f.buys} buys</span><span>${f.sells} sells</span></div>
<dl style="margin: 24px 0 0">
${kv('Solana DEX volume', f.onVol)}
${kv('Share of volume', f.onShare)}
${kv('Pool liquidity', f.onLiq)}
</dl>
</div>
</section>
</main>
${footer(m)}`);
}

/* ---------- History: every clip, then 30 days of SOL ---------- */
// m = the latest recap (its 30 days of SOL), days = every recap, oldest first
export function history(m, days) {
  const byIso = Object.fromEntries(days.map((d) => [d.date.iso, d])), all = [...days].reverse().flatMap((d) => clipsOf(d).map((c) => ({ d, c })));
  const kinds = CLIPS.filter((c) => all.some((x) => x.c === c));
  const card = ({ d, c }) => `<a class="clip" data-kind="${c.id}" href="${watch(d, c)}" aria-label="Play ${c.name}, ${d.date.short}">
<div style="border-radius: 20px; overflow: hidden; border: 1px solid ${C.line}">${fluid(d, c)}</div>
<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 12px">${playMark(d.date.day)}<span style="font-family: ${M}; font-size: 13px; color: ${C.dim}">${lengthLabel(d, c)}</span></div>
<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 4px; font-size: 14px; color: ${C.dim}; white-space: nowrap; overflow: hidden"><span>${c.name}</span><span style="display: inline-flex; align-items: center; gap: 6px; min-width: 0">${subject(d, c)}</span></div>
</a>`;
  const tile = (d, i) => {
    const g = geom(d.pts, 300, 56, 4), r = byIso[d.iso];
    const inner = `<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 20px; font-weight: 700">${d.mon} ${d.day}</span><span style="font-size: 14px; color: ${C.dim}">${d.iso === m.date.iso ? 'Today' : d.dow}</span></div>
<svg aria-hidden="true" viewBox="0 0 300 56" preserveAspectRatio="none" style="width: 100%; height: 56px; display: block"><path d="${g.d}" fill="none" stroke="${tone(d.up)}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-family: ${M}; font-size: 15px">${d.close}</span>${chg(d.up, d.pct, 15)}</div>
${r ? `<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-top: 12px; border-top: 1px solid ${C.line}; font-size: 14px"><span style="display: inline-flex; align-items: center; gap: 8px; min-width: 0; font-weight: 600"><span style="color: ${C.up}; flex: none">${ico.play(12)}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(r.lead.title)}</span></span><span style="font-weight: 700; color: ${r.lead.tone === 'up' ? C.up : C.down}">${r.lead.big}</span></div>` : ''}`;
    const st = `display: flex; flex-direction: column; gap: 14px; padding: 18px; border-radius: 20px; background: ${C.panel}`;
    return r ? `<a href="${url(d.iso === m.date.iso ? 'index.html' : `d/${d.iso}/`)}" style="${st}${i === 0 ? `; outline: 2px solid ${C.text}; outline-offset: -2px` : ''}">${inner}</a>` : `<div style="${st}; opacity: .55">${inner}</div>`;
  };
  return root(`${hd('History', m)}
<main style="${WRAP}; padding-top: 32px">
<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 32px">
<h1 style="${H1}">History</h1>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; padding-bottom: 6px; min-width: 0; max-width: 100%"><span style="font-family: ${M}; font-size: 14px; color: ${C.dim}">${all.length} clips, ${days.length} days</span>
<div data-filters style="min-width: 0; max-width: 100%">${segWrap('Template', seg('All', 'data-filter="all"', true) + kinds.map((c) => seg(c.name, `data-filter="${c.id}"`, false)).join(''))}</div></div>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(190px, 44%), 1fr)); gap: 32px 20px; margin-top: 40px">
${all.map(card).join('\n')}
</div>
<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 32px; margin-top: 96px">
<h2 style="${H2}; margin: 0">Days</h2>
<div style="display: flex; align-items: center; gap: 14px">${sol(28)}<span style="font-size: 16px; color: ${C.dim}">SOL, 30 days</span>${chg(m.sol.d30up, m.sol.d30, 22)}</div>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(210px, 100%), 1fr)); gap: 16px; margin-top: 24px">
${m.history.map(tile).join('\n')}
</div>
</main>
${footer(m)}`);
}

/* ---------- Embed: three widgets and the page that hands out their code ---------- */
// heights fit each widget from 320 to 480 px wide; the card stretches to fill its frame
export const WIDGETS = [{ id: 'today', label: 'Today', h: 336 }, { id: 'movers', label: 'Movers', h: 240 }, { id: 'ghost', label: 'Ghost volume', h: 356 }];
const T = { bg: 'var(--bg)', fg: 'var(--fg)', dim: 'var(--dim)', line: 'var(--line)', up: 'var(--up)', down: 'var(--down)' };
export function widget(m, id) {
  const wchg = (up, text, size) => `<span style="display: inline-flex; align-items: center; gap: 4px; color: ${up ? T.up : T.down}; font-size: ${size}px; font-weight: 700; white-space: nowrap">${tri(up, Math.round(size * 0.5))}<span>${text}</span></span>`;
  const head = `<div style="display: flex; justify-content: space-between; align-items: center"><span style="display: inline-flex; align-items: center; gap: 8px">${sol(22, 'Solana')}<span style="font-size: 14px; font-weight: 800; letter-spacing: -0.02em">Daily Recap</span></span><span style="font-family: ${M}; font-size: 12px; color: ${T.dim}">${m.date.short}</span></div>`;
  const foot = `<div style="margin-top: auto; font-size: 11px; color: ${T.dim}">Powered by CoinGecko API</div>`;
  const s = m.sol, g = m.ghost, sg = geom(s.pts, 300, 56, 4), g0 = m.gainers[0], l0 = m.losers[0];
  const cell = (label, value) => `<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font-size: 12px; color: ${T.dim}">${label}</span><span style="display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; font-size: 14px; font-weight: 700">${value}</span></div>`;
  const mrow = (t) => `<div style="display: flex; align-items: center; gap: 10px; min-height: 40px; border-top: 1px solid ${T.line}">${logo(t.img, 24, '', t.sym)}<span style="flex: 1; min-width: 0; font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(t.sym)}</span>${wchg(t.up, t.pct, 14)}</div>`;
  const inner = {
    today: () => `<div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px"><span style="font-size: 15px; font-weight: 700">SOL</span><span style="font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.04em">${s.price}</span>${wchg(s.up, s.pct, 18)}</div>
<svg aria-hidden="true" viewBox="0 0 300 56" preserveAspectRatio="none" style="width: 100%; height: 56px; display: block"><path d="${sg.d}" fill="none" stroke="${s.up ? T.up : T.down}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding-top: 14px; border-top: 1px solid ${T.line}">${g0 ? cell('Top gainer', `<span>${esc(g0.sym)}</span>${wchg(true, g0.pct, 14)}`) : ''}${l0 ? cell('Top loser', `<span>${esc(l0.sym)}</span>${wchg(false, l0.pct, 14)}`) : ''}${g.total ? cell('Ghost volume', `<span>${g.pct}</span>`) : ''}</div>`,
    movers: () => `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px"><div>${m.gainers.slice(0, 3).map(mrow).join('')}</div><div>${m.losers.slice(0, 3).map(mrow).join('')}</div></div>`,
    ghost: () => `${ghostDots(g, 12, '7px', 2, T.up, T.down)}
<div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px"><span style="font-size: 40px; line-height: 1; font-weight: 800; letter-spacing: -0.04em"><span style="color: ${T.down}">${g.dead}</span> of ${g.total}</span><span style="font-size: 14px; color: ${T.dim}">busiest pools drained</span></div>`,
  }[id]();
  return `<a href="${url('index.html')}" target="_top" style="box-sizing: border-box; width: 100%; min-height: 100vh; padding: 22px; border-radius: 20px; background: ${T.bg}; color: ${T.fg}; border: 1px solid ${T.line}; display: flex; flex-direction: column; gap: 18px; font-family: ${F}; line-height: 1.4">${head}${inner}${foot}</a>`;
}
export function embed(m) {
  const first = WIDGETS[0];
  return root(`${hd('Embed', m)}
<main style="${WRAP}; padding-top: 32px">
<h1 style="${H1}">Embed</h1>
<div data-embed='${JSON.stringify(WIDGETS)}' style="display: flex; flex-wrap: wrap; gap: 40px 56px; margin-top: 40px; align-items: flex-start">
<div style="flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 32px">
<div role="radiogroup" aria-label="Widget" style="display: flex; flex-direction: column">
${WIDGETS.map((w, i) => `<button type="button" role="radio" class="radio" aria-checked="${i === 0}" data-widget="${w.id}" style="display: flex; align-items: center; gap: 14px; min-height: 56px; width: 100%; border-top: 1px solid ${C.line}; font-size: 17px; font-weight: 600; text-align: left"><span class="ring" style="width: 18px; height: 18px; border-radius: 50%; border: 2px solid; display: flex; align-items: center; justify-content: center"><span class="dot" style="width: 8px; height: 8px; border-radius: 50%"></span></span><span>${w.label}</span></button>`).join('\n')}
</div>
${segWrap('Theme', seg('Dark', 'data-theme-pick="dark"', true) + seg('Light', 'data-theme-pick="light"', false), 'align-self: flex-start')}
<div style="display: flex; flex-direction: column; gap: 12px">
<pre data-code style="margin: 0; padding: 18px; border-radius: 16px; background: ${C.panel}; font-family: ${M}; font-size: 13px; line-height: 1.6; color: ${C.dim}; white-space: pre-wrap; word-break: break-all"></pre>
${copyBtn('', `${ico.copy(18)}<span>Copy code</span>`, CTA + '; align-self: flex-start').replace('data-copy=""', 'data-copy-from="[data-code]"')}
</div>
</div>
<div data-stage style="flex: 999 1 480px; min-width: 0; display: flex; align-items: center; justify-content: center; min-height: 460px; padding: 40px 24px; border-radius: 28px; background: ${C.panel}">
<iframe data-preview title="Widget preview" src="${first.id}.html" width="480" height="${first.h}" style="border: 0; width: 100%; max-width: 480px; display: block; color-scheme: normal"></iframe>
</div>
</div>
</main>
${footer(m)}`);
}

/* ---------- Thread ---------- */
function cards(m) {
  const s = m.sol, g = m.ghost, L = m.lead;
  const mark = `<div style="display: flex; justify-content: space-between; align-items: center"><span style="display: inline-flex; align-items: center; gap: 8px">${sol(20, 'Solana')}<span style="font-size: 13px; font-weight: 800; letter-spacing: -0.02em">Daily Recap</span></span><span style="font-family: ${M}; font-size: 11px; color: ${C.dim}">${m.date.short}</span></div>`;
  const box = (id, inner) => `<div data-card="${id}" style="aspect-ratio: 16 / 9; display: flex; flex-direction: column; justify-content: space-between; padding: 18px; border-radius: 14px; background: ${C.bg}; border: 1px solid ${C.line}; overflow: hidden">${mark}${inner}</div>`;
  return {
    lead: box('lead', `<div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px"><div style="min-width: 0"><div style="font-size: 20px; font-weight: 800; letter-spacing: -0.03em">${esc(L.title)}</div><div style="font-size: ${L.big.length > 4 ? 64 : 92}px; line-height: .86; font-weight: 900; letter-spacing: -0.06em; color: ${L.tone === 'up' ? C.up : C.down}">${L.big}</div></div><div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px; padding-bottom: 6px"><span style="font-size: 13px; color: ${C.dim}">SOL</span><span style="font-size: 26px; line-height: 1; font-weight: 800; letter-spacing: -0.03em">${s.price}</span>${chg(s.up, s.pct, 15)}</div></div>`),
    ghost: !g.total ? '' : box('ghost', `${ghostDots(g, 15, '4px', 2)}<div style="display: flex; align-items: baseline; gap: 10px"><span style="font-size: 30px; line-height: 1; font-weight: 900; letter-spacing: -0.04em; white-space: nowrap"><span style="color: ${C.down}">${g.dead}</span> of ${g.total}</span><span style="font-size: 13px; color: ${C.dim}">busiest pools drained</span></div>`),
  };
}
export function thread(m) {
  const posts = m.thread, cd = cards(m), media = m.media || {};
  const post = (p, i) => `<article style="display: flex; flex-direction: column; gap: 14px; padding: 12px 20px 20px; margin-bottom: 20px; break-inside: avoid; border-radius: 20px; background: ${C.panel}">
<div style="display: flex; align-items: center; justify-content: space-between"><span style="font-family: ${M}; font-size: 13px; color: ${C.dim}">${i + 1}/${posts.length}</span><div style="display: flex; align-items: center; gap: 4px"><span style="font-family: ${M}; font-size: 13px; color: ${C.mute}">${p.text.length}/280</span>${copyBtn(p.text, ico.copy(18), `width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; color: ${C.dim}`, `Copy post ${i + 1}`)}</div></div>
<p style="margin: 0; white-space: pre-line; font-size: 17px; line-height: 1.45; overflow-wrap: anywhere">${esc(p.text)}</p>
${p.card ? cd[p.card] + (media.cards ? `<a class="lk" href="card-${p.card}.png" download style="align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: 14px; color: ${C.dim}">${ico.down(16)}<span>PNG</span></a>` : '') : ''}
</article>`;
  return root(`${hd(m.latest ? 'Today' : '', m)}
<main style="${WRAP}; padding-top: 32px">
<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 32px">
<h1 style="${H1}">Thread</h1>
${copyBtn(posts.map((p) => p.text).join('\n\n'), `${ico.copy(18)}<span>Copy all</span>`, CTA + '; margin-bottom: 6px')}
</div>
<div style="column-width: 340px; column-gap: 20px; margin-top: 40px">
${posts.map(post).join('\n')}
</div>
</main>
${footer(m)}`);
}
// the two share cards on their own, at 1600x900, for the PNG render
export function cardPage(m, id) {
  return `<div style="width: 400px; zoom: 4; font-family: ${F}; color: ${C.text}">${cards(m)[id].replace('border-radius: 14px', 'border-radius: 0').replace(`border: 1px solid ${C.line}`, 'border: 0')}</div>`;
}

/* ---------- Watch: the player, full screen ---------- */
const round = (inner, label, attrs, size = 56, bg = C.panel) => `<button type="button" ${attrs} aria-label="${label}" style="width: ${size}px; height: ${size}px; border-radius: 50%; background: ${bg}; display: flex; align-items: center; justify-content: center; flex: none">${inner}</button>`;
// c = the clip to play; near = { older, newer }: the neighbouring days that have this clip
export function watchPage(m, c = mainClip(m), near = {}) {
  const media = m.media || {}, has = !!(media.clips && media.clips[c.id]), f = files(c), list = c.rundown(m), others = clipsOf(m).filter((x) => x !== c);
  const tab = (x) => `<a href="${watch(m, x)}"${x === c ? ' aria-current="page"' : ''} style="display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border-radius: 22px; font-size: 14px; font-weight: 600; white-space: nowrap; flex: none; ${x === c ? `background: ${C.text}; color: ${C.ink}` : `color: ${C.dim}`}"><span>${x.name}</span><span class="tab-len" style="font-family: ${M}; font-weight: 500; opacity: .7">${lengthLabel(m, x)}</span></a>`;
  const row = (s) => `<button type="button" class="row" data-at="${s.start}" aria-current="false" style="display: flex; align-items: center; gap: 14px; width: 100%; min-height: 48px; padding: 0 14px; border-radius: 14px; text-align: left"><span style="width: 40px; font-family: ${M}; font-size: 13px">${s.tc}</span><span style="flex: 1; min-width: 0; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(s.name)}</span></button>`;
  const hop = (d, label) => d ? `<a class="lk" href="${watch(d, c)}" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; border-top: 1px solid ${C.line}; font-size: 15px; font-weight: 600"><span>${d.date.day}</span><span style="font-size: 14px; font-weight: 400; color: ${C.dim}">${label}</span></a>` : '';
  const sideHead = `margin: 0 0 8px; font-size: 15px; font-weight: 400; color: ${C.dim}`;
  return `<div data-player class="root" style="background: ${C.bg}; color: ${C.text}; font-family: ${F}; font-size: 16px; line-height: 1.4; height: calc(100dvh / var(--z, 1)); display: flex; flex-direction: column; overflow: hidden">
<div style="${WRAP}; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 8px; padding-bottom: 8px">
<span class="pl-lock">${lockup(16)}</span>
<nav aria-label="Clips" style="display: flex; gap: 2px; padding: 4px; border-radius: 26px; background: ${C.panel}; overflow-x: auto; scrollbar-width: none; min-width: 0">${clipsOf(m).map(tab).join('')}</nav>
<a class="lk" href="${url(m.latest ? 'index.html' : day(m))}" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 6px; font-size: 15px; font-weight: 600; color: ${C.dim}">Done</a>
</div>
<div style="${WRAP}; flex: 1; min-height: 0; display: flex; gap: 32px; padding-top: 4px">
<div class="side" style="flex: 0 0 300px; min-width: 0; display: flex; flex-direction: column; justify-content: center">
<div style="display: flex; align-items: baseline; gap: 12px; margin-bottom: 20px; white-space: nowrap"><h1 style="margin: 0; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.035em">${c.name}</h1><span style="font-family: ${M}; font-size: 14px; color: ${C.dim}">${m.date.short}</span></div>
<div style="display: flex; flex-direction: column; gap: 2px; overflow-y: auto">${list.map(row).join('')}</div>
</div>
<div data-fit style="flex: 1 1 0; min-width: 0; min-height: 0; display: flex; align-items: center; justify-content: center">
<div data-box style="position: relative; border-radius: 20px; overflow: hidden; border: 1px solid ${C.line}; flex: none">
${stage(m, c)}
</div>
</div>
<div class="side" style="flex: 0 0 300px; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 28px">
${others.length ? `<div><h2 style="${sideHead}">More from ${m.date.day}</h2><div style="display: grid; grid-template-columns: repeat(${others.length > 4 ? 4 : Math.max(2, others.length)}, minmax(0, 1fr)); gap: 14px 10px">${others.map((x) => `<a class="clip" href="${watch(m, x)}" aria-label="Play ${x.name}" style="min-width: 0"><div style="border-radius: 10px; overflow: hidden; border: 1px solid ${C.line}">${fluid(m, x)}</div><div style="margin-top: 6px; font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${x.name}</div></a>`).join('')}</div></div>` : ''}
${near.newer || near.older ? `<div><h2 style="${sideHead}">${c.name}, other days</h2>${hop(near.newer, 'Newer')}${hop(near.older, 'Older')}</div>` : ''}
</div>
</div>
<div style="width: 100%; max-width: 620px; margin: 0 auto; padding: 14px 20px 16px">
<div data-bar role="slider" aria-label="Position" tabindex="-1" style="height: 20px; display: flex; align-items: center; cursor: pointer"><div style="flex: 1; height: 4px; border-radius: 2px; background: ${C.line}; overflow: hidden"><div data-fill style="height: 100%; width: 0; background: ${C.text}"></div></div></div>
<div class="ctl" style="display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px; margin-top: 6px">
<span data-name style="font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis"></span>
<div style="display: flex; align-items: center; gap: 12px">
${round(ico.prev(22), 'Previous scene', 'data-prev')}
${round(`<span data-ico-pause style="color: ${C.ink}">${ico.pause(26)}</span><span data-ico-play hidden style="color: ${C.ink}">${ico.play(26)}</span>`, 'Pause', 'data-toggle', 68, C.up)}
${round(ico.next(22), 'Next scene', 'data-next')}
</div>
<div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0">
${has ? round(`<span data-ico-mute>${ico.mute(22)}</span><span data-ico-sound hidden>${ico.sound(22)}</span>`, 'Sound on', 'data-sound', 44, 'transparent') : ''}
${has ? `<a class="lk" href="${f.mp4}" download="solana-${c.id}-${m.date.iso}.mp4" aria-label="Download MP4" style="width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; color: ${C.dim}">${ico.down(22)}</a>` : ''}
<span data-time style="font-family: ${M}; font-size: 14px; color: ${C.dim}; min-width: 40px; text-align: right">0:00</span>
</div>
</div>
</div>
${has ? `<audio data-audio src="${f.m4a}" preload="auto"></audio>` : ''}
</div>`;
}
// the bare stage at 1080x1920, the page the renderer screenshots
export const framePage = (m, c = mainClip(m)) => `<div data-player data-bare style="width: 1080px; height: 1920px; overflow: hidden">${stage(m, c)}</div>`;
