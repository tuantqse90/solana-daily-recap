// Chat: 16 seconds. A dark title card for the mover of the day, then the day's thread arriving post by post
// in a chat window on a light page, with one marked line beside it.
import { C, M, logo, tri, chg, tone, sol, esc } from './base.mjs';
import { an, fit, marker, paper, frame, timeline, lockupEnd, siteOf } from './kit.mjs';

const TOTAL = 16, SOFT = 'rgba(10,10,11,.56)';
const posts = (m) => m.thread;
const half = (m) => Math.ceil(posts(m).length / 2);

const grid = `<div style="position: absolute; inset: 0; background-image: linear-gradient(rgba(244,242,236,.045) 2px, transparent 2px), linear-gradient(90deg, rgba(244,242,236,.045) 2px, transparent 2px); background-size: 90px 90px"></div>`;

// Solana and the mover of the day, one over the other; a glint runs through the mover's name
function open(m) {
  const f = m.mover, col = tone(f.up);
  const shine = `background: linear-gradient(100deg, ${C.text} 42%, ${col} 50%, ${C.text} 58%); background-size: 300% 100%; background-position: 0 0; -webkit-background-clip: text; background-clip: text; color: transparent; ${an('shine', 1.1, 1.45, 'ease-in-out')}`;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center">
<div style="display: flex; align-items: center; gap: 30px; ${an('blurin', 0.6, 0.1, 'ease')}">${sol(150, 'Solana')}<span style="font-size: 190px; line-height: 1; font-weight: 800; letter-spacing: -0.05em">Solana</span></div>
<div style="width: 4px; height: 110px; margin: 44px 0; background: ${C.line}; transform-origin: 50% 0; ${an('tall', 0.4, 0.45)}"></div>
<div style="display: flex; align-items: center; gap: 30px; ${an('blurin', 0.6, 0.6, 'ease')}">${logo(f.img, 150, '', f.sym)}<span style="font-size: ${fit(f.sym, 190, 700, 0.64)}px; line-height: 1.05; font-weight: 800; letter-spacing: -0.05em; ${shine}">${esc(f.sym)}</span></div>
<p style="margin: 64px 0 0; font-size: 60px; font-weight: 600; color: ${C.dim}; ${an('up', 0.5, 1.05)}">${f.up ? 'Led' : 'Moved'} the day, <span style="font-weight: 800; color: ${col}">${f.up ? 'up' : 'down'} ${f.pct}</span></p>
</div>`;
}

// one post of the thread as a message. at < 0: it is already there when the scene starts
function post(m, t, i, n, at) {
  const lines = t.text.split('\n').filter((l) => !/^Source: CoinGecko$|^https?:/.test(l)), paras = lines.join('\n').trim().split(/\n\n+/), lead = i === 0, L = m.lead, s = m.sol;
  const body = paras.map((p, j) => `<p style="margin: ${j ? 14 : 0}px 0 0; white-space: pre-line${j === 0 && paras.length > 1 ? '; font-weight: 800' : ''}">${esc(p)}</p>`).join('');
  // the first post carries the day's share card
  const card = lead ? `<div style="display: flex; justify-content: space-between; align-items: center; gap: 40px; width: 690px; margin-top: 18px; padding: 24px 30px; border-radius: 24px; background: ${C.bg}; color: ${C.text}">
<div><div style="font-size: 30px; font-weight: 600; color: ${C.dim}">${esc(L.title)}</div><div style="display: flex; align-items: center; gap: 14px; margin-top: 4px; font-size: ${fit(L.big, 104, 330)}px; line-height: 1; font-weight: 900; letter-spacing: -0.05em; color: ${L.tone === 'up' ? C.up : C.down}">${L.arrow ? tri(L.tone === 'up', 46) : ''}<span>${esc(L.big)}</span></div></div>
<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px"><span style="font-size: 28px; font-weight: 600; color: ${C.dim}">SOL</span><span style="font-size: 46px; line-height: 1.1; font-weight: 800; letter-spacing: -0.03em">${s.price}</span>${chg(s.up, s.pct, 32, 800)}</div>
</div>` : '';
  return `<div style="flex: none; max-height: 640px; margin-top: 18px; overflow: hidden; transform-origin: 0 100%; ${at < 0 ? '' : an('post', 0.55, at)}">
<div style="width: fit-content; max-width: 760px; padding: 24px 30px 18px; border-radius: 36px 36px 36px 10px; background: ${lead ? C.up : '#fff'}; color: ${C.ink}; font-size: 34px; line-height: 1.3; font-weight: 500; letter-spacing: -0.005em">
${body}${card}
<div style="margin-top: 8px; text-align: right; font-family: ${M}; font-size: 24px; color: ${SOFT}">${i + 1}/${n}</div>
</div></div>`;
}

// the window: a header and the posts, newest at the bottom, older ones leaving through the top
function win(m, from, to, first, gap) {
  const list = posts(m), n = list.length;
  return `<div style="position: absolute; left: 72px; right: 72px; top: 640px; height: 1100px; border-radius: 48px; background: #E9E6DD; border: 2px solid rgba(10,10,11,.12); box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column; ${from ? '' : an('up', 0.5, 0.35)}">
<div style="flex: none; display: flex; align-items: center; gap: 20px; height: 108px; padding: 0 30px; background: #fff; border-bottom: 2px solid rgba(10,10,11,.1)">${sol(64, 'Solana')}<div style="line-height: 1.15"><div style="font-size: 36px; font-weight: 800; letter-spacing: -0.02em">Daily Recap</div><div style="font-size: 26px; color: ${SOFT}">Thread</div></div><span style="margin-left: auto; font-family: ${M}; font-size: 28px; color: ${SOFT}">${m.date.short}</span></div>
<div style="flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 26px 26px">
${list.slice(0, to).map((t, i) => post(m, t, i, n, i < from ? -1 : first + (i - from) * gap)).join('\n')}
</div></div>`;
}

const say = (a, b, small = '') => `<div style="position: absolute; left: 72px; right: 72px; top: 240px">
<h2 style="margin: 0; font-size: 122px; line-height: 1.06; font-weight: 800; letter-spacing: -0.045em"><span style="display: block; ${an('blurin', 0.55, 0.3, 'ease')}">${a}</span><span style="display: block; ${an('blurin', 0.55, 0.45, 'ease')}">${b}</span></h2>
${small ? `<p style="margin: 22px 0 0; font-size: 40px; color: ${SOFT}; ${an('up', 0.5, 0.9)}">${small}</p>` : ''}
</div>`;
// the dark card of the scene before, pulling back into the page
const pull = `<div style="position: absolute; inset: 0; z-index: 6; background: ${C.bg}; transform: scale(.1); border-radius: 160px; opacity: 0; ${an('shrink', 0.55, 0, 'cubic-bezier(.6,0,.3,1)')}"></div>`;

export default {
  id: 'chat', name: 'Chat', file: 'chat', page: 'chat',
  ok: (m) => !!m.mover && posts(m).length >= 3,
  subject: (m) => ({ text: posts(m).length + ' posts', value: m.mover.pct, up: m.mover.up }),
  rundown(m) {
    const f = m.mover, n = posts(m).length;
    return timeline([
      { key: 'open', name: f.sym, dur: 3.2, line: `${f.sym} ${f.up ? 'led' : 'moved'} the day, ${f.up ? 'up' : 'down'} ${f.pct}.`, api: ['/coins/megafilter'] },
      { key: 'posts', name: 'The thread', dur: 5.2, line: `The day in ${n} posts, written from the snapshot.`, api: ['/coins/markets', '/coins/megafilter'] },
      { key: 'more', name: 'Just the data', dur: 5.1, line: 'No editor. Every line comes from the numbers.', api: m.backfill ? ['/coins/{id}/market_chart'] : ['/onchain/pools/megafilter', '/coins/{id}'] },
      { key: 'outro', name: 'Outro', dur: TOTAL - 13.5 },
    ]);
  },
  scene(m, list, i, cls = '') {
    const s = list[i], n = posts(m).length, h = half(m), dow = m.date.long.split(',')[0];
    if (s.key === 'open') return frame(list, i, m, open(m), { cls, exit: '', under: grid });
    if (s.key === 'posts') return frame(list, i, m, say(`${dow},`, `in ${marker(n + ' posts', 0.85)}.`) + win(m, 0, h, 0.9, h > 2 ? 1.35 : 1.9), { cls, exit: '', theme: paper, over: pull });
    if (s.key === 'more') return frame(list, i, m, say('No editor.', `${marker('Just the data', 0.8)}.`, m.backfill ? 'Rebuilt from CoinGecko price history' : `Snapshot ${m.date.time}, CoinGecko API`) + win(m, h, n, 0.7, n - h > 2 ? 1.3 : 1.8), { cls, exit: 'xz', theme: paper });
    return frame(list, i, m, lockupEnd(`Back ${marker('tomorrow', 0.95)}`, esc(siteOf(m))), { cls, exit: '', theme: paper });
  },
  poster: (m, list) => list[2].start + 4.5,
  sound(m, list) {
    const at = (k) => list.find((s) => s.key === k).start, end = at('outro'), n = posts(m).length, h = half(m);
    const pops = [...Array.from({ length: h }, (_, j) => at('posts') + 0.9 + j * (h > 2 ? 1.35 : 1.9)), ...Array.from({ length: n - h }, (_, j) => at('more') + 0.7 + j * (n - h > 2 ? 1.3 : 1.8))];
    return { dur: TOTAL, cuts: list.slice(1).map((s) => s.start), bed: { padTo: end, arpFrom: at('posts') + 0.3, arpTo: end - 0.1, kickFrom: at('posts'), kickTo: end, kickEvery: 0.5, hatFrom: at('more'), hatTo: end - 0.1 },
      cues: [{ type: 'hit', t: 0.1, gain: 0.26, low: true }, { type: 'hit', t: 0.6, gain: 0.22 }, { type: 'draw', t: 1.45, len: 1.1, rising: m.mover.up }, { type: 'riser', t: at('posts') - 0.6, len: 0.6 },
        ...pops.map((t, k) => ({ type: 'step', t, k, of: n, rising: true })), { type: 'hit', t: at('more') + 0.02, gain: 0.24 }, { type: 'chime', t: end + 0.15 }] };
  },
};
