// The dashboard: every control by mouse, touch and keyboard at desktop, 390x844 and 844x390. Gas stops in every listed case. Shortcuts stay silent in fields.
import { b, ctl, done, ok, url } from './kit.mjs';
const wait = (p, ms) => p.waitForTimeout(ms);
const Y = (p) => p.evaluate(() => scrollY);
const stub = () => { window.__osc = 0; window.__vib = []; const o = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { window.__osc++; return o.call(this); }; navigator.vibrate = (n) => { window.__vib.push(n); return true; }; window.__party = 0; document.addEventListener('world:party', () => window.__party++); };
const fresh = async (vp, opt = {}) => { const c = await b.newContext({ viewport: vp, ...opt }); c.setDefaultTimeout(10000); const p = await c.newPage(); p.errs = []; p.on('console', (m) => /HALT/.test(m.text()) && console.log(m.text().slice(0, 300))); p.on('pageerror', (e) => p.errs.push(String(e))); await p.addInitScript(stub); await p.addInitScript(() => sessionStorage.setItem('seen', '1')); await p.goto(url + '/'); await wait(p, 900); return p; };
const mid = async (p, sel) => { const r = await p.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const num = (p, e) => p.evaluate((s) => document.querySelector(s) ? 1 : 0, e);
const drv = (p) => p.evaluate(() => document.documentElement.dataset.drv ?? '');

/* ---------- desktop 1440x820: mouse and keyboard ---------- */
{
  const p = await fresh({ width: 1440, height: 820 }), vh = 820;
  ok('dash: folded it shows the clock, gas and horn and no more', await p.locator('#gas').isVisible() && await p.locator('#honk').isVisible() && await p.locator('#dash [data-clock=time]').isVisible() && !(await p.locator('#motion').isVisible()) && !(await p.locator('#route-open').isVisible()));
  const clk = (await p.textContent('#dash [data-clock=time]')).trim(); ok('dash: the amber clock shows a time', /\d/.test(clk) && (await p.getAttribute('#dash [data-clock=time]', 'datetime')).endsWith('+08:00'), clk);
  await p.click('#fold'); await wait(p, 300);
  ok('dash: More controls unfolds everything, with weekday, date and the difference line', await p.locator('#motion').isVisible() && await p.locator('#route-open').isVisible() && await p.locator('#rev').isVisible() && /\w+day/.test(await p.textContent('#dash [data-clock=date]')) && /(behind|ahead of) me|Same time/.test(await p.textContent('#dash [data-clock=diff]')) && (await p.getAttribute('#fold', 'aria-expanded')) === 'true');
  await p.reload(); await wait(p, 700); await wait(p, 700); ok('dash: unfolded state is remembered', (await p.evaluate(() => localStorage.getItem('dash'))) === 'open' && await ctl(p, '#motion', false));
  { const sm = await p.evaluate(() => [...document.querySelectorAll('#dash .k')].filter((e) => e.offsetParent).map((e) => [e.textContent.trim().slice(0, 14), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([t]) => t)); ok('dash: every control is at least 44px', !sm.length, sm); }
  ok('dash: no duplicate ids', await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.length === new Set(ids).size; }));
  // controls that act on the page
  const lit = () => p.getAttribute('#lights', 'aria-pressed'); const l0 = await lit(); await p.click('#lights'); ok('dash: Headlights switch', (await lit()) !== l0); await p.click('#lights');
  await p.click('#party'); await wait(p, 100); ok('dash: Fireworks fires the party', (await p.evaluate(() => window.__party)) === 1);
  await p.click('#honk'); await wait(p, 300); ok('dash: Horn honks and buzzes a phone for 12 ms', (await p.evaluate(() => window.__osc)) > 0 && (await p.evaluate(() => window.__vib)).includes(12), await p.evaluate(() => window.__vib));
  await p.click('#theme'); ok('dash: Sky changes', (await p.getAttribute('html', 'data-theme')) === 'day'); await p.click('#theme'); await p.click('#theme');
  await p.click('#route-open'); await wait(p, 600); ok('dash: Route card opens', await p.locator('#route').isVisible()); await p.keyboard.press('Escape'); await wait(p, 500);
  await p.click('#keys-open'); await wait(p, 400); ok('dash: Keys lists every key', await p.locator('#keys').isVisible() && await p.evaluate(() => ['Right arrow', 'Left arrow', 'Horn', 'Headlights', 'Controls', 'This list'].every((t) => document.getElementById('keys').textContent.includes(t)))); await p.keyboard.press('Escape'); await wait(p, 400);
  ok('dash: Keys closes with Escape and focus returns', await p.evaluate(() => document.activeElement?.id === 'keys-open'));
  for (const c of ['headlight', 'parol', 'plain', 'sun']) { await p.click(`[data-cur=${c}]`); ok(`dash: cursor ${c} is chosen and saved`, (await p.evaluate(() => localStorage.getItem('cursor'))) === c && (await p.getAttribute(`[data-cur=${c}]`, 'aria-pressed')) === 'true'); }
  await p.click('#motion'); ok('dash: Motion off, and the menu copy follows', (await p.getAttribute('html', 'data-motion')) === 'calm' && (await p.textContent('#motion')).trim() === 'Motion off' && (await p.getAttribute('#motion-m', 'aria-pressed')) === 'false' && (await p.textContent('#motion-m')).trim() === 'Motion off');
  // motion off: gas jumps to the next section per press
  await p.evaluate(() => scrollTo(0, 0)); await wait(p, 200); await p.click('#gas'); await wait(p, 250); ok('dash: with Motion off one press of gas jumps to the next section', Math.abs((await p.evaluate(() => document.querySelector('#experience').getBoundingClientRect().top))) < 120 && !(await drv(p)));
  await p.click('#menu'); await p.click('#motion-m'); ok('dash: the menu item turns Motion back on', (await p.getAttribute('html', 'data-motion')) === 'full' && (await p.textContent('#motion')).trim() === 'Motion on');
  await ctl(p, '#motion', false); await p.click('#fold'); await wait(p, 200); ok('dash: folding is remembered too', (await p.evaluate(() => localStorage.getItem('dash'))) === 'fold' && !(await p.locator('#motion').isVisible()));

  /* gas by mouse: ramp, cruise, coast */
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(p, 400);
  const down = async (sel) => { const [x, y] = await mid(p, sel); await p.mouse.move(x, y); await p.mouse.down(); };
  await down('#gas'); await wait(p, 250); const d1 = await Y(p); await wait(p, 950); const d2 = await Y(p); await wait(p, 600); const d3 = await Y(p);
  const needle = await p.evaluate(() => document.getElementById('needle').getAttribute('transform'));
  ok('dash: gas ramps up smoothly (slow after 0.25 s)', d1 > 0 && d1 < 110, d1); ok('dash: gas cruises at about 900 px/s', (d3 - d2) / 0.6 > 700 && (d3 - d2) / 0.6 < 1250, (d3 - d2) / 0.6);
  ok('dash: the needle follows the real speed', !/rotate\(-120 /.test(needle), needle);
  await p.mouse.up(); await wait(p, 60); const r0 = await Y(p); await wait(p, 1300); const r1 = await Y(p), r2 = (await wait(p, 300), await Y(p));
  ok('dash: on release it coasts, then stops', r1 - r0 > 40 && r1 - r0 < 700 && r2 === r1, [r0, r1, r2]); await wait(p, 300);
  ok('dash: the needle rests when still', await p.evaluate(() => document.getElementById('needle').getAttribute('transform')) === 'rotate(-120 50 50)');
  // reverse
  await p.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' })); await wait(p, 400); await p.click('#fold'); await wait(p, 200);
  const y3 = await Y(p); await down('#rev'); await wait(p, 900); const y4 = await Y(p); await p.mouse.up(); ok('dash: reverse drives back up the page', y4 < y3 - 200, [y3, y4]); await wait(p, 1200);
  // every way gas stops
  const stops = { 'a wheel turn': () => p.mouse.wheel(0, 2), 'a key press': () => p.keyboard.press('x'), 'the window losing focus': () => p.evaluate(() => window.dispatchEvent(new Event('blur'))), 'the tab being hidden': () => p.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }), 'a dialog opening': () => p.evaluate(() => document.getElementById('sum-open').click()) };
  for (const [name, fire] of Object.entries(stops)) {
    await p.evaluate(() => { delete document.hidden; scrollTo({ top: 200, behavior: 'instant' }); }); await wait(p, 300); await down('#gas'); await wait(p, 450); const moving = (await drv(p)) === '1'; const hit = await p.evaluate(() => { const r = document.getElementById('gas').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [[...document.querySelectorAll('dialog[open],[role=dialog][open]')].map((d) => d.id).join(), e?.id || e?.className, document.documentElement.dataset.tuck, document.documentElement.className, r.x, r.y]; }); await fire(); await wait(p, 120); const a = await Y(p); await wait(p, 300); const z = await Y(p);
    ok(`dash: gas stops at once on ${name}`, moving && z - a < 8 && (await drv(p)) === '', [moving, a, z, hit]); await p.mouse.up(); await p.keyboard.press('Escape'); await wait(p, 500);
  }
  await p.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight - innerHeight - 260, behavior: 'instant' })); await wait(p, 500); await down('#gas'); await wait(p, 1200); const end = await p.evaluate(() => [innerHeight + scrollY >= document.documentElement.scrollHeight - 1, document.documentElement.dataset.drv ?? '']); ok('dash: gas stops at the end of the page, button still held', end[0] && end[1] === '', end); await p.mouse.up();

  /* keyboard */
  await p.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); document.activeElement?.blur(); }); await wait(p, 500);
  await p.keyboard.down('ArrowRight'); await wait(p, 900); const k1 = await Y(p), kd = await drv(p); await p.keyboard.up('ArrowRight'); await wait(p, 1400); ok('keys: holding the right arrow drives, release coasts to a stop', k1 > 300 && kd === '1' && (await drv(p)) === '', [k1, kd]);
  const k2 = await Y(p); await p.keyboard.down('ArrowLeft'); await wait(p, 800); const k3 = await Y(p); await p.keyboard.up('ArrowLeft'); await wait(p, 1300); ok('keys: holding the left arrow reverses', k3 < k2 - 200, [k2, k3]);
  await p.keyboard.down('ArrowRight'); await wait(p, 300); await p.keyboard.press('h'); await wait(p, 150); const ka = await Y(p); await wait(p, 250); ok('keys: another key stops the drive', (await Y(p)) - ka < 8); await p.keyboard.up('ArrowRight'); await wait(p, 1200);
  { const o = await p.evaluate(() => window.__osc); await p.keyboard.press('h'); await wait(p, 300); ok('keys: H is the horn', (await p.evaluate(() => window.__osc)) > o); }
  { const a = await lit(); await p.keyboard.press('l'); ok('keys: L switches the headlights', (await lit()) !== a); await p.keyboard.press('l'); }
  { const a = await p.getAttribute('html', 'data-dash'); await p.keyboard.press('c'); ok('keys: C opens and folds the controls', (await p.getAttribute('html', 'data-dash')) !== a); await p.keyboard.press('c'); }
  await p.keyboard.press('Shift+?'); await wait(p, 400); ok('keys: ? opens the list', await p.locator('#keys').isVisible()); await p.keyboard.press('Escape'); await wait(p, 400);
  await p.keyboard.press('Tab'); await p.evaluate(() => { document.querySelector('.sign').focus(); }); { const t = await Y(p); await p.keyboard.down('ArrowRight'); await wait(p, 400); const d = await drv(p); await p.keyboard.up('ArrowRight'); ok('keys: arrows stay with a tab list', d === '' && (await Y(p)) - t < 30, d); }
  // fields and dialogs
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.locator('#f-msg').scrollIntoViewIfNeeded(); await p.locator('#f-msg').focus(); await wait(p, 300);
  { const o = await p.evaluate(() => window.__osc), a = await lit(), y = await Y(p), d0 = await p.getAttribute('html', 'data-dash'); await p.keyboard.type('hlc?'); await p.keyboard.down('ArrowRight'); await wait(p, 300); const dd = await drv(p); await p.keyboard.up('ArrowRight');
    ok('keys: silent in a text field', (await p.inputValue('#f-msg')) === 'hlc?' && (await p.evaluate(() => window.__osc)) === o && (await lit()) === a && (await p.getAttribute('html', 'data-dash')) === d0 && !(await p.locator('#keys').isVisible()) && dd === '' && Math.abs((await Y(p)) - y) < 4, [await p.inputValue('#f-msg'), dd]); }
  await p.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); }); await p.click('#sum-open'); await wait(p, 500); { const o = await p.evaluate(() => window.__osc); await p.keyboard.press('h'); await p.keyboard.press('?'); await wait(p, 300); ok('keys: silent while a dialog is open', (await p.evaluate(() => window.__osc)) === o && !(await p.locator('#keys').isVisible())); } await p.keyboard.press('Escape'); await wait(p, 500);
  // the shortcut switch
  await ctl(p, '#sc'); ok('dash: the shortcut switch turns single keys off', (await p.getAttribute('#sc', 'aria-checked')) === 'false');
  { const o = await p.evaluate(() => window.__osc), a = await lit(); await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press('h'); await p.keyboard.press('l'); await wait(p, 300); ok('keys: with the switch off H and L do nothing', (await p.evaluate(() => window.__osc)) === o && (await lit()) === a); }
  await p.reload(); await wait(p, 600); await ctl(p, '#sc', false); ok('dash: the switch is remembered', (await p.getAttribute('#sc', 'aria-checked')) === 'false'); await p.click('#sc');
  // previous and next stop
  await p.evaluate(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: 'instant' }); }); await wait(p, 500); await p.click('#next'); await wait(p, 1600); ok('dash: next stop from the top goes to the drive', Math.abs(await p.evaluate(() => document.querySelector('#experience').getBoundingClientRect().top)) < 120);
  const stopAt = () => p.getAttribute('.stops [aria-current]', 'data-stop'); await p.click('#next'); await wait(p, 1500); const s1 = await stopAt(); await p.click('#next'); await wait(p, 1500); const s2 = await stopAt(); await p.click('#prev'); await wait(p, 1500); const s3 = await stopAt();
  ok('dash: next and previous stop move through the jobs', s1 === '1' && s2 === '2' && s3 === '1', [s1, s2, s3]);
  // the tucked wheel
  await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('skills').scrollIntoView({ behavior: 'instant' }); }); await wait(p, 600); await p.mouse.move(700, 300); await wait(p, 600);
  { const w = await p.locator('#wheel').boundingBox(), tk = await p.evaluate(() => document.documentElement.hasAttribute('data-tuck')), pn = await p.evaluate(() => Math.max(...[...document.querySelectorAll('.panel')].map((e) => e.getBoundingClientRect().right)));
    ok('dash: over a panel it tucks into a 44px wheel at the right edge, outside the text', tk && w.width === 44 && w.height === 44 && 1440 - (w.x + w.width) <= 6 && w.x > pn, [tk, w, pn]);
    await p.mouse.move(w.x + 22, w.y + 22); await wait(p, 500); ok('dash: hovering the wheel brings the strip back', !(await p.evaluate(() => document.documentElement.hasAttribute('data-tuck'))) && await p.locator('#gas').isVisible()); }
  for (const [w, h] of [[1440, 820], [1280, 720], [1024, 768]]) {
    await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(p, 300);
    const clear = async (where) => { await wait(p, 700); return p.evaluate(() => { const d = document.getElementById('dash').getBoundingClientRect(), open = document.documentElement.dataset.dash === 'open', hid = getComputedStyle(document.getElementById('dash')).visibility === 'hidden'; if (hid) return { open, hid, hit: [] }; const hit = [...document.querySelectorAll('.hero h1,.hero .role,.hero .lead,.hero .row .btn,.card:not([data-off]),.stops button,.panel,.stat')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > d.top && r.top < d.bottom && r.right > d.left && r.left < d.right && getComputedStyle(e).opacity !== '0'; }).map((e) => e.className || e.tagName); return { open, hid, hit, w: Math.round(d.width), h: Math.round(d.height) }; }); };
    await p.locator('#fold').isVisible() && (await p.getAttribute('html', 'data-dash')) !== 'open' && await p.click('#fold').catch(() => {});
    for (const [name, sel] of [['the hero', null], ['the drive', '#experience']]) { await p.evaluate((q) => { document.documentElement.style.scrollBehavior = 'auto'; if (q) { const e = document.querySelector(q); scrollTo(0, e.getBoundingClientRect().top + scrollY + 0.45 * (e.offsetHeight - innerHeight)); } else scrollTo(0, 0); }, sel); await p.evaluate(() => document.activeElement?.blur()); await p.mouse.move(100, 100); const r = await clear(name); ok(`dash: unfolded at ${w}x${h} over ${name} it covers nothing (it folds itself if it must)`, !r.hit.length, r); if (name === 'the hero') ok(`dash: unfolded at ${w}x${h} it is wide and low (at most 800 x 260)`, r.hid || (r.w <= 800 && r.h <= 260) || !r.open, r); }
  }
  await p.setViewportSize({ width: 1440, height: 820 });
  ok('dash: no script errors on desktop', !p.errs.length, p.errs); await p.context().close();
}

