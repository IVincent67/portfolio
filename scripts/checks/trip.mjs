// Last trip home: lazy loading, layouts, a scripted player, hits, every pause rule, phone sizes, full screen, motion off.
// Real keys, taps and swipes. `fast(n)` (a read-only hook on #trip-stage) speeds the clock up, except in the checks that say normal speed.
import { gzipSync } from 'node:zlib';
import { b, done, ok, open, url, DIST, readFileSync, join } from './kit.mjs';

const H = (p, k) => p.evaluate((k) => document.getElementById('trip-stage').trip[k], k);
const spy = (c) => c.addInitScript(() => {
  window.__w = { pause: 0, resume: 0, party: 0, osc: 0, vib: [] };
  document.addEventListener('world:pause', () => window.__w.pause++); document.addEventListener('world:resume', () => window.__w.resume++); document.addEventListener('world:party', () => window.__w.party++);
  const o = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { window.__w.osc++; return o.call(this); };
  navigator.vibrate = (v) => { window.__w.vib.push(v); return true; };
});
const W = (p) => p.evaluate(() => window.__w);
const tab = async (p, opt = {}) => {
  await p.waitForTimeout(2600); await p.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'));
  await p.evaluate(() => document.getElementById('try').scrollIntoView({ block: 'start' })); await p.waitForTimeout(400);
  await p.click('#tab-trip'); await p.waitForSelector('#trip-root .tv', { timeout: 8000 }); await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('trip-root').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
};
const mk = async (opt = {}, init) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opt }); c.setDefaultTimeout(10000); await spy(c); if (init) await c.addInitScript(init); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); await p.goto(url + '/'); return p; };
const start = async (p) => { await p.click('#trip-root button.st, #trip-root button.pa'); await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'run'); };
const phoneP = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

// ---- independent check of one layout (used on every seed in the page) ----
const verify = (items, cost) => {
  const pax = items.filter((i) => i.kind === 'pax'), obs = items.filter((i) => i.kind !== 'pax'), bad = [];
  if (pax.length !== 8 || pax.some((x, i) => x.i !== i || (i && x.t <= pax[i - 1].t + 4))) bad.push('eight passengers in order, spread out');
  if (pax[7].t > 52 || pax[0].t < 3) bad.push('passenger times');
  const rows = new Map(); obs.forEach((o) => rows.set(o.t, (rows.get(o.t) || new Set()).add(o.lane)));
  for (const [t, s] of rows) if (s.size > 2) bad.push('no free lane at ' + t);
  for (const o of obs) for (const p of pax) if (o.t > p.t - 1.2 && o.t < p.t + 0.6) bad.push(`obstacle near passenger ${p.i} at ${o.t}`);
  const ev = [...rows].map(([t, s]) => ({ t, ok: [0, 1, 2].filter((l) => !s.has(l)) })).concat(pax.map((p) => ({ t: p.t, ok: [p.lane] }))).sort((a, b) => a.t - b.t);
  let R = [1], tl = 0; for (const e of ev) { R = e.ok.filter((l) => R.some((a) => e.t - tl >= cost(a, l))); tl = e.t; if (!R.length) { bad.push('cannot be won at ' + e.t); break; } }
  return bad;
};

