// Solana Daily Recap: copy buttons, range toggle, embed builder, history filter and the clip player. No dependencies.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* copy */
  const put = (text) => {
    const old = () => { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); };
    try { navigator.clipboard.writeText(text).catch(old); } catch (e) { old(); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy],[data-copy-from]');
    if (!b) return;
    put(b.dataset.copyFrom ? $(b.dataset.copyFrom).textContent : b.dataset.copy);
    b.classList.add('done'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('done'), 1600);
  });

  /* 24h / 30 days */
  for (const box of $$('[data-ranges]')) box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-range]');
    if (!b) return;
    $$('[data-range]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-show]', box).forEach((x) => (x.hidden = x.dataset.show !== b.dataset.range));
  });

  /* embed builder */
  const eb = $('[data-embed]');
  if (eb) {
    const ws = JSON.parse(eb.dataset.embed), frame = $('[data-preview]', eb), code = $('[data-code]', eb), stage = $('[data-stage]', eb);
    let w = ws[0].id, theme = 'dark';
    const draw = () => {
      const o = ws.find((x) => x.id === w), file = o.id + '.html' + (theme === 'light' ? '?theme=light' : ''), src = new URL(file, location.href).href;
      // the snippet points at the public site, also when this page is a local preview
      const home = document.querySelector('meta[property="og:url"]'), pub = new URL(file, home ? home.content : location.href).href;
      if (frame.src !== src) frame.src = src;
      frame.height = o.h;
      code.textContent = `<iframe src="${pub}" width="480" height="${o.h}" style="border:0;max-width:100%" loading="lazy" title="Solana Daily Recap"></iframe>`;
      stage.style.background = theme === 'light' ? '#EDEBE6' : '#131316';
      $$('[data-widget]', eb).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.widget === w)));
      $$('[data-theme-pick]', eb).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themePick === theme)));
    };
    eb.addEventListener('click', (e) => {
      const a = e.target.closest('[data-widget]'), t = e.target.closest('[data-theme-pick]');
      if (a) w = a.dataset.widget; else if (t) theme = t.dataset.themePick; else return;
      draw();
    });
    draw();
  }

  /* stills that scale with their box */
  const fluids = $$('.fluid');
  if (fluids.length) {
    const size = (el) => el.style.setProperty('--k', (el.clientWidth / 1080).toFixed(5));
    const ro = new ResizeObserver((es) => es.forEach((e) => size(e.target)));
    fluids.forEach((el) => { size(el); ro.observe(el); });
  }

  /* history: filter the clips by template */
  for (const box of $$('[data-filters]')) box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    $$('[data-filter]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-kind]').forEach((x) => (x.hidden = b.dataset.filter !== 'all' && x.dataset.kind !== b.dataset.filter));
  });

  /* player: one clock drives every animation in the visible scene (CSS keyframes, counting numbers, chart heads),
     so it can pause, seek and render frame by frame */
  const P = $('[data-player]');
  if (P) {
    const stage = $('.stage', P), scenes = [...stage.children], meta = JSON.parse(stage.dataset.scenes), bare = P.hasAttribute('data-bare');
    const total = Math.round(meta.reduce((a, s) => a + s.dur, 0) * 1000), fmt = (ms) => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    const nameEl = $('[data-name]', P), timeEl = $('[data-time]', P), toggleBtn = $('[data-toggle]', P), audio = $('[data-audio]', P), rows = $$('[data-at]', P), fillEl = $('[data-fill]', P);
    const clamp = (x) => Math.max(0, Math.min(1, x)), out3 = (p) => 1 - Math.pow(1 - p, 3), io3 = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const px = (n) => (n >= 100 ? '$' + n.toFixed(0) : n >= 1 ? '$' + n.toFixed(2) : n > 0 ? '$' + n.toFixed(Math.min(12, 2 - Math.floor(Math.log10(n)))) : '$0');
    // what the clock drives in each scene besides CSS: numbers that count up, and charts that draw behind a head
    const live = scenes.map((sc) => ({
      nums: $$('[data-count]', sc).map((el) => ({ el, to: +el.dataset.count, dec: +el.dataset.dec, pre: el.dataset.pre, suf: el.dataset.suf, at: el.dataset.at * 1000, dur: el.dataset.dur * 1000, end: el.textContent, shown: el.textContent })),
      charts: $$('[data-chart]', sc).map((el) => {
        const c = JSON.parse(el.dataset.chart), n = c.pts.length, mn = Math.min(...c.pts), r = Math.max(...c.pts) - mn || 1;
        const xy = c.pts.map((v, i) => [(i / (n - 1)) * c.w, c.pad + (1 - (v - mn) / r) * (c.h - c.pad * 2)]), cum = [0];
        for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
        return { c, xy, cum, line: $('[data-line]', el), head: $('[data-head]', el), clip: $('[data-clip]', el), tip: c.tip ? $('[data-tip="' + c.tip + '"]', sc) : null, p: -1 };
      }),
    }));
    let cur = -1, pos = 0, base = 0, playing = !bare, sound = false;
    const at = (ms) => { let i = meta.length - 1; while (i > 0 && ms < meta[i].start * 1000) i--; return i; };
    const show = (i) => { scenes.forEach((s, j) => s.classList.toggle('on', j === i)); cur = i; if (nameEl) nameEl.textContent = meta[i].name; rows.forEach((r, j) => r.setAttribute('aria-current', String(j === i))); };
    const drive = () => {
      const local = pos - meta[cur].start * 1000, L = live[cur];
      for (const k of L.nums) {
        const p = clamp((local - k.at) / k.dur), text = p >= 1 ? k.end : k.pre + (k.to * out3(p)).toLocaleString('en-US', { minimumFractionDigits: k.dec, maximumFractionDigits: k.dec }) + k.suf;
        if (text !== k.shown) k.el.textContent = k.shown = text;
      }
      for (const g of L.charts) {
        const p = io3(clamp((local - g.c.at * 1000) / (g.c.dur * 1000)));
        if (p === g.p) continue;
        g.p = p;
        const last = g.cum.length - 1, want = p * g.cum[last];
        let i = 1; while (i < last && g.cum[i] < want) i++;
        const f = clamp((want - g.cum[i - 1]) / (g.cum[i] - g.cum[i - 1] || 1)), x = g.xy[i - 1][0] + (g.xy[i][0] - g.xy[i - 1][0]) * f, y = g.xy[i - 1][1] + (g.xy[i][1] - g.xy[i - 1][1]) * f;
        g.line.style.strokeDashoffset = String(1 - p);
        g.head.setAttribute('cx', x.toFixed(1)); g.head.setAttribute('cy', y.toFixed(1)); g.head.style.opacity = p > 0 ? '1' : '0';
        g.clip.setAttribute('width', x.toFixed(1));
        if (g.tip) g.tip.textContent = p >= 1 ? g.c.end : px(g.c.pts[i - 1] + (g.c.pts[i] - g.c.pts[i - 1]) * f);
      }
    };
    const sync = () => {
      const local = pos - meta[cur].start * 1000;
      for (const a of scenes[cur].getAnimations({ subtree: true })) {
        a.currentTime = local;
        // play() on a finished animation would rewind it, so only unfinished ones are resumed
        if (playing && local < a.effect.getComputedTiming().endTime) a.play(); else a.pause();
      }
      drive();
    };
    const paint = () => { const tc = $('[data-tc]', scenes[cur]); if (tc) tc.textContent = fmt(pos); if (timeEl) timeEl.textContent = fmt(pos); if (fillEl) fillEl.style.width = (pos / total * 100).toFixed(2) + '%'; };
    const seek = (ms) => { pos = Math.max(0, Math.min(total - 1, ms)); const i = at(pos); if (i !== cur) show(i); sync(); base = performance.now() - pos; paint(); if (audio && sound) audio.currentTime = pos / 1000; };
    const setPlaying = (on) => {
      playing = on; base = performance.now() - pos; sync();
      if (toggleBtn) { toggleBtn.setAttribute('aria-label', on ? 'Pause' : 'Play'); $('[data-ico-pause]', P).hidden = !on; $('[data-ico-play]', P).hidden = on; }
      if (audio) { if (on && sound) { audio.currentTime = pos / 1000; audio.play().catch(() => {}); } else audio.pause(); }
    };
    const jump = (d) => { const i = (cur + d + meta.length) % meta.length; seek(meta[i].start * 1000); setPlaying(true); };
    const tick = () => {
      if (playing) {
        pos = performance.now() - base;
        if (pos >= total) { seek(0); if (audio && sound) audio.play().catch(() => {}); }
        else { const i = at(pos); if (i !== cur) { show(i); sync(); } else drive(); paint(); }
      }
      requestAnimationFrame(tick);
    };
    if (!bare) {
      const fitBox = $('[data-fit]', P), box = $('[data-box]', P), bar = $('[data-bar]', P);
      const fit = () => { const k = Math.max(0.1, Math.min((fitBox.clientWidth - 24) / 1080, fitBox.clientHeight / 1920)); box.style.width = 1080 * k + 'px'; box.style.height = 1920 * k + 'px'; stage.style.transform = `scale(${k})`; };
      fit(); addEventListener('resize', fit);
      toggleBtn.addEventListener('click', () => setPlaying(!playing));
      $('[data-prev]', P).addEventListener('click', () => jump(-1));
      $('[data-next]', P).addEventListener('click', () => jump(1));
      box.addEventListener('click', () => setPlaying(!playing));
      rows.forEach((r) => r.addEventListener('click', () => { seek(+r.dataset.at * 1000); setPlaying(true); }));
      if (bar) bar.addEventListener('click', (e) => { const b = bar.getBoundingClientRect(); seek(clamp((e.clientX - b.left) / b.width) * total); });
      const sb = $('[data-sound]', P);
      if (sb) sb.addEventListener('click', () => { sound = !sound; sb.setAttribute('aria-label', sound ? 'Sound off' : 'Sound on'); $('[data-ico-mute]', P).hidden = sound; $('[data-ico-sound]', P).hidden = !sound; if (sound && playing) { audio.currentTime = pos / 1000; audio.play().catch(() => {}); } else audio.pause(); });
      addEventListener('keydown', (e) => { if (e.target.closest('button,a,input,textarea')) return; if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); } else if (e.key === 'ArrowRight') jump(1); else if (e.key === 'ArrowLeft') jump(-1); });
      const t = /[#&]t=(\d+(\.\d+)?)/.exec(location.hash);
      seek(t ? +t[1] * 1000 : 0);
      requestAnimationFrame(tick);
    } else seek(0);
    const imgs = $$('img', P).map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; })));
    window.recap = { seek, total, meta, ready: Promise.all([document.fonts.ready, ...imgs]).then(() => seek(pos)) };
  }
})();
