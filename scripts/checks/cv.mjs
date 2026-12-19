import { b, close, done, existsSync, join, ok, open, blocked, overlaps, shotDiff, readFileSync, walk, DIST } from './kit.mjs';
{ const p = await open('/cv/'); await p.waitForTimeout(1600); const bl = await blocked(p), ov = await overlaps(p, '.paper h1,.paper h2,.paper h3,.paper p,.paper li');
  ok('cv: every button and link can be clicked', !bl.length, bl); ok('cv: no text on top of other text', !ov.length, ov);
  await p.evaluate(() => { window.print = () => { window.__printed = true; }; }); await p.click('#print'); ok('cv: Print opens the print dialog', await p.evaluate(() => window.__printed));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#dl')]); ok('cv: Download gives a PDF', readFileSync(await d.path()).subarray(0, 5).toString() === '%PDF-');
  const pdf = (await p.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1'); ok('cv: prints on one page', (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length === 1);
  await p.emulateMedia({ media: 'print' }); const o2 = await overlaps(p, '.paper h1,.paper h2,.paper h3,.paper p,.paper li'); ok('cv: no overlapping text in print', !o2.length, o2); ok('cv: no script errors', !p.errs.length, p.errs); }
{ const p = await open('/', { javaScriptEnabled: false }); ok('no JavaScript: jobs, skills and form are in the page', (await p.locator('.card').count()) === 6 && (await p.locator('.sp').last().isVisible())); }
await done();
