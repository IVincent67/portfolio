import { chromium } from 'playwright';
import lighthouse from 'lighthouse';
import { done, ok, url } from './kit.mjs';
const port = 9300 + Math.floor(Math.random() * 500), b = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
for (const path of ['/', '/cv/']) {
  const { lhr } = await lighthouse(url + path, { port, logLevel: 'silent', output: 'json' }), s = Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
  console.log(`      Lighthouse mobile ${path} ${JSON.stringify(s)}`); ok(`Lighthouse mobile ${path}: performance 90 or more`, s.performance >= 90, s);
  for (const k of ['accessibility', 'best-practices', 'seo']) ok(`Lighthouse mobile ${path}: ${k} 100`, s[k] === 100, lhr.categories[k].auditRefs.filter((a) => a.weight && lhr.audits[a.id].score !== null && lhr.audits[a.id].score < 1).map((a) => a.id)); }
await b.close(); await done();