// ---- a player that reads the object list and presses real keys ----
async function player(p, speed) {
  const items = await H(p, 'items'), rows = new Map();
  for (const o of items) { const e = rows.get(o.t) || { t: o.t, block: new Set(), need: -1 }; if (o.kind === 'pax') e.need = o.lane; else e.block.add(o.lane); rows.set(o.t, e); }
  const ev = [...rows.values()].sort((a, b) => a.t - b.t), cost = (a, c) => 0.3 * Math.abs(a - c) + 0.15, allow = (e) => (e.need >= 0 ? [e.need] : [0, 1, 2].filter((l) => !e.block.has(l)));
  const reach = [[1]]; let tl = 0; ev.forEach((e, k) => { reach.push(allow(e).filter((l) => reach[k].some((a) => e.t - tl >= cost(a, l)))); tl = e.t; });
  const plan = new Array(ev.length); let nxt = null;
  for (let k = ev.length - 1; k >= 0; k--) { const opts = reach[k + 1].filter((l) => nxt === null || ev[k + 1].t - ev[k].t >= cost(l, nxt)); plan[k] = opts.includes(nxt) ? nxt : opts[0]; nxt = plan[k]; }
  await p.evaluate((s) => document.getElementById('trip-stage').trip.fast(s), speed); let seenH = 0;
  for (;;) {
    const s = await p.evaluate(() => { const t = document.getElementById('trip-stage').trip; return { t: t.t, lane: t.lane, st: t.state, h: t.hits, ly: t.ly }; }); if (s.h > seenH) { seenH = s.h; if (process.env.TRIPDBG) console.log('hit', s, items.filter((o) => Math.abs(o.t - s.t) < 1.3).map((o) => [o.kind, o.lane, +o.t.toFixed(2)]), plan.slice(0, 0)); } if (s.st !== 'run') return;
    const k = ev.findIndex((e) => e.t > s.t - 0.02); if (k < 0) continue; const before = k ? ev[k - 1].t : 0;
    if (s.t > before + 0.06 && s.lane !== plan[k]) { const d = plan[k] > s.lane ? 'ArrowDown' : 'ArrowUp'; await p.keyboard.press(d); if (Math.abs(plan[k] - s.lane) === 2) await p.keyboard.press(d); }
  }
}

// ---- 1. nothing loads early, tabs, markup, the skip link, the pure layouts ----
const lazy = async () => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); c.setDefaultTimeout(10000); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); const reqs = [];
  p.on('request', (r) => reqs.push(r.url())); await p.goto(url + '/'); await p.waitForTimeout(3200);
  ok('game: not loaded before its tab opens', !reqs.some((u) => /\/trip[.-]/.test(u)) && !(await p.evaluate(() => !!document.querySelector('#trip-stage canvas, #trip-root'))), reqs.filter((u) => /trip/.test(u)));
  ok('game: the sorting game is still the first tab, with its ids', await p.evaluate(() => ['score', 'check', 'shuffle', 'steps', 'try-h'].every((i) => document.getElementById(i)) && document.getElementById('tab-sort').getAttribute('aria-selected') === 'true' && document.querySelector('#pn-sort.game #steps') !== null && document.getElementById('pn-trip').hidden));
  const names = await p.evaluate(() => [...document.querySelectorAll('#try [role=tab]')].map((t) => t.textContent.trim())); ok('game: two tabs named as agreed', names.join('|') === 'Fix my procedure|Last trip home', names);
  await p.evaluate(() => document.getElementById('try').scrollIntoView({ block: 'start' })); await p.waitForTimeout(500);
  await p.focus('#tab-sort'); await p.keyboard.press('ArrowRight'); await p.waitForSelector('#trip-root .tv');
  ok('game: the arrow key moves to the second tab and opens it', await p.evaluate(() => document.activeElement.id === 'tab-trip' && document.getElementById('tab-trip').getAttribute('aria-selected') === 'true' && !document.getElementById('pn-trip').hidden && document.getElementById('pn-sort').hidden));
  const got = reqs.filter((u) => /\/trip[.-].*\.js/.test(u)); ok('game: the chunk is fetched when the tab opens', got.length === 1, got);
  if (got.length) { const f = join(DIST, new URL(got[0]).pathname), gz = gzipSync(readFileSync(f)).length; ok('game: chunk is at most 20 KB gzipped', gz <= 20480, gz); console.log(`      game chunk ${gz} bytes gzipped`); }
  const heads = await p.evaluate(() => ({ h: document.getElementById('trip-h').textContent, t: document.querySelector('#pn-trip > p').textContent, a: document.querySelector('#pn-trip a[href="#skills"]')?.textContent, v: !!document.querySelector('#pn-trip a[href="#skills"]')?.offsetParent }));
  ok('game: heading, text and the skip link are there', heads.h === 'Last trip home' && /^Drive my jeepney down the boulevard\./.test(heads.t) && heads.a === 'Skip the game, just read my skills' && heads.v, heads);
  await p.evaluate(() => document.getElementById('tab-sort').click()); await p.waitForTimeout(200); await p.evaluate(() => document.getElementById('tab-trip').click()); await p.waitForTimeout(200);
  ok('game: no second fetch when the tab opens again', reqs.filter((u) => /\/trip[.-].*\.js/.test(u)).length === 1);
  const seeds = await p.evaluate(() => document.getElementById('trip-stage').trip.seeds), lay = await Promise.all(seeds.map((s) => p.evaluate((s) => document.getElementById('trip-stage').trip.layout(s), s)));
  const bad = lay.map((it, i) => verify(it, (a, c) => 0.3 * Math.abs(a - c) + 0.15).map((m) => `seed ${seeds[i]}: ${m}`)).flat(); ok(`game: every seeded layout (${seeds.length}) has a free lane, no obstacle on a passenger and can be won`, bad.length === 0 && seeds.length >= 4, bad);
  ok('game: layouts are the same each time for one seed', JSON.stringify(lay[0]) === JSON.stringify(await p.evaluate((s) => document.getElementById('trip-stage').trip.layout(s), seeds[0])));
  await p.evaluate(() => document.querySelector('#pn-trip a[href="#skills"]').click()); await p.waitForTimeout(900);
  ok('game: the skip link goes to the skills', await p.evaluate(() => { const r = document.getElementById('skills').getBoundingClientRect(); return location.hash === '#skills' && r.top < innerHeight * 0.6 && r.bottom > 0; }));
  ok('game: lazy group has no script errors', !p.errs.length, p.errs);
};

