// Layout math shared by the page (app.js) and the build (src/ui/kit.mjs imports this file too),
// so a still, which has no script driving it, shows exactly the last frame of the motion.
globalThis.RecapFX = (() => {
  const lerp = (a, b, f) => a + (b - a) * f, clamp = (x) => Math.max(0, Math.min(1, x));
  // push sorted positions apart to at least `gap`, inside [lo, hi]
  function spread(ys, gap, lo, hi) {
    const y = ys.slice(), n = y.length;
    for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] + gap);
    if (n && y[n - 1] > hi) { y[n - 1] = hi; for (let i = n - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] - gap); }
    if (n && y[0] < lo) { y[0] = lo; for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] + gap); }
    return y;
  }
  // The race chart at step f (0 .. n-1). c: { w, h, r: room right of the heads for tags, t, b: top and bottom inset,
  // gap: least distance between tags, min: least half range in percent, n, series: [{ v: [percent change per step] }] }
  // The scale opens as the field spreads: it always holds every line drawn so far.
  function raceAt(c, f) {
    const n = c.n, S = c.series, W = c.w - c.r, T = c.t, B = c.h - c.b;
    if (!c._lo) {
      c._lo = []; c._hi = [];
      for (let i = 0; i < n; i++) { let a = i ? c._lo[i - 1] : -c.min, b = i ? c._hi[i - 1] : c.min; for (const s of S) { a = Math.min(a, s.v[i]); b = Math.max(b, s.v[i]); } c._lo.push(a); c._hi.push(b); }
    }
    const i = Math.max(0, Math.min(n - 2, Math.floor(f))), k = clamp(f - i);
    const a = lerp(c._lo[i], c._lo[i + 1], k), b = lerp(c._hi[i], c._hi[i + 1], k), pad = (b - a) * 0.07, top = b + pad, span = b - a + pad * 2;
    const y = (v) => T + (top - v) / span * (B - T), x = (j) => j / (n - 1) * W, hx = x(i + k);
    const now = S.map((s) => lerp(s.v[i], s.v[i + 1], k));
    const lines = S.map((s, j) => { let p = ''; for (let q = 0; q <= i; q++) p += x(q).toFixed(1) + ',' + y(s.v[q]).toFixed(1) + ' '; return p + hx.toFixed(1) + ',' + y(now[j]).toFixed(1); });
    // tags sit beside the heads, best on top, and never overlap
    const order = now.map((v, j) => j).sort((u, w) => now[w] - now[u] || u - w);
    const at = spread(order.map((j) => y(now[j])), c.gap, T + c.gap / 2, B - c.gap / 2), tagY = [];
    order.forEach((j, r) => { tagY[j] = at[r]; });
    return { hx, now, lines, headY: now.map(y), tagY, order, zeroY: y(0) };
  }
  // One card of the swarm at tt seconds. c: { drift: seconds adrift, gather: seconds a card takes to land, vy: field speed,
  // top, span: the band the field wraps in, tilt }, k: { x, y: offset of the card's place in the field from its place in the
  // grid, z: depth -1..1, r: turn, s: size adrift, d: wait before it leaves }. Returns the offset, turn, size and b: how far it has landed.
  function swarmAt(c, k, tt) {
    const start = c.drift + k.d, p = clamp((tt - start) / c.gather), b = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, ts = Math.min(tt, start), par = 1 + 0.6 * k.z;
    const y = ((k.y - c.vy * ts * par - c.top) % c.span + c.span) % c.span + c.top;
    return { x: k.x * (1 - b), y: y * (1 - b), r: (k.r + c.tilt) * (1 - b), s: k.s + (1 - k.s) * b, b };
  }
  return { lerp, clamp, spread, raceAt, swarmAt };
})();
