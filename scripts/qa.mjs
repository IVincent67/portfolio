import { chromium } from 'playwright';
const base = 'http://localhost:4321';
const b = await chromium.launch();
const out = [];
const log = (k, v) => out.push(`${k}: ${v}`);

// screenshots, both themes
for (const theme of ['sunset', 'day']) for (const w of [390, 768, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const p = await ctx.newPage();
  const errs = []; p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(base); await p.waitForTimeout(1200);
  await p.screenshot({ path: `qa/${theme}-${w}-top.png` });
  await p.screenshot({ path: `qa/${theme}-${w}-full.png`, fullPage: true });
  if (errs.length) log(`console errors ${theme} ${w}`, errs.join(' | '));
  await ctx.close();
}

// 360: sideways scroll and tap targets
{
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 } });
  const p = await ctx.newPage(); await p.goto(base); await p.waitForTimeout(800);
  log('360 scrollWidth/clientWidth', await p.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`));
  const small = await p.evaluate(() => [...document.querySelectorAll('a,button,summary,input:not([type=checkbox]):not([type=radio]),textarea,.chips label')].filter((e) => !e.closest('.hp') && !e.classList.contains('skip')).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.name || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.h < 44 || x.w < 44));
  log('tap targets under 44px (360)', JSON.stringify(small));
  await ctx.close();
}

// behaviour at desktop
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); await p.goto(base); await p.waitForTimeout(500);
  await p.click('#tog'); log('theme after toggle', await p.evaluate(() => document.documentElement.dataset.theme + '/' + localStorage.getItem('theme')));
  await p.reload(); log('theme after reload', await p.evaluate(() => document.documentElement.dataset.theme));
  await p.click('#tog');
  await p.evaluate(() => scrollTo(0, innerHeight * 1.2)); await p.waitForTimeout(400);
  log('scene vars at 1.2 screens', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--n') + ' lit=' + document.querySelectorAll('.w.lit').length + '/' + document.querySelectorAll('.w').length));
  await p.evaluate(() => document.querySelector('#sheet').scrollIntoView()); await p.waitForTimeout(4500);
  log('steps shown', await p.evaluate(() => document.querySelectorAll('#steps li.in').length + '/5'));
  await p.evaluate(() => document.querySelector('#road').scrollIntoView({ block: 'end' })); await p.waitForTimeout(600);
  log('route stops on', await p.evaluate(() => document.querySelectorAll('.stop.on').length + '/' + document.querySelectorAll('.stop').length));
  await p.evaluate(() => document.querySelector('#handoff').scrollIntoView());
  await p.check('input[name=task] >> nth=0'); await p.check('input[value=weekly]');
  log('handoff text', (await p.textContent('#req')).replace(/\n/g, ' / '));
  await p.click('#use'); log('handoff moved', await p.inputValue('#f-handoff').then((v) => v.replace(/\n/g, ' / ')));
  await p.click('#send'); log('empty submit error', await p.textContent('#err'));
  await p.fill('#f-name', 'Test'); await p.fill('#f-email', 'bad'); await p.fill('#f-msg', 'Hello'); await p.click('#send'); log('bad email error', await p.textContent('#err'));
  await p.fill('#f-email', 'a@b.co'); await p.click('#send'); await p.waitForTimeout(300);
  log('unconnected submit', (await p.textContent('#err')) + ' | card shown=' + (await p.evaluate(() => document.querySelector('#card').classList.contains('show'))) + ' | message kept=' + (await p.inputValue('#f-msg')));
  log('clocks', await p.evaluate(() => document.querySelector('#clk-m').textContent + ' / ' + document.querySelector('#clk-v').textContent));
  // keyboard path: focus ring visible
  await p.goto(base); const seen = new Set(); let bad = 0;
  for (let i = 0; i < 30; i++) { await p.keyboard.press('Tab'); const o = await p.evaluate(() => { const e = document.activeElement; return e ? getComputedStyle(e).outlineStyle + '|' + getComputedStyle(e).outlineWidth + '|' + e.tagName : ''; }); if (o.startsWith('none') ) bad++; seen.add(o.split('|')[2]); }
  log('keyboard: tabbed 30, elements without outline', bad);
  // labels
  log('inputs without label', await p.evaluate(() => [...document.querySelectorAll('#form input:not(.hp input),#form textarea')].filter((e) => !e.labels?.length).length));
  await ctx.close();
}

// reduced motion and no JS
for (const [name, opts] of [['reduced-motion', { reducedMotion: 'reduce' }], ['js-off', { javaScriptEnabled: false }]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const p = await ctx.newPage(); await p.goto(base); await p.waitForTimeout(600);
  log(`${name}: hidden items`, await p.evaluate(() => [...document.querySelectorAll('#steps li,.stop,h2,.note')].filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.7).length));
  log(`${name}: steps/stops visible`, await p.evaluate(() => document.querySelectorAll('#steps li').length + '/' + document.querySelectorAll('.stop').length));
  await p.screenshot({ path: `qa/${name}.png`, fullPage: true });
  await ctx.close();
}
// 404 and cv
{
  const p = await b.newPage(); const r = await p.goto(base + '/cv'); log('/cv status', r.status());
  await p.pdf({ path: 'qa/cv.pdf', format: 'A4' }); await p.screenshot({ path: 'qa/cv.png', fullPage: true });
  await p.goto(base + '/nope'); await p.waitForTimeout(500); await p.screenshot({ path: 'qa/404.png' }); log('404 text', await p.textContent('h1'));
}
await b.close();
console.log(out.join('\n'));