// ---- 2. a full scripted run by keyboard: all eight, the win, the party, the stamp ----
const win = async () => {
  const p = await mk(); await tab(p); await p.evaluate(() => localStorage.setItem('route', '[]'));
  ok('game: it never starts by itself, there is a Start button', (await H(p, 'state')) === 'idle' && await p.locator('#trip-root button.st').isVisible());
  await p.waitForTimeout(1200); ok('game: idle stays still', (await H(p, 't')) === 0);
  const t0 = Date.now(); await start(p); await p.waitForTimeout(3600); const t1 = await H(p, 't'), w = (Date.now() - t0) / 1000;
  ok('game: at normal speed the clock runs in real seconds', t1 > 2.6 && t1 < w + 0.2, { t1, w });
  ok('game: the clock reads 0:5x and the world canvas is paused while it runs', /^0:5\d$/.test(await p.textContent('#trip-root .clk')) && (await W(p)).pause === 1 && (await W(p)).resume === 0, await p.textContent('#trip-root .clk'));
  ok('game: the page does not scroll with W and S', await (async () => { const y = await p.evaluate(() => scrollY); await p.keyboard.press('s'); await p.keyboard.press('w'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowUp'); return (await p.evaluate(() => scrollY)) === y; })());
  await p.keyboard.press('p'); await p.waitForTimeout(150); await p.keyboard.press('p'); await p.waitForTimeout(150); ok('game: P pauses and P resumes', (await H(p, 'state')) === 'run');
  // restart so the scripted player sees a fresh list from 0
  await p.click('#trip-root .ps'); await p.click('#trip-root .qt'); await start(p); await p.evaluate(() => localStorage.setItem('route', '[]'));
  const seen = []; await p.exposeFunction('seenCap', (s) => seen.push(s)); await p.evaluate(() => { const c = document.querySelector('#trip-root .tc'); new MutationObserver(() => c.classList.contains('s') && seenCap(c.textContent)).observe(c, { attributes: true }); });
  await player(p, 2); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const t = document.getElementById('trip-stage').trip; return { st: t.state, got: t.got, hits: t.hits, score: t.score, best: t.best, text: document.querySelector('#trip-root .to').textContent, seats: document.querySelectorAll('#trip-root .seats i.f').length, route: localStorage.getItem('route') }; });
  ok('game: the scripted player collects all eight', r.got === 8 && r.seats === 8 && r.hits <= 1, r);
  ok('game: the end says Full load. Everybody’s home. with the count, the best and three ways on', r.text.includes('Full load. Everybody’s home.') && r.text.includes('Skills collected: 8 of 8') && /Best on this device: \d+/.test(r.text) && /Play again/.test(r.text) && /See all my skills/.test(r.text), r.text);
  ok('game: eight pickups showed eight skill lines', seen.length >= 8 && ['Team supervision', 'Insurance knowledge'].every((n) => seen.some((s) => s.includes(n))) && seen.some((s) => s.includes('I supervised teams')), seen.length);
  const ww = await W(p); ok('game: fireworks event, a Play stamp, world canvas resumed, sound never made', ww.party === 1 && /play/.test(r.route) && ww.resume === ww.pause && ww.osc === 0, { ww, route: r.route });
  ok('game: the best score is kept on this device', r.best === r.score && +(await p.evaluate(() => localStorage.getItem('trip-best'))) === r.score);
  ok('game: no vibration longer than 20 ms', ww.vib.every((v) => v <= 20) && ww.vib.length > 0, ww.vib);
  const href = await p.evaluate(() => document.querySelector('#trip-root .to a').getAttribute('href')); ok('game: See all my skills points at the skills', href === '#skills');
  await p.click('#trip-root .pa'); await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'run'); ok('game: Play again starts a new run with another layout', (await H(p, 'seed')) !== r.seed && (await H(p, 'got')) === 0);
  ok('game: scripted run has no script errors', !p.errs.length, p.errs);
};

// ---- 3. obstacles, sound, vibration, a clean end ----
const hit = async () => {
  const p = await mk(); await tab(p);
  ok('game: sound is off by default and says so', (await H(p, 'sound')) === false && (await p.textContent('#trip-root .sd')) === 'Sound off');
  await p.click('#trip-root .sd'); ok('game: the sound button turns it on', (await H(p, 'sound')) === true && (await p.textContent('#trip-root .sd')) === 'Sound on' && (await p.getAttribute('#trip-root .sd', 'aria-pressed')) === 'true');
  await start(p); const items = await H(p, 'items'), cnt = [0, 0, 0]; items.filter((i) => i.kind !== 'pax').forEach((i) => cnt[i.lane]++); const lane = cnt.indexOf(Math.max(...cnt));
  for (let k = 0; k < Math.abs(lane - 1); k++) await p.keyboard.press(lane > 1 ? 'ArrowDown' : 'ArrowUp'), await p.waitForTimeout(200);
  await p.evaluate(() => document.getElementById('trip-stage').trip.fast(12)); let wob = 0, tilt = 0;
  await p.waitForFunction(() => document.getElementById('trip-stage').trip.state !== 'run', null, { timeout: 30000, polling: 30 }); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const t = document.getElementById('trip-stage').trip; return { st: t.state, got: t.got, hits: t.hits, left: t.left, tt: t.t, text: document.querySelector('#trip-root .to').textContent, pen: document.querySelector('#trip-root .pen').textContent }; });
  ok('game: driving into obstacles costs time and the run ends cleanly', r.st === 'end' && r.hits >= 2 && r.got < 8 && r.left === 0 && r.tt <= 60 - 2 * r.hits + 0.1 && r.text.includes('Out of time.') && r.text.includes(`Skills collected: ${r.got} of 8`), r);
  const w = await W(p); ok('game: the world canvas is resumed after a hit run', w.resume === w.pause && w.pause === 1 && w.party === 0, w);
  ok('game: sound made beeps only because it was turned on, vibration short', w.osc > 0 && w.vib.length >= r.hits && w.vib.every((v) => v <= 20), w);
  ok('game: lane buttons are off after the end and the loop stopped', await p.evaluate(() => document.querySelector('#trip-root .up').disabled && document.querySelector('#trip-root .dn').disabled));
  const t = await H(p, 't'); await p.waitForTimeout(500); ok('game: nothing moves after the end', (await H(p, 't')) === t);
  ok('game: hit run has no script errors', !p.errs.length, p.errs);
};

