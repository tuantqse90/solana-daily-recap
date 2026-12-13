// Builds the static site in dist/ from every recap in data/days/.
import fs from 'node:fs';
import path from 'node:path';
import { setBase, doc, C, F } from './ui/base.mjs';
import { today, story, history, embed, widget, WIDGETS, thread, cardPage, watchPage, framePage } from './ui/pages.mjs';
import { CLIPS, clipsOf, files } from './ui/clips.mjs';
import { ROOT } from './env.mjs';

export const DAYS = path.join(ROOT, 'data', 'days');
export const OUT = path.join(ROOT, 'out');
export const DIST = path.join(ROOT, 'dist');

export const dayFile = (iso) => path.join(DAYS, iso, 'recap.json');
export const listDays = () => (fs.existsSync(DAYS) ? fs.readdirSync(DAYS).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d) && fs.existsSync(dayFile(d))).sort() : []);
export const loadDay = (iso) => JSON.parse(fs.readFileSync(dayFile(iso), 'utf8'));
export const saveDay = (m) => { fs.mkdirSync(path.dirname(dayFile(m.date.iso)), { recursive: true }); const { latest, ...keep } = m; fs.writeFileSync(dayFile(m.date.iso), JSON.stringify(keep, null, 1) + '\n'); };
// the share cards a day has: the lead always, the ghost volume card when there is a pool snapshot
export const cardIds = (m) => (m.ghost.total ? ['lead', 'ghost'] : ['lead']);
// which media exist for a day. A file rendered on this machine counts; so does one recorded by an earlier run
// (the host keeps old media that this checkout may no longer hold). Nothing counts while the day is stale.
export function mediaOf(m) {
  const dir = path.join(OUT, m.date.iso), was = m.media || {}, has = (f, rec) => !m.stale && (fs.existsSync(path.join(dir, f)) || !!rec);
  return { cards: has('card-lead.png', was.cards), clips: Object.fromEntries(clipsOf(m).map((c) => [c.id, has(files(c).mp4, was.clips && was.clips[c.id])])) };
}

export function buildSite({ siteUrl = process.env.SITE_URL || '', log = () => {} } = {}) {
  const isos = listDays();
  if (!isos.length) throw new Error('No recap yet. Run: npm run daily');
  const days = isos.map(loadDay), latest = days[days.length - 1];
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
  const write = (rel, html) => { const f = path.join(DIST, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  const page = (rel, opts) => { setBase('../'.repeat(rel.split('/').length - 1)); write(rel, doc({ ...opts, body: opts.body(), path: rel.replace(/index\.html$/, ''), siteUrl })); };
  const hidden = '<meta name="robots" content="noindex">\n';
  for (const m of days) { m.latest = m === latest; m.media = mediaOf(m); }

  let clips = 0;
  for (const m of days) {
    const iso = m.date.iso, d = `d/${iso}/`, src = path.join(DAYS, iso), media = path.join(OUT, iso);
    if (fs.existsSync(path.join(src, 'img'))) fs.cpSync(path.join(src, 'img'), path.join(DIST, d, 'img'), { recursive: true });
    if (fs.existsSync(media) && !m.stale) fs.cpSync(media, path.join(DIST, d), { recursive: true });
    const image = m.media.cards ? d + 'card-lead.png' : '', title = `${m.lead.title} ${m.lead.big}, ${m.date.short}`, desc = `Solana in 60 seconds, ${m.date.long}. ${m.lines.slice(1, 6).filter(Boolean).join(' ')}`;
    page(d + 'index.html', { title: `Solana Daily Recap: ${title}`, desc, image, body: () => today(m) });
    if (m.mover && !m.backfill) page(d + 'story.html', { title: `${m.mover.sym}, mover of the day, ${m.date.short}`, desc: m.lines[3], image, body: () => story(m) });
    page(d + 'thread.html', { title: `Thread, ${m.date.short}`, desc, image, body: () => thread(m) });
    for (const c of clipsOf(m)) {
      // the days on either side that have this clip too
      const same = days.filter((x) => c.ok(x)), at = same.indexOf(m), f = files(c);
      page(d + f.watch, { title: `${c.name}, ${m.date.short}, Solana Daily Recap`, desc, image, body: () => watchPage(m, c, { older: same[at - 1], newer: same[at + 1] }) });
      page(d + f.frame, { title: 'Frame', body: () => framePage(m, c), head: hidden + '<style>body{overflow:hidden}</style>\n' });
      clips++;
    }
    for (const id of cardIds(m)) page(d + `card-${id}.html`, { title: 'Card', scripts: false, body: () => cardPage(m, id), head: hidden });
    // the public JSON carries the recap, not the Studio's bookkeeping
    const { latest: _, stale, published, linesAuto, ...open } = m;
    write(d + 'recap.json', JSON.stringify(open));
    write(d + 'thread.txt', m.thread.map((p) => p.text).join('\n\n') + '\n');
    if (m === latest) {
      page('index.html', { title: `Solana Daily Recap: ${title}`, desc, image, body: () => today(m) });
      page('history/index.html', { title: 'History, Solana Daily Recap', desc: 'Every clip and every daily recap, with 30 days of SOL.', body: () => history(m, days) });
      // the page used to be called Archive
      write('archive/index.html', '<!doctype html><meta charset="utf-8"><title>History</title><meta http-equiv="refresh" content="0; url=../history/"><link rel="canonical" href="../history/">\n');
      page('embed/index.html', { title: 'Embed, Solana Daily Recap', desc: 'Put today\'s Solana numbers on your own page.', body: () => embed(m) });
      const themes = `<style>:root{--bg:${C.bg};--fg:${C.text};--dim:${C.dim};--line:${C.line};--up:${C.up};--down:${C.down}}[data-theme=light]{--bg:#FFFFFF;--fg:#111113;--dim:#5E5C57;--line:#E4E2DC;--up:#067A49;--down:#C7381A}html,body{background:transparent!important}body{font-family:${F}}</style>\n<script>if(/theme=light/.test(location.search))document.documentElement.dataset.theme='light'</script>\n`;
      for (const w of WIDGETS) if (w.id !== 'ghost' || m.ghost.total) page(`embed/${w.id}.html`, { title: `${w.label}, Solana Daily Recap`, scripts: false, head: themes, body: () => widget(m, w.id) });
      write('latest.json', JSON.stringify(open));
    }
  }
  log(`site: ${days.length} day${days.length > 1 ? 's' : ''}, ${clips} clips, latest ${latest.date.iso}`);
  return { latest, days: isos };
}
