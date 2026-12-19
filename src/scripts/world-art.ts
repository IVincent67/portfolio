// Drawing helpers for the world canvas: palettes, sprites, palms, the jeepney. Runs at build time, never per frame.
import { clamp } from './util';

type RGB = [number, number, number];
export interface Key { t: number; sky: string[]; sea: [string, string]; far: string; near: string; silh: string; stars: number; win: number; sun: number }
export const SKY_AT = [0, 0.26, 0.46, 0.6, 0.71];
export const KEYS: Record<string, Key[]> = {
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
  // A full day in Manila, t = hours / 24. Night, dawn about 5:30 to 6:30, day, golden hour 17:00, sunset 17:30 to 18:15, dusk, night.
  live: [
    { t: 0, sky: ['#07041A', '#120A35', '#241050', '#3B1A63', '#5A2A72'], sea: ['#33195C', '#0D0628'], far: '#2B1452', near: '#170A33', silh: '#090313', stars: 1, win: 1, sun: 1.25 },
    { t: 0.1875, sky: ['#07041A', '#120A35', '#241050', '#3B1A63', '#5A2A72'], sea: ['#33195C', '#0D0628'], far: '#2B1452', near: '#170A33', silh: '#090313', stars: 1, win: 1, sun: 1.25 },
    { t: 0.2292, sky: ['#23205E', '#5C3A86', '#B4588F', '#F28C82', '#FFD59A'], sea: ['#E58A8C', '#3B2260'], far: '#7A4686', near: '#3A1D58', silh: '#160923', stars: 0.15, win: 0.35, sun: 0.78 },
    { t: 0.25, sky: ['#4E7CB4', '#98A5CE', '#E9ACB8', '#FFC8A0', '#FFE3BA'], sea: ['#7FB0C0', '#3A7090'], far: '#9C8FBE', near: '#6A5F98', silh: '#2A1846', stars: 0, win: 0.12, sun: 0.66 },
    { t: 0.2708, sky: ['#2FA9C4', '#62C6D2', '#A6E2DA', '#FFEBD0', '#FFD2B0'], sea: ['#3FB3BE', '#1D7C93'], far: '#8FC7CF', near: '#5C8FA6', silh: '#2A1846', stars: 0, win: 0, sun: 0.52 },
    { t: 0.3333, sky: ['#2FA9C4', '#62C6D2', '#A6E2DA', '#FFEBD0', '#FFD2B0'], sea: ['#3FB3BE', '#1D7C93'], far: '#8FC7CF', near: '#5C8FA6', silh: '#2A1846', stars: 0, win: 0, sun: 0.42 },
    { t: 0.5, sky: ['#2FA9C4', '#62C6D2', '#A6E2DA', '#FFEBD0', '#FFD2B0'], sea: ['#3FB3BE', '#1D7C93'], far: '#8FC7CF', near: '#5C8FA6', silh: '#2A1846', stars: 0, win: 0, sun: 0.36 },
    { t: 0.6667, sky: ['#2FA9C4', '#62C6D2', '#A6E2DA', '#FFEBD0', '#FFD2B0'], sea: ['#3FB3BE', '#1D7C93'], far: '#8FC7CF', near: '#5C8FA6', silh: '#2A1846', stars: 0, win: 0, sun: 0.44 },
    { t: 0.7083, sky: ['#3C97C4', '#8DBFDB', '#DCC6DC', '#FFC3A8', '#FFA98E'], sea: ['#4FA3B4', '#27708E'], far: '#A39AC0', near: '#6E6C9C', silh: '#2A1846', stars: 0, win: 0.1, sun: 0.58 },
    { t: 0.7222, sky: ['#3C97C4', '#8DBFDB', '#DCC6DC', '#FFC3A8', '#FFA98E'], sea: ['#4FA3B4', '#27708E'], far: '#A39AC0', near: '#6E6C9C', silh: '#2A1846', stars: 0, win: 0.1, sun: 0.6 },
    { t: 0.7326, sky: ['#2A1057', '#6B1D7C', '#C92F7E', '#FF6F61', '#FFB765'], sea: ['#F0607A', '#3A145C'], far: '#6A2470', near: '#2B0F45', silh: '#12061F', stars: 0, win: 0.12, sun: 0.64 },
    { t: 0.7813, sky: ['#180A3E', '#3F1464', '#83206F', '#C9446C', '#F08A62'], sea: ['#A83A72', '#220C44'], far: '#4A1A62', near: '#220C3C', silh: '#0F051B', stars: 0.4, win: 0.7, sun: 0.86 },
    { t: 0.8333, sky: ['#07041A', '#120A35', '#241050', '#3B1A63', '#5A2A72'], sea: ['#33195C', '#0D0628'], far: '#2B1452', near: '#170A33', silh: '#090313', stars: 1, win: 1, sun: 1.25 },
    { t: 1, sky: ['#07041A', '#120A35', '#241050', '#3B1A63', '#5A2A72'], sea: ['#33195C', '#0D0628'], far: '#2B1452', near: '#170A33', silh: '#090313', stars: 1, win: 1, sun: 1.25 },
  ],
};