// ---- 4. every way a run pauses, and only the player resumes ----
const pauses = async () => {
  const p = await mk(); await tab(p);
  const run = async () => { if ((await H(p, 'state')) === 'pause') await p.click('#trip-root .qt'); await p.evaluate(() => document.getElementById('trip-root').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await start(p); await p.waitForTimeout(300); };
  const expect = async (name) => { await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'pause', null, { timeout: 4000, polling: 50 }).catch(() => {}); const t = await H(p, 't'); await p.waitForTimeout(500);
    ok(`pause: ${name}`, (await H(p, 'state')) === 'pause' && (await H(p, 't')) === t && (await H(p, 'sound')) === false, [await H(p, 'state')]); const w = await W(p); ok(`pause: ${name}: the world canvas is running again`, w.pause === w.resume + 0 || w.pause === w.resume, w); };
  await run(); await p.keyboard.press('p'); await expect('P key');
  await p.keyboard.press('p'); await p.waitForTimeout(200); ok('pause: P resumes it', (await H(p, 'state')) === 'run');
  await p.click('#trip-root .ps'); await expect('Pause button'); await p.click('#trip-root .rs'); ok('pause: Resume button resumes it', (await H(p, 'state')) === 'run');
  await p.click('#trip-root .sd'); ok('pause: sound can be turned on while running', (await H(p, 'sound')) === true); await p.keyboard.press('p'); await expect('sound goes off with it');
  await run(); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await expect('tab hidden (emulated)');
  await p.evaluate(() => { delete document.hidden; });
  await run(); await p.setViewportSize({ width: 900, height: 1400 }); await p.waitForTimeout(200); await expect('orientation change (landscape to portrait)'); await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(300);
  await run(); await p.locator('#route-open').dispatchEvent('click'); await expect('a dialog opening'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok('pause: closing the dialog does not resume', (await H(p, 'state')) === 'pause');
  await run(); await p.evaluate(() => window.scrollTo(0, 0)); await expect('the game leaving the screen');
  await run(); await p.evaluate(() => document.getElementById('tab-sort').click()); await expect('switching tab'); ok('pause: the sorting game is shown meanwhile', await p.evaluate(() => !document.getElementById('pn-sort').hidden && document.getElementById('pn-trip').hidden));
  await p.evaluate(() => document.getElementById('tab-trip').click()); await p.waitForTimeout(500); ok('pause: coming back keeps it paused', (await H(p, 'state')) === 'pause');
  ok('pause: no script errors', !p.errs.length, p.errs);
};

// ---- 5. phone: portrait fits under the header and above the tab bar; touch, swipe ----
const portrait = async () => {
  const p = await mk(phoneP); await tab(p);
  const fit = (st) => p.evaluate(() => { const r = document.getElementById('trip-root').getBoundingClientRect(), top = document.querySelector('.top').getBoundingClientRect().bottom, bar = document.getElementById('tabbar').getBoundingClientRect().top; return { ok: r.top >= top - 1 && r.bottom <= bar + 1 && r.left >= 0 && r.right <= innerWidth, r: [r.top, r.bottom], top, bar, h: r.height }; });
  ok('phone portrait: the stage and its buttons fit between header and tab bar (idle)', (await fit()).ok, await fit());
  ok('phone portrait: a closable tip suggests turning the phone', /Turn your phone sideways/.test(await p.textContent('#trip-root .to')));
  await p.click('#trip-root .tip button'); ok('phone portrait: closing the tip is remembered', await p.evaluate(() => localStorage.getItem('trip-turn') === '1' && !document.querySelector('#trip-root .tip')));
  ok('phone portrait: scrolling stays possible while idle (touch-action)', (await p.evaluate(() => getComputedStyle(document.querySelector('#trip-root .tv')).touchAction)) !== 'none');
  await p.tap('#trip-root button.st'); await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'run'); await p.waitForTimeout(300);
  ok('phone portrait: the stage and its buttons fit while running', (await fit()).ok, await fit());
  ok('phone portrait: touch-action is none only while running', (await p.evaluate(() => getComputedStyle(document.querySelector('#trip-root .tv')).touchAction)) === 'none');
  const y = await p.evaluate(() => scrollY), box = await p.locator('#trip-root .dn').boundingBox(), up = await p.locator('#trip-root .up').boundingBox();
  ok('phone portrait: two big buttons', box.height >= 64 && up.height >= 64 && box.width >= 120);
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(300); ok('phone portrait: the down button moves a lane', (await H(p, 'lane')) === 2, await H(p, 'lane'));
  await p.touchscreen.tap(up.x + up.width / 2, up.y + up.height / 2); await p.waitForTimeout(300); ok('phone portrait: the up button moves a lane', (await H(p, 'lane')) === 1);
  const cdp = await p.context().newCDPSession(p), tv = await p.locator('#trip-root .tv').boundingBox(), cx = tv.x + tv.width / 2, cy = tv.y + tv.height / 2;
  const swipe = async (dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx, y: cy + (dy * i) / 6 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(300); };
  await swipe(70); ok('phone portrait: swiping down moves a lane down', (await H(p, 'lane')) === 2, await H(p, 'lane')); await swipe(-70); ok('phone portrait: swiping up moves a lane up', (await H(p, 'lane')) === 1);
  ok('phone portrait: the swipe did not scroll the page', (await p.evaluate(() => scrollY)) === y);
  await p.evaluate(() => document.getElementById('trip-stage').trip.fast(12)); await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'end', null, { timeout: 30000, polling: 50 });
  ok('phone portrait: the end card fits inside the stage', await p.evaluate(() => { const o = document.querySelector('#trip-root .to'), t = document.querySelector('#trip-root .tv').getBoundingClientRect(); return [...o.querySelectorAll('p,button,a')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= t.top - 1 && r.bottom <= t.bottom + 1 && r.left >= t.left && r.right <= t.right; }); }));
  ok('phone portrait: no script errors', !p.errs.length, p.errs);
};

