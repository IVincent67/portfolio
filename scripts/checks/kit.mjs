// Shared tools for the gate. Every group uses the site like a visitor: real clicks, real scrolling.
import { chromium } from 'playwright';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from '../serve.mjs';
export const DIST = process.env.DIST || 'dist';
export const { url, close } = await serve();
export const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
let bad = 0;
export const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info !== '' && !pass ? '  -> ' + JSON.stringify(info) : ''}`); };
export const done = async () => { await b.close(); close(); process.exit(bad ? 1 : 0); };
// A group that throws has failed. It must never look like a shorter, green run.
process.on('unhandledRejection', (e) => { console.log('FAIL  group stopped early  -> ' + String(e).slice(0, 400)); process.exit(1); });
process.on('uncaughtException', (e) => { console.log('FAIL  group stopped early  -> ' + String(e).slice(0, 400)); process.exit(1); });
export const open = async (path, opt = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 820 }, ...opt }); c.setDefaultTimeout(10000); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); await p.goto(url + path); await p.waitForTimeout(300); return p; };
// Buttons and links that something else covers, or that stick out of the screen
export const blocked = (p) => p.evaluate(async () => { const out = []; const R = document.documentElement; R.style.scrollBehavior = 'auto';
  for (const e of document.querySelectorAll('a,button,input:not([type=radio]):not([tabindex="-1"]),textarea')) { const s = getComputedStyle(e); if (e.closest('dialog,.skip,[hidden]') || e.matches('.skip,.wheel.away') || !e.getClientRects().length || !e.offsetParent && s.position !== 'fixed' || s.visibility === 'hidden') continue;
    e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!h || !(e.contains(h) || h.contains(e))) out.push((e.textContent || e.id).trim().slice(0, 30) + ' under ' + (h?.className || h?.tagName)); if (r.left < -1 || r.right > innerWidth + 1) out.push('off screen: ' + e.textContent.trim().slice(0, 30)); } scrollTo(0, 0); return out; });
// Headings and paragraphs sitting on top of each other
export const overlaps = (p, root) => p.evaluate((q) => { const t = [...document.querySelectorAll(q)].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim()).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [e, r.getBoundingClientRect()]; }), out = [];
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const [a, x] = t[i], [c, y] = t[j]; if (a.contains(c) || c.contains(a)) continue; const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 4 && h > 6) out.push(a.textContent.trim().slice(0, 24) + ' / ' + c.textContent.trim().slice(0, 24)); } return out; }, root);
// Opens the dashboard the way a visitor would (the tucked wheel, the Controls button, or More controls) until `sel` shows, then clicks it. Pass false to only open.
export const ctl = async (p, sel, click = true) => {
  for (let i = 0; i < 4 && !(await p.locator(sel).isVisible()); i++) {
    for (const o of ['#wheel', '#dash-open', '#fold']) if (await p.locator(o).isVisible()) { if (o === '#dash-open') { await p.evaluate(() => scrollBy(0, -80)); await p.waitForTimeout(450); } await p.click(o, { timeout: 2500 }).catch(() => {}); /* hovering the tucked wheel already opens the strip, so its click may find nothing */ await p.waitForTimeout(400); break; }
  }
  if (click) await p.click(sel); return p.locator(sel).isVisible();
};
export const shotDiff = async (p, ms) => { const a = await p.screenshot(); await p.waitForTimeout(ms); return !a.equals(await p.screenshot()); };
export const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
export { existsSync, readFileSync, join };
