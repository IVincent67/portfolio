// The living backdrop: one canvas that draws Manila Bay. Scrolling drives the jeepney and moves the clock
// from sunset, through night, to dawn at the contact form.
// Frame loop rule: nothing is allocated per frame. Palettes, sprites and layers are made at build time, in small chunks.
import { $, clamp, smooth, calm, store, road, phone } from './util';
import { handAngles, onTick } from './clock';
import { RE, Z, freeBg, winBegin, winAdd, winEnd, move as rMove, tap as rTap, hold, release, cancel, flashOk, step as rStep, drawWins, drawRipples, drawLean, halt, drawWave, drawCharge, jeepBounce } from './react';
import { KEYS, STEPS, SKY_H, SEA_H, makePal, radial, beam, palm, drawJeepney, rr, rng, sheet, lerp, type Key, type Pal } from './world-art';

const TX = [0, 13.5, 0, -13.5], TY = [-13.5, 0, 13.5, 0]; // marks on the tower clock
const LEVELS = ['high', 'medium', 'low'];
const LAMPS = [0.16, 0.5, 0.84], SPARK_COL = ['#FF4F8B', '#FFB04A', '#2FD9C8', '#FFF3E6'], MAXS = 512;
interface Rig {
  W: number; H: number; D: number; S: number; T: number;
  B: number; // height above the phone tab bar: horizon, road and jeepney sit in that part
  sil: (HTMLCanvasElement | null)[]; tin: (HTMLCanvasElement | null)[]; wins: HTMLCanvasElement[]; jeep: HTMLCanvasElement | null;
  sun: HTMLCanvasElement; glow: HTMLCanvasElement; moon: HTMLCanvasElement; lamp: HTMLCanvasElement; beam: HTMLCanvasElement;
  tp: (Pal | null)[]; ts: number[]; done: boolean;
  back: HTMLCanvasElement | null; bp: Pal | null; bt: number; // low only: sky and sea painted once per color step
}

/* shared state, for the exports below */
let skyName = '', fixedT: number | null = null, snapNow = false, flashT = 0, jX = -9999, jY = -9999, jW = 0, jH = 0, wake = () => {};
const pals = new Map<string, Pal>();
const palFor = (n: string) => { let p = pals.get(n); if (!p) { p = makePal(KEYS[n] ?? KEYS.sunset); pals.set(n, p); } return p; };
// A later package can add a sky (a list of keys like the ones in world-art) and switch to it.
export function addSky(name: string, keys: Key[]) { KEYS[name] = keys; pals.delete(name); wake(); }
// snap: jump to the time at once instead of easing there (the first call of the live sky).
export function setSky(name: string | null, fixedTime: number | null = null, snap = false) { skyName = name ?? ''; fixedT = fixedTime; if (snap) snapNow = true; wake(); }
export const jeepAt = (x: number, y: number) => x >= jX && x <= jX + jW && y >= jY && y <= jY + jH;
export function flash() { flashT = 0.35; wake(); }
// Headlights: null follows the night, true or false is the visitor's own switch.
let beamOn: boolean | null = null, dark = false;
export const lightsOn = () => beamOn ?? dark;
export function lights(on: boolean | null) { beamOn = on; wake(); }

