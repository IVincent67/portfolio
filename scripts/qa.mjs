// The gate. `npm run deploy` stops if any line fails. It uses the site like a visitor: real clicks, real scrolling.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
const { url, close } = await serve(); mkdirSync('qa', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
let bad = 0; const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info !== '' && !pass ? '  -> ' + JSON.stringify(info) : ''}`); };
const open = async (path, opt = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 820 }, ...opt }); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); await p.goto(url + path); await p.waitForTimeout(300); return p; };
// Buttons and links that something else covers, or that stick out of the screen
const blocked = (p) => p.evaluate(async () => { const out = []; const R = document.documentElement; R.style.scrollBehavior = 'auto';
  for (const e of document.querySelectorAll('a,button,input:not([type=radio]):not([tabindex="-1"]),textarea')) { const s = getComputedStyle(e); if (e.closest('dialog,.skip,[hidden]') || e.matches('.skip') || !e.offsetParent && s.position !== 'fixed' || s.visibility === 'hidden') continue;
    e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!h || !(e.contains(h) || h.contains(e))) out.push((e.textContent || e.id).trim().slice(0, 30) + ' under ' + (h?.className || h?.tagName)); if (r.left < -1 || r.right > innerWidth + 1) out.push('off screen: ' + e.textContent.trim().slice(0, 30)); } scrollTo(0, 0); return out; });
// Headings and paragraphs sitting on top of each other
const overlaps = (p, root) => p.evaluate((q) => { const t = [...document.querySelectorAll(q)].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim()).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [e, r.getBoundingClientRect()]; }), out = [];
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const [a, x] = t[i], [c, y] = t[j]; if (a.contains(c) || c.contains(a)) continue; const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 4 && h > 6) out.push(a.textContent.trim().slice(0, 24) + ' / ' + c.textContent.trim().slice(0, 24)); } return out; }, root);
const shotDiff = async (p, ms) => { const a = await p.screenshot(); await p.waitForTimeout(ms); return !a.equals(await p.screenshot()); };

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
  await p.click('#theme'); await p.reload(); ok('theme: choice survives a reload', (await p.getAttribute('html', 'data-theme')) === 'day'); await p.click('#theme');
  await p.click('#send'); ok('form: empty form explains itself', await p.locator('#err').isVisible());
  await p.fill('#f-name', 'Test'); await p.fill('#f-email', 'nope'); await p.fill('#f-msg', 'Hi'); await p.click('#send'); ok('form: bad email is caught', /valid email/.test(await p.textContent('#err')));
  let body; await p.route('**/api.emailjs.com/**', (r) => { body = r.request().postDataJSON(); r.fulfill({ status: 200, body: 'OK' }); }); await p.evaluate(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); await p.fill('#f-email', 'a@b.co'); await p.click('#send'); await p.waitForTimeout(900);
  const keyed = !/not connected/.test(await p.textContent('#err')); ok('form: EmailJS values are in the build', keyed || process.env.ALLOW_NO_EMAIL === '1', 'fill .env, then build');
  if (keyed) ok('form: sends the four template fields and confirms', body && ['from_name', 'reply_to', 'handoff', 'message'].every((k) => body.template_params[k]) && (await p.locator('#sent').isVisible()), body);
}
{ const p = await open('/cv/'); await p.waitForTimeout(1600); const bl = await blocked(p), ov = await overlaps(p, '.paper h1,.paper h2,.paper h3,.paper p,.paper li');
  ok('cv: every button and link can be clicked', !bl.length, bl); ok('cv: no text on top of other text', !ov.length, ov);
  await p.evaluate(() => { window.print = () => { window.__printed = true; }; }); await p.click('#print'); ok('cv: Print opens the print dialog', await p.evaluate(() => window.__printed));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#dl')]); ok('cv: Download gives a PDF', readFileSync(await d.path()).subarray(0, 5).toString() === '%PDF-');
  const pdf = (await p.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1'); ok('cv: prints on one page', (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length === 1);
  await p.emulateMedia({ media: 'print' }); const o2 = await overlaps(p, '.paper h1,.paper h2,.paper h3,.paper p,.paper li'); ok('cv: no overlapping text in print', !o2.length, o2); ok('cv: no script errors', !p.errs.length, p.errs); }
{ const p = await open('/', { reducedMotion: 'reduce' }); ok('still mode: offers the animated version', await p.locator('#ask').isVisible()); ok('still mode: all jobs readable without scrolling tricks', (await p.locator('.card').evaluateAll((c) => c.every((x) => getComputedStyle(x).visibility === 'visible'))));
  await p.click('#play'); await p.waitForTimeout(2600); ok('still mode: one click starts the animation', await shotDiff(p, 500)); ok('still mode: bar goes away', !(await p.locator('#ask').isVisible())); }
{ const p = await open('/', { javaScriptEnabled: false }); ok('no JavaScript: jobs, skills and form are in the page', (await p.locator('.card').count()) === 6 && (await p.locator('.sp').last().isVisible())); }
for (const [w, h] of [[360, 740], [390, 844], [768, 1024], [1280, 640], [1536, 735], [1920, 1080]]) for (const path of ['/', '/cv/', '/nope']) { const p = await open(path, { viewport: { width: w, height: h }, hasTouch: w < 800 }); await p.waitForTimeout(1500);
  const s = await p.evaluate(() => { const h1 = document.querySelector('h1'), cut = [...h1.querySelectorAll('.ln')].some((l) => l.firstElementChild.getBoundingClientRect().right > l.getBoundingClientRect().right + 1); return { over: document.documentElement.scrollWidth - innerWidth, cut }; }); ok(`${path} at ${w}x${h}: nothing cut off or scrolling sideways`, s.over <= 0 && !s.cut, s);
  if (path === '/') { const fit = []; await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto')); for (const i of [0, 1, 5]) { await p.locator('[data-stop]').nth(i).click(); await p.waitForTimeout(300); const g = await p.evaluate((k) => Math.round(document.querySelector('.stops').getBoundingClientRect().top - document.querySelectorAll('.card')[k].getBoundingClientRect().bottom), i); if (g < 0) fit.push([i, g]); } ok(`drive at ${w}x${h}: boards fit above the timeline`, !fit.length, fit); }
  await p.context().close(); }
{ const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])); const t = walk('dist').filter((f) => /\.(html|js|css|txt)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  ok('privacy: no phone, Gmail address or street in the build', !/\b09\d{9}\b|@gmail\.com|Meralco Village/i.test(t)); ok('copy: no "virtual assistant"', !/virtual assistant/i.test(t)); ok('assets: CV and share image exist', existsSync('dist/Ian-Vincent-Geyrozaga-CV.pdf') && existsSync('dist/share.png')); }
await b.close(); close(); console.log(bad ? `\n${bad} check(s) failed. Nothing should be deployed.` : '\nAll checks passed.'); process.exit(bad ? 1 : 0);
