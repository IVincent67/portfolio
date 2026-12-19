// Inspection fixes: landscape hero and game, the Stamped toast, the drag grip and the sky on phones. Real touch (CDP), real scrolling.
import { done, ok, open } from './kit.mjs';
const LAND = [[844, 390], [932, 430], [740, 360], [667, 375]], HEAD = 44, GUT = 60;
const phone = (w, h) => open('/', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const touch = async (p) => { const c = await p.context().newCDPSession(p);
  return async (x1, y1, x2, y2, steps = 12) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] });
    for (let i = 1; i <= steps; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + ((x2 - x1) * i) / steps, y: y1 + ((y2 - y1) * i) / steps }] }); await p.waitForTimeout(16); }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500); }; };
const hit = (a, b, m = 2) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;

/* landscape hero: the jeepney is on the road, in view, and no text or button touches it */
for (const [w, h] of LAND) {
  const p = await phone(w, h); await p.waitForTimeout(3600);
  const r = await p.evaluate(() => { const j = document.getElementById('world').dataset.jeep; const rc = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, n: (e.className || e.tagName) + ''.slice(0, 12) }; };
    return { j, text: [...document.querySelectorAll('.hero h1,.hero .role,.hero .lead,.hero .btn')].map(rc), tab: getComputedStyle(document.getElementById('tabbar')).display, y: scrollY }; });
  const [x, y, jw, jh] = (r.j || '0,0,0,0').split(',').map(Number), J = { l: x, t: y, r: x + jw, b: y + jh };
  ok(`landscape ${w}x${h}: the jeepney is on the road, fully in view`, !!r.j && J.l >= 0 && J.r <= w && J.t > h * 0.6 && J.b <= h, r.j);
  ok(`landscape ${w}x${h}: no hero text or button touches the jeepney`, !!r.j && r.text.every((t) => !hit(t, J, 4)), r.text.filter((t) => hit(t, J, 4)).map((t) => t.n));
  ok(`landscape ${w}x${h}: all hero text and buttons are inside the screen`, r.text.every((t) => t.b <= h && t.r <= w - 4 && t.l >= 0), r.text.map((t) => Math.round(t.b)));
  ok(`landscape ${w}x${h}: no tab bar`, r.tab === 'none', r.tab);
  await p.context().close();
}

/* the Stamped toast: under the header, small, never over a control, no pointer events */
for (const [w, h, name] of [[390, 844, 'portrait 390x844'], [360, 740, 'portrait 360x740'], [430, 932, 'portrait 430x932'], [844, 390, 'landscape 844x390'], [667, 375, 'landscape 667x375']]) {
  const p = await phone(w, h); await p.waitForTimeout(3000); let got = null;
  for (const id of ['skills', 'try', 'about', 'experience']) {
    await p.evaluate((i) => document.getElementById(i).scrollIntoView({ block: 'center', behavior: 'instant' }), id);
    for (let k = 0; k < 20 && !got; k++) { await p.waitForTimeout(100); if (await p.evaluate(() => !document.querySelector('.toast')?.hasAttribute('data-show'))) continue; await p.waitForTimeout(500);
      got = await p.evaluate(() => { const t = document.querySelector('.toast'); if (!t || !t.hasAttribute('data-show')) return null; const head = document.getElementById('top').getBoundingClientRect(), tr = t.getBoundingClientRect();
        const cs = [...document.querySelectorAll('a,button,input,textarea,select,summary,.sign')].filter((e) => !e.closest('.toast,#top') && getComputedStyle(e).visibility !== 'hidden').map((e) => ({ b: e.getBoundingClientRect(), n: (e.textContent || e.id || e.tagName).trim().slice(0, 18) })).filter(({ b }) => b.width && b.left < tr.right && b.right > tr.left && b.top < tr.bottom && b.bottom > tr.top);
        return { tr: { t: tr.top, b: tr.bottom, l: tr.left, r: tr.right }, hb: head.bottom, pe: getComputedStyle(t).pointerEvents, over: cs.map((c) => c.n), txt: t.textContent }; }); }
    if (got) break;
  }
  ok(`toast ${name}: it appeared`, !!got);
  if (got) { ok(`toast ${name}: just under the header, small`, got.tr.t >= got.hb - 1 && got.tr.t <= got.hb + 40 && got.tr.b - got.tr.t <= 40, [got.tr, got.hb]);
    ok(`toast ${name}: over no button, sign, link or field, no pointer events`, !got.over.length && got.pe === 'none', got.over); }
  await p.context().close();
}

