// At each size: no sideways scroll, no cut text, no covered control.
import { blocked, done, ok, open } from './kit.mjs';
const clipped = (p) => p.evaluate(() => { const out = [], W = innerWidth;
  for (const e of document.querySelectorAll('h1,h2,h3,p,li,a,button,label,legend,dt,dd,span,strong')) {
    const s = getComputedStyle(e); if (!e.offsetParent || s.visibility === 'hidden' || e.closest('dialog,.skip,.hp,[hidden],[aria-hidden=true]') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), t = e.textContent.trim().slice(0, 28); if (!r.width) continue;
    if (!e.closest('.boards') && (r.left < -1 || r.right > W + 1)) out.push('outside the screen: ' + t);
    for (let q = e; q && q !== document.body; q = q.parentElement) { const o = getComputedStyle(q); if (o.overflowX === 'visible' && o.overflowY === 'visible') continue; const c = q.getBoundingClientRect();
      if (/hidden|clip/.test(o.overflowY) && (r.bottom > c.bottom + 2 || r.top < c.top - 2) && !q.matches('.pin')) out.push('cut top or bottom: ' + t); if (/hidden|clip/.test(o.overflowX) && r.right > c.right + 2 && !e.closest('.boards')) out.push('cut at the side: ' + t); }
  } return [...new Set(out)]; });
export const fit = async (sizes) => { await Promise.all(sizes.map(async ([w, h, dpr = 1, note = '']) => { for (const path of ['/', '/cv/', '/cv/plain/', '/nope']) {
  const p = await open(path, { viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 800 || h < 500 }); await p.waitForTimeout(2600);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), cut = await clipped(p), cov = await blocked(p), n = `${path} at ${w}x${h}${note}`;
  ok(`${n}: no sideways scroll`, over <= 0, over); ok(`${n}: no cut text`, !cut.length, cut); ok(`${n}: no covered control`, !cov.length, cov);
  if (path === '/') { const bad = []; await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto')); for (let i = 0; i < 6; i++) { await p.locator('[data-stop]').nth(i).click(); await p.waitForTimeout(900);
      const r = await p.evaluate((k) => { const c = document.querySelectorAll('.card')[k].getBoundingClientRect(); return { head: Math.round(c.top - document.querySelector('.dsub').getBoundingClientRect().bottom), gap: Math.round(document.querySelector('.stops').getBoundingClientRect().top - c.bottom), left: Math.round(c.left), right: Math.round(innerWidth - c.right) }; }, i); if (r.head < 0 || r.gap < 0 || r.left < 0 || r.right < 0) bad.push({ stop: i + 1, ...r }); }
    ok(`${n}: all six boards fit above the timeline`, !bad.length, bad); }
  await p.context().close(); } })); await done(); };
