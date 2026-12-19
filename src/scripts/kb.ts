import { $, phone } from './util';
// Phone keyboard: while a form field has focus and the screen got shorter, hide the tab bar and keep Send just above the keyboard.
const R = document.documentElement, form = $('#form')!, vv = window.visualViewport;
let tall = Math.max(innerHeight, vv?.height ?? 0);
const field = () => { const e = document.activeElement as HTMLInputElement | null; return !!e && form.contains(e) && /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== 'radio'; };
const upd = () => {
  const h = Math.min(innerHeight, vv?.height ?? innerHeight);
  if (!field() || !phone.matches) { tall = Math.max(innerHeight, vv?.height ?? 0); R.classList.remove('kb'); R.style.removeProperty('--kb'); return; }
  const up = h < tall * 0.8; R.classList.toggle('kb', up);
  if (up) R.style.setProperty('--kb', Math.max(0, innerHeight - ((vv?.offsetTop ?? 0) + (vv?.height ?? innerHeight))) + 'px'); else R.style.removeProperty('--kb');
};
const soon = () => setTimeout(upd, 0);
form.addEventListener('focusin', (e) => { soon(); setTimeout(() => { if (R.classList.contains('kb')) (e.target as Element).scrollIntoView({ block: 'center' }); }, 350); }); form.addEventListener('focusout', soon);
addEventListener('resize', upd); vv?.addEventListener('resize', upd); vv?.addEventListener('scroll', upd);
