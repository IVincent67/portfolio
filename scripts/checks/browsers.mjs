import { firefox, webkit } from 'playwright';
import { done, ok, shotDiff, url, ctl } from './kit.mjs';
await Promise.all([['Firefox', firefox], ['WebKit', webkit]].map(async ([n, e]) => {
  const b = await e.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = []; p.setDefaultTimeout(10000); p.on('pageerror', (x) => errs.push(String(x))); await p.goto(url + '/'); await p.waitForTimeout(3800);
  ok(`${n}: loading screen leaves and the world moves`, await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.intro')); return s.visibility === 'hidden' || s.display === 'none'; }) && await shotDiff(p, 900));
  await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto')); await p.locator('[data-stop]').nth(4).click(); await p.waitForTimeout(1800);
  ok(`${n}: the drive reaches a stop`, await p.evaluate(() => { const r = document.querySelectorAll('.card')[4].getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 6; }));
  await p.locator('.card').nth(4).locator('.flipb').click(); await p.waitForTimeout(900); ok(`${n}: a board flips`, await p.evaluate(() => !!document.querySelector('.card[data-flipped]')));
  await p.locator('[role=tab]').nth(7).click(); await p.mouse.move(5, 400); ok(`${n}: a skill opens`, await p.locator('#p7').isVisible());
  await ctl(p, '#route-open'); await p.waitForTimeout(700); const o = await p.locator('#route').isVisible(); await p.keyboard.press('Escape'); await p.waitForTimeout(600); ok(`${n}: the route card opens and closes`, o && !(await p.locator('#route').isVisible()));
  await ctl(p, '#theme'); ok(`${n}: the sky changes`, (await p.getAttribute('html', 'data-theme')) === 'day');
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700); const g = await p.locator('#gas').boundingBox(); await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(1300);
  const y1 = await p.evaluate(() => scrollY); await p.waitForTimeout(400); ok(`${n}: the gas drives and then stops`, y1 > 200 && Math.abs((await p.evaluate(() => scrollY)) - y1) < 3, y1);
  const c0 = await p.textContent('#dash [data-clock=time]'); await p.waitForTimeout(1300); ok(`${n}: the clock runs`, (await p.textContent('#dash [data-clock=time]')) !== c0);
  await p.locator('#tab-trip').click(); await p.locator('#trip-stage .st').click(); await p.waitForTimeout(1500); ok(`${n}: the game starts`, await p.evaluate(() => { const t = document.querySelector('#trip-stage').trip; return t.state === 'run' && t.t > 0.5; })); await p.keyboard.press('p'); ok(`${n}: the game pauses`, (await p.evaluate(() => document.querySelector('#trip-stage').trip.state)) === 'pause');
  await p.goto(url + '/cv/'); await p.waitForTimeout(900); 
  // Playwright's Firefox drops every PDF download, even from a bare page, so there the link and the file are checked and the click is not.
  if (e === firefox) { const l = await p.locator('#dl').evaluate((x) => ({ href: x.href, name: x.hasAttribute('download') })), r = await p.request.get(l.href); ok(`${n}: the CV link is a download and its file is a PDF (click not testable here)`, l.name && r.status() === 200 && (await r.body()).subarray(0, 5).toString() === '%PDF-'); }
  else { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#dl')]); ok(`${n}: the CV downloads`, /CV\.pdf$/.test(d.suggestedFilename())); }
   ok(`${n}: no script errors`, !errs.length, errs); await b.close(); }));
await done();
