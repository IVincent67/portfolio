import { b, done, ok, shotDiff, url } from './kit.mjs';
const c = await b.newContext({ viewport: { width: 1440, height: 820 } }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.addInitScript(() => { delete CanvasRenderingContext2D.prototype.roundRect; delete Path2D.prototype.roundRect; for (const k of ['showModal', 'show', 'close']) delete HTMLDialogElement.prototype[k]; delete window.HTMLDialogElement; });
await p.goto(url + '/'); await p.waitForTimeout(3000); ok('old browser: the world still draws and moves', await shotDiff(p, 500));
const inside = (id) => p.evaluate((s) => !!document.activeElement?.closest(s), id);
for (const [name, op, id] of [['60-second version', async () => p.click('#sum-open'), '#sum'], ['route card', async () => { await p.click('#menu'); await p.click('#route-open'); }, '#route']]) {
  await op(); await p.waitForTimeout(600); const v = await p.locator(id).isVisible(); let out = 0; for (let i = 0; i < 10; i++) { await p.keyboard.press('Tab'); if (!(await inside(id))) out++; }
  const cover = await p.evaluate((s) => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(s), id); await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(`old browser: ${name} opens, holds focus and closes`, v && !out && cover && !(await p.locator(id).isVisible()), { v, out, cover }); }
await p.route('**/api.emailjs.com/**', (r) => r.fulfill({ status: 200, body: 'OK' })); await p.evaluate(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
await p.fill('#f-name', 'Test'); await p.fill('#f-email', 'a@b.co'); await p.fill('#f-msg', 'Hi'); await p.click('#send'); await p.waitForTimeout(1300); const s = await p.locator('#sent').isVisible(); await p.locator('#sent button').first().click(); await p.waitForTimeout(500);
ok('old browser: the sent dialog opens and closes', s && !(await p.locator('#sent').isVisible()) && p.url().replace(/[#?].*/, '') === url + '/', s); ok('old browser: no script errors', !errs.length, errs); await done();