/* the game fits in landscape: heading, text, five steps with their buttons, Check and Shuffle, between 60px gutters under a 44px header */
for (const [w, h] of LAND) {
  const p = await phone(w, h); await p.waitForTimeout(1500);
  await p.evaluate(() => document.getElementById('try').scrollIntoView({ block: 'start', behavior: 'instant' })); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }).filter((b) => b.w); /* parts of the other, closed tab have no box */
    return { panel: q('#try')[0], parts: [...q('#try h2'), ...q('#try > div > p'), ...q('#check'), ...q('#shuffle'), ...q('#steps li'), ...q('#steps .mv button'), ...q('#steps .grip')], tg: [...q('#check'), ...q('#shuffle'), ...q('#steps .mv button'), ...q('#steps .grip')], n: document.querySelectorAll('#steps li').length }; });
  const inside = (b) => b.t >= HEAD - 1 && b.b <= h + 1 && b.l >= GUT - 1 && b.r <= w - GUT + 1;
  ok(`game ${w}x${h}: five steps and all parts are inside the screen and the gutters`, r.n === 5 && r.parts.every(inside) && inside(r.panel), { panel: r.panel, bad: r.parts.filter((b) => !inside(b)).slice(0, 3) });
  ok(`game ${w}x${h}: every target is at least 44px`, r.tg.every((b) => b.w >= 43.5 && b.h >= 43.5), r.tg.filter((b) => b.w < 43.5 || b.h < 43.5).slice(0, 3));
  await p.locator('#tab-trip').tap(); await p.waitForTimeout(500); ok(`game ${w}x${h}: opening the other tab puts the sorting game away`, !(await p.locator('#steps').isVisible()) && await p.locator('#trip-stage').isVisible()); await p.waitForTimeout(700); { const sb = await p.locator('#trip-stage .st').boundingBox(); ok(`game ${w}x${h}: Last trip home shows its Start button without scrolling`, sb && sb.y >= 0 && sb.y + sb.height <= h, sb); }
  ok(`game ${w}x${h}: two columns`, r.parts.some((b) => b.l > w / 2) && r.parts.some((b) => b.r < w / 2 + 40));
  await p.context().close();
}

