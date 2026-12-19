// How the world answers the pointer: state and math only. world.ts feeds it input and calls the draw helpers.
// Rules: fixed arrays, nothing allocated per frame, and one flag (RE.on) that is true only while an effect still has work.
// Every input extends the flag by 2.6 s; after that step() clears everything and the frame loop skips all of it.
const FREE = 'a[href],button,input,select,textarea,label,summary,dialog,[role=button],[role=dialog],[tabindex]:not([tabindex="-1"]),.panel,.card,.stat,.top,.ask,.stops,.sign,.tabp,#tabbar,.wheel,#dash,p,h1,h2,h3,h4,li,dl,form,img,svg,nav,footer';
// Only the free background reacts, never a panel, button, text block or dialog.
export const freeBg = (t: EventTarget | null) => { const e = t as Element | null; return !!e && !!e.closest && !e.closest(FREE); };

const NR = 14, MW = 2600, BANDS = 8, BH = 70, TOP = 560; // ripples, window slots, palm bands (tile units; lamps sit below TOP)
const rpx = new Float32Array(NR), rpy = new Float32Array(NR), rpa = new Float32Array(NR).fill(-1);
const wx = new Float32Array(MW), wy = new Float32Array(MW), wl = new Float32Array(MW);
const ft = new Float64Array(3).fill(-1e9);
// Geometry of the last drawn frame (world.ts fills it): where the water, the city and the road are.
export const Z = { hz: 0, ry: 0, off: 0, po: 0, base: 0, S: 1, T: 1, W: 0 };
export const RE = { on: false, el: null as HTMLElement | null, pl: 0, bursts: 0 };

let until = 0, lx = -1e4, ly = 0, lt = 0, px = 0, py = 0, pvx = 0, pv = 0, nW = 0, bi = 0, pend = 0, kx = 0, ky = 0, kt = 0, wk = 1;
let jT = -1e9, jIn = false, cT = 0, cx = 0, cy = 0, fi = 0;
export const busy = () => RE.on;

function poke(now: number) { until = Math.max(until, now + 2600); if (!RE.on) { RE.on = true; RE.el?.setAttribute('data-react', '1'); } }
function stop() {
  RE.on = false; RE.pl = pl = pv = pvx = 0; pend = 0; cT = 0; rpa.fill(-1); wl.fill(0); RE.el?.removeAttribute('data-react'); if (lr) { lr = 0; RE.el?.setAttribute('data-lean', '0'); }
}
let pl = 0, lr = 0;
export const halt = stop;

/* city windows: positions are stored while gen() draws the baked sheets */
export const winBegin = () => { bi = 0; };
export const winAdd = (x: number, y: number) => { if (bi < MW) { wx[bi] = x; wy[bi] = y; bi++; } };
export const winEnd = () => { nW = bi; };

function light(x: number, y: number, rad: number, amt: number) {
  const { S, T, W, off, base } = Z, y0 = base - 300 * S;
  for (let t0 = -(((off % T) + T) % T); t0 < W; t0 += T) {
    if (x < t0 - rad || x > t0 + T + rad) continue;
    for (let i = 0; i < nW; i++) {
      const dx = t0 + wx[i] * S - x, dy = y0 + wy[i] * S - y; if (dx > rad || dx < -rad) continue;
      const d = Math.sqrt(dx * dx + dy * dy); if (d < rad) { const v = (1 - d / rad) ** 0.6 * amt; if (v > wl[i]) wl[i] = v; }
    }
  }
}

/* input. g = gentle: ripples and windows only, weaker. */
export function move(x: number, y: number, now: number, g: boolean, onJeep: boolean) {
  const dt = now - lt; if (dt > 0 && dt < 200 && lx > -1e3) pvx = pvx * 0.6 + ((x - lx) / dt) * 400; // px per second, smoothed
  lx = x; ly = y; lt = now; wk = g ? 0.5 : 1; poke(now); if (g) pvx = 0;
  if (cT && Math.hypot(x - cx, y - cy) > 70) cT = 0; // moved away: no charge
  if (y > Z.hz + 4 && y < Z.ry - 2 && Math.hypot(x - kx, y - ky) > 22 && now - kt > 90) { // a ripple, at most one every 90 ms
    let i = 0; while (i < NR - 1 && rpa[i] >= 0) i++; rpx[i] = kx = x; rpy[i] = ky = y; rpa[i] = 0; kt = now; }
  if (y < Z.hz + 6 && y > Z.hz - 300 * Z.S) { px = x; py = y; pend = 1; }
  if (onJeep && !jIn) jT = now; jIn = onJeep;
}
// A tap on a building: a wider, brighter pool of windows.
export function tap(x: number, y: number, now: number) { poke(now); wk = 1; if (y < Z.hz + 6 && y > Z.hz - 300 * Z.S) light(x, y, 150 * Z.S, 1); }
export function hold(x: number, y: number, now: number) { cT = now; cx = x; cy = y; poke(now); }
export const cancel = () => { cT = 0; };
// Returns the power (0.2..1) of a charged launch, or 0 for a short click.
export function release(now: number) { const t = now - cT, ok = cT > 0 && t >= 350; cT = 0; return ok ? 0.2 + 0.8 * Math.min(1, (t - 350) / 1500) : 0; }
// At most three flashes in any second, whatever the input.
export function flashOk(now: number) { if (now - ft[fi] < 1000) return false; ft[fi] = now; fi = (fi + 1) % 3; RE.bursts++; return true; }

