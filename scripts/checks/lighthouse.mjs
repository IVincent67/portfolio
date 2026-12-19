import { chromium } from 'playwright';
import lighthouse from 'lighthouse';
import http from 'node:http';
import { done, ok, url } from './kit.mjs';
// Lighthouse reloads the page itself, so this small server adds the click that opens the dashboard or the game after load.
const click = { '/?dashboard': '#wheel', '/?game': '#tab-trip' };
const pass = http.createServer(async (q, r) => { const up = await fetch(url + q.url.split('?')[0]), type = up.headers.get('content-type') || ''; let body = Buffer.from(await up.arrayBuffer()); const sel = click[q.url];
  if (sel) body = Buffer.from(body.toString().replace('</body>', `<script>addEventListener('load',()=>setTimeout(()=>document.querySelector('${sel}').click(),1500))</script></body>`)); r.writeHead(up.status, { 'content-type': type }); r.end(body); });
await new Promise((r) => pass.listen(0, '127.0.0.1', r)); const via = `http://127.0.0.1:${pass.address().port}`;
const port = 9300 + Math.floor(Math.random() * 500), b = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
for (const path of ['/', '/cv/', '/?dashboard', '/?game']) {
  const { lhr } = await lighthouse((click[path] ? via : url) + path, { port, logLevel: 'silent', output: 'json' }), s = Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
  console.log(`      Lighthouse mobile ${path} ${JSON.stringify(s)}`); ok(`Lighthouse mobile ${path}: performance 90 or more`, s.performance >= 90, s);
  for (const k of ['accessibility', 'best-practices', 'seo']) ok(`Lighthouse mobile ${path}: ${k} 100`, s[k] === 100, lhr.categories[k].auditRefs.filter((a) => a.weight && lhr.audits[a.id].score !== null && lhr.audits[a.id].score < 1).map((a) => a.id)); }
await b.close(); pass.close(); await done();