/* the grip: one small six-dot grip, at least 44px, and dragging it moves the step */
{ const p = await phone(390, 844), swipe = await touch(p); await p.waitForTimeout(2500);
  await p.evaluate(() => document.getElementById('steps').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(800);
  const g = await p.evaluate(() => { const e = document.querySelector('#steps li .grip'), b = e.getBoundingClientRect(), s = getComputedStyle(e, '::before'), tx = document.querySelector('#steps li .tx').getBoundingClientRect(), li = e.closest('li').getBoundingClientRect(); return { w: b.width, h: b.height, x: b.x, y: b.y, dot: s.content !== 'none' && (s.boxShadow.match(/rgb/g) || []).length >= 5, shown: getComputedStyle(e).display, beside: Math.abs(b.top + b.height / 2 - (tx.top + tx.height / 2)) < Math.max(40, tx.height), lh: li.height }; });
  ok('grip: 44x44 touch area, six dots, beside the text, not a big block', g.w >= 44 && g.h >= 44 && g.w <= 60 && g.dot && g.beside && g.shown === 'block', g);
  const order = () => p.evaluate(() => [...document.querySelectorAll('#steps .tx')].map((e) => e.textContent.slice(0, 14)));
  const before = await order(); await swipe(g.x + 22, g.y + 22, g.x + 22, g.y + 22 + 170, 20);
  const after = await order(); ok('grip: a touch drag on the grip moves the step', JSON.stringify(before) !== JSON.stringify(after) && after[0] !== before[0], [before, after]);
  await p.context().close(); }

/* measured above the skyline, so the lit face of the clock tower doesn't count as sky. The sky: each swipe is a darker, different sky, the last board is night, and scrolling past the drive also reaches night before the dawn */
{ const p = await phone(390, 844), swipe = await touch(p); await p.waitForTimeout(3600);
  const sky = () => p.evaluate(() => { const c = document.getElementById('world'), g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, Math.floor(H * 0.1), W, Math.floor(H * 0.22)).data; const l = []; let st = 0; for (let i = 0; i < d.length; i += 4) { l.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); if (d[i] > 190 && d[i + 1] > 190 && d[i + 2] > 190) st++; } l.sort((a, b) => a - b); const e = g.getImageData(0, Math.floor(H * 0.34), W, Math.floor(H * 0.1)).data, m = []; for (let i = 0; i < e.length; i += 4) m.push(0.3 * e[i] + 0.59 * e[i + 1] + 0.11 * e[i + 2]); m.sort((a, b) => a - b); return { lum: l[Math.floor(l.length * 0.8)], low: m[Math.floor(m.length * 0.8)], stars: st }; /* 80th percentile: open sky, not the dark palms that drift through it */ });
  const n = await p.locator('.card').count(); await p.evaluate(() => document.getElementById('experience').scrollIntoView({ block: 'start', behavior: 'instant' })); await p.waitForTimeout(1800);
  const y = await p.evaluate(() => { const b = document.querySelector('.boards').getBoundingClientRect(); return b.top + 60; }); const seq = [await sky()];
  for (let k = 1; k < n; k++) { await swipe(330, y, 60, y); await p.waitForTimeout(1600); seq.push(await sky()); }
  const L = seq.map((s) => Math.round(s.lum * 10) / 10);
  ok('sky: every swipe makes the sky visibly darker, high up or near the skyline', seq.length === n && seq.slice(1).every((v, i) => Math.max(seq[i].lum - v.lum, seq[i].low - v.low) >= 4 && v.lum - seq[i].lum < 2 && v.low - seq[i].low < 2), seq.map((v) => [Math.round(v.lum), Math.round(v.low)]));
  ok('sky: the last board is at night (dark sky, stars out)', L[n - 1] < 30 && seq[n - 1].stars > 5 && seq[0].stars === 0, [L[n - 1], seq[n - 1].stars, seq[0].stars]);
  await p.context().close();
  const q = await phone(390, 844); await q.waitForTimeout(3600); 
  const skyQ = () => q.evaluate(() => { const c = document.getElementById('world'), g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, Math.floor(H * 0.1), W, Math.floor(H * 0.22)).data; const l = []; let st = 0; for (let i = 0; i < d.length; i += 4) { l.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); if (d[i] > 190 && d[i + 1] > 190 && d[i + 2] > 190) st++; } l.sort((a, b) => a - b); return { lum: l[Math.floor(l.length * 0.8)], stars: st }; /* 80th percentile: open sky, not the dark palms that drift through it */ });
  const top = await skyQ(); await q.evaluate(() => document.getElementById('about').scrollIntoView({ block: 'start', behavior: 'instant' })); await q.waitForTimeout(2500); const mid = await skyQ();
  await q.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await q.waitForTimeout(2500); const end = await skyQ();
  ok('sky: scrolling past the drive without a swipe reaches night before the contact dawn', mid.lum < 30 && mid.stars > 5 && end.lum > mid.lum + 15 && top.lum > mid.lum + 15, [top, mid, end].map((s) => [Math.round(s.lum), s.stars]));
  await q.context().close(); }
await done();
