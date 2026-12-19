import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain' };
const DIST = process.env.DIST || 'dist'; // lets two builds be tested side by side
export function serve() {
  const srv = http.createServer(async (q, r) => {
    let f = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (/[\\/]$/.test(f)) f += 'index.html';
    try { const d = await readFile(join(DIST, f)); r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(d); }
    catch { r.writeHead(404, { 'content-type': 'text/html' }); r.end(await readFile(join(DIST, '404.html'))); }
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() })));
}
