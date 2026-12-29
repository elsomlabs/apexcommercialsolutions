// Usage: node serve.mjs [port]
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'site');
const PORT = Number(process.argv[2]) || 4450;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.gif': 'image/gif', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.webm': 'video/webm', '.mp4': 'video/mp4',
};
const file = async (f) => { try { const s = await stat(f); return s.isFile() ? s : null; } catch { return null; } };

http.createServer(async (req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  p = p.replace(/\/+$/, '') || '/index.html';
  let f = path.join(ROOT, p), status = 200;
  if (!f.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  let s = await file(f);
  if (!s) s = await file((f += '.html'));
  if (!s) { status = 404; s = await file((f = path.join(ROOT, '404.html'))); }
  if (!s) { res.writeHead(404).end('Not found'); return; }
  const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  const r = status === 200 && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  let opts = {};
  if (r) {
    const start = +r[1], end = Math.min(r[2] ? +r[2] : s.size - 1, s.size - 1);
    if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }).end(); return; }
    opts = { start, end }; status = 206;
    h['Content-Range'] = `bytes ${start}-${end}/${s.size}`; h['Content-Length'] = end - start + 1;
  } else h['Content-Length'] = s.size;
  res.writeHead(status, h);
  if (req.method === 'HEAD') res.end(); else createReadStream(f, opts).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
