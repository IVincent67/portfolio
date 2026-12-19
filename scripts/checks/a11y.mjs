import { AxeBuilder } from '@axe-core/playwright';
import { open, b, done, ok, url, ctl } from './kit.mjs';
const scan = async (path, theme, viewport, opener) => {
  const c = await b.newContext({ viewport }), p = await c.newPage(); await p.addInitScript((t) => { localStorage.setItem('theme', t); sessionStorage.setItem('seen', '1'); }, theme); await p.goto(url + path); await p.waitForTimeout(1200);
  await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); } scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(900);
  if (opener) { await opener(p); await p.waitForTimeout(900); }
  const v = (await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.filter((x) => ['serious', 'critical'].includes(x.impact));
  ok(`accessibility: ${path} ${theme} ${viewport.width}px${opener ? ' ' + opener.name : ''}`, !v.length, v.map((x) => [x.id, x.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '').slice(0, 110))])); await c.close(); };
const D = { width: 1440, height: 820 }, M = { width: 390, height: 844 };
const summary = (p) => p.click('#sum-open'), routecard = async (p) => { await ctl(p, '#route-open'); }, sheet = (p) => p.locator('.sign').nth(2).click(), menu = (p) => p.click('#menu');
const dashboard = (p) => p.locator('#fold').click(), phonedash = (p) => p.locator('#wheel').click(), keylist = async (p) => { await ctl(p, '#keys-open'); }, game = async (p) => { await p.locator('#tab-trip').click(); await p.locator('#trip-stage .st').waitFor(); };
const jobs = []; for (const t of ['sunset', 'day', 'live']) { for (const path of ['/', '/cv/', '/cv/plain/', '/nope']) jobs.push([path, t, D]); jobs.push(['/', t, M], ['/', t, D, summary], ['/', t, D, routecard], ['/', t, M, sheet], ['/', t, M, menu], ['/', t, D, dashboard], ['/', t, M, phonedash], ['/', t, D, keylist], ['/', t, D, game], ['/', t, M, game]); }
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await scan(...jobs.shift()); }));
// Panels are see-through and axe can't look behind them. So: the real colors of each text, over the hardest thing the bay can put behind it.
{ const hard = { sunset: ['#FFEDBC', '#FFD27A', '#E8407F'], day: ['#1A1030', '#5F6FA8', '#1F8A96'] };
  for (const sky of ['sunset', 'day']) { const p = await open('/'); await p.waitForTimeout(2600);
    const low = await p.evaluate(([sky, back]) => { document.documentElement.dataset.theme = sky; const num = (s) => { const m = s.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; }, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, over = (t, u) => [0, 1, 2].map((i) => t[i] * t[3] + u[i] * (1 - t[3])); const out = []; const st = document.createElement('style'); st.textContent = '*{transition:none!important;animation:none!important}'; document.head.append(st);
      for (const e of document.querySelectorAll(':is(.panel,.face,.stat) :is(h2,h3,p,li,dt,dd,strong,span,button,a,label,legend)')) { if (e.closest('dialog,.hp,[hidden]') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; const cs = getComputedStyle(e), big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
        for (const b of back) { const layers = []; let solid = false; for (let q = e; q && q !== document.body; q = q.parentElement) { const g = num(getComputedStyle(q).backgroundColor); if (g[3]) layers.push(g); if (g[3] === 1) { solid = true; break; } } let u = hex(b); for (const g of layers.reverse()) u = over(g, u); const x = lum(over(num(cs.color), u)), y = lum(u), r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); if (r < (big ? 3 : 4.5) && !solid) out.push(`${e.textContent.trim().slice(0, 24)} ${r.toFixed(1)} on ${b}`); } }
      return [...new Set(out)].slice(0, 12); }, [sky, hard[sky]]); ok(`panels: text stays readable over the brightest and darkest scenery, ${sky}`, !low.length, low); await p.context().close(); } }
await done();
