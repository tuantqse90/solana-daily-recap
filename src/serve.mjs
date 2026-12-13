// Tiny static file server, used for the local preview and while rendering.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.txt': 'text/plain; charset=utf-8' };

export function sendFile(req, res, file) {
  const size = fs.statSync(file).size, type = MIME[path.extname(file)] || 'application/octet-stream', range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) { // range requests, so browsers can seek the MP4
    const start = range[1] ? +range[1] : 0, end = range[2] ? Math.min(+range[2], size - 1) : size - 1;
    res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}
export function resolve(root, urlPath) {
  let file = path.join(root, decodeURIComponent(urlPath.split('?')[0]));
  if (!file.startsWith(root)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  return fs.existsSync(file) ? file : null;
}
// handler(req, res) may answer first by returning true
export function serve(root, port = 0, handler = null) {
  const server = http.createServer(async (req, res) => {
    try {
      if (handler && await handler(req, res)) return;
      const file = resolve(root, req.url);
      if (!file) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
      sendFile(req, res, file);
    } catch (e) { res.writeHead(500, { 'content-type': 'text/plain' }); res.end(String(e.message || e)); }
  });
  return new Promise((ok, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', () => ok({ server, port: server.address().port, url: `http://127.0.0.1:${server.address().port}/` })); });
}
