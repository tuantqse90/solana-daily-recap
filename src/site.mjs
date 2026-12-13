// Builds the static site in dist/ from every recap in data/days/.
import fs from 'node:fs';
import path from 'node:path';
import { setBase, doc, C, F } from './ui/base.mjs';
import { today, story, archive, embed, widget, WIDGETS, thread, cardPage, watchPage, framePage } from './ui/pages.mjs';
import { ROOT } from './env.mjs';

export const DAYS = path.join(ROOT, 'data', 'days');
export const OUT = path.join(ROOT, 'out');
export const DIST = path.join(ROOT, 'dist');
const MEDIA = { video: 'recap.mp4', cards: 'card-lead.png', audio: 'recap.m4a' };

export const dayFile = (iso) => path.join(DAYS, iso, 'recap.json');
export const listDays = () => (fs.existsSync(DAYS) ? fs.readdirSync(DAYS).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d) && fs.existsSync(dayFile(d))).sort() : []);
export const loadDay = (iso) => JSON.parse(fs.readFileSync(dayFile(iso), 'utf8'));
export const saveDay = (m) => { fs.mkdirSync(path.dirname(dayFile(m.date.iso)), { recursive: true }); const { latest, ...keep } = m; fs.writeFileSync(dayFile(m.date.iso), JSON.stringify(keep, null, 1) + '\n'); };

export function buildSite({ siteUrl = process.env.SITE_URL || '', log = () => {} } = {}) {
  const isos = listDays();
  if (!isos.length) throw new Error('No recap yet. Run: npm run daily');
  const days = isos.map(loadDay), latest = days[days.length - 1];
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
  const write = (rel, html) => { const f = path.join(DIST, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  const page = (rel, opts) => { setBase('../'.repeat(rel.split('/').length - 1)); write(rel, doc({ ...opts, body: opts.body(), path: rel.replace(/index\.html$/, ''), siteUrl })); };

  for (const m of days) {
    const iso = m.date.iso, d = `d/${iso}/`, src = path.join(DAYS, iso), media = path.join(OUT, iso);
    m.latest = m === latest;
    // a file rendered on this machine counts; so does one recorded as published by an earlier run (CI keeps old media on the host)
    m.media = Object.fromEntries(Object.entries(MEDIA).map(([k, f]) => [k, !m.stale && (fs.existsSync(path.join(media, f)) || !!(m.media && m.media[k]))]));
    if (fs.existsSync(path.join(src, 'img'))) fs.cpSync(path.join(src, 'img'), path.join(DIST, d, 'img'), { recursive: true });
    if (fs.existsSync(media) && !m.stale) fs.cpSync(media, path.join(DIST, d), { recursive: true });
    const image = m.media.cards ? d + 'card-lead.png' : '', title = `${m.lead.title} ${m.lead.big}, ${m.date.short}`, desc = `Solana in 60 seconds, ${m.date.long}. ${m.lines.slice(1, 6).filter(Boolean).join(' ')}`;
    const pages = (prefix) => {
      page(prefix + 'index.html', { title: `Solana Daily Recap: ${title}`, desc, image, body: () => today(m) });
    };
    pages(d);
    if (m.mover) page(d + 'story.html', { title: `${m.mover.sym}, mover of the day, ${m.date.short}`, desc: m.lines[3], image, body: () => story(m) });
    page(d + 'thread.html', { title: `Thread, ${m.date.short}`, desc, image, body: () => thread(m) });
    page(d + 'watch.html', { title: `Watch: Solana in 60 seconds, ${m.date.short}`, desc, image, body: () => watchPage(m) });
    page(d + 'frame.html', { title: 'Frame', body: () => framePage(m), head: '<meta name="robots" content="noindex">\n<style>body{overflow:hidden}</style>\n' });
    for (const id of ['lead', 'ghost']) page(d + `card-${id}.html`, { title: 'Card', scripts: false, body: () => cardPage(m, id), head: '<meta name="robots" content="noindex">\n' });
    // the public JSON carries the recap, not the Studio's bookkeeping
    const { latest: _, stale, published, linesAuto, ...open } = m;
    write(d + 'recap.json', JSON.stringify(open));
    write(d + 'thread.txt', m.thread.map((p) => p.text).join('\n\n') + '\n');
    if (m === latest) {
      page('index.html', { title: `Solana Daily Recap: ${title}`, desc, image, body: () => today(m) });
      const idx = Object.fromEntries(days.map((x) => [x.date.iso, { title: x.lead.title, big: x.lead.big, tone: x.lead.tone }]));
      page('archive/index.html', { title: 'Archive, Solana Daily Recap', desc: 'Every daily recap, with 30 days of SOL.', body: () => archive(m, idx) });
      page('embed/index.html', { title: 'Embed, Solana Daily Recap', desc: 'Put today\'s Solana numbers on your own page.', body: () => embed(m) });
      const themes = `<style>:root{--bg:${C.bg};--fg:${C.text};--dim:${C.dim};--line:${C.line};--up:${C.up};--down:${C.down}}[data-theme=light]{--bg:#FFFFFF;--fg:#111113;--dim:#5E5C57;--line:#E4E2DC;--up:#067A49;--down:#C7381A}html,body{background:transparent!important}body{font-family:${F}}</style>\n<script>if(/theme=light/.test(location.search))document.documentElement.dataset.theme='light'</script>\n`;
      for (const w of WIDGETS) page(`embed/${w.id}.html`, { title: `${w.label}, Solana Daily Recap`, scripts: false, head: themes, body: () => widget(m, w.id) });
      write('latest.json', JSON.stringify(open));
    }
  }
  log(`site: ${days.length} day${days.length > 1 ? 's' : ''}, latest ${latest.date.iso}`);
  return { latest, days: isos };
}
