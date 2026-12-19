import { b, close, done, existsSync, join, ok, open, blocked, overlaps, shotDiff, readFileSync, walk, DIST, ctl } from './kit.mjs';
{ const p = await open('/'); await p.waitForTimeout(3500);
  ok('home: no script errors', !p.errs.length, p.errs); ok('home: backdrop is moving', await shotDiff(p, 500));
  ok('home: h1 is the full name', (await p.getAttribute('h1', 'aria-label')) === 'Ian Vincent Geyrozaga');
  const n = await p.locator('[data-stop]').count();
  for (let i = 0; i < n; i++) { await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto')); await p.locator('[data-stop]').nth(i).click(); await p.waitForTimeout(1500);
    const r = await p.evaluate((k) => { const c = document.querySelectorAll('.card')[k].getBoundingClientRect(), s = document.querySelector('.stops').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect(); return { mid: Math.round(Math.abs(c.left + c.width / 2 - innerWidth / 2)), gap: Math.round(s.top - c.bottom), top: Math.round(c.top - t.bottom) }; }, i);
    ok(`drive: stop ${i + 1} centers its board, clear of the timeline`, r.mid < 4 && r.gap >= 0 && r.top >= 0, r); }
  const bl = await blocked(p); ok('home: every button and link can be clicked', !bl.length, bl);
  await p.locator('[role=tab]').nth(7).click(); await p.mouse.move(5, 400); ok('skills: choosing one changes the panel', await p.locator('#p7').isVisible() && !(await p.locator('#p0').isVisible()));
  await p.click('#check'); ok('game: wrong order is reported', /of 5/.test(await p.textContent('#score')));
  const before = await p.textContent('#steps li:first-child .tx'); const li = await p.locator('#steps li').first().boundingBox(); await p.mouse.move(li.x + 60, li.y + 20); await p.mouse.down(); await p.mouse.move(li.x + 60, li.y + 170, { steps: 12 }); await p.mouse.up(); ok('game: dragging moves a step', before !== (await p.textContent('#steps li:first-child .tx')));
  for (let g = 0; g < 30; g++) { const o = await p.$$eval('#steps li', (l) => l.map((x) => +x.dataset.n)); const i = o.findIndex((v, k) => k && v < o[k - 1]); if (i < 0) break; await p.locator('#steps li').nth(i).locator('[data-d="-1"]').click(); }
  await p.click('#check'); ok('game: the right order wins', /Standardized/.test(await p.textContent('#score')), await p.textContent('#score'));
  await ctl(p, '#theme'); await p.reload(); ok('theme: choice survives a reload', (await p.getAttribute('html', 'data-theme')) === 'day'); await ctl(p, '#theme');
  await p.click('#send'); ok('form: empty form explains itself', await p.locator('#err').isVisible());
  await p.fill('#f-name', 'Test'); await p.fill('#f-email', 'nope'); await p.fill('#f-msg', 'Hi'); await p.click('#send'); ok('form: bad email is caught', /valid email/.test(await p.textContent('#err')));
  let body; await p.route('**/api.emailjs.com/**', (r) => { body = r.request().postDataJSON(); r.fulfill({ status: 200, body: 'OK' }); }); await p.evaluate(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); await p.fill('#f-email', 'a@b.co'); await p.click('#send'); await p.waitForTimeout(900);
  const keyed = !/not connected/.test(await p.textContent('#err')); ok('form: EmailJS values are in the build', keyed || process.env.ALLOW_NO_EMAIL === '1', 'fill .env, then build');
  if (keyed) ok('form: sends the four template fields and confirms', body && ['from_name', 'reply_to', 'handoff', 'message'].every((k) => body.template_params[k]) && (await p.locator('#sent').isVisible()), body);
}
await done();
