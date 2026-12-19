// Last trip home. Lazy chunk: loaded by trip-tab.ts when the tab opens. Nothing here runs before that.
// Two halves: the pure simulation (createRun, newSim, step: fixed step, no DOM) and the part that draws and listens.
import { $, $$, calm, gentle, phone, store } from './util';
import { KEYS, makePal, palm, drawJeepney, beam, radial, rng, rr, mix, type Pal, type Key } from './world-art';
import { stamp } from './route';

/* ---------- simulation ---------- */
export type Kind = 'pax' | 'pothole' | 'cone' | 'puddle';
export interface Item { kind: Kind; lane: number; t: number; d: number; i: number }
export interface Run { seed: number; items: Item[] }
export interface Sim { run: Run; t: number; pen: number; lane: number; from: number; ly: number; ez: number; buf: number; wob: number; grace: number; hits: number; got: number; mask: number; nx: number; fin: number; over: number; tilt: number; last: number }
export const SEEDS = [5, 17, 23, 41, 59, 83], LEN = 60, EASE = 0.16, DT = 1 / 120;
export const dist = (t: number) => 270 * t + 1.1 * t * t; // speed 270 at the start, about 400 units a second at 60 s (1000 units = the stage width)
export const cost = (a: number, b: number) => 0.3 * Math.abs(a - b) + 0.15; // seconds a careful player needs to go from lane a to lane b

export function createRun(seed: number): Run {
  const r = rng(seed * 7919 + 13), items: Item[] = [], KINDS: Kind[] = ['pothole', 'cone', 'puddle'];
  const pt: number[] = []; for (let i = 0; i < 8; i++) pt.push(4.6 + i * 6.2 + (r() - 0.5) * 1.6);
  let R = [false, true, false], tl = 0, t = 2.6, pi = 0, prev = 1;
  const reach = (at: number, B: boolean[]) => { const N = [false, false, false]; for (let b = 0; b < 3; b++) if (!B[b]) for (let a = 0; a < 3; a++) if (R[a] && at - tl >= cost(a, b)) N[b] = true; return N; };
  const add = (kind: Kind, lane: number, at: number, i = 0) => items.push({ kind, lane, t: at, d: dist(at), i });
  while (t < 57) {
    if (pi < 8 && t >= pt[pi] - 1.5) {
      const at = pt[pi], ok = reach(at, [false, false, false]), opts = [0, 1, 2].filter((l) => ok[l] && l !== prev), pool = opts.length ? opts : [0, 1, 2].filter((l) => ok[l]);
      const lane = pool[Math.floor(r() * pool.length)]; add('pax', lane, at, pi); R = [false, false, false]; R[lane] = true; tl = at; prev = lane; pi++; t = at + 0.8 + r() * 0.6; continue;
    }
    const two = r() < 0.4, free = Math.floor(r() * 3), B = [true, true, true]; B[free] = false;
    if (!two) { const one = Math.floor(r() * 3); B[0] = B[1] = B[2] = false; B[one] = true; }
    let N = reach(t, B);
    if (!N.some(Boolean)) { B[0] = B[1] = B[2] = false; B[Math.floor(r() * 3)] = true; N = reach(t, B); if (!N.some(Boolean)) { t += 0.5; continue; } }
    for (let l = 0; l < 3; l++) if (B[l]) add(KINDS[Math.floor(r() * 3)], l, t);
    R = N; tl = t; t += 1.15 + r() * 1.35;
  }
  items.sort((a, b) => a.t - b.t || a.lane - b.lane);
  return { seed, items };
}
export const newSim = (run: Run): Sim => ({ run, t: 0, pen: 0, lane: 1, from: 1, ly: 1, ez: EASE, buf: 0, wob: 0, grace: 0, hits: 0, got: 0, mask: 0, nx: 0, fin: 0, over: 0, tilt: 0, last: -1 });
export const left = (s: Sim) => Math.max(0, LEN - s.t - s.pen);
export const score = (s: Sim) => s.got * 100 + (s.over === 2 ? Math.round(left(s)) * 5 : 0);
const press = (s: Sim, dir: number) => { const to = Math.max(0, Math.min(2, s.lane + dir)); if (to !== s.lane) { s.from = s.ly; s.lane = to; s.ez = 0; } };
// dir: -1 up a lane, 1 down a lane, 0 nothing. Nothing is allocated here.
export function step(s: Sim, dt: number, dir: number) {
  if (s.over) return;
  s.t += dt;
  if (dir) { if (s.ez >= EASE) press(s, dir); else s.buf = dir; }
  const was = s.ly;
  if (s.ez < EASE) { s.ez += dt; const k = Math.min(1, s.ez / EASE); s.ly = s.from + (s.lane - s.from) * (1 - (1 - k) ** 3); if (k >= 1) { s.ez = EASE; s.ly = s.lane; if (s.buf) { const b = s.buf; s.buf = 0; press(s, b); } } }
  const v = (s.ly - was) / dt; s.tilt += (Math.max(-0.07, Math.min(0.07, v * 0.012)) - s.tilt) * Math.min(1, dt * 18);
  if (s.wob > 0) s.wob = Math.max(0, s.wob - dt); if (s.grace > 0) s.grace = Math.max(0, s.grace - dt);
  const it = s.run.items;
  while (s.nx < it.length && it[s.nx].t <= s.t) {
    const o = it[s.nx++]; if (Math.abs(s.ly - o.lane) >= 0.55) continue;
    if (o.kind === 'pax') { s.got++; s.mask |= 1 << o.i; s.last = o.i; if (s.got === 8) s.fin = 1.4; }
    else if (s.grace <= 0 && !s.fin) { s.hits++; s.pen += 2; s.wob = 0.7; s.grace = 1.1; }
  }
  if (s.fin > 0) { s.fin -= dt; if (s.fin <= 0) s.over = 2; } else if (s.t + s.pen >= LEN) s.over = 1;
}

