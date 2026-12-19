import { b, done, ok, open, shotDiff, url } from './kit.mjs';
const mode = (p) => p.evaluate(() => document.documentElement.dataset.motion);
// The three rewritten "still mode" checks: motion is now on by default, and the bar offers to turn it off.
{ const p = await open('/', { reducedMotion: 'reduce' }); await p.waitForTimeout(2600);
  ok('reduced motion: animation is on with no saved choice', (await mode(p)) === 'full' && await shotDiff(p, 500));
  ok('reduced motion: the bar says so and offers to turn it off', /Animation is on/.test(await p.textContent('#ask')) && await p.locator('#calm-now').isVisible());
  await p.click('#calm-now'); await p.waitForTimeout(400); ok('reduced motion: one click turns it off and the bar goes away', (await mode(p)) === 'calm' && !(await p.locator('#ask').isVisible()));
  await p.reload(); await p.waitForTimeout(2600); ok('motion: off survives a reload', (await mode(p)) === 'calm' && !(await shotDiff(p, 500)));
  ok('still mode: all jobs readable without scrolling tricks', await p.locator('.card').evaluateAll((c) => c.every((x) => getComputedStyle(x).visibility === 'visible')));
  ok('still mode: the Motion button is in reach', await p.locator('#motion').isVisible()); await p.click('#motion'); await p.waitForTimeout(600); ok('motion: one click turns it back on', (await mode(p)) === 'full' && await shotDiff(p, 500)); }
const shown = (p) => p.evaluate(() => { const e = document.querySelector('.intro'); if (!e) return null; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.01 && r.bottom > 1; });
const fresh = async (opt = {}, prep = async () => {}) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...opt }), p = await c.newPage(); await prep(p); await p.goto(url + '/', { waitUntil: 'commit' }); await p.waitForSelector('.intro', { state: 'attached' }); return p; };
for (const [name, opt, prep] of [['phone', {}], ['desktop', { viewport: { width: 1440, height: 820 } }], ['reduced motion', { reducedMotion: 'reduce' }], ['script files blocked', {}, (p) => p.route('**/*.js', (r) => r.abort())]]) {
  const p = await fresh(opt, prep), t = Date.now(); await p.waitForTimeout(250); const up = await shown(p), text = await p.textContent('.intro'); await p.waitForTimeout(Math.max(0, 2500 - (Date.now() - t)));
  ok(`loading screen, ${name}: appears with its line`, up && /Next stop: Ian Vincent Geyrozaga/.test(text), { up, text }); ok(`loading screen, ${name}: gone within 2.5s`, !(await shown(p))); await p.context().close(); }
for (const [name, act] of [['key', (p) => p.keyboard.press('a')], ['click', (p) => p.mouse.click(200, 300)]]) { const p = await fresh(); await p.waitForLoadState('load'); const was = await shown(p); await act(p); await p.waitForTimeout(450); ok(`loading screen: a ${name} skips it`, was && !(await shown(p)), { was }); await p.context().close(); }
{ const p = await fresh({ javaScriptEnabled: false }); await p.waitForTimeout(2400); const r = await p.locator('.intro').evaluate((e) => { const s = getComputedStyle(e); return s.display === 'none' || s.visibility === 'hidden'; }).catch(() => true); ok('loading screen: gone with JavaScript off', r); }
{ const p = await fresh(); await p.waitForTimeout(2500); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('.intro', { state: 'attached' }); await p.waitForTimeout(200); ok('loading screen: once per session', !(await shown(p))); }
await done();
