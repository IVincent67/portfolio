// Builds the downloadable CVs and the share image from the real pages. Run against a built folder, then build again.
// DIST names the folder to read (default dist).
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
const { url, close } = await serve();
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const p = await b.newPage();
await p.goto(url + '/cv/'); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: 'public/Ian-Vincent-Geyrozaga-CV.pdf', preferCSSPageSize: true, printBackground: true });
const q = await b.newPage();
await q.goto(url + '/cv/plain/'); await q.evaluate(() => document.fonts.ready);
await q.pdf({ path: 'public/Ian-Vincent-Geyrozaga-CV-Plain.pdf', preferCSSPageSize: true, printBackground: true });
const s = await b.newPage({ viewport: { width: 1200, height: 630 } });
// The loading screen would cover the hero, so mark it as already seen.
await s.addInitScript(() => { try { sessionStorage.setItem('seen', '1'); } catch {} });
await s.goto(url + '/'); await s.addStyleTag({ content: '.top{display:none!important}.hero{padding-top:2rem!important}' }); await s.waitForTimeout(4500);
await s.addStyleTag({ content: '.dash,.wheel{display:none!important}' }); // a still picture shouldn't show a clock that never moves
await s.screenshot({ path: 'public/share.png' });
await b.close(); close(); console.log('CV PDFs and share image written');