/* ---------- the part you see ---------- */
const CSS = `.tw{position:relative}.tg{display:grid;gap:.7rem}.tv{position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#12061F;border:1px solid var(--rule);outline:0;touch-action:pan-y;-webkit-user-select:none;user-select:none}
.tg.on .tv{touch-action:none}.tv canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.th{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.55rem .75rem 1.1rem;color:#FFF3E6;pointer-events:none;background:linear-gradient(#12061Fc4,#12061F00)}
.seats{display:flex;gap:.28rem}.seats i{display:block;width:15px;height:17px;border-radius:6px 6px 3px 3px;border:2px solid #FFF3E6a6;box-sizing:border-box}.seats i.f{background:var(--c,#FF6C9E);border-color:var(--c,#FF6C9E)}
.clk{font:900 1.75rem/1 var(--head);font-variant-numeric:tabular-nums;color:#FFF3E6;text-shadow:0 1px 6px #12061F}.clk.w{color:#FFB04A}.clk.w.z{color:#FF6C9E}
.pen{position:absolute;right:.8rem;top:2.6rem;font:900 1.1rem var(--head);color:#FF93B7;opacity:0;text-shadow:0 1px 5px #12061F}
.tc{position:absolute;left:50%;top:3rem;transform:translateX(-50%);width:max-content;max-width:min(30rem,90%);padding:.4rem .8rem .5rem;border-radius:14px;border:2px solid #FF6C9E;background:#12061Fe8;color:#FFF3E6;font-size:.95rem;line-height:1.3;pointer-events:none;opacity:0;transition:opacity .25s}.tc.s{opacity:1}.tc b{display:block;color:#FFB04A;font-family:var(--head);font-size:1.02rem}
.to{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;padding:.8rem;text-align:center;color:#FFF3E6;background:#12061Fb8}.to[hidden]{display:none}.to.p{background:#12061F78}
.tt{font:900 clamp(1.3rem,4.5vw,2.1rem)/1.1 var(--head)}.tn{font-size:.95rem;max-width:30rem;color:#E2D4EC}.to .row{justify-content:center}.to .tip{display:flex;align-items:center;gap:.2rem;font-size:.9rem;color:#E2D4EC}.to .tip button{width:44px;height:44px;border:0;background:none;color:inherit;font-size:1.3rem;cursor:pointer}
.tk{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}.tk .row{grid-column:1/-1}.tpad{min-height:72px;flex-direction:column;gap:0;line-height:1.1;font-size:1rem;touch-action:none}.tpad b{font-size:1.6rem}
.tk .chip[hidden]{display:none}.tsr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.fill{position:fixed;inset:0;z-index:50;background:#0E0418;padding:.5rem max(.5rem,env(safe-area-inset-right)) .5rem max(.5rem,env(safe-area-inset-left));gap:.5rem;grid-template-columns:104px 1fr 104px;grid-template-rows:auto auto minmax(0,1fr);grid-template-areas:"sd v ps" "fs v ex" "up v dn";touch-action:none;box-sizing:border-box}
.fill .tv{grid-area:v;aspect-ratio:auto;min-height:0;height:100%}.fill .tk{display:contents}.fill .tk .row{display:contents}.fill .tpad{min-height:0;height:100%;padding:0 .3rem}.fill .up{grid-area:up}.fill .dn{grid-area:dn}.fill .sd{grid-area:sd}.fill .ps{grid-area:ps}.fill .ex{grid-area:ex}.fill .fs{grid-area:fs}.fill .chip{padding:0 .4rem;font-size:.85rem;white-space:normal;line-height:1.1;text-align:center}
.fill .th{padding-top:.4rem}.fill .tt{font-size:1.3rem}.fill .to{gap:.35rem}.fill .hint{display:none}
.tg:not(.fill) .ex{display:none}.tg.idle .ps,.tg.idle .tpad{opacity:.55}
@media (min-width:700px) and (min-height:500px){.tg:not(.fill) .tv{max-height:50vh}.tg:not(.fill) .tk{grid-template-columns:9rem 9rem 1fr;align-items:center}.tg:not(.fill) .tk .row{grid-column:auto;margin:0}.tg:not(.fill) .tpad{min-height:56px}.seats i{width:20px;height:22px}}
@media (max-height:499px){.tg:not(.fill) .tv{max-height:44vh}.tg.idle :is(.tpad,.tt,.hint){display:none}}
@media (max-width:699px) and (min-height:500px){.tv{aspect-ratio:4/3.1}.clk{font-size:1.5rem}.tc{font-size:.85rem;top:2.7rem}.tt{font-size:1.35rem}.tn{font-size:.88rem}}`;

const DASH = [9, 5], SOLID: number[] = [];
const NAMES = ['#FF6C9E', '#FFB04A', '#2FD9C8', '#FFF3E6'], SKIN = '#F6CBA6', HAIR = '#2A1038';
type FsHost = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

