import { firefox, webkit } from 'playwright';
import { done, ok, shotDiff, url } from './kit.mjs';
await Promise.all([['Firefox', firefox], ['WebKit', webkit]].map(async ([n, e]) => {
  const b = await e.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = []; p.setDefaultTimeout(10000); p.on('pageerror', (x) => errs.push(String(x))); await p.goto(url + '/'); await p.waitForTimeout(3800);
  ok(`${n}: loading screen leaves and the world moves`, await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.intro')); return s.visibility === 'hidden' || s.display === 'none'; }) && await shotDiff(p, 900));
  await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto')); await p.locator('[data-stop]').nth(4).click(); await p.waitForTimeout(1800);
  ok(`${n}: the drive reaches a stop`, await p.evaluate(() => { const r = document.querySelectorAll('.card')[4].getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 6; }));
  await p.locator('.card').nth(4).locator('.flipb').click(); await p.waitForTimeout(900); ok(`${n}: a board flips`, await p.evaluate(() => !!document.querySelector('.card[data-flipped]')));
  await p.locator('[role=tab]').nth(7).click(); await p.mouse.move(5, 400); ok(`${n}: a skill opens`, await p.locator('#p7').isVisible());
  await p.click('#menu'); await p.click('#route-open'); await p.waitForTimeout(700); const o = await p.locator('#route').isVisible(); await p.keyboard.press('Escape'); await p.waitForTimeout(600); ok(`${n}: the route card opens and closes`, o && !(await p.locator('#route').isVisible()));
  await p.click('#theme'); ok(`${n}: the sky changes`, (await p.getAttribute('html', 'data-theme')) === 'day');
  await p.goto(url + '/cv/'); await p.waitForTimeout(900); 
  // Playwright's Firefox drops every PDF download, even from a bare page, so there the link and the file are checked and the click is not.
  if (e === firefox) { const l = await p.locator('#dl').evaluate((x) => ({ href: x.href, name: x.hasAttribute('download') })), r = await p.request.get(l.href); ok(`${n}: the CV link is a download and its file is a PDF (click not testable here)`, l.name && r.status() === 200 && (await r.body()).subarray(0, 5).toString() === '%PDF-'); }
  else { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#dl')]); ok(`${n}: the CV downloads`, /CV\.pdf$/.test(d.suggestedFilename())); }
   ok(`${n}: no script errors`, !errs.length, errs); await b.close(); }));
await done();
