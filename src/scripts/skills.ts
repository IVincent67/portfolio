import { $, $$, phone } from './util';
import { openDialog, closeDialog } from './dialog';

/* Skills. Tablet and desktop: signs and a panel. Phone: each sign opens a bottom sheet. */
const signs = $$<HTMLButtonElement>('.sign'), list = $('.tabs')!, sheet = $<HTMLDialogElement>('#sheet')!;
const pick = (k: number, focus = false) => signs.forEach((t, i) => { const on = i === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#p' + i)!.toggleAttribute('data-on', on); if (on && focus) t.focus(); });
let at = 0;
signs.forEach((t, i) => {
  t.addEventListener('click', () => { if (phone.matches) show(i, t); else { at = i; pick(i); } });
  t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !phone.matches) { at = i; pick(i); } });
  t.addEventListener('keydown', (e) => { if (phone.matches) return; const d = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0; if (d) { e.preventDefault(); at = (i + d + signs.length) % signs.length; pick(at, true); } });
});
// Roles follow the layout: tabs beside a panel, or buttons that open a dialog.
const roles = () => {
  const ph = phone.matches;
  if (ph) { closeDialog(sheet); list.removeAttribute('role'); list.removeAttribute('aria-orientation'); }
  else { list.setAttribute('role', 'tablist'); list.setAttribute('aria-orientation', 'vertical'); }
  signs.forEach((t, i) => {
    if (ph) { t.removeAttribute('role'); t.removeAttribute('aria-selected'); t.removeAttribute('aria-controls'); t.removeAttribute('tabindex'); t.setAttribute('aria-haspopup', 'dialog'); }
    else { t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', 'p' + i); t.removeAttribute('aria-haspopup'); }
    const p = $('#p' + i)!; if (ph) { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); } else { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 't' + i); }
  });
  if (!ph) pick(at);
};
roles(); phone.addEventListener('change', roles);

function show(i: number, opener: HTMLElement) {
  const p = $('#p' + i)!, t = $('#sheet-t')!, x = $('#sheet-x')!, a = $('#sheet-at')!;
  t.textContent = $('h3', p)!.textContent; x.textContent = $('p', p)!.textContent; a.textContent = '';
  $$<HTMLAnchorElement>('.at a', p).forEach((l) => a.append(l.cloneNode(true)));
  sheet.style.transform = ''; openDialog(sheet, opener);
}

/* Swipe down on the handle or title to close. 80px, or a quick flick. */
let y0 = 0, t0 = 0, dy = 0, drag = false;
sheet.addEventListener('touchstart', (e) => { drag = !!(e.target as Element).closest('.grab,#sheet-t'); if (!drag) return; y0 = e.touches[0].clientY; t0 = e.timeStamp; dy = 0; sheet.style.transition = 'none'; }, { passive: true });
sheet.addEventListener('touchmove', (e) => { if (!drag) return; dy = Math.max(0, e.touches[0].clientY - y0); e.preventDefault(); sheet.style.transform = `translateY(${dy}px)`; }, { passive: false });
const end = (e: TouchEvent) => {
  if (!drag) return; drag = false; sheet.style.transition = '';
  if (dy > 80 || (dy > 24 && dy / Math.max(1, e.timeStamp - t0) > 0.5)) closeDialog(sheet); else sheet.style.transform = '';
};
sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
sheet.addEventListener('close', () => { sheet.style.transform = ''; });
