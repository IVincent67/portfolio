// The world answers the pointer: ripples, windows, palms, jeepney, charged fireworks, and the four cursor choices. Real mouse and CDP touch.
import { ok, open, done } from './kit.mjs';
const FREE = 'a[href],button,input,select,textarea,label,summary,dialog,[role=button],[role=dialog],[tabindex]:not([tabindex="-1"]),.panel,.card,.stat,.top,.ask,.stops,.sign,.tabp,#tabbar,.wheel,#dash,p,h1,h2,h3,h4,li,dl,form,img,svg,nav,footer';
const fresh = async (opt = {}, init) => { const p = await open('/', opt); await p.evaluate(() => localStorage.setItem('quality', 'high')); if (init) await p.evaluate(init); await p.reload(); await p.waitForTimeout(3200); return p; };
// The longest free horizontal run in a zone: the part of the background with no panel, text or control over it.
const run = (p, zone) => p.evaluate(([F, z]) => { const cv = document.querySelector('#world'), [hz, ry] = cv.dataset.zones.split(',').map(Number), S = Math.max(.62, Math.min(1.5, innerHeight / 820));
  const [a, b] = { sky: [30, hz - 300 * S - 10], city: [hz - 110, hz - 14], water: [hz + 10, ry - 10], road: [ry + 6, innerHeight - 6] }[z]; let best = { n: 0 };
  for (let y = b; y > a; y -= 3) { let s = -1; for (let x = 4; x <= innerWidth; x += 6) { const e = x < innerWidth ? document.elementFromPoint(x, y) : null, f = !!e && !e.closest(F); if (f && s < 0) s = x; if (!f && s >= 0) { if (x - s > best.n) best = { n: x - s, x0: s, x1: x - 6, y }; s = -1; } } } return best; }, [FREE, zone]);
// Counts pixels of the reaction's own color in an area. Ambient motion (glints, stars, drift) never uses these colors.
const KIND = { ripples: (r, g, b) => r > 200 && g > 160 && b > 160, skin: (r, g, b) => Math.abs(r - 242) < 14 && Math.abs(g - 185) < 14 && Math.abs(b - 143) < 16, windows: (r, g, b) => Math.abs(r - 255) < 8 && Math.abs(g - 226) < 10 && Math.abs(b - 160) < 14 };
const ddif = (p, k, r) => p.evaluate(([k, r]) => { const cv = document.querySelector('#world'), K = cv.width / cv.clientWidth, a = window.__s[k], b = cv.getContext('2d').getImageData(r[0] * K, r[1] * K, r[2] * K, r[3] * K).data; let t = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) t += Math.abs(a[i] - b[i]); return t / (a.length * 0.75); }, [k, r]);
const dsnap = (p, k, r) => p.evaluate(([k, r]) => { const cv = document.querySelector('#world'), K = cv.width / cv.clientWidth; (window.__s ??= {})[k] = cv.getContext('2d').getImageData(r[0] * K, r[1] * K, r[2] * K, r[3] * K).data; }, [k, r]);
const dif = (p, k, r, kind) => p.evaluate(([r, F]) => { const cv = document.querySelector('#world'), K = cv.width / cv.clientWidth, d = cv.getContext('2d').getImageData(r[0] * K, r[1] * K, r[2] * K, r[3] * K).data, f = new Function('r', 'g', 'b', 'return ' + F); let n = 0; for (let i = 0; i < d.length; i += 4) if (f(d[i], d[i + 1], d[i + 2])) n++; return n; }, [r, KIND[kind].toString().replace(/^\(r, g, b\) => /, '')]);
const react = (p) => p.evaluate(() => document.querySelector('#world').dataset.react ?? '');
const box = (x, y, w, h, W) => [Math.max(0, x - w / 2), Math.max(0, y - h / 2), w, h];
// Change near the pointer must beat the same-sized control area elsewhere on the canvas, which only shows ambient motion.
async function near(p, name, r, act, ms = 0) {
  const kind = name.includes('ripples') || name.includes('drag') ? 'ripples' : 'windows', before = await dif(p, name, r, kind);
  await act(); if (ms) await p.waitForTimeout(ms); const a = await dif(p, name, r, kind), live = await react(p);
  ok(`world: ${name} change the canvas near the pointer`, a > before + 12, { before, after: a }); ok(`world: ${name} start the extra work (data-react)`, live === '1', live);
}
const off = async (p, name) => { await p.waitForTimeout(3000); ok(`world: ${name}: the extra work has stopped within 3 s of the last input`, (await react(p)) === '', await react(p)); };
const cx = (r) => (r.x0 + r.x1) / 2, shift = (x) => x;

