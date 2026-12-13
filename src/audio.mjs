// The soundtrack, synthesised from a clip's cue sheet so every hit lands on a cut or on something appearing on screen.
// No samples and no licences: a pad, a soft pulse, and small notes for the things that appear.
const SR = 48000, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// spec = { dur, cuts: [seconds], bed: { padTo, arpFrom, arpTo, kickFrom, kickTo, kickEvery, hatFrom, hatTo }, cues: [{ type, t, ... }] }
export function soundtrack(spec) {
  const DUR = spec.dur, N = Math.round(SR * DUR), bed = spec.bed, cuts = spec.cuts || [];
  const dry = [new Float32Array(N), new Float32Array(N)], send = [new Float32Array(N), new Float32Array(N)];
  let seed = 20261213;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const noise = () => rnd() * 2 - 1;
  function voice(t0, len, fn, { gain = 1, pan = 0, rev = 0 } = {}) {
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR), gl = Math.cos(((pan + 1) * Math.PI) / 4) * gain, gr = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
    for (let i = 0; i < n; i++) { const j = i0 + i; if (j < 0 || j >= N) continue; const v = fn(i / SR, len); dry[0][j] += v * gl; dry[1][j] += v * gr; send[0][j] += v * gl * rev; send[1][j] += v * gr * rev; }
  }
  const svf = () => { let lp = 0, bp = 0; return (x, fc, damp = 0.5) => { const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6.5)) / SR); lp += f * bp; const hp = x - lp - damp * bp; bp += f * hp; return { lp, bp, hp }; }; };
  const osc = (shape = 'sin') => { let ph = 0; return (f) => { ph += f / SR; ph -= Math.floor(ph); return shape === 'saw' ? 2 * ph - 1 : shape === 'tri' ? 4 * Math.abs(ph - 0.5) - 1 : Math.sin(TAU * ph); }; };
  const win = (t, len, a = 0.005, r = 0.02) => clamp(t / a) * clamp((len - t) / r);
  const kick = (t, gain, tau = 0.16) => { const o = osc(); voice(t, 0.8, (tt) => o(48 + 90 * Math.exp(-tt / 0.03)) * Math.exp(-tt / tau), { gain }); };
  const note = (t, f, gain, tau = 0.22, pan = 0, rev = 0.6) => { const o = osc(), o2 = osc(); voice(t, tau * 7, (tt) => (o(f) + 0.22 * o2(f * 2.003)) * Math.exp(-tt / tau) * clamp(tt / 0.003), { gain, pan, rev }); };
  const tick = (t, gain, fc = 6500, pan = 0) => { const f = svf(); voice(t, 0.02, (tt) => f(noise(), fc, 0.6)[fc > 2000 ? 'hp' : 'bp'] * Math.exp(-tt / 0.004), { gain, pan, rev: 0.2 }); };
  const whoosh = (t, len, gain) => { for (const side of [-1, 1]) { const f = svf(); voice(t, len, (tt) => { const p = tt / len, sw = Math.pow(p, 2.2); return f(noise(), 300 + 3200 * sw, 0.45).bp * sw * (1 - clamp((p - 0.94) / 0.06)); }, { gain, pan: side * 0.7, rev: 0.4 }); } };
  const glide = (t, len, f0, f1, gain) => { const o = osc(), o2 = osc('tri'); voice(t, len, (tt) => { const f = f0 * Math.pow(f1 / f0, tt / len); return (o(f) * 0.8 + o2(f * 2) * 0.2) * win(tt, len, 0.08, 0.12); }, { gain, rev: 0.6 }); };

  // D minor, one chord every 4 seconds: Dm, Bb, F, C
  const CH = [{ root: 73.42, tones: [293.66, 349.23, 440.0] }, { root: 58.27, tones: [233.08, 293.66, 349.23] }, { root: 87.31, tones: [220.0, 261.63, 349.23] }, { root: 65.41, tones: [196.0, 261.63, 329.63] }];
  const chord = (t) => CH[Math.floor(t / 4) % 4];

  // pad
  for (let b = 0; b * 4 < bed.padTo; b++) CH[b % 4].tones.forEach((f, k) => { const o = osc(), o2 = osc('tri'), o3 = osc(), lp = svf(); voice(b * 4 - 0.3, 4.9, (t, len) => lp(o(f) * 0.6 + o2(f * 1.003) * 0.3 + o3(f / 2) * 0.35, 1400, 0.9).lp * win(t, len, 0.9, 1.3), { gain: 0.055, pan: [-0.5, 0.5, 0][k], rev: 0.7 }); });
  // arpeggio, eighth notes
  for (let t = bed.arpFrom; t < bed.arpTo; t += 0.25) { const c = chord(t), k = [0, 1, 2, 1][Math.round(t / 0.25) % 4]; note(t, c.tones[k] * 2, t < bed.kickFrom ? 0.024 : 0.032, 0.11, (Math.round(t / 0.25) % 2 ? 0.4 : -0.4), 0.75); }
  // pulse: soft kick and bass on the beat (kickEvery 1 = one a second, 0.5 = double time), hats on the off beats
  const beat = bed.kickEvery || 1;
  for (let t = bed.kickFrom; t < bed.kickTo - 0.01; t += beat) {
    const cut = cuts.some((x) => Math.abs(x - t) < 0.01), whole = Math.abs(t - Math.round(t)) < 0.01, c = chord(t), o = osc(), o2 = osc();
    kick(t, cut ? 0.22 : whole ? 0.12 : 0.07);
    if (whole) voice(t, 0.9, (tt) => (o(c.root) + 0.7 * o2(c.root * 2)) * Math.exp(-tt / 0.32) * clamp(tt / 0.006), { gain: 0.085 });
  }
  for (let t = bed.hatFrom; t < bed.hatTo; t += 0.5) tick(t, 0.024, 7500, 0.25);
  // cuts
  for (const t of cuts) whoosh(t - 0.5, 0.5, 0.075);

  // what appears on screen
  const SCALE = { up: [587.33, 698.46, 783.99, 880.0, 1046.5], down: [1046.5, 880.0, 783.99, 698.46, 587.33], flat: [880.0, 880.0, 1046.5, 880.0, 1174.66] };
  const cue = {
    hit: (c) => { kick(c.t, c.gain || 0.24, c.low ? 0.3 : 0.22); if (c.low) note(c.t, 146.83, 0.1, 0.5); },
    rows: (c) => { for (let j = 0; j < c.n; j++) note(c.t + j * (c.gap || 0.12), SCALE[c.scale][j % 5], 0.075, 0.2, -0.4 + j * 0.2); },
    draw: (c) => { glide(c.t, c.len, c.rising ? 220 : 440, c.rising ? 440 : 220, 0.04); note(c.t + c.len, c.rising ? 880 : 440, 0.075, 0.3); },
    dots: (c) => c.cells.forEach((live, j) => { const t = c.t + j * 0.02, pan = -0.8 + (j % 10) * 0.18; if (live) note(t, 1760, 0.045, 0.09, pan, 0.6); else tick(t, 0.07, 420, pan); }),
    chime: (c) => [587.33, 880.0, 1174.66].forEach((f, k) => note(c.t + k * 0.08, f, 0.09, 0.45, -0.3 + k * 0.3, 0.9)),
    // a number counting up: quick soft ticks that speed up, then the note it lands on
    count: (c) => { for (let k = 0, t = 0; t < c.len; k++, t += Math.max(0.035, 0.11 - k * 0.006)) tick(c.t + t, 0.03, 5200, k % 2 ? 0.3 : -0.3); note(c.t + c.len, c.rising ? 1174.66 : 587.33, 0.06, 0.25); },
    // one step of a countdown: the note climbs (or falls) with each rank
    step: (c) => { const sc = SCALE[c.rising ? 'up' : 'down']; note(c.t, sc[Math.min(4, Math.round(c.k * 4 / Math.max(1, c.of - 1)))], 0.085, 0.3); },
    riser: (c) => { whoosh(c.t, c.len, 0.11); glide(c.t, c.len, 220, 660, 0.035); },
  };
  for (const c of spec.cues) cue[c.type](c);

  // reverb: Schroeder, 6 combs and 3 allpasses per side
  const reverb = (x, off) => {
    const out = new Float32Array(N), combs = [1695, 1760, 1623, 1548, 1867, 1423].map((d) => ({ buf: new Float32Array(d + off), i: 0, lp: 0 }));
    for (let n = 0; n < N; n++) { let acc = 0; for (const c of combs) { const y = c.buf[c.i]; c.lp = y * 0.72 + c.lp * 0.28; c.buf[c.i] = x[n] + c.lp * 0.84; c.i = (c.i + 1) % c.buf.length; acc += y; } out[n] = acc / combs.length; }
    for (const d of [245 + off, 605 + off, 373]) { const buf = new Float32Array(d); let i = 0; for (let n = 0; n < N; n++) { const b = buf[i], v = out[n] + b * 0.5; buf[i] = v; out[n] = b - v * 0.5; i = (i + 1) % d; } }
    return out;
  };
  const wet = [reverb(send[0], 0), reverb(send[1], 29)];

  // master: rumble guard, gentle glue, fades, peak at 0.89
  const mix = [new Float32Array(N), new Float32Array(N)], k = Math.exp((-TAU * 24) / SR);
  let peak = 0;
  for (let ch = 0; ch < 2; ch++) { let hi = 0, ho = 0; for (let n = 0; n < N; n++) { const x = dry[ch][n] + wet[ch][n] * 0.5; ho = k * (ho + x - hi); hi = x; mix[ch][n] = Math.tanh(ho * 2.2) / Math.tanh(2.2) * clamp(n / (0.01 * SR)) * clamp((N - n) / (0.5 * SR)); peak = Math.max(peak, Math.abs(mix[ch][n])); } }
  return (gain = 0.89 / peak) => {
    const buf = Buffer.alloc(44 + N * 4);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
    for (let n = 0; n < N; n++) for (let ch = 0; ch < 2; ch++) buf.writeInt16LE(Math.round(clamp(mix[ch][n] * gain, -1, 1) * 32767), 44 + n * 4 + ch * 2);
    return { buf, gain };
  };
}
