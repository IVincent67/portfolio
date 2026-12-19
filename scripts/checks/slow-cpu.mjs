import { b, done, ok, url } from './kit.mjs';
const c = await b.newContext({ viewport: { width: 1440, height: 820 } }), p = await c.newPage(), cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
await p.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); });
await p.goto(url + '/', { waitUntil: 'load' }); await p.waitForTimeout(50); const loaded = await p.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventEnd), t = Date.now(), level = () => p.evaluate(() => document.documentElement.dataset.quality);
console.log(`      starts at ${await level()}`); let q = ''; while (Date.now() - t < 15000 && q !== 'low') { await p.waitForTimeout(250); q = await level(); }
ok('6x slower processor: the world drops to low quality', q === 'low', q); console.log(`      ${q} after ${((Date.now() - t) / 1000).toFixed(1)}s`);
await p.evaluate(() => { window.__gap = []; let a = performance.now(); const f = (n) => { window.__gap.push(n - a); a = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }); await p.mouse.move(700, 400); const y0 = await p.evaluate(() => scrollY);
for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 160); await p.waitForTimeout(70); }
const r = await p.evaluate(() => { const g = window.__gap.slice(2).sort((x, y) => x - y); return { y: scrollY, avg: Math.round(g.reduce((x, y) => x + y, 0) / g.length), p95: Math.round(g[Math.floor(g.length * 0.95)]), max: Math.round(g[g.length - 1]) }; });
ok('6x slower processor: scrolling stays responsive', r.y > y0 + 2000 && r.avg <= 50 && r.p95 <= 100, r); console.log('      frame gaps while scrolling, ms: ' + JSON.stringify(r));
const after = await p.evaluate((l) => window.__long.filter(([s]) => s >= l).map(([, d]) => d), loaded); ok('6x slower processor: no task after load is over 200ms', after.every((d) => d <= 200), after.filter((d) => d > 200)); console.log(`      longest task after load: ${Math.max(0, ...after)} ms`); await done();
