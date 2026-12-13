// Solana Daily Recap: copy buttons, range toggle, embed builder and the video player. No dependencies.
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
      const o = ws.find((x) => x.id === w), src = new URL(o.id + '.html' + (theme === 'light' ? '?theme=light' : ''), location.href).href;
      if (frame.src !== src) frame.src = src;
      frame.height = o.h;
      code.textContent = `<iframe src="${src}" width="480" height="${o.h}" style="border:0;max-width:100%" loading="lazy" title="Solana Daily Recap"></iframe>`;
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

  /* player: one clock drives every CSS animation in the visible scene, so it can pause, seek and render frame by frame */
  const P = $('[data-player]');
  if (P) {
    const stage = $('.stage', P), scenes = [...stage.children], meta = JSON.parse(stage.dataset.scenes), bare = P.hasAttribute('data-bare');
    const total = meta.reduce((a, s) => a + s.dur, 0) * 1000, fmt = (ms) => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    const nameEl = $('[data-name]', P), timeEl = $('[data-time]', P), toggleBtn = $('[data-toggle]', P), audio = $('[data-audio]', P);
    let cur = -1, pos = 0, base = 0, playing = !bare, sound = false;
    const at = (ms) => { let i = meta.length - 1; while (i > 0 && ms < meta[i].start * 1000) i--; return i; };
    const show = (i) => { scenes.forEach((s, j) => s.classList.toggle('on', j === i)); cur = i; if (nameEl) nameEl.textContent = meta[i].name; };
    const sync = () => {
      const local = pos - meta[cur].start * 1000;
      for (const a of scenes[cur].getAnimations({ subtree: true })) {
        a.currentTime = local;
        // play() on a finished animation would rewind it, so only unfinished ones are resumed
        if (playing && local < a.effect.getComputedTiming().endTime) a.play(); else a.pause();
      }
    };
    const paint = () => { const tc = $('[data-tc]', scenes[cur]); if (tc) tc.textContent = fmt(pos); if (timeEl) timeEl.textContent = fmt(pos); };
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
        else { const i = at(pos); if (i !== cur) { show(i); sync(); } paint(); }
      }
      requestAnimationFrame(tick);
    };
    if (!bare) {
      const fitBox = $('[data-fit]', P), box = $('[data-box]', P);
      const fit = () => { const k = Math.max(0.1, Math.min((fitBox.clientWidth - 24) / 1080, fitBox.clientHeight / 1920)); box.style.width = 1080 * k + 'px'; box.style.height = 1920 * k + 'px'; stage.style.transform = `scale(${k})`; };
      fit(); addEventListener('resize', fit);
      toggleBtn.addEventListener('click', () => setPlaying(!playing));
      $('[data-prev]', P).addEventListener('click', () => jump(-1));
      $('[data-next]', P).addEventListener('click', () => jump(1));
      box.addEventListener('click', () => setPlaying(!playing));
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
