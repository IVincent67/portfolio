// Renders the share image and PNG icons from the built site and the logo SVGs. Run with the preview server up.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4321';
const b = await chromium.launch();
const shot = async (w, h, url, out, setup) => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(url);
  if (setup) await setup(p);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out });
  await p.close();
};
await shot(1200, 630, base + '/', 'public/share.png', (p) => p.addStyleTag({ content: 'header .btn,header nav,.tog,.skip{display:none!important}.hero{padding-bottom:0!important}.hero .row{display:none}' }));
const svg = readFileSync('public/iv-mark.svg', 'utf8');
for (const [size, out] of [[512, 'public/iv-mark-512.png'], [180, 'public/apple-touch-icon.png']]) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`);
  await p.screenshot({ path: out });
  await p.close();
}
await b.close();
