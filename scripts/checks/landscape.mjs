// Landscape phones: four real sizes. Nothing cut off or covered, the 44px header, text between the gutters, and turning the phone keeps state.
import { b, done, ok, url } from './kit.mjs';
const SIZES = [[844, 390], [932, 430], [740, 360], [667, 375]], GUT = 60;
const wait = (p, ms) => p.waitForTimeout(ms);
const fresh = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); c.setDefaultTimeout(10000); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); await p.addInitScript(() => sessionStorage.setItem('seen', '1')); await p.goto(url + '/'); await wait(p, 1500); return p; };
// every piece of text and every control in the viewport must lie between the gutters
const between = (p, w) => p.evaluate(([w, g]) => { const bad = [];
  for (const e of document.querySelectorAll('main h1,main h2,main h3,main p,main li,main a,main button,main label,main input,main textarea,.foot a,.foot p')) {
    if (e.closest('[data-off],[hidden],dialog,.gut,#dash,.stops,.hp') && !e.closest('.stops')) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || s.opacity === '0') continue;
    const r = document.createRange(); r.selectNodeContents(e); const q = e.matches('input,textarea,button,a.btn') ? e.getBoundingClientRect() : r.getBoundingClientRect();
    if (!q.width || q.bottom < 0 || q.top > innerHeight) continue; const c = e.closest('.card'); if (c && c.hasAttribute('data-off')) continue;
    if (q.left < g - 1 || q.right > w - g + 1) bad.push((e.textContent || e.id).trim().slice(0, 24) + ' ' + Math.round(q.left) + '-' + Math.round(q.right)); }
  return bad; }, [w, GUT]);
for (const [w, h] of SIZES) {
  const p = await fresh(w, h), tag = `${w}x${h}`;
  const hd = await p.evaluate(() => document.getElementById('top').getBoundingClientRect().height);
  ok(`landscape ${tag}: the header is one 44px line, at most 22% of the height`, hd === 44 && hd <= h * 0.22, hd);
  ok(`landscape ${tag}: no tab bar, no Motion or Sky chip in the header`, !(await p.locator('#tabbar').isVisible()) && !(await p.locator('.top #motion').count()) && !(await p.locator('.top #theme').count()));
  const g = await p.evaluate(() => [...document.querySelectorAll('.gut button')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom, e.dataset.act, document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2) === e]; }));
  ok(`landscape ${tag}: the five gutter buttons are 44px or more, inside the gutters, in view and not covered`, g.length === 5 && g.every(([l, r, t, bt, , top]) => r - l >= 44 && bt - t >= 44 && (r <= GUT + 2 || l >= w - GUT - 2) && t >= 0 && bt <= h && top), g);
  // walk down the whole page
  const bad = new Set(), cover = new Set(); const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += Math.round(h * 0.6)) {
    await p.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, y); await wait(p, 260);
    for (const x of await between(p, w)) bad.add(Math.round(y / 100) + ':' + x);
    const c = await p.evaluate(() => { const out = []; for (const e of document.querySelectorAll('main a[href],main button,main input,main textarea')) { if (e.closest('[data-off],dialog,.gut,.stops,[hidden]') || getComputedStyle(e).visibility === 'hidden' || !e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.bottom < 46 || r.top > innerHeight || r.left < 0 || r.right > innerWidth) continue; const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), yy = Math.min(Math.max(r.top + r.height / 2, 46), innerHeight - 1); if (r.top + r.height / 2 < 46 || r.top + r.height / 2 > innerHeight) continue; const t = document.elementFromPoint(x, yy); if (t && !(e.contains(t) || t.contains(e))) out.push((e.textContent || e.id).trim().slice(0, 20) + ' under ' + (t.id || t.className || t.tagName)); } return out; });
    for (const x of c) cover.add(Math.round(y / 100) + ':' + x);
  }
  ok(`landscape ${tag}: all text and controls sit between the 60px gutters`, !bad.size, [...bad].slice(0, 6));
  ok(`landscape ${tag}: no control in view is covered by another thing`, !cover.size, [...cover].slice(0, 6));
  // the header hides on the way down, returns on the way up
  await p.evaluate(() => { scrollTo(0, 0); }); await wait(p, 300); await p.evaluate(() => scrollBy(0, 400)); await wait(p, 600); const up = await p.evaluate(() => document.getElementById('top').getBoundingClientRect().bottom); await p.evaluate(() => scrollBy(0, -120)); await wait(p, 600); const back = await p.evaluate(() => document.getElementById('top').getBoundingClientRect().bottom);
  ok(`landscape ${tag}: the header hides while scrolling down and returns going up`, up <= 1 && back >= 40, [up, back]);
  const side = await p.evaluate(() => ['padding-left', 'padding-right'].map((q) => getComputedStyle(document.getElementById('top')).getPropertyValue(q)));
  ok(`landscape ${tag}: no script errors`, !p.errs.length, p.errs); await p.context().close();
  void side;
}