let started = false;
export function startWorld() {
  const cv = $<HTMLCanvasElement>('#world'); const g = cv?.getContext('2d', { alpha: false });
  if (!cv || !g || started) return; started = true;
  const R = document.documentElement, c = g;
  let tagged = false, L: Rig | null = null, level = 0, buildId = 0, building = false, fired = false, paused = false, go = false;
  let sy = scrollY, vy = 0, drift = 0, rx = road.x, time = 0, mx = 0, my = 0, tmx = 0, tmy = 0, last = 0, lastDraw = 0, raf = 0, entered = calm() ? 1 : 0, nSpark = 0;
  let P = palFor(R.dataset.theme ?? 'sunset'), pn = R.dataset.theme ?? 'sunset';
  const drive = $('#experience'), contact = $('#contact');

  let hand = handAngles(); // once a second; the drawing only reads it
  onTick(() => { hand = handAngles(); cv.dataset.hands = `${hand.h.toFixed(3)},${hand.m.toFixed(3)},${hand.s.toFixed(3)}`; if (calm() && hand.s === 0) wake(); }); // Motion off: the tower has no second hand and moves once a minute

  /* stars and sparks live in fixed arrays */
  const NS = 110, stx = new Float32Array(NS), sty = new Float32Array(NS), sts = new Float32Array(NS), stp = new Float32Array(NS);
  { const r = rng(7); for (let i = 0; i < NS; i++) { stx[i] = r(); sty[i] = r() ** 1.5 * 0.5; sts[i] = 0.8 + r() * 1.4; stp[i] = r() * 6; } }
  const spx = new Float32Array(MAXS), spy = new Float32Array(MAXS), svx = new Float32Array(MAXS), svy = new Float32Array(MAXS), spl = new Float32Array(MAXS), spc = new Uint8Array(MAXS);

  /* quality: guess from the device, then measure real frame time and step */
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const pin = LEVELS.indexOf(store.get('quality') ?? '');
  { const cores = nav.hardwareConcurrency || 4, mem = nav.deviceMemory || 4;
    level = pin >= 0 ? pin : nav.connection?.saveData || cores <= 2 || mem <= 1 ? 2 : cores <= 4 || mem <= 2 || Math.min(screen.width, screen.height) <= 500 ? 1 : 0; }
  R.dataset.quality = LEVELS[level];
  const dprFor = () => (level === 0 ? Math.min(devicePixelRatio || 1, 1.5) : 1);
  const banned = [false, false, false];
  let mOn = false, wStart = 0, wSum = 0, wWork = 0, wN = 0, wLen = 2000, firstWin = true, upDone = false;
  const resetWin = (now: number) => { wStart = now; wSum = wWork = wN = 0; };
  function setLevel(n: number) { level = n; lastDraw = 0; setTimeout(() => { R.dataset.quality = LEVELS[level]; }, 90); // the page restyles in its own task, not together with the city redraw
    if (L) L.ts[1] = -1; // the windows move in or out of the city layer
    if (L && dprFor() !== L.D) startBuild(); }
  function evaluate(now: number) {
    const n = wN, avg = wSum / Math.max(1, n), wk = wWork / Math.max(1, n); resetWin(now); wLen = 5000;
    if (n < 10) return;
    if (level < 2) {
      if (avg > 22) { for (let l = level; l < (firstWin && avg > 40 ? 2 : level + 1); l++) banned[l] = true; setLevel(firstWin && avg > 40 ? 2 : level + 1); wLen = 2000; }
      else if (!upDone && level > 0 && !banned[level - 1] && (avg < 14 || (avg < 18.5 && wk < 4))) { upDone = true; setLevel(level - 1); wLen = 2000; }
    } else if (!upDone && !banned[1] && wk < 4) { upDone = true; setLevel(1); wLen = 2000; } // in low the cap sets the interval, so the work time is what counts
    firstWin = false;
  }

  /* build: sprites at once, the heavy layers in small chunks. Old layers keep showing until the new set is whole. */
  function newRig(): Rig {
    const W = cv!.clientWidth, H = cv!.clientHeight, D = dprFor(), S = clamp(H / 820, 0.62, 1.5) * (W < 700 ? 0.8 : 1), sr = (W < 700 ? 80 : 118) * S;
    const bar = document.getElementById('tabbar'), B = H - (bar && phone.matches && getComputedStyle(bar).display !== 'none' ? 56 : 0); // landscape phones have no tab bar
    return { W, H, B, D, S, T: 1700 * S, sil: [null, null, null], tin: [null, null, null], wins: [], jeep: null,
      sun: radial(Math.ceil(2 * sr * D), [[0, '#FFEDBC'], [1, '#FFBE5C']], true), glow: radial(192, [[0, 'rgba(255,190,110,.5)'], [0.1765, 'rgba(255,190,110,.5)'], [1, 'rgba(255,190,110,0)']], false),
      moon: radial(Math.ceil(60 * S * D), [[0, '#FFF3DC'], [1, '#FFF3DC']], true), lamp: radial(Math.ceil(168 * S * D), [[0, 'rgba(255,200,120,.38)'], [1, 'rgba(255,190,110,0)']], false), beam: beam(S * D),
      tp: [null, null, null], ts: [-1, -1, -1], done: false, back: null, bp: null, bt: -1 };
  }
  const tintStep = () => { const q = level === 2 ? (skyName === 'live' ? 2 : 4) : 1; return Math.min(STEPS - 1, Math.round((time * (STEPS - 1)) / q) * q); };
  function tint(s: Rig, k: number) {
    const from = s.sil[k]!, to = s.tin[k]!, ti = tintStep(), t = to.getContext('2d')!;
    t.globalCompositeOperation = 'copy'; t.drawImage(from, 0, 0); t.globalCompositeOperation = 'source-in';
    t.fillStyle = k === 0 ? P.far[ti] : k === 1 ? P.near[ti] : P.silh[ti]; t.fillRect(0, 0, to.width, to.height); s.tp[k] = P; s.ts[k] = ti;
    if (k === 1 && level === 2 && s.wins.length) { // low: bake the lit windows in, so the city is one layer and not four
      t.globalCompositeOperation = 'source-over'; for (let i = 0; i < 3; i++) { t.globalAlpha = clamp(P.win[ti] * 3 - i); if (t.globalAlpha > 0.01) t.drawImage(s.wins[i], 0, 0); } t.globalAlpha = 1; }
  }
  // Low: copy sky and sea at 1:1 from a ready picture. Stretching them every frame is what slows a machine without graphics acceleration.
  function backdrop(s: Rig, ti: number, hz: number, roadY: number) {
    if (!s.back) s.back = sheet(s.W * s.D, s.H * s.D);
    if (s.bp !== P || s.bt !== ti) { const t = s.back.getContext('2d', { alpha: false })!; t.setTransform(s.D, 0, 0, s.D, 0, 0); t.drawImage(P.atlas, ti, 0, 1, SKY_H, 0, 0, s.W, hz + 1); t.drawImage(P.atlas, ti, SKY_H, 1, SEA_H, 0, hz, s.W, roadY - hz + 2); s.bp = P; s.bt = ti; }
    c.drawImage(s.back, 0, 0, s.W, s.H);
  }
  function* gen(s: Rig) {
    const { D: q, S } = s, TW = s.T, U = 1700;
    const mk = (hh: number) => { const cc = sheet(TW * q, hh * q), x = cc.getContext('2d')!; x.scale(q * S, q * S); x.fillStyle = x.strokeStyle = '#fff'; return [cc, x] as const; };
    const r = rng(42);
    { const [cc, x] = mk(260 * S); for (let p = 0, i = 0; p < U; ) { const bw = 34 + r() * 44, bh = 40 + r() * 100 + 90 * Math.exp(-(((p - 500) / 260) ** 2)); x.fillRect(p, 260 - bh, Math.min(bw, U - p) + 1, bh); p += bw; if (++i % 8 === 0) yield; }
      s.sil[0] = cc; s.tin[0] = sheet(cc.width, cc.height); tint(s, 0); yield; }
    { const [cc, x] = mk(300 * S); s.wins = [0, 1, 2].map(() => sheet(TW * q, 300 * S * q)); const wx = s.wins.map((v) => { const z = v.getContext('2d')!; z.scale(q * S, q * S); z.fillStyle = '#FFD27A'; return z; }); winBegin();
      for (let p = 0, i = 0; p < U; ) { const bw = Math.min(44 + r() * 48, U - p), bh = 34 + r() * 60 + 130 * Math.exp(-(((p - 330) / 220) ** 2)) + 110 * Math.exp(-(((p - 1280) / 190) ** 2)), top = 300 - bh;
        x.fillRect(p, top, bw + 1, bh); if (bh > 120 && r() < 0.6) x.fillRect(p + bw / 2 - 1.5, top - 30, 3, 30); else if (r() < 0.4) x.fillRect(p + bw * 0.2, top - 10, bw * 0.6, 10);
        for (let yy = top + 9; yy < 290; yy += 13) for (let xx = p + 8; xx < p + bw - 9; xx += 11) if (r() < 0.45) { wx[Math.floor(r() * 3)].fillRect(xx, yy, 5, 6); winAdd(xx, yy); }
        p += bw + (r() < 0.4 ? 7 : 0); if (++i % 3 === 0) yield; }
      winEnd(); s.sil[1] = cc; s.tin[1] = sheet(cc.width, cc.height); tint(s, 1); yield; }
    { const [cc, x] = mk(760 * S); palm(x, 470, 760, 470, -44, 1.45, 5); yield; palm(x, 640, 760, 600, 40, 1.7, 11); yield; palm(x, 1290, 760, 530, 30, 1.6, 23); yield;
      for (const l of LAMPS) { const p = l * U; x.fillRect(p - 2.5, 560, 5, 200); x.beginPath(); rr(x, p - 2.5, 556, 44, 5, 3); x.fill(); x.fillRect(p + 24, 558, 20, 6); }
      s.sil[2] = cc; s.tin[2] = sheet(cc.width, cc.height); tint(s, 2); yield; }
    s.jeep = drawJeepney(S * q * 0.6); yield;
  }
  function startBuild() {
    const id = ++buildId, nl = newRig(); building = true;
    const apply = () => { tagged = false; L = nl; cv!.dataset.zones = `${nl.B * 0.71 | 0},${nl.B * 0.885 | 0}`; Z.S = nl.S; Z.T = nl.T; Z.W = nl.W; cv!.width = nl.W * nl.D; cv!.height = nl.H * nl.D; };
    if (!L) apply();
    const it = gen(nl);
    const step = () => {
      if (id !== buildId) return; const t0 = performance.now(); let r = it.next();
      while (!r.done && performance.now() - t0 < 8) r = it.next();
      if (!r.done) { setTimeout(step, 0); return; }
      nl.done = true; building = false; if (L !== nl) { apply(); if (!paused && !document.hidden) draw(performance.now(), 0.016); } queue();
    };
    step();
  }
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => { const w = cv!.clientWidth, h = cv!.clientHeight; if (!L || w !== L.W || Math.abs(h - L.H) >= 4 || dprFor() !== L.D) startBuild(); }, 150); });

  function target() {
    if (fixedT !== null) return fixedT;
    const h = innerHeight; let t = 0;
    if (road.p >= 0) { // phone: each swipe moves the sky, scrolling through the drive nudges it, and after the drive it is night before the contact dawn
      t = clamp(road.p);
      if (drive) { const b = drive.getBoundingClientRect(); t = Math.max(clamp(t + 0.25 * clamp((h * 0.6 - b.top) / (b.height + h * 0.2)) * (1 - t)), clamp((h * 0.8 - b.bottom) / (h * 0.6))); }
      t *= 0.6;
    }
    else if (drive) { const b = drive.getBoundingClientRect(); t = 0.6 * clamp(-b.top / Math.max(1, b.height - h)); if (b.top > 0) t = 0; }
    if (contact) { const b = contact.getBoundingClientRect(); t = Math.max(t, t + 0.4 * smooth((h * 1.1 - b.top) / (h * 1.1))); }
    return t;
  }
  const strip = (s: Rig, im: HTMLCanvasElement, off: number, bottom: number) => { const h = im.height / s.D; for (let x = -(((off % s.T) + s.T) % s.T); x < s.W; x += s.T) {
    if (level === 2 && s.D === 1) c.drawImage(im, Math.round(x), Math.round(bottom - h)); else c.drawImage(im, x, bottom - h, s.T, h); } }; // whole pixels need no smoothing

  function draw(now: number, dt: number) {
    const s = L!, { W, H, B, D, S, T } = s, still = calm(), low = level === 2, mid = level === 1;
    const nm = skyName || R.dataset.theme || 'sunset'; if (nm !== pn) { pn = nm; P = palFor(nm); }
    for (let k = 0; k < 3; k++) if (s.sil[k] && (s.tp[k] !== P || s.ts[k] !== tintStep())) { tint(s, k); break; } // one layer a frame
    const ti = tintStep(), silh = P.silh[ti];
    const fi = clamp(time) * (STEPS - 1), i0 = fi | 0, i1 = Math.min(i0 + 1, STEPS - 1), f = fi - i0;
    const stars = lerp(P.stars[i0], P.stars[i1], f), win = lerp(P.win[i0], P.win[i1], f), sunK = lerp(P.sun[i0], P.sun[i1], f);
    const G = R.hasAttribute('data-gentle') ? 0.5 : 1;
    c.setTransform(D, 0, 0, D, 0, 0);
    const hz = B * 0.71, roadY = B * 0.885, wx = (drift + sy * 0.9 + rx) * G;
    Z.hz = hz; Z.ry = roadY; Z.base = hz + 1; Z.off = wx * 0.11 + mx * 12; const rx_ = RE.on && !low && !still;
    c.globalAlpha = 1; if (low) backdrop(s, ti, hz, roadY); else c.drawImage(P.atlas, i0, 0, 1, SKY_H, 0, 0, W, hz + 1);
    if (f > 0.003 && !low) { c.globalAlpha = f; c.drawImage(P.atlas, i1, 0, 1, SKY_H, 0, 0, W, hz + 1); c.globalAlpha = 1; }
    if (stars > 0.02) {
      c.fillStyle = '#fff'; const n = low || mid ? NS >> 1 : NS;
      for (let i = 0; i < n; i++) { c.globalAlpha = stars * (still ? 0.8 : 0.55 + 0.45 * Math.sin(now / 900 + stp[i])); c.fillRect(stx[i] * W + mx * 4, sty[i] * H, sts[i], sts[i]); }
      c.globalAlpha = clamp((stars - 0.45) * 1.8); c.drawImage(s.moon, W * 0.8 + mx * 8 - 30 * S, H * (0.42 - 0.22 * stars) - 30 * S, 60 * S, 60 * S); c.globalAlpha = 1;
    }
    const sx = W * (W < 700 ? 0.72 : 0.7) + mx * 10, sunY = B * sunK + my * 5, sr = (W < 700 ? 80 : 118) * S;
    if (low) { c.save(); c.beginPath(); c.rect(0, 0, W, hz); c.clip(); c.drawImage(s.sun, Math.round(sx - sr), Math.round(sunY - sr), sr * 2, sr * 2); c.restore(); } else { c.drawImage(s.glow, sx - sr * 3.4, sunY - sr * 3.4, sr * 6.8, sr * 6.8); c.drawImage(s.sun, sx - sr, sunY - sr, sr * 2, sr * 2); }
    // gulls
    if (!still && !low && stars < 0.6) { c.strokeStyle = silh; c.lineWidth = 2 * S; c.lineCap = 'round'; c.globalAlpha = 1 - stars * 1.6 > 0 ? 1 - stars * 1.6 : 0;
      for (let i = 0; i < 6; i++) { const bx = ((now * 0.028 + i * 37 + (i % 3) * 60) % (W + 400)) - 200, by = H * (0.2 + 0.035 * ((i * 7) % 5)) + Math.sin(now / 800 + i) * 8, fl = Math.sin(now / 130 + i * 1.7) * 6 * S, w = 10 * S; c.beginPath(); c.moveTo(bx - w, by - fl); c.quadraticCurveTo(bx - w * 0.4, by - 3 * S, bx, by); c.quadraticCurveTo(bx + w * 0.4, by - 3 * S, bx + w, by - fl); c.stroke(); } c.globalAlpha = 1; }
    if (s.tin[0]) strip(s, s.tin[0], wx * 0.05 + mx * 6, hz + 1);
    if (s.tin[1]) { strip(s, s.tin[1], wx * 0.11 + mx * 12, hz + 1);
      if (!low) for (let i = 0; i < 3; i++) { c.globalAlpha = clamp(win * 3 - i); if (c.globalAlpha > 0.01) strip(s, s.wins[i], wx * 0.11 + mx * 12, hz + 1); } c.globalAlpha = 1; if (rx_) drawWins(c); }
    // the clock tower: rides with the near city, its face shows the real time in Manila and glows at night
    { const per = W < 700 ? W * 1.5 : Math.max(T, W * 1.3), tx = ((((W * (W < 700 ? 0.5 : 0.92) - wx * 0.11 + 60 * S) % per) + per) % per) - 60 * S + mx * 12, base = hz + 1, fy = base - 186 * S, fr = 17 * S;
      if (tx < W + 60 * S) {
        c.fillStyle = P.near[ti]; c.fillRect(tx - 24 * S, base - 212 * S, 48 * S, 212 * S); c.fillRect(tx - 28 * S, base - 216 * S, 56 * S, 6 * S); c.fillRect(tx - 28 * S, base - 160 * S, 56 * S, 5 * S);
        c.beginPath(); c.moveTo(tx - 24 * S, base - 216 * S); c.lineTo(tx, base - 252 * S); c.lineTo(tx + 24 * S, base - 216 * S); c.fill(); c.fillRect(tx - 1.5 * S, base - 268 * S, 3 * S, 18 * S);
        if (win > 0.05) { if (!low) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = win; c.drawImage(s.lamp, tx - 62 * S, fy - 62 * S, 124 * S, 124 * S); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = win; c.fillStyle = '#FFD27A'; for (let i = 0; i < 4; i++) c.fillRect(tx - 3 * S, base - (136 - i * 32) * S, 6 * S, 13 * S); c.globalAlpha = 1; }
        c.fillStyle = win > 0.3 ? '#FFE7AE' : '#FFF3E0'; c.beginPath(); c.arc(tx, fy, fr, 0, 7); c.fill(); c.strokeStyle = '#2A1038'; c.lineWidth = 2 * S; c.stroke(); c.lineCap = 'round';
        c.fillStyle = '#2A1038'; for (let i = 0; i < 4; i++) c.fillRect(tx + TX[i] * S - S, fy + TY[i] * S - S, 2 * S, 2 * S);
        for (let i = 0; i < (still ? 2 : 3); i++) { const a = i === 0 ? hand.h : i === 1 ? hand.m : hand.s, l = (i === 0 ? 8 : i === 1 ? 12 : 13) * S; c.strokeStyle = i === 2 ? '#C41D5E' : '#2A1038'; c.lineWidth = (i === 0 ? 3 : i === 1 ? 2 : 1) * S; c.beginPath(); c.moveTo(tx, fy); c.lineTo(tx + Math.sin(a) * l, fy - Math.cos(a) * l); c.stroke(); }
      } }
    // bay
    if (!low) c.drawImage(P.atlas, i0, SKY_H, 1, SEA_H, 0, hz, W, roadY - hz + 2);
    if (f > 0.003 && !low) { c.globalAlpha = f; c.drawImage(P.atlas, i1, SKY_H, 1, SEA_H, 0, hz, W, roadY - hz + 2); c.globalAlpha = 1; }
    const n = mid || low ? 6 : 12, gx = stars > 0.6 ? W * 0.8 + mx * 8 : sx; c.fillStyle = stars > 0.6 ? '#FFE9C4' : '#FFDC9E';
    for (let i = 0; i < n; i++) { const k = i * (12 / n), y = hz + 6 + (k / 12) * (roadY - hz - 14), w = (34 + k * 9) * S * (still ? 0.9 : 0.75 + 0.3 * Math.sin(now / 520 + k * 1.3)); c.globalAlpha = 0.7 - k * 0.035; c.fillRect(gx - w + (still ? 0 : Math.sin(now / 900 + k) * 8), y, w * 2, (n < 12 ? 4 : 2.4) * S); } c.globalAlpha = 1;
    if (win > 0.4 && !low) { c.fillStyle = '#FFD27A'; for (let i = 0; i < 26; i++) { const x = (((i * 173 - wx * 0.11) % W) + W) % W; c.globalAlpha = 0.28 * win * (still ? 0.8 : 0.6 + 0.4 * Math.sin(now / 600 + i)); c.fillRect(x, hz + 5, 2, (10 + ((i * 13) % 34)) * S); } c.globalAlpha = 1; }
    if (!low) { const bx = W * 1.15 - ((wx * 0.16 + (still ? 0 : now * 0.004)) % (W * 1.4)), by = hz + 26 * S + (still ? 0 : Math.sin(now / 1100) * 2.5); c.strokeStyle = c.fillStyle = silh; c.lineWidth = 2 * S; // bangka
      c.beginPath(); c.moveTo(bx - 46 * S, by - 5 * S); c.quadraticCurveTo(bx, by + 13 * S, bx + 50 * S, by - 8 * S); c.lineTo(bx + 34 * S, by + 3 * S); c.lineTo(bx - 34 * S, by + 3 * S); c.fill(); c.beginPath(); c.moveTo(bx - 30 * S, by + 8 * S); c.lineTo(bx + 34 * S, by + 8 * S); c.moveTo(bx, by); c.lineTo(bx, by - 42 * S); c.stroke(); c.globalAlpha = 0.85; c.beginPath(); c.moveTo(bx + 2, by - 42 * S); c.lineTo(bx + 30 * S, by - 8 * S); c.lineTo(bx + 2, by - 8 * S); c.fill(); c.globalAlpha = 1; }
    if (rx_) drawRipples(c);
    if (nSpark) { c.globalCompositeOperation = 'lighter'; nSpark = 0;
      for (let i = 0; i < MAXS; i++) { if ((spl[i] -= dt) <= 0) continue; nSpark++; spx[i] += svx[i] * dt; spy[i] += svy[i] * dt; svy[i] += 90 * dt; svx[i] *= 0.985; c.globalAlpha = clamp(spl[i]); c.fillStyle = SPARK_COL[spc[i]]; c.beginPath(); c.arc(spx[i], spy[i], 2.4, 0, 7); c.fill(); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (rx_) drawCharge(c, now);
    // boulevard
    if (s.tin[2]) { if (rx_ && RE.pl) { Z.po = wx + mx * 18; drawLean(c, s.tin[2], roadY + 2, D); } else strip(s, s.tin[2], wx + mx * 18, roadY + 2); }
    c.fillStyle = silh; c.fillRect(0, roadY - 9 * S, W, 5 * S); for (let x = -((wx % (64 * S)) + 64 * S); x < W; x += 64 * S) c.fillRect(x, roadY - 8 * S, 7 * S, 12 * S); c.fillRect(0, roadY, W, H - roadY);
    if (win > 0.3 && !low && s.tin[2]) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = win; const ls = 84 * S;
      for (let b = -(((wx + mx * 18) % T) + T) % T; b < W; b += T) for (let i = 0; i < 3; i++) { const x = b + (LAMPS[i] * 1700 + 34) * S, y = roadY - 196 * S; if (x < -200 || x > W + 200) continue; c.drawImage(s.lamp, x - ls, y - ls, ls * 2, ls * 2); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    c.fillStyle = 'rgba(255,214,140,.5)'; const ry = roadY + (B - roadY) * 0.72; for (let x = -((wx * 1.05) % (90 * S)) - 90 * S; x < W; x += 90 * S) c.fillRect(x, ry, 44 * S, 3 * S);
    if (!s.jeep) return;
    const land = H < 500 && W >= 600, jw = 270 * S, jh = 112 * S, park = land ? W * 0.03 : W < 700 ? W * 0.1 : lerp(W * 0.515, W * 0.12, smooth(sy / (H * 0.8))), jx = lerp(-jw * 1.3, park, 1 - (1 - entered) ** 3) + clamp(vy * 0.02, -30, 60), jy = roadY + (B - roadY) * 0.5 - jh + (still ? 0 : Math.sin(wx / 23) * 1.2);
    jX = jx; jY = jy; jW = jw; jH = jh;
    if (!tagged && entered >= 1 && Math.abs(vy) < 1) { tagged = true; cv!.dataset.jeep = `${jx | 0},${jy | 0},${jw | 0},${jh | 0}`; } // once per build, for the inspection checks
    const env = flashT > 0 ? Math.sin(Math.PI * (1 - flashT / 0.35)) : 0, bm = Math.max(beamOn === null ? (win > 0.3 ? win : 0) : beamOn ? 1 : 0, env); dark = win > 0.3; if (dark !== R.hasAttribute('data-dark')) R.toggleAttribute('data-dark', dark);
    if (bm > 0) { const lx = jx + 254 * S, ly = jy + 57 * S;
      if (low) { c.globalAlpha = 0.2 * bm; c.fillStyle = '#FFECB4'; c.beginPath(); c.moveTo(lx, ly - 3); c.lineTo(lx + 340 * S, ly - 22 * S); c.lineTo(lx + 340 * S, ly + 60 * S); c.lineTo(lx, ly + 4); c.fill(); }
      else { c.globalAlpha = bm; c.drawImage(s.beam, lx, ly - 22 * S, 340 * S, 82 * S); } c.globalAlpha = 1; }
    const jb = rx_ ? jeepBounce(now) * S : 0; c.drawImage(s.jeep, jx, jy + jb, jw, jh); if (rx_) drawWave(c, jx, jy + jb, S, now);
    for (let i = 0; i < 2; i++) { c.save(); c.translate(jx + (i ? 222 : 58) * S, jy + 92 * S); c.rotate(wx / (15 * S)); c.fillStyle = '#05020A'; c.beginPath(); c.arc(0, 0, 15 * S, 0, 7); c.fill(); c.fillStyle = '#D6DDEC'; c.beginPath(); c.arc(0, 0, 8 * S, 0, 7); c.fill(); c.fillStyle = '#6B1D7C'; for (let k = 0; k < 5; k++) { c.rotate((Math.PI * 2) / 5); c.fillRect(-1.3 * S, 2 * S, 2.6 * S, 5 * S); } c.restore(); }
  }

  function frame(now: number) {
    raf = 0; if (!L || paused || document.hidden) return;
    const still = calm(); if (snapNow) { snapNow = false; time = target(); }
    if (level === 2 && !still && now - lastDraw < 28) { queue(); return; } // 30 frames a second
    const iv = last && !still ? now - (level === 2 ? lastDraw : last) : 0, dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; lastDraw = now;
    const t0 = performance.now(), gent = R.hasAttribute('data-gentle');
    if (flashT > 0) flashT = Math.max(0, flashT - dt);
    if (RE.on) { if (still || level === 2) halt(); else rStep(now, dt); }
    if (still) { sy = scrollY * 0.15; rx = road.x; time = target(); entered = 1; last = 0; draw(0, dt); }
    else {
      const before = sy; sy += (scrollY - sy) * Math.min(1, dt * 7); rx += (road.x - rx) * Math.min(1, dt * 7); vy += ((sy - before) / dt - vy) * 0.1; drift += dt * 46; time += (target() - time) * Math.min(1, dt * 3.2);
      mx += ((gent ? 0 : tmx) - mx) * 0.05; my += ((gent ? 0 : tmy) - my) * 0.05; if (go) entered = Math.min(1, entered + dt / 2.2); draw(now, dt);
    }
    if (!fired && L.done) { fired = true; document.dispatchEvent(new Event('world:ready')); }
    if (mOn && !pin_ && !still) {
      if (building || !iv || iv > 1000) resetWin(now); else { wSum += iv; wWork += performance.now() - t0; wN++; if (now - wStart >= wLen) evaluate(now); }
    }
    if (!still || nSpark || flashT > 0 || RE.on) queue();
  }
  const pin_ = pin >= 0;
  const queue = () => { if (!raf && !document.hidden && !paused) raf = requestAnimationFrame(frame); };
  wake = queue;
  addEventListener('scroll', queue, { passive: true }); document.addEventListener('world:redraw', queue);
  document.addEventListener('visibilitychange', () => { last = 0; resetWin(performance.now()); queue(); });
  document.addEventListener('world:pause', () => { paused = true; });
  document.addEventListener('world:resume', () => { paused = false; last = 0; resetWin(performance.now()); queue(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !R.hasAttribute('data-gentle')) { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }
    if (e.pointerType === 'mouse' && rOk()) { if (freeBg(e.target)) rMove(e.clientX, e.clientY, performance.now(), gentleOn(), !gentleOn() && jeepAt(e.clientX, e.clientY)); else cancel(); } }, { passive: true });
  // Reactions need a free background, Motion on and a strong device. Touch uses touch events: they keep coming while the page scrolls, and passive listeners never block it.
  const rOk = () => !calm() && level < 2 && !!L && L.done, gentleOn = () => R.hasAttribute('data-gentle');
  RE.el = cv; let swallow = false, tx0 = 0, ty0 = 0, tt0 = 0, tgo = 0; // tgo: 0 undecided, 1 sideways, -1 vertical or not free
  addEventListener('touchstart', (e) => { const t = e.touches[0]; tgo = e.touches.length === 1 && rOk() && freeBg(e.target) ? 0 : -1; if (t) { tx0 = t.clientX; ty0 = t.clientY; tt0 = performance.now(); if (!tgo && !gentleOn() && ty0 < L!.H * 0.5) hold(tx0, ty0, tt0); } }, { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (tgo < 0 || !t) return; const ax = Math.abs(t.clientX - tx0), ay = Math.abs(t.clientY - ty0);
    if (!tgo) { if (ax + ay < 10) return; cancel(); tgo = ax > ay * 1.6 ? 1 : -1; if (tgo < 0) return; }
    rMove(t.clientX, t.clientY, performance.now(), gentleOn(), false); }, { passive: true });
  addEventListener('touchcancel', cancel); addEventListener('touchend', (e) => { const t = e.changedTouches[0], p = release(performance.now()); if (p && t && rOk()) { swallow = true; setTimeout(() => { swallow = false; }, 400); burst(t.clientX, t.clientY, p); tgo = -1; return; } if (tgo === 0 && t && performance.now() - tt0 < 500 && Math.abs(t.clientX - tx0) + Math.abs(t.clientY - ty0) < 10) rTap(t.clientX, t.clientY, performance.now()); tgo = -1; }, { passive: true });
  // Hold the pointer on the sky to charge a bigger firework, release to launch. A short click still gives the normal one.
  const skyFree = (e: PointerEvent) => e.pointerType === 'mouse' && e.button === 0 && rOk() && !gentleOn() && !!L && e.clientY < L.H * 0.7 && freeBg(e.target) && !jeepAt(e.clientX, e.clientY);
  addEventListener('pointerdown', (e) => { if (skyFree(e)) hold(e.clientX, e.clientY, performance.now()); }, { passive: true });
  addEventListener('pointerup', (e) => { const p = release(performance.now()); if (p && rOk()) { swallow = true; setTimeout(() => { swallow = false; }, 150); burst(e.clientX, e.clientY, p); } }, { passive: true });
  addEventListener('pointercancel', cancel); addEventListener('blur', cancel);
  const burst = (x: number, y: number, power = 0) => {
    if (calm() || R.hasAttribute('data-gentle') || !flashOk(performance.now())) return; const col = Math.floor(Math.random() * 3), n = 64 + (power * 96 | 0); let k = 0; cv.dataset.bursts = String(RE.bursts);
    for (let i = 0; i < MAXS && k < n; i++) { if (spl[i] > 0) continue; const a = Math.random() * 6.3, v = (60 + Math.random() * 190) * (1 + power * 0.7); spx[i] = x; spy[i] = y; svx[i] = Math.cos(a) * v; svy[i] = Math.sin(a) * v; spl[i] = 0.9 + Math.random() * 0.8 + power * 0.6; spc[i] = k % 3 ? col : 3; k++; nSpark++; }
    queue();
  };
  document.addEventListener('world:party', () => { for (let i = 0; i < 7; i++) setTimeout(() => burst((L?.W ?? 800) * (0.15 + Math.random() * 0.7), (L?.H ?? 600) * (0.12 + Math.random() * 0.3)), i * 340); });
  addEventListener('click', (e) => { const t = e.target as Element; if (swallow) { swallow = false; return; } if (!t.closest('a,button,input,select,textarea,label,.panel,.card,summary,li,dialog') && !jeepAt(e.clientX, e.clientY) && L && e.clientY < L.H * 0.7) burst(e.clientX, e.clientY); });
  document.fonts?.ready.then(() => { if (L?.jeep) L.jeep = drawJeepney(L.S * L.D * 0.6); queue(); });

  // The hero and the measuring wait for the loading screen to leave.
  const start = () => { go = true; mOn = true; resetWin(performance.now()); queue(); };
  if (!$('#intro') || R.classList.contains('go')) start(); else document.addEventListener('intro:done', start, { once: true });
  startBuild(); queue();
}
