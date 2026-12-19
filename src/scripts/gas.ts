import { $, $$, calm, gentle, clamp, phone } from './util';

/* Hold to drive. A frame loop scrolls the page (or, in the phone drive, the boards): it ramps up while held and coasts to a stop on release. */
const R = document.documentElement, drive = $('#experience'), boards = $('.boards'), cards = $$('.card'), stops = $$<HTMLButtonElement>('[data-stop]');
const GAS = '#gas,#rev,[data-act=gas],[data-act=rev]';
const soft: ScrollToOptions = { behavior: 'instant' as ScrollBehavior }; // a smooth html scroll-behavior must not slow every frame
let want = 0, v = 0, rem = 0, raf = 0, last = 0, key = '', on = false, snap = false, paused = false;
const vmax = () => 900 * clamp(innerHeight / 800, 0.6, 1.5) * (gentle() ? 0.5 : 1);
const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);
export const speed = () => Math.abs(v);
// Another dialog is open. The dashboard's own sheet doesn't count: you can drive from it.
const blocked = () => !!document.querySelector('dialog[open],[role=dialog][open]:not(#dash)');

/* the phone drive: boards are a sideways scroller and the section is in the middle of the screen */
const inBoards = () => { if (!boards || !phone.matches || calm()) return false; const b = boards.getBoundingClientRect(), m = (b.top + b.bottom) / 2; return b.width > 0 && m > innerHeight * 0.2 && m < innerHeight * 0.6; };
const edge = (d: number) => !boards || (d > 0 ? boards.scrollLeft >= boards.scrollWidth - boards.clientWidth - 1 : boards.scrollLeft <= 1);
const pitch = () => (cards[1].offsetLeft - cards[0].offsetLeft) || 1;

/* stops and sections */
const secs = () => [$('.hero'), drive, $('#skills'), $('#try'), $('#about'), $('#contact')].filter(Boolean) as HTMLElement[];
const nowStop = () => {
  if (calm()) { let b = 0, bd = 1e9; cards.forEach((c, k) => { const r = c.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - innerHeight / 2); if (d < bd) { bd = d; b = k; } }); return b; }
  return +($('.stops [aria-current]')?.getAttribute('data-stop') ?? 0);
};
// Previous or next job while in the drive, otherwise the previous or next section.
export function step(d: number) {
  const s = secs(); let i = 0; s.forEach((e, k) => { if (e.getBoundingClientRect().top <= innerHeight * 0.45) i = k; });
  if (s[i] === drive && stops.length) { const k = nowStop(); if (k + d >= 0 && k + d < stops.length) { stops[k + d].click(); return; } }
  const to = s[i + d]; if (!to) return;
  if (to.classList.contains('hero')) scrollTo({ top: 0, behavior: calm() || gentle() ? 'auto' : 'smooth' }); else to.scrollIntoView({ behavior: calm() || gentle() ? 'auto' : 'smooth' });
}

/* stop sources: every one of these ends the drive at once */
const hard = () => halt();
const touch = (e: Event) => { if (!(e.target as Element).closest?.(GAS)) halt(); };
const press_ = (e: KeyboardEvent) => { if (e.key !== key) halt(); };
const hide = () => { if (document.hidden) halt(); };
const watch = (on: boolean) => {
  const f = on ? addEventListener : removeEventListener, g = on ? document.addEventListener : document.removeEventListener;
  f.call(window, 'wheel', hard, { passive: true }); f.call(window, 'touchstart', touch, { passive: true }); f.call(window, 'keydown', press_ as EventListener, true); f.call(window, 'blur', hard);
  g.call(document, 'visibilitychange', hide);
};
document.addEventListener('world:pause', () => { paused = true; halt(); }); document.addEventListener('world:resume', () => { paused = false; });

function snapOff(on: boolean) {
  if (!boards || on === snap) return; snap = on;
  if (on) { boards.style.scrollSnapType = 'none'; return; }
  boards.style.scrollSnapType = ''; // back on: settle on the nearest board
  if (cards.length > 1) boards.scrollTo({ left: Math.round(boards.scrollLeft / pitch()) * pitch(), behavior: gentle() ? 'auto' : 'smooth' });
}
function move(d: number) {
  const b = inBoards() && !edge(sign(d)); if (b) d *= 0.5;
  const a = rem + d, n = Math.trunc(a); rem = a - n; if (!n) return;
  if (b) { snapOff(true); boards!.scrollBy({ left: n, ...soft }); return; }
  snapOff(false); const y = scrollY; scrollBy({ top: n, ...soft });
  if (scrollY === y || (n > 0 ? y + innerHeight >= document.documentElement.scrollHeight - 1 : y <= 0)) halt(); // end of the page
}
function frame(t: number) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000) || 0.016; last = t;
  if (paused || blocked() || document.hidden) { halt(); return; }
  const m = vmax(), to = want * m, k = (m / (want ? (gentle() ? 1 : 0.6) : 0.8)) * dt;
  v = v < to ? Math.min(to, v + k) : Math.max(to, v - k);
  if (!want && Math.abs(v) < 6) v = 0;
  if (v) move(v * dt);
  if (v || want) raf = requestAnimationFrame(frame); else end();
}
function end() {
  cancelAnimationFrame(raf); raf = 0; v = 0; rem = 0; want = 0;
  if (on) { on = false; watch(false); }
  snapOff(false); delete R.dataset.drv;
}
export function halt() { want = 0; v = 0; if (on || raf) end(); }

export function press(d: 1 | -1, k = '') {
  if (paused || blocked()) return;
  if (calm()) { step(d); return; } // motion off: one section per press, no animation
  if (want === d) return;
  want = d; key = k; R.dataset.drv = String(d);
  if (!on) { on = true; watch(true); }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
export function release() { want = 0; } // the loop coasts to a stop, then ends
