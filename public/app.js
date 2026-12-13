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
    /* effects with their own drawing: fx(el, config, scene) returns draw(seconds into the scene) */
    const M = window.RecapFX, UP = '#14F195', DOWN = '#FF6B4A', BG = [10, 10, 11];
    const FXD = {
      // a field of cards adrift in depth that fly together into a grid, turn solid in a wave, and give way to the drawn mark.
      // Each card's own place in the page is its place in the grid; the math is in fx.js, shared with the build
      swarm(el, c) {
        const cards = $$('[data-c]', el), B = cards.map((x) => $('[data-b]', x)), grid = $('[data-grid]', el), mark = $('[data-mark]', el);
        cards.forEach((x, i) => { x.style.zIndex = String(20 + Math.round(c.cards[i].z * 10)); });
        let was = -1;
        return (t) => {
          const tt = Math.max(0, t - c.at);
          if (tt === was) return;
          was = tt;
          c.cards.forEach((k, i) => {
            const g = M.swarmAt(c, k, tt), far = Math.max(0, Math.abs(k.z) - 0.7) * (1 - g.b);
            cards[i].style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px) rotate(${g.r.toFixed(2)}deg) scale(${g.s.toFixed(3)})`;
            cards[i].style.filter = far > 0.02 ? `blur(${(far * c.blur).toFixed(1)}px)` : '';
            cards[i].style.opacity = (1 - Math.max(0, -k.z) * 0.45 * (1 - g.b)).toFixed(3);
            B[i].style.opacity = clamp((tt - c.solid - k.w) / 0.3).toFixed(3);
          });
          const sw = clamp((tt - c.swap) / 0.4), e = out3(sw);
          grid.style.opacity = (1 - sw).toFixed(3);
          mark.style.opacity = sw.toFixed(3); mark.style.transform = `scale(${(0.94 + 0.06 * e).toFixed(4)})`;
        };
      },
      // lines racing through 24 hours; the math is in fx.js, shared with the build
      race(el, c, sc) {
        const q = (a, root = el) => $$(a, root), lines = q('[data-l]'), ties = q('[data-k]'), dots = q('[data-d]'), tags = q('[data-t]'), vals = q('[data-v]'), zero = $('[data-zero]', el);
        const clock = $('[data-clock]', sc), gapEl = $('[data-gap]', sc), leads = q('[data-lead]', sc).map((box) => ({ which: box.dataset.lead, items: q('[data-i]', box), val: $('[data-lv]', box), tris: q('[data-tri]', box) }));
        const col = (v) => (v >= 0 ? UP : DOWN);
        let was = -1;
        return (t) => {
          const p = io3(clamp((t - c.at) / c.dur));
          if (p === was) return;
          was = p;
          const g = M.raceAt(c, p * (c.n - 1)), hx = g.hx.toFixed(1), top = g.order[0], last = g.order[g.order.length - 1];
          g.now.forEach((v, j) => {
            const y = g.headY[j].toFixed(1), ty = g.tagY[j].toFixed(1), k = col(v);
            lines[j].setAttribute('points', g.lines[j]); lines[j].setAttribute('stroke', k);
            dots[j].setAttribute('cx', hx); dots[j].setAttribute('cy', y); dots[j].setAttribute('fill', k);
            ties[j].setAttribute('x1', hx); ties[j].setAttribute('y1', y); ties[j].setAttribute('x2', (g.hx + 30).toFixed(1)); ties[j].setAttribute('y2', ty); ties[j].setAttribute('stroke', k);
            tags[j].style.transform = `translate(${(g.hx + 30).toFixed(1)}px, ${ty}px)`;
            vals[j].textContent = Math.abs(v).toFixed(1) + '%'; vals[j].style.color = k;
          });
          zero.setAttribute('y1', g.zeroY.toFixed(1)); zero.setAttribute('y2', g.zeroY.toFixed(1));
          if (clock) { const h = Math.round(24 * (1 - p)); clock.textContent = h > 0 ? h + 'h ago' : 'Now'; }
          if (gapEl) gapEl.textContent = (g.now[top] - g.now[last]).toFixed(1);
          for (const L of leads) {
            const j = L.which === 'top' ? top : last, v = g.now[j];
            L.items.forEach((it) => (it.hidden = +it.dataset.i !== j));
            L.val.textContent = Math.abs(v).toFixed(1) + '%'; L.val.parentNode.style.color = col(v);
            L.tris.forEach((x) => (x.hidden = (x.dataset.tri === 'up') !== (v >= 0)));
          }
        };
      },
      // the ride: the price path as a track in space, the camera flying along it. Plain 2D canvas with its own projection,
      // so it renders the same on any machine. c.pts: prices in order; c.days: [{ label, pct, up, big }], one per c.per points
      ride(el, c, sc) {
        const cv = $('canvas', el), g = cv.getContext('2d'), W = c.w, H = c.h, N = c.pts.length, mn = Math.min(...c.pts), mx = Math.max(...c.pts), A = N / 28;
        const fb = $('[data-fallback]', el); if (fb) fb.style.display = 'none';
        const hgt = c.pts.map((v) => (v - mn) / (mx - mn || 1) * A);
        const smooth = (a, r) => a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - r); j <= Math.min(a.length - 1, i + r); j++) { s += a[j]; n++; } return s / n; });
        const trk = smooth(hgt, 1), cam = smooth(smooth(hgt, 16), 16), ptAt = (a, x) => { const i = Math.max(0, Math.min(a.length - 2, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)); return a[i] + (a[i + 1] - a[i]) * f; };
        const tail = trk.slice(-120).reduce((a, b) => a + b, 0) / Math.min(120, N);
        const priceEl = $('[data-ride-price]', sc), dayEl = $('[data-ride-day]', sc), chgEl = $('[data-ride-chg]', sc), chgBox = chgEl && chgEl.parentNode, tris = $$('[data-tri]', chgBox || sc);
        const F = W * 0.9, PY = H * 0.66, HW = 1.5, FAR = 150, NEAR = 3, rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), cu = rgb(UP), cd = rgb(DOWN), GRID = [78, 78, 88], POST = [163, 161, 154], INK = [244, 242, 236];
        // a colour at a distance: it fades into the background the further it is
        let far = FAR;
        const tint = (k, d, dim = 1) => { const f = Math.max(0, 1 - d / far) ** 1.4 * dim; return `rgb(${k.map((v, i) => Math.round(BG[i] + (v - BG[i]) * f)).join(',')})`; };
        const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mixv = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
        const floor = -A * 0.35;
        let was = -1;
        return (t) => {
          const p = io3(clamp((t - c.at) / c.dur));
          if (p === was) return;
          was = p;
          // the camera chases the head from behind, above and a little to the side; at the end it swings out and looks back down the road
          // (it stays on the side from which time runs left to right, the way a chart reads)
          const u = p * (N - 1), q = clamp(((t - c.at) / c.dur - 0.72) / 0.28), back = q * q * (3 - 2 * q);
          far = FAR + 170 * back;
          const eye = mixv([u - 20, ptAt(cam, u - 2) + 10, 14 - 3 * p], [u - 22, tail + 24, 84], back), at = mixv([u + 14, ptAt(cam, u + 14) + 2, 0], [u - 30, tail + 4, 0], back);
          const fw = unit(sub(at, eye)), rt = unit(cross(fw, [0, 1, 0])), up = cross(rt, fw);
          const pr = (x, y, z) => { const v = [x - eye[0], y - eye[1], z - eye[2]], d = dot(v, fw); return d < NEAR ? null : [W / 2 + F * dot(v, rt) / d, PY - F * dot(v, up) / d, d]; };
          const quad = (a, b, d, e, fill) => { if (!a || !b || !d || !e) return; g.fillStyle = fill; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fill(); };
          const seg = (a, b, k) => { if (!a || !b) return; g.strokeStyle = tint(k, (a[2] + b[2]) / 2, 0.8); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
          g.fillStyle = 'rgb(' + BG.join(',') + ')'; g.fillRect(0, 0, W, H);
          // the floor far below, a grid in short pieces so each one fades with its own distance
          g.lineWidth = 2;
          const gx = Math.round(at[0] / 16) * 16;
          for (let x = gx - 160; x <= gx + 160; x += 16) for (let z = -96; z < 96; z += 16) seg(pr(x, floor, z), pr(x, floor, z + 16), GRID);
          for (let z = -96; z <= 96; z += 16) for (let x = gx - 160; x < gx + 160; x += 16) seg(pr(x, floor, z), pr(x + 16, floor, z), GRID);
          // the track, far to near: the road and the curtain under it, green through days that closed up, red through days down
          const i0 = Math.max(0, Math.floor(u - 150)), i1 = Math.min(N - 2, Math.floor(u + FAR)), fwd = fw[0] >= 0;
          for (let n = 0; n <= i1 - i0; n++) {
            const i = fwd ? i1 - n : i0 + n, a = pr(i, trk[i], -HW);
            if (!a) continue;
            const day = c.days[Math.min(c.days.length - 1, Math.floor(i / c.per))], k = day.up ? cu : cd, d = a[2];
            const b = pr(i, trk[i], HW), e = pr(i + 1, trk[i + 1], HW), f = pr(i + 1, trk[i + 1], -HW);
            const fb2 = pr(i, floor, HW), fe = pr(i + 1, floor, HW);
            // only the wall that faces the camera: the other one is always behind it
            quad(b, e, fe, fb2, tint(k, d, 0.22));
            // the road already ridden is solid, the road ahead a shade quieter; alternate segments give the speed
            quad(a, b, e, f, tint(k, d, (i < u ? 1 : 0.7) * (i % 2 ? 0.88 : 1)));
            // a gate at the start of each day; the week marks and the days that moved most carry their date
            if (i % c.per === 0 && i > 0 && d > 7) {
              const dd = c.days[i / c.per], top = trk[i] + 6.5, l0 = pr(i, trk[i], -HW - 1.3), l1 = pr(i, top, -HW - 1.3), r0 = pr(i, trk[i], HW + 1.3), r1 = pr(i, top, HW + 1.3);
              if (l0 && l1 && r0 && r1) {
                const strong = dd.big || dd.mark, kk = dd.big ? (dd.up ? cu : cd) : POST;
                g.strokeStyle = tint(kk, d, strong ? 1 : 0.45); g.lineWidth = Math.min(9, Math.max(1.5, (strong ? 0.34 : 0.2) * F / d)); g.lineJoin = 'round';
                g.beginPath(); g.moveTo(l0[0], l0[1]); g.lineTo(l1[0], l1[1]); g.lineTo(r1[0], r1[1]); g.lineTo(r0[0], r0[1]); g.stroke();
                const fs = Math.min(64, 2.1 * F / d);
                if (strong && fs > 10) {
                  const mid = (l1[0] + r1[0]) / 2, yb = Math.min(l1[1], r1[1]) - fs * 0.3;
                  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = tint(INK, d); g.font = `700 ${fs.toFixed(1)}px Geist, sans-serif`; g.fillText(dd.label, mid, yb);
                  // the day's change with its arrow, drawn: no font is trusted to carry a triangle
                  if (dd.big) {
                    const ps = fs * 1.5, y2 = yb - fs * 1.15; g.fillStyle = tint(kk, d); g.font = `900 ${ps.toFixed(1)}px Geist, sans-serif`;
                    const tw = g.measureText(dd.pct).width, w = ps * 0.44, x0 = mid - (tw + w * 1.4) / 2, y0 = y2 - ps * 0.06, y1 = y0 - w * 0.86;
                    g.textAlign = 'left'; g.fillText(dd.pct, x0 + w * 1.4, y2);
                    g.beginPath(); g.moveTo(x0, dd.up ? y0 : y1); g.lineTo(x0 + w, dd.up ? y0 : y1); g.lineTo(x0 + w / 2, dd.up ? y1 : y0); g.closePath(); g.fill();
                  }
                }
                g.lineWidth = 2;
              }
            }
          }
          // the head: where the price is now
          const hd = pr(u, ptAt(trk, u) + 0.55, 0);
          if (hd) { const r = Math.max(7, 0.62 * F / hd[2]); g.fillStyle = '#F4F2EC'; g.beginPath(); g.arc(hd[0], hd[1], r, 0, 7); g.fill(); }
          // the running change drifts onto the 30 day change the API reports, so the ride lands on the number shown everywhere else
          const now = ptAt(c.pts, u), day = c.days[Math.min(c.days.length - 1, Math.floor(u / c.per))], ch = (now / c.pts[0] - 1) * 100 + (c.endN - (c.pts[N - 1] / c.pts[0] - 1) * 100) * p;
          if (priceEl) priceEl.textContent = p >= 1 ? c.end : px(now);
          if (dayEl) dayEl.textContent = day.label;
          if (chgEl) { chgEl.textContent = p >= 1 ? c.endChg : Math.abs(ch).toFixed(1) + '%'; const up2 = p >= 1 ? c.endUp : ch >= 0; chgBox.style.color = up2 ? UP : DOWN; tris.forEach((x) => (x.hidden = (x.dataset.tri === 'up') !== up2)); }
        };
      },
    };
    // what the clock drives in each scene besides CSS: numbers that count up, and charts that draw behind a head
    const live = scenes.map((sc) => ({
      fx: $$('[data-fx]', sc).map((el) => { const c = JSON.parse(el.dataset.fx); return FXD[c.type](el, c, sc); }),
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
      for (const f of L.fx) f(local / 1000);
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
