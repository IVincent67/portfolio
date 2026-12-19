// Hover effects and the custom cursor. Runs only for a real mouse with animation on.
// Touch screens, "Motion off", weak devices, high-contrast mode, form fields and dialogs keep the normal pointer.
const R = document.documentElement;
// The cursor choice (the dashboard lists it). Saved in localStorage 'cursor', applied on load as html[data-cursor].
export const CURSORS = ['sun', 'headlight', 'parol', 'plain'];
export const getCursor = () => { try { const c = localStorage.getItem('cursor'); return c && CURSORS.includes(c) ? c : 'sun'; } catch { return 'sun'; } };
export const setCursor = (name: string) => { if (!CURSORS.includes(name)) return; try { localStorage.setItem('cursor', name); } catch { /* lasts for this visit */ } R.dataset.cursor = name; };
R.dataset.cursor = getCursor();
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const plain = matchMedia('(forced-colors: active)');
const on = () => box.isConnected && mouse.matches && !plain.matches && R.dataset.cursor !== 'plain' && R.dataset.motion !== 'calm' && R.dataset.quality !== 'low';
const gentle = () => R.hasAttribute('data-gentle');
const MAGNET = '.btn, .chip', LIT = '.face, .stat, .panel'; // cards.ts owns the tilt

/* hero name: one span per letter, so each can rise on its own. The name itself stays in the h1 label. */
document.querySelectorAll<HTMLElement>('h1 .ln > span').forEach((line) => {
  if (line.querySelector('.lt')) return;
  const wrap = (node: Node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType !== 3) return wrap(n);
    const f = document.createDocumentFragment();
    for (const c of n.textContent ?? '') { const s = document.createElement('span'); s.className = 'lt'; s.textContent = c; f.append(s); }
    n.replaceWith(f);
  });
  wrap(line);
});

/* cursor */
const TRAIL = 9;
const box = document.createElement('div');
box.className = 'cur'; box.setAttribute('aria-hidden', 'true');
const star = (a: number, b: number) => Array.from({ length: 10 }, (_, i) => { const t = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? b : a; return `${(Math.cos(t) * k).toFixed(1)},${(16 + Math.sin(t) * k).toFixed(1)}`; }).join(' ');
const G = 'width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"'; // steering wheel and anchor
box.innerHTML = '<i class="cur-t"></i>'.repeat(TRAIL) + `<i class="cur-r"><b></b><s class="cur-g"><svg ${G}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 9.5V3M10 13.3l-5.6 3.3M14 13.3l5.6 3.3"/></svg><svg ${G}><circle cx="12" cy="5" r="2.3"/><path d="M12 7.3V21M8 11h8M5 14c0 4 3 7 7 7s7-3 7-7"/></svg></s></i><i class="cur-s"></i>` +
  `<i class="cur-l"><svg width="40" height="72" viewBox="-16 0 32 58" stroke="#2A1038" stroke-width="1.4" stroke-linejoin="round"><path d="M-3 27Q-8 38-5 52Q-1 40 0 28zM0 0v4" fill="#FFB04A"/><path d="M3 27Q8 40 5 56Q1 42 0 28z" fill="#2FD9C8"/><polygon points="${star(12, 5)}" fill="#FF6C9E"/><polygon points="${star(7, 3)}" fill="#FFB04A" stroke="none"/><circle cy="16" r="2.2" fill="#2FD9C8" stroke="none"/></svg></i>`;
const hl = document.createElement('div'); hl.className = 'cur-h'; hl.setAttribute('aria-hidden', 'true'); // headlight: a light pool that follows the pointer
if (!document.querySelector('.pl')) document.body.append(box, hl); // the plain CV stays plain
const tail = [...box.querySelectorAll<HTMLElement>('.cur-t')], ring = box.querySelector<HTMLElement>('.cur-r')!, sun = box.querySelector<HTMLElement>('.cur-s')!, lamp = box.querySelector<HTMLElement>('.cur-l')!, label = ring.firstElementChild as HTMLElement;
const pts = Array.from({ length: TRAIL }, () => ({ x: 0, y: 0 }));
let jeepSeen = false, x = 0, y = 0, rx = 0, ry = 0, raf = 0, last = 0, seen = false, lit1 = !!(() => { try { return localStorage.getItem('launched'); } catch { return ''; } })(), pulled: HTMLElement | null = null;
const move = (e: HTMLElement, a: number, b: number, extra = '') => { e.style.transform = `translate3d(${a.toFixed(1)}px,${b.toFixed(1)}px,0)${extra}`; };

