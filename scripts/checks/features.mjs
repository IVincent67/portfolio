import { b, done, ok, open, url } from './kit.mjs';
const go = async (p, i) => { await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto')); await p.locator('[data-stop]').nth(i).click(); await p.waitForTimeout(1400); };
const spins = (c) => c.evaluate((e) => [e, ...e.querySelectorAll('*')].map((n) => getComputedStyle(n).transform + getComputedStyle(n).rotate).join());
const lean = async (p, c, pt) => { const x = await c.boundingBox(); await p.mouse.move(x.x + x.width * pt, x.y + x.height * 0.3); await p.waitForTimeout(600); return spins(c); };

const flip = async () => {
  const p = await open('/'); await p.waitForTimeout(2600); await go(p, 3); const c = p.locator('.card').nth(3), f = c.locator('.flipb'); ok('flip: the button says what it does', /Skills used here/.test(await f.textContent()));
  await f.click(); await p.waitForTimeout(900); const r = await c.evaluate((e) => ({ on: e.hasAttribute('data-flipped'), t: e.querySelector('.back').textContent, hidden: ['.front', '.back'].some((q) => e.querySelector(q).closest('[aria-hidden=true]')) }));
  ok('flip: shows the Infosys skills', r.on && ['Team supervision', 'Coaching and mentoring', 'Hitting KPIs', 'Adaptability', 'Problem-solving'].every((s) => r.t.includes(s)) && !/Insurance/.test(r.t), r); ok('flip: both sides stay readable to screen readers', !r.hidden);
  await c.locator('.back button').click(); await p.waitForTimeout(900); ok('flip: turns back', !(await c.evaluate((e) => e.hasAttribute('data-flipped'))));
  ok('tilt: a board leans toward the pointer', (await lean(p, c, 0.1)) !== (await lean(p, c, 0.9)));
  const g = await open('/', { reducedMotion: 'reduce' }); await g.waitForTimeout(2600); await go(g, 3); const gc = g.locator('.card').nth(3); ok('tilt: off in the gentle version', (await lean(g, gc, 0.1)) === (await lean(g, gc, 0.9))); };
const sum = async () => {
  const c = await b.newContext({ viewport: { width: 1440, height: 820 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); await p.goto(url + '/'); await p.waitForTimeout(2600); await p.click('#sum-open'); await p.waitForTimeout(500);
  ok('60 seconds: opens with the text and links', await p.locator('#sum').isVisible() && /analyst and onboarding specialist at ReSource Pro/.test(await p.textContent('#sum')) && (await p.locator('#sum a[href="/cv/"]').count()) > 0 && (await p.locator('#sum a[href$="#contact"]').count()) > 0);
  await p.click('#sum-copy'); await p.waitForTimeout(300); ok('60 seconds: Copy puts the text on the clipboard', /^Ian Vincent Geyrozaga is an analyst[\s\S]*Filipino\.$/.test((await p.evaluate(() => navigator.clipboard.readText())).trim()));
  await p.locator('#sum a[href$="#contact"]').first().click(); await p.waitForTimeout(1500); ok('60 seconds: the contact link closes it and goes there', !(await p.locator('#sum').isVisible()) && await p.evaluate(() => document.querySelector('#contact').getBoundingClientRect().top < innerHeight * 0.6)); };
const route = async () => {
  const p = await open('/'); await p.waitForTimeout(2600); const on = () => p.locator('#route .stamp[data-on]').count(), show = async () => { await p.click('#menu'); await p.click('#route-open'); await p.waitForTimeout(700); };
  await show(); ok('route card: six empty slots at the start', (await p.locator('#route .stamp').count()) === 6 && (await on()) === 0, await on()); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  for (const id of ['experience', 'skills', 'try', 'about', 'contact']) { await p.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: 'instant', block: 'start' }), id); await p.waitForTimeout(1300); }
  await show(); ok('route card: five stamps after the page', (await on()) === 5, await on());
  await p.goto(url + '/cv/'); await p.waitForTimeout(900); await p.goto(url + '/'); await p.waitForTimeout(1200); await show(); ok('route card: the CV gives the sixth and it is complete', (await on()) === 6 && /Full route complete/i.test(await p.locator('#route').innerText()), await on());
  await p.click('#route-reset'); await p.waitForTimeout(300); ok('route card: Reset clears it', (await on()) === 0); ok('route card: no script errors', !p.errs.length, p.errs); };
const sky = async () => {
  const look = async (iso) => { const c = await b.newContext({ viewport: { width: 1000, height: 700 } }), p = await c.newPage(); await p.clock.setFixedTime(new Date(iso)); await p.addInitScript(() => { localStorage.setItem('theme', 'live'); localStorage.setItem('motion', 'calm'); sessionStorage.setItem('seen', '1'); });
    await p.goto(url + '/nope'); await p.waitForTimeout(1500); const s = (await p.screenshot()).toString('base64'); await p.goto(url + '/'); await p.waitForTimeout(800); const r = { s, t: await p.getAttribute('html', 'data-theme'), l: await p.locator('#theme').textContent() }; await c.close(); return r; };
  const [night, noon, dusk] = await Promise.all(['2026-12-19T18:00:00Z', '2026-12-19T04:00:00Z', '2026-12-19T09:30:00Z'].map(look));
  ok('live sky: night, noon and dusk in Manila differ', new Set([night.s, noon.s, dusk.s]).size === 3); ok('live sky: dark colors at night, light at noon', night.t === 'sunset' && noon.t === 'day', [night.t, noon.t]); ok('live sky: the control names it', /Live/.test(noon.l), noon.l);
  const p = await open('/'); await p.waitForTimeout(2600); const seen = []; for (let i = 0; i < 3; i++) { seen.push((await p.textContent('#theme')).trim()); await p.click('#theme'); } ok('sky control: one button goes through all three', new Set(seen).size === 3 && (await p.textContent('#theme')).trim() === seen[0], seen); };
const horn = async () => {
  const c = await b.newContext({ viewport: { width: 1440, height: 820 } }), p = await c.newPage(); await p.addInitScript(() => { window.__osc = 0; const o = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { window.__osc++; return o.call(this); }; });
  await p.goto(url + '/'); await p.waitForTimeout(5200); const n = () => p.evaluate(() => window.__osc); await p.mouse.click(300, 760); await p.waitForTimeout(200); ok('horn: silent until asked', (await n()) === 0, await n());
  await p.mouse.click(855, 715); await p.waitForTimeout(300); const a = await n(); ok('horn: clicking the jeepney honks', a > 0); await p.click('#menu'); await p.click('#honk'); await p.waitForTimeout(300); ok('horn: the Honk button honks', (await n()) > a); };
const vt = async () => {
  const p = await open('/'); await p.waitForTimeout(2600); const name = (q) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).viewTransitionName, q), home = await name('h1'); await p.addInitScript(() => addEventListener('pagereveal', (e) => { window.__vt = !!e.viewTransition; }));
  await p.locator('.hero a[href="/cv/"]').click(); await p.waitForURL('**/cv/'); await p.waitForTimeout(900); ok('page change: the name slides into the CV', home !== 'none' && home === (await name('h1')) && await p.evaluate(() => window.__vt), home);
  await p.locator('.cvbar a[href="/"]').click(); await p.waitForTimeout(900); ok('page change: and back', await p.evaluate(() => window.__vt)); };
await Promise.all([flip(), sum(), route()]); await Promise.all([sky(), horn(), vt()]); await done();