/* turning the phone keeps the stop, the tab, the form text and the dialog */
{
  const p = await fresh(844, 390), pick = async () => p.evaluate(() => ({ sign: document.querySelector('.sign[aria-selected=true]')?.textContent.trim(), name: document.getElementById('f-name').value, msg: document.getElementById('f-msg').value, stop: document.querySelector('.stops [aria-current]')?.dataset.stop, y: Math.round(scrollY), dlg: !!document.querySelector('#sum[open]') }));
  const sec = () => p.evaluate(() => { let id = ''; for (const s of ['experience', 'skills', 'try', 'about', 'contact']) if (document.getElementById(s).getBoundingClientRect().top <= innerHeight * 0.5) id = s; return id; });
  // drive stop 2
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.getElementById('experience').scrollIntoView(); }); await wait(p, 500); await p.tap('.gr [data-act=next]'); await wait(p, 900); await p.tap('.gr [data-act=next]'); await wait(p, 1200);
  const s1 = await pick(); await p.setViewportSize({ width: 390, height: 844 }); await wait(p, 1200); const s2 = await pick(), a2 = await sec();
  ok('landscape: turning the phone keeps the same drive stop and place', s1.stop === s2.stop && a2 === 'experience', [s1.stop, s2.stop, a2]);
  await p.setViewportSize({ width: 844, height: 390 }); await wait(p, 800);
  await p.evaluate(() => { document.getElementById('skills').scrollIntoView(); }); await wait(p, 500); await p.locator('.sign').nth(3).tap(); await wait(p, 600); await p.keyboard.press('Escape'); await wait(p, 500);
  await p.evaluate(() => document.getElementById('contact').scrollIntoView()); await wait(p, 500); await p.locator('#f-name').fill('Test person'); await p.locator('#f-msg').fill('A note that must survive a turn');
  const t1 = await pick(); await p.setViewportSize({ width: 390, height: 844 }); await wait(p, 1200); const t2 = await pick(), c2 = await sec();
  ok('landscape: turning the phone keeps the form text and the same section', t1.name === t2.name && t1.msg === t2.msg && t2.msg.length > 10 && c2 === 'contact', [t2, c2]);
  await p.setViewportSize({ width: 844, height: 390 }); await wait(p, 1000);
  await p.evaluate(() => document.getElementById('skills').scrollIntoView()); await wait(p, 500); const k = await p.evaluate(() => document.querySelector('.sign[aria-selected=true]')?.textContent.trim());
  await p.setViewportSize({ width: 390, height: 844 }); await wait(p, 1000); ok('landscape: turning the phone keeps the chosen skill', (await pick()).sign === k, [k, (await pick()).sign]);
  await p.setViewportSize({ width: 844, height: 390 }); await wait(p, 800); await p.evaluate(() => document.getElementById('top').scrollIntoView?.()); await p.evaluate(() => scrollTo(0, 0)); await wait(p, 500); await p.tap('#sum-open'); await wait(p, 700);
  await p.setViewportSize({ width: 390, height: 844 }); await wait(p, 900); ok('landscape: turning the phone keeps an open dialog', (await pick()).dlg && await p.locator('#sum').isVisible()); await p.keyboard.press('Escape'); await wait(p, 400);
  ok('landscape: no script errors while turning', !p.errs.length, p.errs); await p.context().close();
}
await done();
