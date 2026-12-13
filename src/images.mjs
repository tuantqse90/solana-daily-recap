// Copies every logo a recap uses next to it, so pages and renders never depend on a remote image host.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

async function grab(src, dir) {
  const name = crypto.createHash('sha1').update(src).digest('hex').slice(0, 12) + '.png', file = path.join(dir, name);
  if (fs.existsSync(file)) return name;
  const res = await fetch(src, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const tmp = file + '.src';
  fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
  // one size and one format for every logo: 256 px square PNG (first frame for animated images)
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-frames:v', '1', '-vf', 'scale=256:256:force_original_aspect_ratio=increase,crop=256:256', file]);
  fs.rmSync(tmp, { force: true });
  if (r.status !== 0 || !fs.existsSync(file)) throw new Error('not an image');
  return name;
}

// rewrites every img field in the model to a site relative path, or null when the image cannot be fetched
export async function localize(model, dayDir) {
  const dir = path.join(dayDir, 'img');
  fs.mkdirSync(dir, { recursive: true });
  const holders = [model.sol, ...model.gainers, ...model.losers, model.mover, ...model.pools, ...model.venues].filter((x) => x && x.img && /^https?:/.test(x.img));
  await Promise.all(holders.map(async (h) => { try { h.img = `d/${model.date.iso}/img/${await grab(h.img, dir)}`; } catch (e) { h.img = null; } }));
  return model;
}
