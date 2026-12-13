// Studio: a local page for the person running the recap. Pick a scene, fix its line, render, publish.
// It serves the built site plus a small JSON API, on 127.0.0.1 only.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { serve } from './serve.mjs';
import { ROOT } from './env.mjs';
import { DIST, listDays, loadDay, saveDay, buildSite, mediaOf } from './site.mjs';
import { setBase, doc, C, F, M, WRAP, header, root, ico, esc } from './ui/base.mjs';
import { clipsOf, clipById, mainClip, files } from './ui/clips.mjs';

const H1 = 'margin: 0; font-size: clamp(56px, 7vw, 96px); line-height: .92; font-weight: 900; letter-spacing: -0.035em';

function page(iso) {
  setBase('../');
  const out = (id, label, spec) => `<div style="display: flex; align-items: center; gap: 12px; min-height: 48px; border-top: 1px solid ${C.line}"><span style="flex: 1; font-weight: 600">${label}</span><span data-spec="${id}" style="font-family: ${M}; font-size: 14px; color: ${C.dim}">${spec}</span><span data-out="${id}" style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; color: ${C.up}"><span class="no" style="width: 8px; height: 8px; border-radius: 50%; background: ${C.mute}"></span><span class="yes" hidden>${ico.check(20)}</span></span></div>`;
  const head = header('Studio', { href: '../d/' + iso + '/' + files(mainClip(loadDay(iso))).watch, len: '' }).replace('</nav>', `<a class="lk" href="./" aria-current="page" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; font-size: 15px; font-weight: 600; color: ${C.text}">Studio</a></nav>`);
  const body = root(`${head}
<main style="${WRAP}; padding-top: 32px; padding-bottom: 64px">
<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 32px">
<h1 style="${H1}">Studio</h1>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; padding-bottom: 6px"><span id="status" role="status" style="font-family: ${M}; font-size: 14px; color: ${C.dim}"></span><button type="button" id="fresh" class="lk" style="display: inline-flex; align-items: center; min-height: 52px; padding: 0 22px; border-radius: 26px; border: 1px solid ${C.line}; font-size: 16px; font-weight: 600">New snapshot</button><button type="button" id="cta" style="display: inline-flex; align-items: center; min-height: 52px; padding: 0 28px; border-radius: 26px; font-size: 16px; font-weight: 700"></button></div>
</div>
<div style="height: 4px; margin-top: 24px; border-radius: 2px; background: ${C.line}; overflow: hidden"><div id="bar" style="height: 100%; width: 0; background: ${C.up}; transition: width .3s linear"></div></div>
<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 40px 48px; margin-top: 40px">
<div style="flex: 1 1 280px; min-width: 0">
<div id="clips" role="group" aria-label="Clip" style="display: flex; flex-wrap: wrap; width: fit-content; max-width: 100%; gap: 4px; padding: 4px; margin-bottom: 20px; border-radius: 26px; background: ${C.panel}"></div>
<div id="scenes" style="display: flex; flex-direction: column; gap: 2px"></div>
</div>
<div style="flex: none; width: 300px; height: 533px; border-radius: 24px; overflow: hidden; border: 1px solid ${C.line}; position: relative"><iframe id="frame" title="Scene preview" style="width: 1080px; height: 1920px; border: 0; transform: scale(.27778); transform-origin: 0 0; display: block"></iframe></div>
<div style="flex: 999 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 32px">
<div style="display: flex; align-items: baseline; gap: 16px"><h2 id="name" style="margin: 0; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.035em"></h2><span id="tc" style="font-family: ${M}; font-size: 14px; color: ${C.dim}"></span></div>
<div id="linebox"><div style="display: flex; justify-content: space-between; align-items: center; min-height: 24px"><label for="line" style="font-size: 15px; color: ${C.dim}">Line</label><button type="button" id="reset" class="lk" hidden style="font-size: 14px; color: ${C.dim}; min-height: 24px">Reset</button></div><textarea id="line" rows="3" maxlength="140" style="display: block; width: 100%; margin-top: 10px; padding: 16px; border-radius: 16px; border: 1px solid ${C.line}; background: ${C.panel}; color: ${C.text}; font-family: ${F}; font-size: 18px; line-height: 1.45; font-weight: 500; resize: vertical"></textarea></div>
<div id="apibox"><h3 style="margin: 0 0 10px; font-size: 15px; font-weight: 400; color: ${C.dim}">Data</h3><div id="apis"></div></div>
<div><h3 style="margin: 0 0 10px; font-size: 15px; font-weight: 400; color: ${C.dim}">Outputs</h3>${out('video', 'Clips', '')}${out('thread', 'Thread', '')}${out('page', 'Page', '')}</div>
</div>
</div>
</main>
<script>
(() => {
  let clip = '';
  const $ = (id) => document.getElementById(id), api = (p, body) => fetch('../api/' + p + (body ? '' : '?clip=' + clip), body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-recap': '1' }, body: JSON.stringify({ ...body, clip }) } : {}).then((r) => r.json());
  let st = null, cur = null, raf = 0, typing = 0;
  const frame = $('frame');
  const play = () => { // run the picked scene once from its first frame
    cancelAnimationFrame(raf);
    const s = st.scenes.find((x) => x.key === cur), w = frame.contentWindow, t0 = performance.now();
    if (!s || !w || !w.recap) return;
    const step = () => { const el = performance.now() - t0, end = Math.min(Math.max(600, s.dur * 1000 - 700), 6000); w.recap.seek(s.start * 1000 + Math.min(el, end)); if (el < end) raf = requestAnimationFrame(step); };
    w.recap.ready.then(step);
  };
  frame.addEventListener('load', play);
  const load = () => { frame.src = '../d/' + st.iso + '/' + st.frame + '?v=' + st.rev; };
  const draw = (full) => {
    const s = st.scenes.find((x) => x.key === cur) || st.scenes[0];
    cur = s.key;
    $('clips').innerHTML = st.clips.map((c) => '<button type="button" class="seg" data-clip="' + c.id + '" aria-pressed="' + (c.id === st.clip) + '" style="min-height: 44px; padding: 0 18px; border-radius: 22px; font-size: 14px; font-weight: 600">' + c.name + '</button>').join('');
    $('scenes').innerHTML = st.scenes.map((x) => '<button type="button" data-key="' + x.key + '" aria-pressed="' + (x.key === cur) + '" style="display: flex; align-items: center; gap: 14px; width: 100%; min-height: 52px; padding: 0 14px; border-radius: 14px; text-align: left; background: ' + (x.key === cur ? '${C.panel}' : 'transparent') + '; color: ' + (x.key === cur ? '${C.text}' : '${C.dim}') + '"><span class="mono" style="width: 40px; font-size: 13px">' + x.tc + '</span><span style="flex: 1; font-weight: 600"></span><span class="mono" style="font-size: 13px">' + x.dur + 's</span></button>').join('');
    [...$('scenes').children].forEach((b, i) => (b.children[1].textContent = st.scenes[i].name));
    $('name').textContent = s.name; $('tc').textContent = s.tc;
    $('linebox').hidden = !s.editable;
    if (full || document.activeElement !== $('line')) $('line').value = s.line;
    $('reset').hidden = !s.edited;
    $('apibox').hidden = !s.api.length;
    $('apis').innerHTML = s.api.map((a) => '<div class="mono" style="padding: 12px 0; border-top: 1px solid ${C.line}; font-size: 14px; word-break: break-all">' + a + '</div>').join('');
    const busy = st.step === 'rendering' || st.step === 'collecting', quiet = busy || st.step === 'published';
    $('status').textContent = st.note;
    const cta = $('cta'); cta.textContent = { draft: 'Render', rendering: 'Rendering', collecting: 'Render', rendered: 'Publish', published: 'Published' }[st.step];
    cta.disabled = quiet; cta.style.background = quiet ? '${C.panel}' : '${C.up}'; cta.style.color = quiet ? '${C.dim}' : '${C.ink}';
    $('fresh').disabled = busy; $('fresh').style.opacity = busy ? .5 : 1;
    $('bar').style.width = (st.step === 'rendering' ? Math.round(st.progress * 100) : st.step === 'rendered' || st.step === 'published' ? 100 : 0) + '%';
    for (const [id, on] of Object.entries({ video: st.out.video, thread: st.out.video, page: st.step === 'published' })) { const el = document.querySelector('[data-out=' + id + ']'); el.querySelector('.yes').hidden = !on; el.querySelector('.no').hidden = on; }
    document.querySelector('[data-spec=video]').textContent = st.clips.length + ' MP4, 1080 x 1920'; document.querySelector('[data-spec=thread]').textContent = st.posts + ' posts'; document.querySelector('[data-spec=page]').textContent = st.day;
  };
  const apply = (next, full) => { const reload = !st || next.rev !== st.rev || next.iso !== st.iso || next.clip !== st.clip; st = next; clip = st.clip; draw(full); if (reload) load(); if (st.step === 'rendering' || st.step === 'collecting') setTimeout(poll, 600); };
  const poll = () => api('state').then((s) => apply(s));
  $('scenes').addEventListener('click', (e) => { const b = e.target.closest('[data-key]'); if (!b) return; cur = b.dataset.key; draw(true); play(); });
  $('clips').addEventListener('click', (e) => { const b = e.target.closest('[data-clip]'); if (!b) return; clip = b.dataset.clip; cur = null; api('state').then((s) => { cur = s.lead; apply(s, true); }); });
  $('line').addEventListener('input', () => { clearTimeout(typing); const key = cur, text = $('line').value; typing = setTimeout(() => api('line', { key, text }).then((s) => apply(s)), 450); });
  $('reset').addEventListener('click', () => api('line', { key: cur, text: null }).then((s) => apply(s, true)));
  $('cta').addEventListener('click', () => api(st.step === 'rendered' ? 'publish' : 'render', {}).then((s) => apply(s)));
  $('fresh').addEventListener('click', () => api('collect', {}).then((s) => apply(s, true)));
  api('state').then((s) => { cur = s.lead; apply(s, true); });
})();
</script>`);
  return doc({ title: 'Studio, Solana Daily Recap', desc: 'Edit the script, render, publish.', body, scripts: false, head: `<style>.mono{font-family:${M}}</style>\n` });
}

