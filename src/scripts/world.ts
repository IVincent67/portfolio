// The living backdrop: one canvas that draws Manila Bay. Scrolling drives the jeepney and moves the clock
// from sunset, through night, to dawn at the contact form.
import { $, clamp, smooth, calm } from './util';

type RGB = [number, number, number];
interface Key { t: number; sky: string[]; sea: [string, string]; far: string; near: string; silh: string; stars: number; win: number; sun: number }
const SKY_AT = [0, 0.26, 0.46, 0.6, 0.71];
const KEYS: Record<string, Key[]> = {
  sunset: [
    { t: 0, sky: ['#2A1057', '#6B1D7C', '#C92F7E', '#FF6F61', '#FFB765'], sea: ['#F0607A', '#3A145C'], far: '#6A2470', near: '#2B0F45', silh: '#12061F', stars: 0, win: 0.12, sun: 0.55 },
    { t: 0.3, sky: ['#180A3E', '#3F1464', '#83206F', '#C9446C', '#F08A62'], sea: ['#A83A72', '#220C44'], far: '#4A1A62', near: '#220C3C', silh: '#0F051B', stars: 0.4, win: 0.7, sun: 0.86 },
    { t: 0.6, sky: ['#07041A', '#120A35', '#241050', '#3B1A63', '#5A2A72'], sea: ['#33195C', '#0D0628'], far: '#2B1452', near: '#170A33', silh: '#090313', stars: 1, win: 1, sun: 1.25 },
    { t: 1, sky: ['#23205E', '#5C3A86', '#B4588F', '#F28C82', '#FFD59A'], sea: ['#E58A8C', '#3B2260'], far: '#7A4686', near: '#3A1D58', silh: '#160923', stars: 0.15, win: 0.35, sun: 0.72 },
  ],
  day: [
    { t: 0, sky: ['#2FA9C4', '#62C6D2', '#A6E2DA', '#FFEBD0', '#FFD2B0'], sea: ['#3FB3BE', '#1D7C93'], far: '#8FC7CF', near: '#5C8FA6', silh: '#2A1846', stars: 0, win: 0, sun: 0.42 },
    { t: 0.6, sky: ['#3C97C4', '#8DBFDB', '#DCC6DC', '#FFC3A8', '#FFA98E'], sea: ['#4FA3B4', '#27708E'], far: '#A39AC0', near: '#6E6C9C', silh: '#2A1846', stars: 0, win: 0.1, sun: 0.66 },
    { t: 1, sky: ['#2FA9C4', '#62C6D2', '#A6E2DA', '#FFEBD0', '#FFD2B0'], sea: ['#3FB3BE', '#1D7C93'], far: '#8FC7CF', near: '#5C8FA6', silh: '#2A1846', stars: 0, win: 0, sun: 0.42 },
  ],
};
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: string, b: string, f: number) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`; };
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

function at(theme: string, t: number) {
  const K = KEYS[theme] ?? KEYS.sunset;
  let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], f = clamp((t - a.t) / (b.t - a.t));
  return { sky: a.sky.map((c, n) => mix(c, b.sky[n], f)), sea: [mix(a.sea[0], b.sea[0], f), mix(a.sea[1], b.sea[1], f)], far: mix(a.far, b.far, f), near: mix(a.near, b.near, f),
    silh: mix(a.silh, b.silh, f), stars: lerp(a.stars, b.stars, f), win: lerp(a.win, b.win, f), sun: lerp(a.sun, b.sun, f) };
}

function palm(c: CanvasRenderingContext2D, x: number, y: number, h: number, lean: number, s: number, seed: number) {
  const r = rng(seed), tx = x + lean, ty = y - h, w = 8 * s;
  c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x + lean * 0.15 - w * 0.7, y - h * 0.55, tx - w * 0.45, ty); c.lineTo(tx + w * 0.45, ty);
  c.quadraticCurveTo(x + lean * 0.15 + w * 0.9, y - h * 0.5, x + w * 1.2, y); c.fill();
  for (const deg of [-168, -146, -122, -98, -72, -48, -24, -4, 14, 194]) {
    const a = ((deg + r() * 14 - 7) * Math.PI) / 180, L = s * (125 + r() * 35);
    const cx = tx + Math.cos(a) * L * 0.55, cy = ty + Math.sin(a) * L * 0.62 - 12 * s, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.5 + L * 0.42;
    const pt = (t: number) => [(1 - t) ** 2 * tx + 2 * t * (1 - t) * cx + t * t * ex, (1 - t) ** 2 * ty + 2 * t * (1 - t) * cy + t * t * ey];
    c.lineWidth = 3 * s; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(cx, cy, ex, ey); c.stroke();
    for (let i = 1; i <= 18; i++) {
      const t = i / 19, [px, py] = pt(t), [qx, qy] = pt(t + 0.05), d = Math.atan2(qy - py, qx - px), l = s * 46 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.7;
      for (const side of [-1, 1]) {
        const lx = px + Math.cos(d + side) * l, ly = py + Math.sin(d + side) * l * 0.8 + l * 0.35;
        c.beginPath(); c.moveTo(px - Math.cos(d) * 3.4 * s, py - Math.sin(d) * 3.4 * s); c.lineTo(lx, ly); c.lineTo(px + Math.cos(d) * 3.4 * s, py + Math.sin(d) * 3.4 * s); c.fill();
      }
    }
  }
}

function drawJeepney(s: number) {
  const k = 2, cv = sheet(270 * s * k, 112 * s * k), c = cv.getContext('2d')!;
  c.scale(s * k, s * k);
  const box = (col: string, x: number, y: number, w: number, h: number, r: number | number[] = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  box('#B9C3D6', 34, 5, 150, 3, 2); for (let x = 40; x < 184; x += 18) box('#B9C3D6', x, 6, 2.5, 10);      // roof rack
  box('#FF4F8B', 14, 14, 198, 9, [6, 8, 2, 2]);                                                               // roof
  box('#E9EDF5', 20, 23, 182, 62, [2, 2, 0, 6]); box('#E9EDF5', 198, 50, 56, 35, [4, 12, 4, 0]);              // body and hood
  box('#2A1038', 26, 27, 130, 22, 3);                                                                          // open side
  c.fillStyle = '#FFCF8A'; c.globalAlpha = 0.9; c.fillRect(27, 28, 128, 20); c.globalAlpha = 1;
  c.fillStyle = '#4B2350'; for (const x of [38, 60, 83, 104, 128]) { c.beginPath(); c.arc(x, 38, 5.4, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - 8, 42, 16, 8, 5); c.fill(); }
  for (let x = 26; x <= 158; x += 22) box('#E9EDF5', x, 25, 3, 25);
  c.fillStyle = '#9FE3F0'; c.beginPath(); c.moveTo(166, 27); c.lineTo(190, 27); c.lineTo(201, 49); c.lineTo(166, 49); c.fill();
  box('#2A1038', 178, 32, 9, 17, 4); c.fillStyle = '#4B2350'; c.beginPath(); c.arc(179, 35, 5, 0, 7); c.fill();  // driver
  box('#FF4F8B', 20, 53, 226, 9); box('#FFB04A', 20, 62, 230, 4); box('#2FD9C8', 20, 66, 232, 7); box('#6B1D7C', 20, 73, 233, 12, [0, 0, 4, 6]);
  c.fillStyle = '#FFF3E6'; c.font = '900 9px "Anybody Variable",sans-serif'; c.fillText('IVINCENT', 84, 82.2);
  c.fillStyle = '#FFD25E'; for (const x of [154, 170, 186]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 1.7 : 4; c.lineTo(x + Math.cos(a) * r, 79 + Math.sin(a) * r); } c.fill(); }
  box('#FFD25E', 166, 3, 34, 12, 3); c.fillStyle = '#2A1038'; c.font = '900 9px "Anybody Variable",sans-serif'; c.fillText('IV', 177, 12.4);
  box('#C9D2E3', 250, 60, 7, 20, 3); for (let y = 62; y < 79; y += 4) box('#7E8AA6', 251, y, 5, 1.6); box('#C9D2E3', 224, 45, 3, 6); box('#FFD25E', 219, 42, 12, 4, 2);
  box('#FFF6D8', 247, 53, 9, 8, 4); box('#C9D2E3', 244, 84, 22, 5, 2); box('#C9D2E3', 4, 84, 22, 4, 2); box('#FF5D5D', 16, 58, 5, 9, 2);
  c.fillStyle = '#12061F'; for (const x of [58, 222]) { c.beginPath(); c.arc(x, 88, 19, Math.PI, 0); c.fill(); }
  return cv;
}

export function startWorld() {
  const cv = $<HTMLCanvasElement>('#world'); const g = cv?.getContext('2d', { alpha: false });
  if (!cv || !g) return;
  const R = document.documentElement;
  let W = 0, H = 0, S = 1, D = 1, T = 0, farM = sheet(1, 1), nearM = farM, sideM = farM, farC = farM, nearC = farM, sideC = farM, wins: HTMLCanvasElement[] = [], jeep = farM;
  let tintKey = '', sy = scrollY, vy = 0, drift = 0, time = 0, mx = 0, my = 0, tmx = 0, tmy = 0, last = 0, raf = 0, entered = calm() ? 1 : 0;
  const stars = Array.from({ length: 110 }, ((r) => () => ({ x: r(), y: r() ** 1.5 * 0.5, s: 0.8 + r() * 1.4, p: r() * 6 }))(rng(7)));
  let sparks: { x: number; y: number; vx: number; vy: number; l: number; c: string }[] = [];
  const lampsAt = [0.16, 0.5, 0.84], drive = $('#experience'), contact = $('#contact');

  function build() {
    const w = cv!.clientWidth, h = cv!.clientHeight;
    if (w === W && Math.abs(h - H) < 4) return;
    W = w; H = h; D = Math.min(devicePixelRatio || 1, 1.5); cv!.width = W * D; cv!.height = H * D; S = clamp(H / 820, 0.62, 1.5) * (W < 700 ? 0.8 : 1);
    const TW = 1700 * S; T = TW; const q = D;
    const mk = (hh: number) => { const c = sheet(TW * q, hh * q), x = c.getContext('2d')!; x.scale(q * S, q * S); x.fillStyle = x.strokeStyle = '#fff'; return [c, x] as const; };
    const r = rng(42), U = 1700;
    { const [c, x] = mk(260 * S); for (let p = 0; p < U; ) { const bw = 34 + r() * 44, bh = 40 + r() * 100 + 90 * Math.exp(-(((p - 500) / 260) ** 2)); x.fillRect(p, 260 - bh, Math.min(bw, U - p) + 1, bh); p += bw; } farM = c; }
    { const [c, x] = mk(300 * S); wins = [0, 1, 2].map(() => sheet(TW * q, 300 * S * q)); const wx = wins.map((v) => { const z = v.getContext('2d')!; z.scale(q * S, q * S); z.fillStyle = '#FFD27A'; return z; });
      for (let p = 0; p < U; ) { const bw = Math.min(44 + r() * 48, U - p), bh = 34 + r() * 60 + 130 * Math.exp(-(((p - 330) / 220) ** 2)) + 110 * Math.exp(-(((p - 1280) / 190) ** 2)), top = 300 - bh;
        x.fillRect(p, top, bw + 1, bh); if (bh > 120 && r() < 0.6) x.fillRect(p + bw / 2 - 1.5, top - 30, 3, 30); else if (r() < 0.4) x.fillRect(p + bw * 0.2, top - 10, bw * 0.6, 10);
        for (let yy = top + 9; yy < 290; yy += 13) for (let xx = p + 8; xx < p + bw - 9; xx += 11) if (r() < 0.45) wx[Math.floor(r() * 3)].fillRect(xx, yy, 5, 6);
        p += bw + (r() < 0.4 ? 7 : 0); } nearM = c; }
    { const [c, x] = mk(760 * S); palm(x, 470, 760, 470, -44, 1.45, 5); palm(x, 640, 760, 600, 40, 1.7, 11); palm(x, 1290, 760, 530, 30, 1.6, 23);
      for (const l of lampsAt) { const p = l * U; x.fillRect(p - 2.5, 560, 5, 200); x.beginPath(); x.roundRect(p - 2.5, 556, 44, 5, 3); x.fill(); x.fillRect(p + 24, 558, 20, 6); } sideM = c; }
    farC = sheet(farM.width, farM.height); nearC = sheet(nearM.width, nearM.height); sideC = sheet(sideM.width, sideM.height); jeep = drawJeepney(S * D * 0.6); tintKey = '';
  }
  const tint = (from: HTMLCanvasElement, to: HTMLCanvasElement, col: string) => { const c = to.getContext('2d')!; c.globalCompositeOperation = 'copy'; c.drawImage(from, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, to.width, to.height); };
  const strip = (im: HTMLCanvasElement, off: number, bottom: number) => { const h = im.height / D; for (let x = -(((off % T) + T) % T); x < W; x += T) g!.drawImage(im, x, bottom - h, T, h); };

  function target() {
    const h = innerHeight; let t = 0;
    if (drive) { const b = drive.getBoundingClientRect(); t = 0.6 * clamp(-b.top / Math.max(1, b.height - h)); if (b.top > 0) t = 0; }
    if (contact) { const b = contact.getBoundingClientRect(); t = Math.max(t, t + 0.4 * smooth((h * 1.1 - b.top) / (h * 1.1))); }
    return t;
  }

  function draw(now: number, dt: number) {
    const still = calm(), p = at(R.dataset.theme ?? 'sunset', time), c = g!;
    const key = [p.far, p.near, p.silh].join(); if (key !== tintKey) { tint(farM, farC, p.far); tint(nearM, nearC, p.near); tint(sideM, sideC, p.silh); tintKey = key; }
    c.setTransform(D, 0, 0, D, 0, 0);
    const hz = H * 0.71, road = H * 0.885, wx = drift + sy * 0.9;
    const sk = c.createLinearGradient(0, 0, 0, H); p.sky.forEach((x, i) => sk.addColorStop(SKY_AT[i], x)); c.fillStyle = sk; c.fillRect(0, 0, W, hz + 1);
    if (p.stars > 0.02) { c.fillStyle = '#fff'; for (const s of stars) { c.globalAlpha = p.stars * (still ? 0.8 : 0.55 + 0.45 * Math.sin(now / 900 + s.p)); c.fillRect(s.x * W + mx * 4, s.y * H, s.s, s.s); }
      c.globalAlpha = clamp((p.stars - 0.45) * 1.8); c.fillStyle = '#FFF3DC'; c.beginPath(); c.arc(W * 0.8 + mx * 8, H * (0.42 - 0.22 * p.stars), 30 * S, 0, 7); c.fill(); c.globalAlpha = 1; }
    const sx = W * (W < 700 ? 0.72 : 0.7) + mx * 10, sunY = H * p.sun + my * 5, sr = (W < 700 ? 80 : 118) * S;
    c.save(); c.beginPath(); c.rect(0, 0, W, hz); c.clip();
    const gl = c.createRadialGradient(sx, sunY, sr * 0.6, sx, sunY, sr * 3.4); gl.addColorStop(0, 'rgba(255,190,110,.5)'); gl.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, hz);
    const sg = c.createRadialGradient(sx, sunY, 0, sx, sunY, sr); sg.addColorStop(0, '#FFEDBC'); sg.addColorStop(1, '#FFBE5C'); c.fillStyle = sg; c.beginPath(); c.arc(sx, sunY, sr, 0, 7); c.fill(); c.restore();
    // gulls
    if (!still && p.stars < 0.6) { c.strokeStyle = p.silh; c.lineWidth = 2 * S; c.lineCap = 'round'; c.globalAlpha = 1 - p.stars * 1.6 > 0 ? 1 - p.stars * 1.6 : 0;
      for (let i = 0; i < 6; i++) { const bx = ((now * 0.028 + i * 37 + (i % 3) * 60) % (W + 400)) - 200, by = H * (0.2 + 0.035 * ((i * 7) % 5)) + Math.sin(now / 800 + i) * 8, f = Math.sin(now / 130 + i * 1.7) * 6 * S, w = 10 * S; c.beginPath(); c.moveTo(bx - w, by - f); c.quadraticCurveTo(bx - w * 0.4, by - 3 * S, bx, by); c.quadraticCurveTo(bx + w * 0.4, by - 3 * S, bx + w, by - f); c.stroke(); } c.globalAlpha = 1; }
    strip(farC, wx * 0.05 + mx * 6, hz + 1); strip(nearC, wx * 0.11 + mx * 12, hz + 1);
    wins.forEach((im, i) => { c.globalAlpha = clamp(p.win * 3 - i); if (c.globalAlpha > 0.01) strip(im, wx * 0.11 + mx * 12, hz + 1); }); c.globalAlpha = 1;
    // bay
    const se = c.createLinearGradient(0, hz, 0, road); se.addColorStop(0, p.sea[0]); se.addColorStop(1, p.sea[1]); c.fillStyle = se; c.fillRect(0, hz, W, road - hz + 2);
    const n = 12, gx = p.stars > 0.6 ? W * 0.8 + mx * 8 : sx; c.fillStyle = p.stars > 0.6 ? '#FFE9C4' : '#FFDC9E';
    for (let i = 0; i < n; i++) { const y = hz + 6 + (i / n) * (road - hz - 14), w = (34 + i * 9) * S * (still ? 0.9 : 0.75 + 0.3 * Math.sin(now / 520 + i * 1.3)); c.globalAlpha = 0.7 - i * 0.035; c.fillRect(gx - w + (still ? 0 : Math.sin(now / 900 + i) * 8), y, w * 2, 2.4 * S); } c.globalAlpha = 1;
    if (p.win > 0.4) { c.fillStyle = '#FFD27A'; for (let i = 0; i < 26; i++) { const x = (((i * 173 - wx * 0.11) % W) + W) % W; c.globalAlpha = 0.28 * p.win * (still ? 0.8 : 0.6 + 0.4 * Math.sin(now / 600 + i)); c.fillRect(x, hz + 5, 2, (10 + ((i * 13) % 34)) * S); } c.globalAlpha = 1; }
    { const bx = W * 1.15 - ((wx * 0.16 + (still ? 0 : now * 0.004)) % (W * 1.4)), by = hz + 26 * S + (still ? 0 : Math.sin(now / 1100) * 2.5); c.strokeStyle = c.fillStyle = p.silh; c.lineWidth = 2 * S; // bangka
      c.beginPath(); c.moveTo(bx - 46 * S, by - 5 * S); c.quadraticCurveTo(bx, by + 13 * S, bx + 50 * S, by - 8 * S); c.lineTo(bx + 34 * S, by + 3 * S); c.lineTo(bx - 34 * S, by + 3 * S); c.fill(); c.beginPath(); c.moveTo(bx - 30 * S, by + 8 * S); c.lineTo(bx + 34 * S, by + 8 * S); c.moveTo(bx, by); c.lineTo(bx, by - 42 * S); c.stroke(); c.globalAlpha = 0.85; c.beginPath(); c.moveTo(bx + 2, by - 42 * S); c.lineTo(bx + 30 * S, by - 8 * S); c.lineTo(bx + 2, by - 8 * S); c.fill(); c.globalAlpha = 1; }
    sparks = sparks.filter((s) => (s.l -= dt) > 0); if (sparks.length) { c.globalCompositeOperation = 'lighter'; for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; s.vx *= 0.985; c.globalAlpha = clamp(s.l); c.fillStyle = s.c; c.beginPath(); c.arc(s.x, s.y, 2.4, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    // boulevard
    strip(sideC, wx + mx * 18, road + 2); c.fillStyle = p.silh; c.fillRect(0, road - 9 * S, W, 5 * S); for (let x = -((wx % (64 * S)) + 64 * S); x < W; x += 64 * S) c.fillRect(x, road - 8 * S, 7 * S, 12 * S); c.fillRect(0, road, W, H - road);
    if (p.win > 0.3) { c.globalCompositeOperation = 'lighter'; for (let b = -(((wx + mx * 18) % T) + T) % T; b < W; b += T) for (const l of lampsAt) { const x = b + (l * 1700 + 34) * S, y = road - 196 * S; if (x < -200 || x > W + 200) continue; const z = c.createRadialGradient(x, y, 0, x, y, 84 * S); z.addColorStop(0, `rgba(255,200,120,${0.38 * p.win})`); z.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = z; c.fillRect(x - 120 * S, y - 120 * S, 240 * S, 240 * S); } c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = 'rgba(255,214,140,.5)'; const ry = road + (H - road) * 0.72; for (let x = -((wx * 1.05) % (90 * S)) - 90 * S; x < W; x += 90 * S) c.fillRect(x, ry, 44 * S, 3 * S);
    const jw = 270 * S, jh = 112 * S, park = W < 700 ? W * 0.1 : lerp(W * 0.5, W * 0.12, smooth(sy / (H * 0.8))), jx = lerp(-jw * 1.3, park, 1 - (1 - entered) ** 3) + clamp(vy * 0.02, -30, 60), jy = road + (H - road) * 0.5 - jh + (still ? 0 : Math.sin(wx / 23) * 1.2);
    if (p.win > 0.3) { const lx = jx + 254 * S, ly = jy + 57 * S, b = c.createLinearGradient(lx, 0, lx + 340 * S, 0); b.addColorStop(0, `rgba(255,236,180,${0.5 * p.win})`); b.addColorStop(1, 'rgba(255,236,180,0)'); c.fillStyle = b; c.beginPath(); c.moveTo(lx, ly - 3); c.lineTo(lx + 340 * S, ly - 22 * S); c.lineTo(lx + 340 * S, ly + 60 * S); c.lineTo(lx, ly + 4); c.fill(); }
    c.drawImage(jeep, jx, jy, jw, jh);
    for (const x of [58, 222]) { c.save(); c.translate(jx + x * S, jy + 92 * S); c.rotate(wx / (15 * S)); c.fillStyle = '#05020A'; c.beginPath(); c.arc(0, 0, 15 * S, 0, 7); c.fill(); c.fillStyle = '#D6DDEC'; c.beginPath(); c.arc(0, 0, 8 * S, 0, 7); c.fill(); c.fillStyle = '#6B1D7C'; for (let i = 0; i < 5; i++) { c.rotate((Math.PI * 2) / 5); c.fillRect(-1.3 * S, 2 * S, 2.6 * S, 5 * S); } c.restore(); }
  }

  function frame(now: number) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; build();
    if (calm()) { sy = scrollY * 0.15; time = target(); entered = 1; draw(0, dt); if (sparks.length) queue(); return; }
    const before = sy; sy += (scrollY - sy) * Math.min(1, dt * 7); vy += ((sy - before) / dt - vy) * 0.1; drift += dt * 46; time += (target() - time) * Math.min(1, dt * 3.2);
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05; entered = Math.min(1, entered + dt / 2.2); draw(now, dt); queue();
  }
  const queue = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); document.addEventListener('visibilitychange', queue); document.addEventListener('world:redraw', queue);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; } }, { passive: true });
  const burst = (x: number, y: number) => { if (calm()) return; const cs = ['#FF4F8B', '#FFB04A', '#2FD9C8', '#FFF3E6']; const col = cs[Math.floor(Math.random() * 4)]; for (let i = 0; i < 64; i++) { const a = Math.random() * 6.3, v = 60 + Math.random() * 190; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.9 + Math.random() * 0.8, c: i % 3 ? col : '#FFF3E6' }); } queue(); };
  document.addEventListener('world:party', () => { for (let i = 0; i < 7; i++) setTimeout(() => burst(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.3)), i * 260); });
  addEventListener('click', (e) => { const t = e.target as Element; if (!t.closest('a,button,input,select,textarea,label,.panel,.card,summary,li,dialog') && e.clientY < H * 0.7) burst(e.clientX, e.clientY); });
  document.fonts?.ready.then(() => { if (W) jeep = drawJeepney(S * D * 0.6); queue(); });
  queue();
}