const show = (v: boolean) => R.toggleAttribute('data-cur', v);
function state(t: Element | null): [string, string] {
  if (R.classList.contains('over-jeep')) return ['sky', 'Honk'];
  if (!t || t.closest('dialog, input:not([type=radio]):not([type=checkbox]), textarea, select, [contenteditable]')) return ['off', ''];
  if (t.closest('button, a, label, summary, [role=tab]')) return ['go', ''];
  if (t.closest('#steps li')) return ['grab', 'Drag'];
  if (t.closest('.panel, .card, .stat, #tabbar, .top, .foot, .paper, p, .lt, h2, h3, li, dl')) return ['idle', ''];
  const z = document.querySelector<HTMLElement>('#world')?.dataset.zones?.split(',') ?? [];
  if (!z.length) return ['idle', ''];
  return y > (+z[1] || innerHeight * 0.885) ? ['wheel', ''] : y > (+z[0] || innerHeight * 0.71) ? ['anchor', ''] : !lit1 && !gentle() && y < innerHeight * 0.7 ? ['sky', 'Hold to launch'] : ['idle', ''];
}

function frame(now: number) {
  raf = 0;
  if (!on() || document.hidden) return;
  const jp = R.classList.contains('over-jeep'); if (jp !== jeepSeen) { jeepSeen = jp; look(document.elementFromPoint(x, y)); } // horn.ts flips the class after our move event
  const k = 1 - Math.exp(-Math.min(50, now - last || 16) / 55); last = now;
  rx += (x - rx) * k; ry += (y - ry) * k; move(ring, rx, ry); lamp.style.setProperty('--sw', `${Math.max(-30, Math.min(30, (x - rx) * 0.8)).toFixed(1)}deg`);
  let px = x, py = y, rest = Math.abs(x - rx) + Math.abs(y - ry);
  for (let i = 0; i < TRAIL; i++) { const p = pts[i], q = 1 - Math.exp(-16 / (20 + i * 4)); p.x += (px - p.x) * q; p.y += (py - p.y) * q; move(tail[i], p.x, p.y, ` scale(${(1.1 - i / TRAIL).toFixed(2)})`); px = p.x; py = p.y; }
  rest += Math.abs(x - px) + Math.abs(y - py);
  box.classList.toggle('still', rest < 2);
  if (rest > 0.4) raf = requestAnimationFrame(frame); // sleeps when the mouse rests
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
const release = () => { if (pulled) { pulled.style.translate = ''; pulled = null; } };

function look(t: Element | null) {
  const [s, text] = state(t);
  box.dataset.s = s; R.dataset.curs = s; if (text) label.textContent = text;
}
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !on()) return;
  x = e.clientX; y = e.clientY; const t = e.target as Element;
  if (!seen) { seen = true; rx = x; ry = y; pts.forEach((p) => { p.x = x; p.y = y; }); }
  show(true); move(sun, x, y); move(lamp, x, y); move(hl, x, y); look(t); wake();

  const lit = t.closest<HTMLElement>(LIT);
  if (lit) { const b = lit.getBoundingClientRect(); lit.style.setProperty('--hx', `${(x - b.left).toFixed(0)}px`); lit.style.setProperty('--hy', `${(y - b.top).toFixed(0)}px`); }
  const m = gentle() ? null : t.closest<HTMLElement>(MAGNET); if (m !== pulled && pulled) { pulled.style.translate = ''; pulled = null; }
  if (m) { const b = m.getBoundingClientRect(); pulled = m; m.style.setProperty('--hx', `${(x - b.left).toFixed(0)}px`); m.style.translate = `${((x - b.left - b.width / 2) * 0.12).toFixed(1)}px ${((y - b.top - b.height / 2) * 0.16).toFixed(1)}px`; }
}, { passive: true });
let rest = 0; // looked up once scrolling stops, never on every scroll event
addEventListener('scroll', () => { if (!seen) return; clearTimeout(rest); rest = window.setTimeout(() => { if (on()) { look(document.elementFromPoint(x, y)); release(); } }, 120); }, { passive: true });
addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || !on()) { show(false); return; } box.classList.add('down'); const p = document.createElement('i'); p.className = 'cur-p'; p.style.left = `${x}px`; p.style.top = `${y}px`; box.append(p); p.addEventListener('animationend', () => p.remove()); });
addEventListener('click', () => { if (box.dataset.s === 'sky' && !R.classList.contains('over-jeep')) { lit1 = true; try { localStorage.setItem('launched', '1'); } catch { /* lasts for this visit */ } } });
addEventListener('pointerup', () => box.classList.remove('down')); addEventListener('pointercancel', () => box.classList.remove('down'));
R.addEventListener('pointerleave', () => { show(false); release(); }); addEventListener('blur', () => { show(false); release(); });
addEventListener('keydown', (e) => { if (e.key === 'Tab') show(false); }); // keyboard users see the focus ring, not a parked cursor
new MutationObserver(() => { if (!on()) { show(false); release(); } }).observe(R, { attributes: true, attributeFilter: ['data-motion', 'data-quality', 'data-cursor'] });