export const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
export const mix = (a: string, b: string, f: number) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`; };
export const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
export const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

// canvas.roundRect is missing before Chrome 99 / Safari 16: same path, drawn by hand.
export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[] = 0) {
  if (typeof c.roundRect === 'function') { c.roundRect(x, y, w, h, r); return; }
  const a = typeof r === 'number' ? [r, r, r, r] : r.length === 1 ? [r[0], r[0], r[0], r[0]] : r.length === 2 ? [r[0], r[1], r[0], r[1]] : r.length === 3 ? [r[0], r[1], r[2], r[1]] : r;
  const m = Math.min(w, h) / 2, tl = Math.min(a[0], m), tr = Math.min(a[1], m), br = Math.min(a[2], m), bl = Math.min(a[3], m);
  c.moveTo(x + tl, y); c.arcTo(x + w, y, x + w, y + h, tr); c.arcTo(x + w, y + h, x, y + h, br); c.arcTo(x, y + h, x, y, bl); c.arcTo(x, y, x + w, y, tl); c.closePath();
}

/* palette: one entry per time step. The sky and sea of all steps live in one atlas, one column each. */
export const STEPS = 97, SKY_H = 256, SEA_H = 32;
export interface Pal { far: string[]; near: string[]; silh: string[]; stars: Float32Array; win: Float32Array; sun: Float32Array; atlas: HTMLCanvasElement }
export function makePal(K: Key[]): Pal {
  const atlas = sheet(STEPS, SKY_H + SEA_H), x = atlas.getContext('2d')!;
  const P: Pal = { far: [], near: [], silh: [], stars: new Float32Array(STEPS), win: new Float32Array(STEPS), sun: new Float32Array(STEPS), atlas };
  for (let n = 0; n < STEPS; n++) {
    const t = n / (STEPS - 1); let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], f = clamp((t - a.t) / (b.t - a.t));
    const sk = x.createLinearGradient(0, 0, 0, SKY_H); a.sky.forEach((c, k) => sk.addColorStop(SKY_AT[k] / SKY_AT[4], mix(c, b.sky[k], f)));
    x.fillStyle = sk; x.fillRect(n, 0, 1, SKY_H);
    const se = x.createLinearGradient(0, SKY_H, 0, SKY_H + SEA_H); se.addColorStop(0, mix(a.sea[0], b.sea[0], f)); se.addColorStop(1, mix(a.sea[1], b.sea[1], f));
    x.fillStyle = se; x.fillRect(n, SKY_H, 1, SEA_H);
    P.far.push(mix(a.far, b.far, f)); P.near.push(mix(a.near, b.near, f)); P.silh.push(mix(a.silh, b.silh, f));
    P.stars[n] = lerp(a.stars, b.stars, f); P.win[n] = lerp(a.win, b.win, f); P.sun[n] = lerp(a.sun, b.sun, f);
  }
  return P;
}

/* sprites: radial shapes drawn once, then faded with globalAlpha */
export function radial(size: number, stops: [number, string][], disc: boolean) {
  const c = sheet(size, size), x = c.getContext('2d')!, h = c.width / 2, g = x.createRadialGradient(h, h, 0, h, h, h);
  stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g;
  if (disc) { x.beginPath(); x.arc(h, h, h, 0, 7); x.fill(); } else x.fillRect(0, 0, c.width, c.width);
  return c;
}
// Headlight cone, lit at the lamp end and fading toward the road. Local y 0 is 22 units above the lamp.
export function beam(s: number) {
  const w = 340 * s, hh = 82 * s, c = sheet(w, hh), x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(255,236,180,.5)'); g.addColorStop(1, 'rgba(255,236,180,0)'); x.fillStyle = g;
  x.scale(s, s); x.beginPath(); x.moveTo(0, 19); x.lineTo(340, 0); x.lineTo(340, 82); x.lineTo(0, 26); x.fill();
  return c;
}

export function palm(c: CanvasRenderingContext2D, x: number, y: number, h: number, lean: number, s: number, seed: number) {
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

export function drawJeepney(s: number) {
  const k = 2, cv = sheet(270 * s * k, 112 * s * k), c = cv.getContext('2d')!;
  c.scale(s * k, s * k);
  const box = (col: string, x: number, y: number, w: number, h: number, r: number | number[] = 0) => { c.fillStyle = col; c.beginPath(); rr(c, x, y, w, h, r); c.fill(); };
  box('#B9C3D6', 34, 5, 150, 3, 2); for (let x = 40; x < 184; x += 18) box('#B9C3D6', x, 6, 2.5, 10);      // roof rack
  box('#FF4F8B', 14, 14, 198, 9, [6, 8, 2, 2]);                                                               // roof
  box('#E9EDF5', 20, 23, 182, 62, [2, 2, 0, 6]); box('#E9EDF5', 198, 50, 56, 35, [4, 12, 4, 0]);              // body and hood
  box('#2A1038', 26, 27, 130, 22, 3);                                                                          // open side
  c.fillStyle = '#FFCF8A'; c.globalAlpha = 0.9; c.fillRect(27, 28, 128, 20); c.globalAlpha = 1;
  c.fillStyle = '#4B2350'; for (const x of [38, 60, 83, 104, 128]) { c.beginPath(); c.arc(x, 38, 5.4, 0, 7); c.fill(); c.beginPath(); rr(c, x - 8, 42, 16, 8, 5); c.fill(); }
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
