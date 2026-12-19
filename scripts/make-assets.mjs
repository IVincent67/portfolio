// Builds the downloadable CV and the share image from the real pages. Run after `npm run build`, then build again.
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
const { url, close } = await serve();
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const p = await b.newPage();
await p.goto(url + '/cv/'); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: 'public/Ian-Vincent-Geyrozaga-CV.pdf', preferCSSPageSize: true, printBackground: true });
const s = await b.newPage({ viewport: { width: 1200, height: 630 } });
await s.goto(url + '/'); await s.addStyleTag({ content: '.top{display:none!important}.hero{padding-top:2rem!important}' }); await s.waitForTimeout(4500);
await s.screenshot({ path: 'public/share.png' });
await b.close(); close(); console.log('CV PDF and share image written');