// ---- 6. phone landscape, four sizes: fills the screen, a button under each thumb ----
const land = async (w, h) => {
  const p = await mk({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await tab(p); const y0 = await p.evaluate(() => scrollY), nm = `phone landscape ${w}x${h}`;
  const boxes = () => p.evaluate(() => { const o = {}; for (const k of ['.up', '.dn', '.ps', '.sd', '.ex', '.fs', '.tv']) { const e = document.querySelector('#trip-root ' + k); if (!e || !e.offsetParent && getComputedStyle(e).display === 'none') continue; const r = e.getBoundingClientRect(); o[k] = [r.left, r.top, r.right, r.bottom]; } return o; });
  await p.tap('#trip-root button.st'); await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'run'); await p.waitForTimeout(500);
  const bx = await boxes(), root = await p.evaluate(() => { const r = document.getElementById('trip-root').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, document.getElementById('trip-root').classList.contains('fill')]; });
  ok(`${nm}: the stage fills the screen while running`, root[4] && root[0] === 0 && root[1] === 0 && root[2] === w && root[3] === h, root);
  const inside = Object.entries(bx).filter(([, r]) => r[0] >= -0.5 && r[1] >= -0.5 && r[2] <= w + 0.5 && r[3] <= h + 0.5).length; ok(`${nm}: every control and the stage are fully on screen`, inside === Object.keys(bx).length && Object.keys(bx).length >= 6, bx);
  const overlap = Object.entries(bx).some(([a, r], i) => Object.entries(bx).some(([c, s], j) => j > i && r[0] < s[2] - 1 && s[0] < r[2] - 1 && r[1] < s[3] - 1 && s[1] < r[3] - 1)); ok(`${nm}: nothing overlaps`, !overlap);
  ok(`${nm}: both lane buttons are large and under a thumb (left and right edge)`, bx['.up'][3] - bx['.up'][1] >= 80 && bx['.up'][2] - bx['.up'][0] >= 80 && bx['.dn'][2] - bx['.dn'][0] >= 80 && bx['.up'][0] < 20 && bx['.dn'][2] > w - 20 && [bx['.ps'], bx['.ex']].every((r) => r[3] - r[1] >= 40 && r[2] - r[0] >= 60), bx);
  ok(`${nm}: it is above the header (nothing covers the buttons)`, await p.evaluate(() => ['.up', '.dn', '.ps', '.ex'].every((k) => { const e = document.querySelector('#trip-root ' + k), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.contains(t); })));
  ok(`${nm}: the page behind did not scroll`, (await p.evaluate(() => scrollY)) === y0);
  const dn = await p.locator('#trip-root .dn').boundingBox(); await p.touchscreen.tap(dn.x + dn.width / 2, dn.y + dn.height / 2); await p.waitForTimeout(250); ok(`${nm}: the right thumb button moves down`, (await H(p, 'lane')) === 2);
  const up = await p.locator('#trip-root .up').boundingBox(); await p.touchscreen.tap(up.x + up.width / 2, up.y + up.height / 2); await p.waitForTimeout(250); ok(`${nm}: the left thumb button moves up`, (await H(p, 'lane')) === 1);
  const ps = await p.locator('#trip-root .ps').boundingBox(); await p.touchscreen.tap(ps.x + ps.width / 2, ps.y + ps.height / 2); await p.waitForTimeout(250); ok(`${nm}: Pause works with a tap`, (await H(p, 'state')) === 'pause');
  ok(`${nm}: the pause card fits and Resume is reachable`, await p.evaluate(() => { const t = document.querySelector('#trip-root .tv').getBoundingClientRect(); return [...document.querySelectorAll('#trip-root .to button')].length === 2 && [...document.querySelectorAll('#trip-root .to *')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= t.top - 1 && r.bottom <= t.bottom + 1; }); }));
  await p.tap('#trip-root .rs'); await p.waitForTimeout(200); await p.evaluate(() => document.getElementById('trip-stage').trip.fast(12)); await p.waitForFunction(() => document.getElementById('trip-stage').trip.state === 'end', null, { timeout: 30000, polling: 50 });
  ok(`${nm}: the end card fits and its buttons are on screen`, await p.evaluate(() => { const t = document.querySelector('#trip-root .tv').getBoundingClientRect(); return [...document.querySelectorAll('#trip-root .to *')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= t.top - 1 && r.bottom <= t.bottom + 1 && r.right <= innerWidth && r.left >= 0; }) && document.querySelectorAll('#trip-root .to button, #trip-root .to a').length === 3; }));
  await p.tap('#trip-root .qt'); await p.waitForTimeout(400); ok(`${nm}: Exit leaves the full view and the page is where it was`, await p.evaluate((y) => !document.getElementById('trip-root').classList.contains('fill') && Math.abs(scrollY - y) < 3, y0));
  ok(`${nm}: no script errors`, !p.errs.length, p.errs);
};

