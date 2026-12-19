// No mouse anywhere in this file.
import { done, ok, open } from './kit.mjs';
const p = await open('/'); await p.waitForTimeout(2600);
const key = (k) => p.keyboard.press(k), on = (q) => p.evaluate((s) => !!document.activeElement?.matches(s), q), inside = (q) => p.evaluate((s) => !!document.activeElement?.closest(s), q);
const tabTo = async (q, max = 110, k = 'Tab') => { for (let i = 0; i < max; i++) { if (await on(q)) return true; await key(k); await p.waitForTimeout(15); } return on(q); };
const inView = () => p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
const dialog = async (name, opener, id) => {
  const reached = await tabTo(opener); await key('Enter'); await p.waitForTimeout(700); const d = p.locator(id), vis = await d.isVisible(); let out = 0;
  for (let i = 0; i < 14; i++) { await key('Tab'); if (!(await inside(id))) out++; } for (let i = 0; i < 6; i++) { await key('Shift+Tab'); if (!(await inside(id))) out++; }
  ok(`keyboard: ${name} opens and holds focus`, reached && vis && !out, { reached, vis, out }); await key('Escape'); await p.waitForTimeout(600);
  const back = await p.evaluate(() => (document.activeElement?.id || document.activeElement?.textContent || '').slice(0, 30)); ok(`keyboard: ${name} closes with Escape and focus returns`, !(await d.isVisible()) && (await on(opener) || await on('#menu')), back); };

await key('Tab'); ok('keyboard: skip link comes first', await on('.skip'));
await tabTo('#fold'); await key('Enter'); await p.waitForTimeout(300); await tabTo('#route-open', 14, 'Shift+Tab'); await dialog('route card', '#route-open', '#route');
await dialog('60-second version', '#sum-open', '#sum');
ok('keyboard: reaches the drive', await tabTo('[data-stop]', 60)); for (let i = 0; i < 5; i++) { await key('ArrowRight'); await p.waitForTimeout(1300); }
ok('keyboard: drives to the last stop', (await p.getAttribute('.stops [aria-current]', 'data-stop')) === '5');
{ const r = await tabTo('.flipb', 40, 'Shift+Tab'); await p.waitForTimeout(500); const v = await inView(); await key('Enter'); await p.waitForTimeout(900);
  const k = await p.evaluate(() => { const c = document.activeElement.closest('.card'); return { flipped: !!c?.hasAttribute('data-flipped'), focus: !!c }; }); ok('keyboard: flips a board in view', r && v && k.flipped && k.focus, { r, v, k });
  await key('Enter'); await p.waitForTimeout(900); ok('keyboard: flips it back', !(await p.evaluate(() => !!document.querySelector('[data-flipped]')))); }
ok('keyboard: reaches the game', await tabTo('#steps button', 80));
for (let g = 0; g < 30; g++) { const o = await p.$$eval('#steps li', (l) => l.map((x) => +x.dataset.n)), i = o.findIndex((v, k) => k && v < o[k - 1]); if (i < 0) break; await p.locator('#steps li').nth(i).locator('[data-d="-1"]').focus(); await key('Enter'); await p.waitForTimeout(60); }
await tabTo('#check', 40, 'Shift+Tab'); await key('Enter'); ok('keyboard: wins the game', /Standardized in \d+ seconds\./.test(await p.textContent('#score')), await p.textContent('#score'));
ok('keyboard: reaches Send, in view', await tabTo('#send', 60) && await inView());
await key('Enter'); ok('keyboard: empty form moves focus to the field', await on('#f-name'));
await p.route('**/api.emailjs.com/**', (r) => r.fulfill({ status: 200, body: 'OK' })); await p.evaluate(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
await p.keyboard.type('Test'); await key('Tab'); await p.keyboard.type('a@b.co'); await key('Tab'); await p.keyboard.type('Hi'); await tabTo('#send'); await key('Enter'); await p.waitForTimeout(1200);
ok('keyboard: the sent dialog opens', await p.locator('#sent').isVisible()); await key('Escape'); await p.waitForTimeout(500); ok('keyboard: the sent dialog closes', !(await p.locator('#sent').isVisible()));
ok('keyboard: no script errors', !p.errs.length, p.errs); await done();