{ const p = await fresh({ viewport: { width: 1440, height: 820 } });
  const w = await run(p, 'water'), c = await run(p, 'city'), s = await run(p, 'sky'), rd = await run(p, 'road'); ok('world: free background exists over the water, city, sky and road', w.n >= 100 && c.n >= 100 && s.n >= 100 && rd.n >= 100, [w, c, s, rd]);
  ok('world: idle, no reaction work runs at rest', (await react(p)) === '');
  // ripples
  { const y = w.y, x0 = w.x0 + 10, x1 = Math.min(w.x1 - 10, x0 + 240); await p.mouse.move(x0, y);
    await near(p, 'ripples', box((x0 + x1) / 2, y, 300, 70), async () => { for (let i = 0; i <= 14; i++) { await p.mouse.move(x0 + ((x1 - x0) * i) / 14, y + (i % 2 ? 5 : -5)); await p.waitForTimeout(40); } }, 120);
    await off(p, 'ripples'); }
  // windows: the city is lit near the pointer
  { const y = c.y, x = cx(c);
    await near(p, 'windows', box(x, y, 260, 150), async () => { for (let i = 0; i <= 10; i++) { await p.mouse.move(x - 40 + i * 8, y); await p.waitForTimeout(40); } }, 60);
    await off(p, 'windows'); }
  // palms: lean away from fast movement, settle, planted again
  { const lean = () => p.evaluate(() => document.querySelector('#world').dataset.lean ?? '0');
    const y = s.y, a = s.x0 + 4, b = s.x1 - 4; await p.mouse.move(a, y); await p.evaluate(() => { const cv = document.querySelector('#world'); window.__lean = 0; new MutationObserver(() => { window.__lean = Math.max(window.__lean, Math.abs(+cv.dataset.lean)); }).observe(cv, { attributes: true, attributeFilter: ['data-lean'] }); });
    for (let k = 0; k < 14 && (await p.evaluate(() => window.__lean)) < 3; k++) { for (let i = 1; i <= 3; i++) await p.mouse.move(k % 2 ? b - ((b - a) * i) / 3 : a + ((b - a) * i) / 3, y); await p.waitForTimeout(150); }
    await p.waitForTimeout(100); const mx = await p.evaluate(() => window.__lean);
    ok('world: palms lean away from fast pointer movement', mx >= 3, mx); await p.waitForTimeout(3100); ok('world: palms settle and the extra work stops', +(await lean()) === 0 && (await react(p)) === '', [await lean(), await react(p)]); }
  // jeepney: bounce and wave on hover; the click still honks
  { const j = (await p.evaluate(() => document.querySelector('#world').dataset.jeep)).split(',').map(Number), px = j[0] + j[2] * 0.3, py = j[1] + j[3] * 0.4; await p.mouse.move(px, 200); await p.waitForTimeout(150);
    const pass = [j[0] + 30, j[1] + 24, 125, 30], before = await dif(p, 'jb', pass, 'skin');
    await p.mouse.move(px, 200); await p.mouse.move(px, py, { steps: 4 }); await p.waitForTimeout(350); const hov = await dif(p, 'jb', pass, 'skin');
    ok('world: the jeepney bounces and the passengers wave on hover', hov > before + 20 && (await react(p)) === '1', { before, hov });
    await p.evaluate(() => { window.__h = 0; document.addEventListener('horn', () => window.__h++); }); await p.mouse.click(px, py); await p.waitForTimeout(100); ok('world: a click on the jeepney still honks', (await p.evaluate(() => window.__h)) === 1); await off(p, 'jeepney'); }
  // charge and release; flash limit
  { const bursts = () => p.evaluate(() => +(document.querySelector('#world').dataset.bursts ?? 0)); const sx = cx(s), sy = s.y;
    await p.mouse.move(sx, sy); await p.waitForTimeout(1200); const b0 = await bursts(); await p.mouse.down(); await p.waitForTimeout(1300);
    const r = box(sx, sy, 90, 90); await dsnap(p, 'ch', r); await p.waitForTimeout(150); const grow = await ddif(p, 'ch', r); ok('world: holding on the sky grows a visible spark', grow > 1 && (await react(p)) === '1', grow);
    await p.mouse.up(); await p.waitForTimeout(150); ok('world: releasing launches one bigger firework', (await bursts()) === b0 + 1, [b0, await bursts()]);
    await p.waitForTimeout(1200); await p.mouse.click(sx, sy); await p.waitForTimeout(100); ok('world: a short click still gives the normal firework', (await bursts()) === b0 + 2, await bursts());
    await p.waitForTimeout(1200); const b1 = await bursts(); for (let i = 0; i < 8; i++) { await p.mouse.click(sx + i, sy); await p.waitForTimeout(40); }
    ok('world: at most three flashes in a second', (await bursts()) - b1 <= 3 && (await bursts()) - b1 >= 1, (await bursts()) - b1); await off(p, 'sky'); }
  // nothing reacts through a panel
  { await p.evaluate(() => scrollTo(0, 0)); const q = await p.evaluate(() => { const e = document.querySelector('h1'); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.move(q[0] - 30, q[1]); await p.mouse.move(q[0] + 30, q[1], { steps: 5 }); ok('world: movement over text starts nothing', (await react(p)) === ''); }
  ok('world: no script errors', !p.errs.length, p.errs); }

// Motion off and weak devices: no reaction at all
{ const p = await fresh({ viewport: { width: 1440, height: 820 } }); const w = await run(p, 'water'); await p.evaluate(() => { document.documentElement.dataset.motion = 'calm'; }); await p.waitForTimeout(300);
  for (let i = 0; i < 10; i++) await p.mouse.move(w.x0 + 10 + i * 12, w.y); ok('world: nothing reacts with Motion off', (await react(p)) === '');
  const q = await fresh({ viewport: { width: 1440, height: 820 } }, () => localStorage.setItem('quality', 'low')); const w2 = await run(q, 'water'); for (let i = 0; i < 10; i++) await q.mouse.move(w2.x0 + 10 + i * 12, w2.y); ok('world: nothing reacts on a weak device', (await react(q)) === ''); }

// Touch: tap a building, drag sideways across the water, vertical drag still scrolls
{ const p = await fresh({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), cdp = await p.context().newCDPSession(p);
  const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (x1, y1, x2, y2, n = 12) => { await T('touchStart', x1, y1); for (let i = 1; i <= n; i++) { await T('touchMove', x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n); await p.waitForTimeout(16); } await T('touchEnd'); };
  const c = await run(p, 'city'), w = await run(p, 'water'), s = await run(p, 'sky'); ok('world: touch has free background in the city, water and sky', c.n >= 24 && w.n >= 8 && s.n >= 24, [c, w, s]);
  { const n0 = await p.evaluate(() => +(document.querySelector('#world').dataset.bursts || 0)), y = 105, x = await p.evaluate((y) => { for (let x = 380; x > 10; x -= 10) if (document.elementFromPoint(x, y)?.matches('#world,body,main,.hero,html')) return x; return -1; }, y); await T('touchStart', x, y); await p.waitForTimeout(900); await T('touchEnd'); await p.waitForTimeout(400); const n1 = await p.evaluate(() => +(document.querySelector('#world').dataset.bursts || 0)); ok('touch: holding a finger on the sky launches one firework', x > 0 && n1 === n0 + 1, [x, n0, n1]); await p.waitForTimeout(1200); }
  { const x = c.x0 + 12, y = c.y; await near(p, 'touch tap', box(x, y, 200, 150), async () => { await T('touchStart', x, y); await T('touchEnd'); }, 80); await off(p, 'touch tap'); }
  { const y = w.y, x0 = w.x0 + 4, x1 = 380; await near(p, 'touch drag', box(200, y, 390, 70), async () => { await drag(x0, y, x1, y + 6, 14); }, 0); await off(p, 'touch drag'); }
  { const x = s.x0 + 6, top = await p.evaluate(() => scrollY); await drag(x, 600, x, 250); await p.waitForTimeout(600); const d = await p.evaluate(() => scrollY) - top; ok('world: a vertical drag on the background still scrolls the page', d > 100, d); }
  ok('world: no script errors on touch', !p.errs.length, p.errs); }

// Cursor choices: each works, is remembered and keeps its places
{ const names = ['sun', 'headlight', 'parol', 'plain'];
  for (const n of names) { const p = await fresh({ viewport: { width: 1440, height: 820 } }); await p.evaluate((n2) => localStorage.setItem('cursor', n2), n); await p.reload(); await p.waitForTimeout(3000);
    const s = await run(p, 'sky'), w = await run(p, 'water'), r = await run(p, 'road'); const at = async (pt) => { await p.mouse.move(pt.x0 + 20, pt.y - 6); await p.mouse.move(pt.x0 + 30, pt.y, { steps: 3 }); await p.waitForTimeout(350); };
    const shown = (q) => p.evaluate((q) => { const e = document.querySelector(q), c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; }, q);
    ok(`cursor ${n}: saved and applied on load`, (await p.evaluate(() => document.documentElement.dataset.cursor)) === n); await at(s);
    if (n === 'plain') { ok('cursor plain: the system cursor stays', !(await p.evaluate(() => document.documentElement.hasAttribute('data-cur'))) && (await p.evaluate(() => getComputedStyle(document.body).cursor)) !== 'none'); continue; }
    ok(`cursor ${n}: its own shape is drawn`, n === 'sun' ? await shown('.cur-s') : n === 'headlight' ? (await shown('.cur-h')) && (await shown('.cur-s')) : (await shown('.cur-l')) && !(await shown('.cur-s')));
    ok(`cursor ${n}: says Hold to launch over the sky`, (await p.textContent('.cur-r b')) === 'Hold to launch' && (await p.locator('.cur').getAttribute('data-s')) === 'sky');
    await at(w); ok(`cursor ${n}: anchor over the bay`, (await p.locator('.cur').getAttribute('data-s')) === 'anchor' && (await shown('.cur-g svg:last-child')) && !(await shown('.cur-g svg:first-child')));
    await at(r); ok(`cursor ${n}: steering wheel over the road`, (await p.locator('.cur').getAttribute('data-s')) === 'wheel' && (await shown('.cur-g svg:first-child')));
    if (n === 'headlight') { const op = () => p.evaluate(() => +getComputedStyle(document.querySelector('.cur-h')).opacity); await p.waitForTimeout(600); const day = await op(); await p.evaluate(() => { const j = document.querySelector('#experience'); scrollTo(0, j.offsetTop + 0.9 * (j.offsetHeight - innerHeight)); }); await p.mouse.move(60, 300); await p.mouse.move(70, 305); await p.waitForTimeout(2500); ok('cursor headlight: the light pool is stronger when the sky is dark', (await op()) > day + 0.4, [day, await op()]); }
    if (n === 'sun') { await at(s); await p.mouse.click(s.x0 + 30, s.y); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(3000); const s2 = await run(p, 'sky'); await p.mouse.move(s2.x0 + 20, s2.y - 6); await p.mouse.move(s2.x0 + 30, s2.y, { steps: 3 }); await p.waitForTimeout(300); ok('cursor: Hold to launch goes away after the sky was used once', (await p.locator('.cur').getAttribute('data-s')) === 'idle' && (await p.evaluate(() => localStorage.getItem('launched'))) === '1'); }
    ok(`cursor ${n}: no script errors`, !p.errs.length, p.errs); } }
await done();