export function mount(host: HTMLElement) {
  if (host.dataset.ready) return; host.dataset.ready = '1';
  const R = document.documentElement, skills: { n: string; t: string }[] = JSON.parse(host.dataset.skills || '[]');
  const fsEl = () => document.fullscreenElement || (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement;
  const st0 = document.createElement('style'); st0.textContent = CSS; document.head.append(st0);
  host.querySelector('.tposter')?.remove();
  const bestKey = 'trip-best';
  host.insertAdjacentHTML('beforeend', `<div class="tw"><div class="tg idle" id="trip-root"><div class="tv" tabindex="-1"><canvas role="img" aria-label="A jeepney driving along a three lane boulevard at dusk, with people waiting to be picked up"></canvas>
<div class="th"><div class="seats" aria-hidden="true">${'<i></i>'.repeat(8)}</div><b class="clk" aria-hidden="true">1:00</b></div><b class="pen" aria-hidden="true">-2 s</b><div class="tc" aria-hidden="true"><b></b><span></span></div><div class="to"></div><p class="tsr" role="status" aria-live="polite"></p></div>
<div class="tk"><button class="btn tpad up" type="button"><b aria-hidden="true">▲</b><span>Lane up</span></button><button class="btn tpad dn" type="button"><b aria-hidden="true">▼</b><span>Lane down</span></button>
<div class="row"><button class="chip ps" type="button">Pause</button><button class="chip sd" type="button" aria-pressed="false">Sound off</button><button class="chip fs" type="button">Play full screen</button><button class="chip ex" type="button">Exit</button></div></div></div></div>`);
  const root = $('#trip-root')! as FsHost, wrap = root.parentElement!, tv = $('.tv', root)!, cv = $<HTMLCanvasElement>('canvas', root)!, c = cv.getContext('2d', { alpha: false })!, seats = $$('.seats i', root), clk = $('.clk', root)!, pen = $('.pen', root)!, cap = $('.tc', root)!, ov = $('.to', root)!, sr = $('.tsr', root)!;
  const bUp = $<HTMLButtonElement>('.up', root)!, bDn = $<HTMLButtonElement>('.dn', root)!, bPs = $<HTMLButtonElement>('.ps', root)!, bSd = $<HTMLButtonElement>('.sd', root)!, bFs = $<HTMLButtonElement>('.fs', root)!, bEx = $<HTMLButtonElement>('.ex', root)!;
  if (!(root.requestFullscreen || root.webkitRequestFullscreen)) bFs.hidden = true;
  seats.forEach((s, i) => s.style.setProperty('--c', NAMES[i % 4]));

  let st: 'idle' | 'run' | 'pause' | 'end' = 'idle', S = newSim(createRun(SEEDS[0])), run = S.run, raf = 0, last = 0, acc = 0, want = 0, mul = 1, lastDraw = 0, capUntil = 0, sec = -1;
  let W = 0, H = 0, D = 1, rt = 0, rb = 0, lh = 0, js = 1, fx = 0, hz = 0, K: Key, pal: Pal, pn = 0, theme = '', built = false, skyC: HTMLCanvasElement, farC: HTMLCanvasElement, midC: HTMLCanvasElement, gndC: HTMLCanvasElement, jeepC: HTMLCanvasElement, beamC: HTMLCanvasElement;
  let PF = 0, PM = 0, hf = 0, hm = 0, my0 = 0;
  const pals = new Map<string, Pal>();
  // dust and pop live in fixed arrays
  const NP = 28, px = new Float32Array(NP), py = new Float32Array(NP), pvx = new Float32Array(NP), pvy = new Float32Array(NP), pl = new Float32Array(NP); let pk = 0, popT = 0, popX = 0, popY = 0, flashT = 0, wp = false;

  /* world canvas: paused while the game runs, resumed on every way out */
  const wpause = () => { if (!wp) { wp = true; document.dispatchEvent(new Event('world:pause')); } };
  const wres = () => { if (wp) { wp = false; document.dispatchEvent(new Event('world:resume')); } };
  addEventListener('pagehide', wres);

  /* sound: off by default, beeps in the horn's style, off again on pause */
  let ac: AudioContext | null = null, snd = false;
  const beep = (f: number[], at: number, len: number, type: OscillatorType = 'triangle') => {
    if (!ac) return; const o = ac.createGain(); o.gain.setValueAtTime(0.0001, at); o.gain.exponentialRampToValueAtTime(0.09, at + 0.02); o.gain.exponentialRampToValueAtTime(0.0001, at + len);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; o.connect(lp); lp.connect(ac.destination);
    f.forEach((q) => { const s = ac!.createOscillator(); s.type = type; s.frequency.value = q; s.connect(o); s.start(at); s.stop(at + len + 0.02); });
  };
  const sfx = (k: 'pick' | 'hit' | 'win') => { if (!snd || !ac) return; try { const t = ac.currentTime + 0.01; if (k === 'pick') { beep([392], t, 0.11); beep([587], t + 0.09, 0.16); } else if (k === 'hit') beep([110, 98], t, 0.22, 'square'); else { beep([392, 494], t, 0.2); beep([494, 587], t + 0.22, 0.2); beep([587, 784], t + 0.44, 0.4); } } catch { /* no sound is fine */ } };
  const soundLabel = () => { bSd.textContent = snd ? 'Sound on' : 'Sound off'; bSd.setAttribute('aria-pressed', String(snd)); };
  const setSound = (on: boolean) => {
    snd = on;
    if (on && !ac) { try { const A = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (A) ac = new A(); } catch { ac = null; } if (!ac) snd = false; }
    try { if (ac && snd && ac.state === 'suspended') ac.resume(); if (ac && !snd && ac.state === 'running') ac.suspend(); } catch { /* ignore */ }
    soundLabel();
  };
  const buzz = () => { if (!calm() && !gentle() && navigator.vibrate) try { navigator.vibrate(18); } catch { /* ignore */ } };

  /* ---- artwork, built once per size and sky ---- */
  const mk = (w: number, h: number) => { const x = document.createElement('canvas'); x.width = Math.ceil(w * D); x.height = Math.ceil(h * D); const g = x.getContext('2d')!; g.scale(D, D); return [x, g] as const; };
  const wrapDraw = (P: number, x: number, f: (x: number) => void) => { f(x); if (x < 120) f(x + P); if (x > P - 120) f(x - P); };
  function build(): boolean {
    const b = tv.getBoundingClientRect(), w = Math.round(b.width), h = Math.round(b.height); if (w < 80 || h < 60) return false;
    W = w; H = h; D = R.dataset.quality === 'low' ? 1 : Math.min(devicePixelRatio || 1, 1.75); cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    hz = H * 0.34; rt = H * 0.54; rb = H * 0.985; lh = (rb - rt) / 3; js = (1.12 * lh) / 107; fx = W * 0.4;
    theme = R.dataset.theme === 'day' ? 'day' : 'sunset'; const KS = KEYS[theme]; K = KS[theme === 'day' ? 0 : 1]; pn = theme === 'day' ? 0 : 29;
    pal = pals.get(theme) ?? (pals.set(theme, makePal(KS)), pals.get(theme)!);
    const day = theme === 'day', lit = K.win > 0.3, r = rng(11), q = H / 400;
    // sky, sun, bay
    let [x, g] = mk(W, rt); skyC = x;
    g.drawImage(pal.atlas, pn, 0, 1, 256, 0, 0, W, hz + 2);
    if (K.stars > 0.1) { g.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { g.globalAlpha = K.stars * (0.4 + r() * 0.5); g.fillRect(r() * W, r() * hz * 0.7, 1.4, 1.4); } g.globalAlpha = 1; }
    const sx = W * 0.72, sr = Math.min(W, H) * 0.12; g.drawImage(radial(256, [[0, 'rgba(255,214,150,.6)'], [1, 'rgba(255,214,150,0)']], false), sx - sr * 3.2, hz - sr * 3.2 - H * 0.02, sr * 6.4, sr * 6.4);
    g.drawImage(radial(128, [[0, '#FFF1CC'], [1, day ? '#FFD9A8' : '#FFB765']], true), sx - sr, hz - sr * 1.35, sr * 2, sr * 2);
    g.drawImage(pal.atlas, pn, 256, 1, 32, 0, hz, W, rt - hz);
    g.fillStyle = day ? '#FFF3E6' : '#FFDC9E'; for (let i = 0; i < 9; i++) { g.globalAlpha = 0.55 - i * 0.04; g.fillRect(sx - (10 + i * 7) * q + Math.sin(i * 2.1) * 6, hz + 4 + i * ((rt - hz - 14) / 9), (20 + i * 14) * q, Math.max(1.4, H / 220)); } g.globalAlpha = 1;
    // skyline across the bay
    PF = W * 1.5; hf = H * 0.24; [x, g] = mk(PF, hf); farC = x;
    for (let row = 0; row < 2; row++) {
      const r0 = rng(31 + row); g.fillStyle = row ? K.near : K.far; const by = hf - (row ? 0 : H * 0.012);
      for (let bx = -10; bx < PF;) {
        const bw = (14 + r0() * 30) * q, bh = (0.2 + r0() * (row ? 0.4 : 0.7)) * hf * (row ? 0.62 : 1); g.fillRect(bx, by - bh, bw, bh + 2);
        if (lit && row) { g.fillStyle = '#FFD27A'; g.globalAlpha = 0.5 * K.win; for (let wy = by - bh + 5; wy < by - 5; wy += 6 * q) for (let wx = bx + 3; wx < bx + bw - 4; wx += 6 * q) if (r0() < 0.35) g.fillRect(wx, wy, 2, 2.5); g.globalAlpha = 1; g.fillStyle = K.near; }
        bx += bw + r0() * 4;
      }
    }
    // palms and lamps on the boulevard edge
    PM = W * 1.6; hm = H * 0.5; my0 = rt - hm + H * 0.02; [x, g] = mk(PM, hm);
    const lamp = radial(64, [[0, 'rgba(255,226,160,.95)'], [1, 'rgba(255,226,160,0)']], false), base = hm - H * 0.012, pr = rng(5);
    g.fillStyle = K.silh; g.strokeStyle = K.silh;
    for (let i = 0; i < 5; i++) { const ph = H * (0.3 + pr() * 0.1), p0 = (i + 0.3 + pr() * 0.3) * (PM / 5), lean = (pr() - 0.5) * 40 * q; wrapDraw(PM, p0, (xx) => palm(g, xx, base, ph, lean, ph / 340, 9 + i)); }
    for (let i = 0; i < 4; i++) { const lx = (i + 0.62) * (PM / 4), ph = H * 0.2; wrapDraw(PM, lx, (xx) => { g.fillStyle = K.silh; g.fillRect(xx - 1.5, base - ph, 3, ph); g.fillRect(xx - 1.5, base - ph, H * 0.04, 3); if (lit) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, K.win); g.drawImage(lamp, xx + H * 0.04 - 18, base - ph - 14, 36, 36); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } }); }
    midC = x;
    // pavement, asphalt, painted lane edges
    const o = H * 0.05; [x, g] = mk(W, H - rt + o); gndC = x; let gr = g.createLinearGradient(0, 0, 0, o); gr.addColorStop(0, mix(K.silh, K.near, 0.3)); gr.addColorStop(1, mix(K.near, K.silh, 0.4)); g.fillStyle = gr; g.fillRect(0, 0, W, o + 1);
    g.fillStyle = K.silh; g.fillRect(0, o * 0.1, W, 3);
    gr = g.createLinearGradient(0, o, 0, H - rt + o); gr.addColorStop(0, day ? '#68668C' : '#33195A'); gr.addColorStop(1, day ? '#4A4670' : '#1D0C35'); g.fillStyle = gr; g.fillRect(0, o, W, H - rt);
    g.fillStyle = day ? '#FFF3E6' : '#FFD59A'; g.globalAlpha = 0.5; g.fillRect(0, o + 1, W, 2); g.fillRect(0, o + (rb - rt) - 1, W, 2); g.globalAlpha = 0.35; g.fillStyle = day ? '#8F8CB4' : '#4B2A78'; for (let i = 0; i < 160; i++) g.fillRect(r() * W, o + r() * (rb - rt), 1.5 + r() * 2.5, 1); g.globalAlpha = 1;
    jeepC = drawJeepney(js); beamC = beam(js * 0.9 * D);
    return (built = true);
  }

  /* ---- one picture ---- */
  function person(x: number, yf: number, u: number, i: number, now: number) {
    const bob = Math.sin(now * 0.006 + i * 1.7) * 1.5 * u, wav = Math.sin(now * 0.011 + i) * 4 * u, col = NAMES[i % 4];
    c.globalAlpha = 0.3 + 0.1 * Math.sin(now * 0.005 + i); c.fillStyle = '#FF6C9E'; c.beginPath(); c.ellipse(x, yf + u, 17 * u, 4.5 * u, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#12061F'; c.fillRect(x - 5.5 * u, yf - 11 * u + bob, 4 * u, 11 * u); c.fillRect(x + 1.5 * u, yf - 11 * u + bob, 4 * u, 11 * u);
    c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 4.2 * u; c.beginPath(); c.moveTo(x + 4 * u, yf - 31 * u + bob); c.lineTo(x + 12 * u, yf - 46 * u + bob + wav * 0.5); c.stroke(); // raised arm
    c.fillStyle = col; c.beginPath(); rr(c, x - 8 * u, yf - 38 * u + bob, 16 * u, 28 * u, 7 * u); c.fill();
    c.fillStyle = SKIN; c.beginPath(); c.arc(x + 12.3 * u, yf - 49 * u + bob + wav * 0.5, 3.4 * u, 0, 7); c.fill(); c.beginPath(); c.arc(x, yf - 45 * u + bob, 7.4 * u, 0, 7); c.fill();
    c.fillStyle = HAIR; c.beginPath(); c.arc(x, yf - 46 * u + bob, 7.6 * u, Math.PI, 0); c.fill();
  }
  function thing(o: Item, x: number, now: number) {
    const u = js * 1.2 * (0.92 + 0.04 * o.lane), yf = rt + (o.lane + 0.5) * lh + lh * 0.2;
    if (o.kind === 'pax') { if (!((S.mask >> o.i) & 1)) person(x, yf, u, o.i, now); return; }
    if (o.kind === 'pothole') { c.fillStyle = '#0B0415'; c.globalAlpha = 0.9; c.beginPath(); c.ellipse(x, yf, 30 * u, 8 * u, 0, 0, 7); c.fill(); c.globalAlpha = 0.75; c.strokeStyle = '#FFB04A'; c.lineWidth = 2.4 * u; c.setLineDash(DASH); c.beginPath(); c.ellipse(x, yf, 34 * u, 10 * u, 0, 0, 7); c.stroke(); c.setLineDash(SOLID); c.globalAlpha = 0.5; c.strokeStyle = '#8A6BB8'; c.lineWidth = 2 * u; c.beginPath(); c.ellipse(x, yf + 2 * u, 22 * u, 4 * u, 0, 0.2, 2.9); c.stroke(); c.globalAlpha = 1; return; }
    if (o.kind === 'puddle') { c.fillStyle = theme === 'day' ? '#2F9DB0' : '#3F7FC4'; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, yf, 38 * u, 9 * u, 0, 0, 7); c.fill(); c.globalAlpha = 0.5; c.strokeStyle = '#FFF3E6'; c.lineWidth = 1.4 * u; const k = (now * 0.0012 + o.d) % 1; c.beginPath(); c.ellipse(x - 6 * u, yf, (8 + k * 18) * u, (2 + k * 4) * u, 0, 0, 7); c.stroke(); c.globalAlpha = 0.35; c.fillStyle = '#FFF3E6'; c.beginPath(); c.ellipse(x + 10 * u, yf - 2 * u, 12 * u, 2.2 * u, 0, 0, 7); c.fill(); c.globalAlpha = 1; return; }
    c.globalAlpha = 0.4; c.fillStyle = '#0B0415'; c.beginPath(); c.ellipse(x, yf + 2 * u, 15 * u, 4 * u, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#C9532A'; c.fillRect(x - 13 * u, yf - 3 * u, 26 * u, 5 * u); c.fillStyle = '#FF7A3D'; c.beginPath(); c.moveTo(x - 9 * u, yf - 3 * u); c.lineTo(x - 3 * u, yf - 36 * u); c.lineTo(x + 3 * u, yf - 36 * u); c.lineTo(x + 9 * u, yf - 3 * u); c.fill();
    c.fillStyle = '#FFF3E6'; c.beginPath(); c.moveTo(x - 6.4 * u, yf - 15 * u); c.lineTo(x - 4.5 * u, yf - 24 * u); c.lineTo(x + 4.5 * u, yf - 24 * u); c.lineTo(x + 6.4 * u, yf - 15 * u); c.fill();
  }
  function jeepney(now: number, so: number) {
    const ly = S.ly, g = 0.92 + 0.04 * ly, ww = 270 * js * g, hh = 112 * js * g, wob = gentle() ? 0 : S.wob, yf = rt + (ly + 0.5) * lh + lh * 0.32;
    const oy = wob > 0 ? Math.sin(wob * 44) * wob * 5 * js : 0, rot = (gentle() ? 0 : S.tilt) + (wob > 0 ? Math.sin(wob * 31) * wob * 0.06 : 0), bump = st === 'run' && !S.over ? Math.sin(now * 0.021) * 0.7 * js : 0;
    c.globalAlpha = 0.4; c.fillStyle = '#0B0415'; c.beginPath(); c.ellipse(fx - 120 * js * g, yf + 2 * js, 118 * js * g, 7 * js, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    if (K.win > 0.3) { c.globalAlpha = Math.min(1, K.win) * 0.9; c.drawImage(beamC, fx - 8 * js * g, yf - 50 * js * g + oy - 22 * js, 340 * js * 0.9, 82 * js * 0.9); c.globalAlpha = 1; }
    c.save(); c.translate(fx - 130 * js * g, yf); c.rotate(rot); c.translate(0, oy + bump);
    c.drawImage(jeepC, -130 * js * g, -107 * js * g, ww, hh);
    const sp = so / (15 * js * g), r0 = 15 * js * g;
    for (let i = 0; i < 2; i++) { c.save(); c.translate((i ? 92 : -72) * js * g, -r0); c.rotate(sp); c.fillStyle = '#05020A'; c.beginPath(); c.arc(0, 0, r0, 0, 7); c.fill(); c.fillStyle = '#D6DDEC'; c.beginPath(); c.arc(0, 0, r0 * 0.53, 0, 7); c.fill(); c.fillStyle = '#6B1D7C'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(Math.cos(k * 1.2566) * r0 * 0.3, Math.sin(k * 1.2566) * r0 * 0.3, r0 * 0.1, 0, 7); c.fill(); } c.restore(); }
    c.restore();
  }
  function draw(now: number) {
    if (!built) return; const tt = st === 'idle' ? 3.4 : S.t, sNow = dist(tt), so = sNow * (W / 1000);
    c.setTransform(D, 0, 0, D, 0, 0); c.drawImage(skyC, 0, 0, W, rt);
    let o = -((so * 0.035) % PF); for (let xx = o; xx < W; xx += PF) c.drawImage(farC, xx, hz - hf + 3, PF, hf);
    o = -((so * 0.3) % PM); for (let xx = o; xx < W; xx += PM) c.drawImage(midC, xx, my0, PM, hm);
    c.drawImage(gndC, 0, rt - H * 0.05, W, H - rt + H * 0.05);
    c.fillStyle = theme === 'day' ? '#FFF3E6' : '#FFD59A'; c.globalAlpha = 0.55; const P = lh * 2.1, dw = P * 0.5, dh = Math.max(2, H / 180);
    for (let l = 1; l < 3; l++) { const y = rt + l * lh - 1; for (let xx = -((so % P) + P) % P - P; xx < W; xx += P) c.fillRect(xx, y, dw, dh); } c.globalAlpha = 1;
    const cw = lh * 0.55; for (let xx = -(((so) % (cw * 2)) + cw * 2); xx < W; xx += cw * 2) { c.fillStyle = '#FF4F8B'; c.fillRect(xx, rb + 2, cw, H - rb); c.fillStyle = '#FFF3E6'; c.fillRect(xx + cw, rb + 2, cw, H - rb); }
    const items = run.items, kx = W / 1000, lane = Math.round(S.ly), lim = W + 80 + 135 * js;
    for (let l = 0; l < 3; l++) {
      for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.lane !== l) continue; const x = fx - (it.kind === 'pax' ? 135 * js : 0) + (it.d - sNow) * kx; if (x > lim) break; if (x < -80) continue; thing(it, x, now); }
      if (l === lane) jeepney(now, so);
    }
    c.fillStyle = '#E2D4EC'; for (let i = 0; i < NP; i++) if (pl[i] > 0) { c.globalAlpha = Math.min(0.55, pl[i]); c.beginPath(); c.arc(px[i], py[i], (1 - pl[i]) * 7 * js + 2 * js, 0, 7); c.fill(); } c.globalAlpha = 1;
    if (popT > 0) { const k = 1 - popT / 0.45, r1 = (14 + k * 34) * js; c.strokeStyle = '#FFB04A'; c.lineWidth = 3 * js; c.globalAlpha = 1 - k; c.beginPath(); c.arc(popX, popY, (10 + k * 30) * js, 0, 7); c.stroke(); for (let a = 0; a < 6; a++) { const an = a * 1.047 + 0.3; c.beginPath(); c.moveTo(popX + Math.cos(an) * r1, popY + Math.sin(an) * r1 * 0.8); c.lineTo(popX + Math.cos(an) * (r1 + 7 * js), popY + Math.sin(an) * (r1 + 7 * js) * 0.8); c.stroke(); } c.globalAlpha = 1; }
    if (flashT > 0) { c.fillStyle = '#FF3D6E'; c.globalAlpha = flashT * 0.5; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const lf = left(S); if (st === 'run' && lf <= 10 && lf > 0) { c.fillStyle = '#FFB04A'; c.globalAlpha = 0.07 + 0.05 * Math.sin(now * 0.008); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }

  /* ---- states and overlay ---- */
  const bestNow = () => +(store.get(bestKey) ?? 0) || 0;
  const mkBtn = (cls: string, txt: string, fn: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.addEventListener('click', fn); return b; };
  const say = (t: string) => { sr.textContent = t; };
  function setOv(kind: 'idle' | 'pause' | 'end' | '') {
    ov.replaceChildren(); ov.hidden = !kind; ov.classList.toggle('p', kind === 'pause'); if (!kind) return;
    const el = (tag: string, cls: string, txt: string) => { const e = document.createElement(tag); e.className = cls; e.textContent = txt; ov.append(e); return e; };
    const row = document.createElement('div'); row.className = 'row';
    if (kind === 'idle') {
      el('p', 'tt', calm() ? 'The game needs Motion on.' : 'Last trip home'); if (!calm()) { el('p', 'tn hint', 'Arrows or W and S change lane. Swipe or use the big buttons. P pauses.'); row.append(mkBtn('btn st', 'Start', start)); }
      if (bestNow()) el('p', 'tn', `Best on this device: ${bestNow()}`);
      if (!calm() && phone.matches && matchMedia('(orientation:portrait)').matches && !store.get('trip-turn')) { const t = el('p', 'tip', 'Turn your phone sideways for a bigger view.'); const x = mkBtn('', '×', () => { store.set('trip-turn', '1'); t.remove(); }); x.setAttribute('aria-label', 'Close tip'); t.append(x); }
    } else if (kind === 'pause') { el('p', 'tt', 'Paused'); row.append(mkBtn('btn rs', 'Resume', resume), mkBtn('chip qt', 'Exit', toIdle)); }
    else {
      const won = S.got === 8; el('p', 'tt', won ? 'Full load. Everybody’s home.' : 'Out of time.'); el('p', 'tn', `Skills collected: ${S.got} of 8. Score ${score(S)}.`); el('p', 'tn', `Best on this device: ${bestNow()}`);
      row.append(mkBtn('btn pa', 'Play again', start)); const a = document.createElement('a'); a.className = 'chip'; a.href = '#skills'; a.textContent = 'See all my skills'; a.addEventListener('click', toIdle); row.append(a, mkBtn('chip qt', 'Exit', toIdle));
    }
    ov.append(row);
  }
  const focusOv = () => { const b = $<HTMLElement>('.btn', ov); if (b && !ov.hidden) b.focus({ preventScroll: true }); };
  const clockTxt = () => { const l = Math.ceil(left(S)); if (l === sec) return; sec = l; clk.textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; clk.classList.toggle('w', l <= 10 && st === 'run'); clk.classList.toggle('z', l <= 5 && st === 'run'); };
  function fillMode() {
    const land = matchMedia('(max-height:499px) and (min-width:600px)').matches, on = st !== 'idle' && (land || fsEl() === root), was = root.classList.contains('fill');
    bFs.textContent = fsEl() === root ? 'Leave full screen' : 'Play full screen';
    if (on === was) return;
    if (on) { wrap.style.minHeight = wrap.offsetHeight + 'px'; root.classList.add('fill'); } else { root.classList.remove('fill'); wrap.style.minHeight = ''; }
    if (built) resize();
  }
  function setSt(n: typeof st) {
    st = n; root.classList.toggle('idle', n === 'idle'); root.classList.toggle('on', n === 'run');
    bPs.textContent = n === 'pause' ? 'Resume' : 'Pause'; bPs.disabled = n === 'idle' || n === 'end'; bUp.disabled = bDn.disabled = n !== 'run';
    if (n === 'run') wpause(); else wres(); fillMode();
  }
  const seatsOn = () => seats.forEach((s, i) => s.classList.toggle('f', !!((S.mask >> i) & 1)));
  function start() {
    if (calm()) return; if (!built && !build()) return;
    const idx = (+(store.get('trip-seed') ?? -1) + 1) % SEEDS.length; store.set('trip-seed', String(idx)); run = createRun(SEEDS[idx]); S = newSim(run); sec = -1; acc = 0; last = 0; want = 0; pk = 0; pl.fill(0); popT = flashT = 0; capUntil = 0;
    setOv(''); setSt('run'); seatsOn(); clockTxt(); cap.classList.remove('s'); observe(true); tv.focus({ preventScroll: true }); wake();
    const b = root.getBoundingClientRect(); if (b.top < 0 || b.bottom > innerHeight) root.scrollIntoView({ block: 'nearest' });
    say('Go.');
  }
  function pause() { if (st !== 'run') return; setSt('pause'); setSound(false); setOv('pause'); focusOv(); draw(performance.now()); }
  function resume() { if (st !== 'pause') return; setOv(''); setSt('run'); last = 0; acc = 0; tv.focus({ preventScroll: true }); wake(); }
  function toIdle() { observe(false); S = newSim(createRun(SEEDS[0])); run = S.run; sec = -1; setSt('idle'); setSound(false); setOv('idle'); seatsOn(); clockTxt(); cap.classList.remove('s'); redraw(); }
  function finish() {
    observe(false); const won = S.got === 8, sc = score(S); if (sc > bestNow()) store.set(bestKey, String(sc));
    setSt('end'); setOv('end'); cap.classList.remove('s'); draw(performance.now()); focusOv();
    say(won ? 'Full load. Everybody’s home.' : `Out of time. Skills collected: ${S.got} of 8.`);
    if (won) { sfx('win'); document.dispatchEvent(new Event('world:party')); stamp('play'); }
  }
  const redraw = () => { if (built) draw(performance.now()); };

  /* ---- the loop ---- */
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now: number) {
    raf = 0; if (st !== 'run') return;
    try {
      if (R.dataset.quality === 'low' && last && now - lastDraw < 30) { raf = requestAnimationFrame(loop); return; }
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now; lastDraw = now; acc += dt * mul;
      const mx = Math.ceil((0.1 * mul) / DT) + 2, h0 = S.hits, g0 = S.got; let n = 0;
      while (acc >= DT && n < mx) { step(S, DT, want); want = 0; acc -= DT; n++; if (S.over) break; } if (n >= mx) acc = 0;
      if (S.hits !== h0) onHit(); if (S.got !== g0) onPick();
      if (flashT > 0) flashT = Math.max(0, flashT - dt); if (popT > 0) popT = Math.max(0, popT - dt);
      for (let i = 0; i < NP; i++) if (pl[i] > 0) { pl[i] -= dt * 1.6; px[i] += pvx[i] * dt; py[i] += pvy[i] * dt; pvy[i] += 18 * dt; }
      if (capUntil && S.t > capUntil) { capUntil = 0; cap.classList.remove('s'); }
      clockTxt(); draw(now);
      if (S.over) { finish(); return; }
      raf = requestAnimationFrame(loop);
    } catch (e) { toIdle(); throw e; }
  }
  function onHit() {
    flashT = 0.4; sfx('hit'); buzz(); say('Minus 2 seconds.'); if (!calm()) pen.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: 950 });
    const yf = rt + (S.ly + 0.5) * lh + lh * 0.32; for (let k = 0; k < (R.dataset.quality === 'low' ? 5 : 11); k++) { const i = pk++ % NP; px[i] = fx - 6 * js + Math.random() * 10 * js; py[i] = yf - 4 * js; pvx[i] = -60 - Math.random() * 120; pvy[i] = -30 - Math.random() * 50; pl[i] = 0.6 + Math.random() * 0.5; }
  }
  function onPick() {
    const s = skills[S.last]; seats.forEach((e, k) => { if (((S.mask >> k) & 1) && !e.classList.contains('f')) { e.classList.add('f'); e.animate([{ transform: 'scale(1.9)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' }); } });
    popT = 0.45; popX = fx - 135 * js; popY = rt + (S.lane + 0.5) * lh - lh * 0.1; sfx('pick'); buzz();
    if (s) { cap.firstElementChild!.textContent = s.n; cap.lastElementChild!.textContent = s.t; cap.classList.add('s'); capUntil = S.t + 2.5; say(`${s.n}. ${s.t}`); }
  }

  /* ---- input ---- */
  const lane = (d: number) => { if (st === 'run') want = d; };
  let tapped = false;
  for (const [b, d] of [[bUp, -1], [bDn, 1]] as [HTMLButtonElement, number][]) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); tapped = true; lane(d); }); b.addEventListener('pointercancel', () => { tapped = false; }); b.addEventListener('pointerleave', () => { tapped = false; }); b.addEventListener('click', () => { if (tapped) tapped = false; else lane(d); }); }
  bPs.addEventListener('click', () => (st === 'run' ? pause() : resume())); bEx.addEventListener('click', toIdle); bSd.addEventListener('click', () => setSound(!snd));
  bFs.addEventListener('click', () => {
    if (fsEl() === root) { const d = document as Document & { webkitExitFullscreen?: () => void }; (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); return; }
    const p = (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root); if (p && (p as Promise<void>).catch) (p as Promise<void>).catch(() => {});
  });
  addEventListener('keydown', (e) => { // on window, capturing: runs before any other page shortcut
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const t = e.target as HTMLElement; if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (st === 'run' && (k === 'ArrowUp' || k === 'w' || k === 'ArrowDown' || k === 's')) { e.preventDefault(); e.stopImmediatePropagation(); lane(k === 'ArrowUp' || k === 'w' ? -1 : 1); return; }
    if (k === 'p' && (st === 'run' || (st === 'pause' && root.contains(t)))) { e.preventDefault(); e.stopImmediatePropagation(); if (st === 'run') pause(); else resume(); }
  }, true);
  { let y0 = 0, x0 = 0, id = -1; // one lane per swipe
    tv.addEventListener('pointerdown', (e) => { if (st === 'run') { id = e.pointerId; y0 = e.clientY; x0 = e.clientX; } });
    tv.addEventListener('pointermove', (e) => { if (st !== 'run' || e.pointerId !== id) return; const dy = e.clientY - y0; if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(e.clientX - x0)) { lane(dy < 0 ? -1 : 1); id = -1; } });
    const up = (e: PointerEvent) => { if (e.pointerId === id) id = -1; }; tv.addEventListener('pointerup', up); tv.addEventListener('pointercancel', up); }

  /* ---- pause rules: tab hidden, phone turned, a dialog opens, game off screen, other tab, full screen left ---- */
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('orientationchange', pause); matchMedia('(orientation:portrait)').addEventListener?.('change', pause);
  matchMedia('(max-height:499px) and (min-width:600px)').addEventListener?.('change', fillMode);
  new MutationObserver(() => { if ($('dialog[open], [role=dialog][open]')) pause(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  document.addEventListener('trip:hide', pause); document.addEventListener('trip:show', () => resize());
  let io: IntersectionObserver | null = null;
  function observe(on: boolean) { io?.disconnect(); io = null; if (!on || !('IntersectionObserver' in window)) return; io = new IntersectionObserver((es) => { const e = es[es.length - 1]; if (e && (!e.isIntersecting || e.intersectionRatio < 0.3)) pause(); }, { threshold: [0, 0.3, 0.6, 1] }); io.observe(tv); }
  const fsChange = () => { fillMode(); if (fsEl() !== root && st === 'run') pause(); };
  document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange);

  /* ---- motion and sky ---- */
  new MutationObserver(() => { if (calm()) { if (st !== 'idle') toIdle(); else setOv('idle'); } else if (st === 'idle') setOv('idle'); }).observe(R, { attributes: true, attributeFilter: ['data-motion'] });
  new MutationObserver(() => { if (built && R.dataset.theme !== theme && (R.dataset.theme === 'day' || theme === 'day')) { build(); redraw(); } }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
  let rz = 0; function resize() { clearTimeout(rz); rz = window.setTimeout(() => { if (build()) redraw(); }, 60); }
  new ResizeObserver(() => { if (tv.clientWidth !== W || tv.clientHeight !== H) resize(); }).observe(tv);
  document.fonts?.ready.then(() => { if (built) { build(); redraw(); } });

  setSt('idle'); soundLabel(); seatsOn(); clockTxt(); setOv('idle'); if (build()) redraw();

  /* a read-only window for the checks */
  const hook = {
    seeds: SEEDS, layout: (seed: number) => createRun(seed).items, fast: (n: number) => { mul = Math.max(1, Math.min(12, n)); },
    get state() { return st; }, get t() { return S.t; }, get left() { return left(S); }, get got() { return S.got; }, get hits() { return S.hits; }, get lane() { return S.lane; }, get ly() { return S.ly; }, get seed() { return run.seed; },
    get items() { return run.items; }, get score() { return score(S); }, get sound() { return snd; }, get best() { return bestNow(); }, get over() { return S.over; }, get wobble() { return gentle() ? 0 : S.wob; }, get tilt() { return gentle() ? 0 : S.tilt; }, get full() { return root.classList.contains('fill'); },
  };
  Object.defineProperty(host, 'trip', { value: hook, configurable: true });
}
