// Dialogs that work with and without <dialog>.showModal. Focus stays inside, Escape closes, focus returns to the opener.
type Dlg = HTMLElement & { showModal?: () => void; close?: () => void; open?: boolean };
interface State { opener: HTMLElement | null; native: boolean; keys?: (e: KeyboardEvent) => void; focus?: (e: FocusEvent) => void; out?: (e: Event) => void }
const states = new WeakMap<HTMLElement, State>();
const bound = new WeakSet<HTMLElement>();
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const inside = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
let locks = 0;

function finish(el: HTMLElement) {
  const s = states.get(el); if (!s) return; states.delete(el);
  if (s.keys) document.removeEventListener('keydown', s.keys, true);
  if (s.focus) document.removeEventListener('focusin', s.focus, true);
  if (s.out) document.removeEventListener('pointerdown', s.out, true);
  if (!s.native) { el.removeAttribute('open'); el.classList.remove('poly'); }
  if (--locks <= 0) { locks = 0; document.documentElement.classList.remove('lock'); }
  if (el.hasAttribute('data-full')) document.dispatchEvent(new Event('world:resume'));
  const o = s.opener; if (o && o.isConnected) o.focus({ preventScroll: true });
}

function bind(el: Dlg) {
  if (bound.has(el)) return; bound.add(el);
  el.addEventListener('close', () => finish(el));
  el.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === el || t.closest('[data-close]')) closeDialog(el);
  });
  // <form method="dialog"> closes by itself in a real dialog. Do it by hand when there is none.
  el.addEventListener('submit', (e) => { const s = states.get(el); if (s && !s.native && (e.target as HTMLFormElement).method === 'dialog') { e.preventDefault(); closeDialog(el); } });
}

export function openDialog(el: HTMLElement, opener?: HTMLElement) {
  const d = el as Dlg; if (states.has(el)) return; bind(d);
  const native = typeof d.showModal === 'function', s: State = { opener: opener ?? (document.activeElement as HTMLElement | null), native };
  states.set(el, s); locks++; document.documentElement.classList.add('lock');
  if (el.hasAttribute('data-full')) document.dispatchEvent(new Event('world:pause'));
  if (native) d.showModal!();
  else { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('open', ''); el.classList.add('poly'); }
  s.keys = (e) => {
    if (e.key === 'Escape') { if (!native) { e.preventDefault(); closeDialog(el); } return; } // a real dialog handles Escape itself
    if (e.key !== 'Tab') return;
    const f = inside(el); if (!f.length) { e.preventDefault(); el.focus(); return; }
    const a = document.activeElement, first = f[0], lastEl = f[f.length - 1];
    if (!el.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && a === lastEl) { e.preventDefault(); first.focus(); }
  };
  s.focus = (e) => { if (!el.contains(e.target as Node)) (inside(el)[0] ?? el).focus(); };
  document.addEventListener('keydown', s.keys, true); document.addEventListener('focusin', s.focus, true);
  // A sheet without a real backdrop: a press outside it closes it.
  if (!native && el.hasAttribute('data-sheet')) { s.out = (e) => { if (!el.contains(e.target as Node)) closeDialog(el); }; document.addEventListener('pointerdown', s.out, true); }
  if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
  (inside(el)[0] ?? el).focus();
}

export function closeDialog(el: HTMLElement) {
  const s = states.get(el); if (!s) return;
  if (s.native) (el as Dlg).close?.(); else { finish(el); el.dispatchEvent(new Event('close')); }
}
