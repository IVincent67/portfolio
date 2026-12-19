import { $$, calm, gentle, clamp, phone } from './util';

/* Flip boards, pointer tilt with edge light, touch press, and the direction of entrances. Nothing here runs while idle. */
const cards = $$('.card');

export const setFlip = (card: HTMLElement, on: boolean, focus = true) => {
  if (card.hasAttribute('data-flipped') === on) return;
  card.classList.add('turning'); setTimeout(() => card.classList.remove('turning'), 320);
  card.toggleAttribute('data-flipped', on);
  const f = card.querySelector<HTMLButtonElement>('.flipb'), b = card.querySelector<HTMLButtonElement>('.flipback'); if (!f || !b) return;
  f.setAttribute('aria-expanded', String(on));
  if (focus) (on ? b : f).focus({ preventScroll: true });
};

cards.forEach((c) => {
  const front = c.querySelector<HTMLElement>('.front'), back = c.querySelector<HTMLElement>('.back'); if (!front || !back) return;
  const f = document.createElement('button'); f.type = 'button'; f.className = 'flipb'; f.textContent = 'Skills used here'; f.setAttribute('aria-expanded', 'false'); f.setAttribute('aria-controls', back.id);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'flipback'; b.textContent = 'Back to the job'; b.setAttribute('aria-controls', front.id || (front.id = 'front-' + c.id));
  front.append(f); back.append(b);
  f.addEventListener('click', () => setFlip(c, true)); b.addEventListener('click', () => setFlip(c, false));
});
// A board that leaves the screen turns back.
const gone = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) setFlip(e.target as HTMLElement, false, false); }));
cards.forEach((c) => gone.observe(c));

/* tilt: mouse only, up to 5 degrees toward the pointer, the nearest edge lights up */
const SEL = '.card .flip, .stat, .sign', MAX = 5;
type S = { el: HTMLElement; edges: HTMLElement[]; r: DOMRect; tx: number; ty: number; cx: number; cy: number; on: boolean; raf: number; t: number };
const all = new WeakMap<HTMLElement, S>();
let hot: S | null = null;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const suffix = (el: HTMLElement) => (el.matches('.sign[aria-selected=true]') && !gentle() ? ' rotate(-1.5deg) scale(1.04)' : '');
const paint = (s: S) => { s.el.style.transform = `perspective(900px) rotateX(${s.cx.toFixed(2)}deg) rotateY(${s.cy.toFixed(2)}deg)` + suffix(s.el); };
const frame = (s: S) => (now: number) => {
  s.raf = 0; const dt = Math.min(64, s.t ? now - s.t : 16); s.t = now; const k = 1 - Math.exp(-dt / 80);
  s.cx += (s.tx - s.cx) * k; s.cy += (s.ty - s.cy) * k; paint(s);
  if (Math.abs(s.tx - s.cx) > 0.01 || Math.abs(s.ty - s.cy) > 0.01) s.raf = requestAnimationFrame(frame(s));
  else { s.t = 0; if (!s.on) { s.el.style.transform = ''; s.el.classList.remove('tilting'); } }
};
const kick = (s: S) => { if (!s.raf) s.raf = requestAnimationFrame(frame(s)); };
const state = (el: HTMLElement) => {
  let s = all.get(el);
  if (!s) {
    const host = el.matches('.flip') ? ([...el.children] as HTMLElement[]) : [el];
    const edges = host.map((h) => { const i = document.createElement('i'); i.className = 'edge'; i.setAttribute('aria-hidden', 'true'); h.append(i); return i; });
    s = { el, edges, r: el.getBoundingClientRect(), tx: 0, ty: 0, cx: 0, cy: 0, on: false, raf: 0, t: 0 }; all.set(el, s);
  }
  return s;
};
const out = (s: S) => { s.on = false; s.tx = s.ty = 0; s.edges.forEach((i) => { i.style.opacity = '0'; }); kick(s); if (hot === s) hot = null; };
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  let el = fine.matches && !calm() && !gentle() ? (e.target as Element).closest<HTMLElement>(SEL) : null;
  if (el && el.classList.contains('rv') && !el.classList.contains('in')) el = null;
  if (hot && hot.el !== el) out(hot);
  if (!el) return;
  const s = state(el);
  if (!s.on) { s.r = el.getBoundingClientRect(); s.on = true; el.classList.add('tilting'); hot = s; }
  const nx = clamp((e.clientX - s.r.left - s.r.width / 2) / (s.r.width / 2), -1, 1), ny = clamp((e.clientY - s.r.top - s.r.height / 2) / (s.r.height / 2), -1, 1);
  s.ty = nx * MAX; s.tx = -ny * MAX;
  const side = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'r' : 'l') : ny > 0 ? 'b' : 't', near = Math.max(Math.abs(nx), Math.abs(ny));
  s.edges.forEach((i) => { i.dataset.e = side; i.style.opacity = (0.2 + 0.8 * near * near).toFixed(2); });
  kick(s);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { if (hot) out(hot); });
addEventListener('scroll', () => { if (hot) out(hot); }, { passive: true });
document.addEventListener('click', (e) => { if (hot && (e.target as Element).closest(SEL) === hot.el) kick(hot); });

/* touch: press in slightly */
let held: HTMLElement | null = null;
const letGo = () => { held?.classList.remove('pressed'); held = null; };
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || calm()) return;
  held = (e.target as Element).closest<HTMLElement>(SEL); held?.classList.add('pressed');
}, { passive: true });
['pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, letGo, { passive: true }));

/* entrances come from the side the road is moving from: the jeepney drives right, so scrolling down brings things in from the right */
const R = document.documentElement; let last = scrollY, dir = 1, shown = '';
const from = (d: number) => { const v = d * (gentle() ? 10 : phone.matches || innerWidth < 760 ? 16 : 46) + 'px'; if (v !== shown) { shown = v; R.style.setProperty('--rvx', v); } };
from(1);
addEventListener('resize', () => from(dir), { passive: true });
addEventListener('scroll', () => { const y = scrollY, d = y > last ? 1 : y < last ? -1 : 0; last = y; if (d) dir = d; from(dir); }, { passive: true });