// ---- 7. full screen, motion off, gentle, no JavaScript ----
const modes = async () => {
  const p = await mk(); await tab(p);
  ok('full screen: the button is offered', await p.locator('#trip-root .fs').isVisible());
  await p.click('#trip-root .fs'); await p.waitForTimeout(600);
  const fs = await p.evaluate(() => ({ el: document.fullscreenElement?.id, t: document.querySelector('#trip-root .fs').textContent }));
  if (fs.el === 'trip-root') { ok('full screen: it enters and offers Leave full screen', fs.t === 'Leave full screen', fs); await p.click('#trip-root .fs'); await p.waitForTimeout(500); ok('full screen: the button leaves it', await p.evaluate(() => !document.fullscreenElement && document.querySelector('#trip-root .fs').textContent === 'Play full screen')); }
  else ok('full screen: the browser entered full screen', false, fs);
  await start(p); await p.click('#trip-root .fs'); await p.waitForTimeout(600); ok('full screen: while running it fills the screen', await p.evaluate(() => document.getElementById('trip-root').classList.contains('fill')));
  await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(600); ok('full screen: leaving it pauses a run', (await H(p, 'state')) === 'pause');
  await p.click('#trip-root .qt');
  // motion off, also during a run
  await start(p); await p.locator('#motion').dispatchEvent('click'); await p.waitForTimeout(400); const m = await p.evaluate(() => ({ st: document.getElementById('trip-stage').trip.state, canvas: !!document.querySelector('#trip-root canvas'), start: !!document.querySelector('#trip-root button.st'), text: document.querySelector('#trip-root .to').textContent, skip: !!document.querySelector('#pn-trip a[href="#skills"]').offsetParent }));
  ok('motion off: a run ends cleanly into the still picture, with the text and the link', m.st === 'idle' && m.canvas && !m.start && /Motion on/.test(m.text) && m.skip, m); const w = await W(p); ok('motion off: the world canvas is not left paused', w.pause === w.resume, w);
  await p.locator('#motion').dispatchEvent('click'); await p.waitForTimeout(300); ok('motion on again: Start is back', await p.locator('#trip-root button.st').isVisible());
  ok('modes: no script errors', !p.errs.length, p.errs);
  // motion off before the tab ever opens
  const q = await mk({}, () => localStorage.setItem('motion', 'calm')); await tab(q); ok('motion off first: still picture, text, link, no way to start', await q.evaluate(() => !!document.querySelector('#trip-root canvas') && !document.querySelector('#trip-root button.st') && !!document.querySelector('#pn-trip a[href="#skills"]').offsetParent && document.getElementById('trip-h').offsetParent !== null));
  // gentle: no wobble and no tilt, vibration silent
  const g = await mk({ reducedMotion: 'reduce' }); await tab(g); ok('gentle: the device asks for less', await g.evaluate(() => document.documentElement.hasAttribute('data-gentle')));
  if (await g.locator('#trip-root button.st').count()) { await start(g); const v0 = (await W(g)).vib.length; await g.keyboard.press('ArrowDown'); await g.evaluate(() => document.getElementById('trip-stage').trip.fast(6)); let wob = 0, tilt = 0, hits = 0;
    for (let i = 0; i < 400 && (await H(g, 'state')) === 'run'; i++) { const s = await g.evaluate(() => { const t = document.getElementById('trip-stage').trip; return [t.wobble, t.tilt, t.hits]; }); wob = Math.max(wob, Math.abs(s[0])); tilt = Math.max(tilt, Math.abs(s[1])); hits = s[2]; await g.waitForTimeout(25); }
    ok('gentle: no wobble and no tilt, and the run still works', wob === 0 && tilt === 0, { wob, tilt, hits }); ok('gentle: the game itself does not vibrate', (await W(g)).vib.length === v0, (await W(g)).vib); }
  else ok('gentle: the game can be started', false);
  const n = await mk(); await tab(n); await start(n); await n.keyboard.press('ArrowDown'); let tl = 0; for (let i = 0; i < 12; i++) { tl = Math.max(tl, Math.abs(await H(n, 'tilt'))); await n.waitForTimeout(20); } ok('full motion: a lane change tilts the jeepney', tl > 0.005, tl);
  ok('gentle and motion: no script errors', !g.errs.length && !n.errs.length && !q.errs.length, [...g.errs, ...n.errs, ...q.errs]);
};
const nojs = async () => {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false }); const p = await c.newPage(); await p.goto(url + '/'); await p.waitForTimeout(500);
  ok('no JavaScript: the picture, the text and the skip link are there', await p.evaluate(() => { const v = (s) => !!document.querySelector(s)?.getBoundingClientRect().width; return v('#pn-trip .tposter') && v('#pn-trip h3') && /Pick up all eight/.test(document.querySelector('#pn-trip').textContent) && v('#pn-trip a[href="#skills"]') && !v('.ptabs'); }));
  await c.close();
};
await Promise.all([lazy(), win(), hit()]); await Promise.all([pauses(), portrait(), modes(), nojs()]); await Promise.all([[844, 390], [740, 360], [667, 375], [932, 430]].map(([w, h]) => land(w, h)));
await done();