export function step(now: number, dt: number) {
  if (cT) until = Math.max(until, now + 300);
  if (now >= until) { stop(); return; }
  for (let i = 0; i < NR; i++) if (rpa[i] >= 0) { rpa[i] += dt / 1.4; if (rpa[i] > 1) rpa[i] = -1; }
  if (pend) { pend = 0; light(px, py, Math.max(90, 150 * Z.S), 1); }
  for (let i = 0; i < nW; i++) if (wl[i] > 0) wl[i] = Math.max(0, wl[i] - dt / 2);
  pvx *= Math.exp(-dt * 5); // the palms lean away from fast movement, then settle like a spring
  const a = Math.abs(pvx), tg = a > 350 ? -Math.sign(pvx) * Math.min(1, (a - 350) / 1200) * 15 * Z.S : 0;
  pv += (90 * (tg - pl) - 9 * pv) * dt; pl += pv * dt; RE.pl = Math.abs(pl) < 0.15 ? 0 : pl; const r = Math.round(RE.pl); if (r !== lr) { lr = r; RE.el?.setAttribute('data-lean', String(r)); } // on change only, for the checks
}

/* drawing (called only while RE.on) */
export function drawWins(c: CanvasRenderingContext2D) {
  const { S, T, W, off, base } = Z, y0 = base - 300 * S; c.fillStyle = '#FFE2A0';
  for (let t0 = -(((off % T) + T) % T); t0 < W; t0 += T) for (let i = 0; i < nW; i++) {
    const l = wl[i]; if (l < 0.02) continue; const x = t0 + wx[i] * S; if (x < -12 || x > W) continue; const y = y0 + wy[i] * S;
    c.globalAlpha = l * 0.45 * wk; c.fillRect(x - 3 * S, y - 3 * S, 11 * S, 12 * S); c.globalAlpha = Math.min(1, l * 1.3) * wk; c.fillRect(x, y, 5 * S, 6 * S);
  }
  c.globalAlpha = 1;
}
export function drawRipples(c: CanvasRenderingContext2D) {
  const S = Z.S; c.strokeStyle = '#FFF1D6'; c.lineWidth = 1.9 * Math.max(1, S);
  for (let i = 0; i < NR; i++) { const a = rpa[i]; if (a < 0) continue; const r = (6 + a * 64) * S;
    c.globalAlpha = (1 - a) * 0.9 * wk; c.beginPath(); c.ellipse(rpx[i], rpy[i], r, r * 0.26, 0, 0, 6.283); c.stroke();
    if (a > 0.12) { c.globalAlpha *= 0.6; c.beginPath(); c.ellipse(rpx[i], rpy[i], r * 0.55, r * 0.14, 0, 0, 6.283); c.stroke(); } }
  c.globalAlpha = 1;
}
// The palm layer in bands: the crowns move most, the trunks stay planted and the lamps (below TOP) do not move at all.
export function drawLean(c: CanvasRenderingContext2D, im: HTMLCanvasElement, bottom: number, D: number) {
  const { S, T, W, po: off } = Z, h = im.height / D, u = S * D;
  for (let t0 = -(((off % T) + T) % T); t0 < W; t0 += T) for (let b = 0; b <= BANDS; b++) {
    const a = b * BH, e = b === BANDS ? 760 : a + BH + 0.6, o = b === BANDS ? 0 : RE.pl * ((TOP - a - BH / 2) / TOP) ** 2;
    c.drawImage(im, 0, a * u, im.width, (e - a) * u, t0 + o, bottom - h + a * S, T, (e - a) * S);
  }
}
export const jeepBounce = (now: number) => { const t = (now - jT) / 1000; return t < 0 || t > 2.4 ? 0 : Math.sin(t * 20) * Math.exp(-t * 1.5) * 3.2; };
// Passengers wave: one raised arm each, over the open side of the jeepney
export function drawWave(c: CanvasRenderingContext2D, jx: number, jy: number, S: number, now: number) {
  const t = (now - jT) / 1000; if (t < 0 || t > 2.4) return;
  const e = Math.min(1, t * 6) * Math.min(1, (2.4 - t) * 3); c.globalAlpha = e; c.strokeStyle = c.fillStyle = '#F2B98F'; c.lineWidth = 3.2 * S; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const x = jx + ([38, 60, 83, 104, 128][i] + 5) * S, y = jy + 47 * S, a = Math.sin(now / 110 + i * 1.3) * 0.7;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * 11 * S, y - Math.cos(a) * 11 * S); c.stroke(); c.beginPath(); c.arc(x + Math.sin(a) * 12.5 * S, y - Math.cos(a) * 12.5 * S, 2.6 * S, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}
// The growing spark while the pointer is held on the sky
export function drawCharge(c: CanvasRenderingContext2D, now: number) {
  if (!cT || now - cT < 160) return; const t = now - cT, g = Math.min(1, (t - 160) / 1600), r = 4 + g * 26;
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.45 + 0.2 * Math.sin(now / 70); c.fillStyle = '#FFB04A'; c.beginPath(); c.arc(cx, cy, r * 1.5, 0, 7); c.fill();
  c.globalAlpha = 0.9; c.fillStyle = '#FFF3E6'; c.beginPath(); c.arc(cx, cy, r * 0.45, 0, 7); c.fill(); c.strokeStyle = t > 350 ? '#2FD9C8' : '#FF4F8B'; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + now / 400; c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.lineTo(cx + Math.cos(a) * r * 1.7, cy + Math.sin(a) * r * 1.7); }
  c.stroke(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