/* ---------- phone portrait 390x844: touch ---------- */
{
  const p = await fresh({ width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), cdp = await p.context().newCDPSession(p);
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const swipe = async (x1, y1, x2, y2) => { await T('touchStart', [[x1, y1]]); for (let i = 1; i <= 10; i++) { await T('touchMove', [[x1 + ((x2 - x1) * i) / 10, y1 + ((y2 - y1) * i) / 10]]); await wait(p, 16); } await T('touchEnd', []); await wait(p, 700); };
  const hold = async (sel, ms) => { const [x, y] = await mid(p, sel); await T('touchStart', [[x, y]]); await wait(p, ms); return [x, y]; };
  const to = async (sel) => { await p.evaluate((s) => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector(s).scrollIntoView(); }, sel); await wait(p, 600); };
  const bl = () => p.evaluate(() => document.querySelector('.boards').scrollLeft);
  await wait(p, 1700);
  { const w = await p.locator('#wheel').boundingBox(), t = await p.locator('#tabbar').boundingBox();
    ok('dash: portrait shows a 52px wheel above the tab bar on the right', w.width === 52 && w.height === 52 && w.y + w.height <= t.y && w.x > 390 / 2 && !(await p.locator('#dash').isVisible()), [w, t]); }
  await p.tap('#wheel'); await wait(p, 600);
  ok('dash: the wheel opens the full dashboard as a sheet over the tab bar', await p.locator('#dash').isVisible() && await p.locator('#motion').isVisible() && await p.locator('#rev').isVisible() && (await p.getAttribute('#dash', 'role')) === 'dialog');
  { const sm = await p.evaluate(() => [...document.querySelectorAll('#dash .k, #dash .grab')].filter((e) => e.offsetParent).map((e) => [e.textContent.trim().slice(0, 14), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([t]) => t)); ok('dash: sheet controls are at least 44px', !sm.length, sm);
    const r = await p.locator('#dash').boundingBox(); ok('dash: the sheet is fully on screen', r.y >= 0 && r.y + r.height <= 844.5 && r.x >= 0 && r.x + r.width <= 390.5, r); }
  ok('dash: the cursor choice is hidden on touch', !(await p.locator('.curs').isVisible()));
  await p.tap('#lights'); ok('dash: touch Headlights', (await p.getAttribute('#lights', 'aria-pressed')) === 'true'); await p.tap('#lights');
  await p.tap('#honk'); await wait(p, 300); ok('dash: touch Horn buzzes 12 ms', (await p.evaluate(() => window.__vib)).includes(12));
  await p.tap('#party'); ok('dash: touch Fireworks', (await p.evaluate(() => window.__party)) === 1);
  await p.tap('#theme'); ok('dash: touch Sky', (await p.getAttribute('html', 'data-theme')) === 'day'); await p.tap('#theme'); await p.tap('#theme');
  await p.tap('#keys-open'); await wait(p, 400); ok('dash: touch Keys opens the list over the sheet', await p.locator('#keys').isVisible()); await p.keyboard.press('Escape'); await wait(p, 300); await p.keyboard.press('Escape'); await wait(p, 400); if (!(await p.locator('#dash').isVisible())) { await p.tap('#wheel'); await wait(p, 600); }
  await p.tap('#route-open'); await wait(p, 600); ok('dash: touch Route card', await p.locator('#route').isVisible()); await p.keyboard.press('Escape'); await wait(p, 300); await p.keyboard.press('Escape'); await wait(p, 500);
  if (!(await p.locator('#dash').isVisible())) { await p.tap('#wheel'); await wait(p, 600); }
  await p.keyboard.press('Escape'); await wait(p, 500); ok('dash: Escape closes the sheet and focus returns to the wheel', !(await p.locator('#dash').isVisible()) && (await p.evaluate(() => document.activeElement?.id)) === 'wheel');
  // under the boards: previous, gas, next
  await to('#experience'); ok('dash: previous, gas and next sit under the boards', await p.locator('.drow [data-act=gas]').isVisible() && await p.locator('.drow [data-act=prev]').isVisible());
  { const r = await p.locator('.drow').boundingBox(), vis = await p.locator('#wheel').isVisible(), w = vis ? await p.locator('#wheel').boundingBox() : null; ok('dash: the wheel hides while the row under the boards is in view, so it never covers Next', !w || r.x + r.width <= w.x + 0.5 || r.y + r.height <= w.y || r.y >= w.y + w.height, [w, r]); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(p, 500); ok('dash: and it is back when the row is out of view', await p.locator('#wheel').isVisible()); await to('#experience'); }
  const pitch = await p.evaluate(() => { const c = document.querySelectorAll('.card'); return c[1].offsetLeft - c[0].offsetLeft; });
  await p.tap('.drow [data-act=next]'); await wait(p, 900); ok('dash: Next under the boards moves one board', Math.abs((await bl()) - pitch) < 3, await bl());
  await p.tap('.drow [data-act=prev]'); await wait(p, 900);
  { const y0 = await Y(p); await hold('.drow [data-act=gas]', 900); const x1 = await bl(); ok('dash: in the phone drive gas moves the boards sideways, not the page', x1 > 150 && Math.abs((await Y(p)) - y0) < 3, [x1, await Y(p) - y0]);
    ok('dash: snap is off while driving', await p.evaluate(() => document.querySelector('.boards').style.scrollSnapType) === 'none'); await T('touchEnd', []); await wait(p, 1900);
    const x2 = await bl(); ok('dash: after the coast it settles on a board and snap is back', Math.abs(x2 / pitch - Math.round(x2 / pitch)) < 0.02 && (await p.evaluate(() => document.querySelector('.boards').style.scrollSnapType)) === '', [x2, pitch]); }
  // a second finger elsewhere stops it
  await to('#experience'); await p.evaluate(() => document.querySelector('.boards').scrollTo({ left: 0, behavior: 'instant' })); await wait(p, 500);
  { const [gx, gy] = await hold('.drow [data-act=gas]', 400); await T('touchStart', [[gx, gy], [200, 120]]); await wait(p, 120); const a = await bl(); await wait(p, 300); ok('dash: a touch outside the button stops the gas at once', (await bl()) - a < 4 && (await drv(p)) === '', [a, await bl()]); await T('touchEnd', []); await wait(p, 1200); }
  // last board: it goes on down the page; first board: reverse goes up
  await p.evaluate(() => { const b = document.querySelector('.boards'); b.scrollTo({ left: b.scrollWidth, behavior: 'instant' }); }); await wait(p, 600);
  { const y0 = await Y(p), x0 = await bl(); await hold('.drow [data-act=gas]', 1000); const y1 = await Y(p); await T('touchEnd', []); await wait(p, 1500); ok('dash: at the last board gas goes on down the page', y1 > y0 + 150 && Math.abs((await bl()) - x0) < 3, [y0, y1, x0, await bl()]); }
  await to('#experience'); await p.evaluate(() => document.querySelector('.boards').scrollTo({ left: 0, behavior: 'instant' })); await wait(p, 500);
  await p.keyboard.press('c'); await wait(p, 600);
  { const y0 = await Y(p); await hold('#rev', 800); const y1 = await Y(p); await T('touchEnd', []); await wait(p, 1300); ok('dash: reverse at the first board goes up the page (mirror)', y1 < y0 - 100, [y0, y1]); }
  await p.evaluate(() => { document.querySelector('#dash .grab').click(); }); await wait(p, 500); await to('#experience'); await p.evaluate(() => { const b = document.querySelector('.boards'), c = b.querySelectorAll('.card'); b.scrollTo({ left: 3 * (c[1].offsetLeft - c[0].offsetLeft), behavior: 'instant' }); }); await wait(p, 500);
  await p.keyboard.press('c'); await wait(p, 600);
  { const x0 = await bl(); await hold('#rev', 700); const x1 = await bl(); await T('touchEnd', []); await wait(p, 1800); ok('dash: reverse moves the boards back, the sheet can drive', x1 < x0 - 100, [x0, x1]); }
  await p.keyboard.press('Escape'); await wait(p, 400);
  // the wheel slides away on the way down and returns on the way up
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await to('#skills'); await swipe(200, 650, 200, 300); await wait(p, 300); const away = await p.evaluate(() => document.getElementById('wheel').classList.contains('away'));
  await swipe(200, 300, 200, 650); await wait(p, 300); ok('dash: the wheel slides away while scrolling down and returns going up', away && !(await p.evaluate(() => document.getElementById('wheel').classList.contains('away'))), away);
  ok('dash: no script errors at 390x844', !p.errs.length, p.errs); await p.context().close();
}

/* ---------- phone landscape 844x390: touch ---------- */
{
  const p = await fresh({ width: 844, height: 390 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), cdp = await p.context().newCDPSession(p);
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const hold = async (sel, ms) => { const [x, y] = await mid(p, sel); await T('touchStart', [[x, y]]); await wait(p, ms); };
  await wait(p, 1700);
  { const g = await p.evaluate(() => [...document.querySelectorAll('.gut button')].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.act, r.left, r.right, r.width, r.height]; }));
    ok('dash: left thumb has reverse and previous, right thumb has gas, next and horn, each at least 44px, inside the gutters', g.length === 5 && g.every(([, l, r, w, h]) => w >= 44 && h >= 44 && (r <= 62 || l >= 844 - 62)) && g.filter(([, l]) => l < 100).map((x) => x[0]).join() === 'rev,prev' && g.filter(([, l]) => l > 700).map((x) => x[0]).join() === 'gas,next,horn', g); }
  ok('dash: the header is one 44px line with the clock, Controls and Menu', await p.evaluate(() => { const h = document.getElementById('top').getBoundingClientRect(); return h.height === 44 && ['.hclk', '#dash-open', '#menu'].every((q) => document.querySelector(q).getBoundingClientRect().width > 0); }));
  ok('dash: no Motion or Sky chip in the header, no tab bar', !(await num(p, '.top #motion')) && !(await num(p, '.top #theme')) && !(await p.locator('#tabbar').isVisible()));
  await hold('.gr [data-act=gas]', 900); const g1 = await Y(p), dd = await drv(p); await T('touchEnd', []); await wait(p, 1400); ok('dash: holding the right-thumb gas drives (boards or page), release coasts', dd === '1' && (g1 > 100 || (await p.evaluate(() => document.querySelector('.boards').scrollLeft)) > 50), [g1, dd]);
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(p, 400); await p.tap('.gr [data-act=next]'); await wait(p, 1600); ok('dash: Next in the gutter goes to the drive', Math.abs(await p.evaluate(() => document.querySelector('#experience').getBoundingClientRect().top)) < 60);
  { const o = await p.evaluate(() => window.__osc); await p.tap('.gr [data-act=horn]'); await wait(p, 300); ok('dash: the gutter Horn honks and buzzes', (await p.evaluate(() => window.__osc)) > o && (await p.evaluate(() => window.__vib)).includes(12)); }
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(p, 500); await p.tap('#dash-open'); await wait(p, 600);
  ok('dash: Controls opens the sheet in landscape, all controls in reach', await p.locator('#dash').isVisible() && await p.locator('#motion').isVisible() && await p.locator('#route-open').isVisible() && await p.locator('#rev').isVisible());
  { const r = await p.locator('#dash').boundingBox(), sm = await p.evaluate(() => [...document.querySelectorAll('#dash .k')].filter((e) => e.offsetParent).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((e) => e.textContent.trim())); ok('dash: the landscape sheet fits the screen with 44px controls', r.y >= 0 && r.y + r.height <= 390.5 && !sm.length, [r, sm]); }
  await p.tap('#motion'); ok('dash: touch Motion in landscape', (await p.getAttribute('html', 'data-motion')) === 'calm'); await p.tap('#motion');
  await p.keyboard.press('Escape'); await wait(p, 500);
  await p.evaluate(() => document.dispatchEvent(new Event('world:pause'))); await wait(p, 200); ok('dash: while the game covers the screen the gutters are hidden', !(await p.locator('.gut.gr').isVisible()) && !(await p.locator('.gut.gl').isVisible()));
  { await p.keyboard.down('ArrowRight'); await wait(p, 300); const d = await drv(p); await p.keyboard.up('ArrowRight'); ok('keys: gas and keys ignore the page while the game covers it', d === ''); }
  await p.evaluate(() => document.dispatchEvent(new Event('world:resume'))); await wait(p, 200); ok('dash: the gutters return afterwards', await p.locator('.gut.gr').isVisible());
  ok('dash: no script errors at 844x390', !p.errs.length, p.errs); await p.context().close();
}
await done();
