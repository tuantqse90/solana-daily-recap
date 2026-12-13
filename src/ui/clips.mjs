// The clip templates. Each one turns a day's recap into 1080x1920 scenes; the same markup is the web player,
// the frames the MP4 is rendered from, and the scaled stills on the site.
import daily from './clip-daily.mjs';
import spotlight from './clip-spotlight.mjs';
import top5 from './clip-top5.mjs';
import race from './clip-race.mjs';
import versus from './clip-versus.mjs';
import flash from './clip-flash.mjs';
import board from './clip-board.mjs';
import ride from './clip-ride.mjs';
import swarm from './clip-swarm.mjs';
import chat from './clip-chat.mjs';
import paper from './clip-paper.mjs';
import { tc } from './kit.mjs';

export const CLIPS = [daily, spotlight, top5, race, versus, flash, board, ride, swarm, chat, paper];
export const clipById = (id) => CLIPS.find((c) => c.id === id);
// the clips a day can have, in order; the first one is the day's main clip
export const clipsOf = (m) => CLIPS.filter((c) => c.ok(m));
export const mainClip = (m) => clipsOf(m)[0];
export const length = (m, c) => c.rundown(m).reduce((a, s) => a + s.dur, 0);
export const lengthLabel = (m, c) => tc(Math.round(length(m, c)));
// file names inside a day's folder
export const files = (c) => ({ mp4: c.file + '.mp4', m4a: c.file + '.m4a', poster: c.file + '.jpg', watch: c.page ? `watch-${c.page}.html` : 'watch.html', frame: c.page ? `frame-${c.page}.html` : 'frame.html' });

// every scene stacked in one stage; app.js shows one at a time and drives the clock
export function stage(m, c) {
  const list = c.rundown(m);
  return `<div class="stage" data-scenes='${JSON.stringify(list.map((s) => ({ key: s.key, name: s.name, start: s.start, dur: s.dur })))}'>
${list.map((_, i) => c.scene(m, list, i)).join('\n')}
</div>`;
}
// a scaled still, w px wide: one scene by key, or the clip's poster frame
export function mini(m, c, w, key = '') {
  const list = c.rundown(m), at = c.poster(m, list), k = w / 1080;
  const i = key ? Math.max(0, list.findIndex((s) => s.key === key)) : Math.max(0, list.findLastIndex((s) => s.start <= at));
  return `<div aria-hidden="true" style="width: ${w}px; height: ${Math.round(1920 * k)}px; overflow: hidden; position: relative; flex: none"><div style="width: 1080px; height: 1920px; transform: scale(${k.toFixed(5)}); transform-origin: 0 0">${c.scene(m, list, i, 'still')}</div></div>`;
}
// a still that scales with its box: for grids where the width is not known in advance
export function fluid(m, c, key = '') {
  const list = c.rundown(m), at = c.poster(m, list);
  const i = key ? Math.max(0, list.findIndex((s) => s.key === key)) : Math.max(0, list.findLastIndex((s) => s.start <= at));
  return `<div aria-hidden="true" class="fluid"><div>${c.scene(m, list, i, 'still')}</div></div>`;
}
