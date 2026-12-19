import { AxeBuilder } from '@axe-core/playwright';
import { b, done, ok, url } from './kit.mjs';
const scan = async (path, theme, viewport, opener) => {
  const c = await b.newContext({ viewport }), p = await c.newPage(); await p.addInitScript((t) => { localStorage.setItem('theme', t); sessionStorage.setItem('seen', '1'); }, theme); await p.goto(url + path); await p.waitForTimeout(1200);
  await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); } scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(900);
  if (opener) { await opener(p); await p.waitForTimeout(900); }
  const v = (await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.filter((x) => ['serious', 'critical'].includes(x.impact));
  ok(`accessibility: ${path} ${theme} ${viewport.width}px${opener ? ' ' + opener.name : ''}`, !v.length, v.map((x) => [x.id, x.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '').slice(0, 110))])); await c.close(); };
const D = { width: 1440, height: 820 }, M = { width: 390, height: 844 };
const summary = (p) => p.click('#sum-open'), routecard = async (p) => { await p.click('#menu'); await p.click('#route-open'); }, sheet = (p) => p.locator('.sign').nth(2).click(), menu = (p) => p.click('#menu');
const jobs = []; for (const t of ['sunset', 'day', 'live']) { for (const path of ['/', '/cv/', '/cv/plain/', '/nope']) jobs.push([path, t, D]); jobs.push(['/', t, M], ['/', t, D, summary], ['/', t, D, routecard], ['/', t, M, sheet], ['/', t, M, menu]); }
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await scan(...jobs.shift()); })); await done();