export async function studio({ port = 4174, log = console.log } = {}) {
  if (!listDays().length) throw new Error('No recap yet. Run: npm run collect');
  buildSite();
  let iso = listDays().pop(), rev = 1, job = null, note = '';
  // clip: which clip the Studio is looking at; the script lines belong to Daily's scenes
  const state = (id = '') => {
    const m = loadDay(iso), all = clipsOf(m), c = all.find((x) => x.id === id) || all[0], list = c.rundown(m), media = mediaOf(m), has = !m.stale && Object.values(media.clips).every(Boolean), auto = m.linesAuto || m.lines;
    const step = job ? job.step : m.published && has ? 'published' : has ? 'rendered' : 'draft', at = c.poster(m, list);
    return { iso, rev, step, progress: job ? job.progress : 0, note: note || { draft: 'Draft', rendering: 'Rendering', collecting: 'Collecting', rendered: 'Rendered', published: 'Published' }[step], day: m.date.day, posts: m.thread.length,
      clip: c.id, clips: all.map((x) => ({ id: x.id, name: x.name })), frame: files(c).frame, lead: (list.findLast((s) => s.start <= at) || list[0]).key, out: { video: has },
      scenes: list.map((s) => ({ key: s.key, name: s.name, tc: s.tc, start: s.start, dur: s.dur, line: s.line, api: s.api, editable: c.id === 'daily' && s.slot > 0 && s.slot < 7, edited: c.id === 'daily' && s.line !== auto[s.slot] })) };
  };
  const body = (req) => new Promise((ok, fail) => { let s = ''; req.on('data', (d) => { s += d; if (s.length > 1e5) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { fail(new Error('bad json')); } }); });
  const json = (res, data, code = 200) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
  const touch = (m) => { m.stale = true; m.published = false; saveDay(m); buildSite(); rev++; note = ''; };

  const actions = {
    async line({ key, text }) {
      const m = loadDay(iso), daily = clipById('daily'), s = daily.ok(m) && daily.rundown(m).find((x) => x.key === key);
      if (!s || !(s.slot >= 1 && s.slot <= 6)) throw new Error('unknown scene');
      m.linesAuto = m.linesAuto || m.lines.slice();
      m.lines[s.slot] = text == null ? m.linesAuto[s.slot] : String(text).replace(/\s+/g, ' ').trim().slice(0, 140);
      touch(m);
    },
    async render() {
      if (job) return;
      job = { step: 'rendering', progress: 0 }; note = '';
      const { renderDay } = await import('./render.mjs');
      renderDay(iso, { log: () => {}, progress: (p) => (job.progress = p) })
        .then(() => { const m = loadDay(iso); m.stale = false; saveDay(m); buildSite(); rev++; note = ''; })
        .catch((e) => { note = 'Render failed: ' + String(e.message).slice(0, 80); log(String(e.stack || e)); })
        .finally(() => (job = null));
    },
    async publish() {
      const m = loadDay(iso);
      // dist/ is the deployable site; PUBLISH_CMD (for example a git push or an rsync) ships it
      if (process.env.PUBLISH_CMD) { const r = spawnSync(process.env.PUBLISH_CMD, { shell: true, cwd: ROOT, encoding: 'utf8' }); if (r.status !== 0) { note = 'Publish failed: ' + String(r.stderr || r.error || '').trim().split('\n').pop().slice(0, 80); return; } }
      m.published = true; saveDay(m); buildSite(); rev++; note = process.env.PUBLISH_CMD ? 'Published' : 'Published to dist/';
    },
    async collect() {
      if (job) return;
      job = { step: 'collecting', progress: 0 }; note = '';
      const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'recap.mjs'), 'collect'], { cwd: ROOT, encoding: 'utf8' });
      job = null;
      if (r.status !== 0) { note = 'Snapshot failed: ' + String(r.stderr).trim().split('\n').pop().slice(0, 80); return; }
      iso = listDays().pop(); touch(loadDay(iso));
    },
  };

  const s = await serve(DIST, port, async (req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/studio') { res.writeHead(302, { location: '/studio/' }); res.end(); return true; }
    if (p === '/studio/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(page(iso)); return true; }
    if (p === '/api/state' && req.method === 'GET') { json(res, state(new URL(req.url, 'http://x').searchParams.get('clip') || '')); return true; }
    const act = p.startsWith('/api/') && actions[p.slice(5)];
    if (act) {
      // the custom header keeps other sites from posting here through the browser
      if (req.method !== 'POST' || req.headers['x-recap'] !== '1') { json(res, { error: 'forbidden' }, 403); return true; }
      try { const b = await body(req); await act(b); json(res, state(String(b.clip || ''))); } catch (e) { json(res, { error: String(e.message) }, 400); }
      return true;
    }
    return false;
  });
  log('studio: ' + s.url + 'studio/');
  return s;
}
