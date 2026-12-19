import { $, $$, calm, gentle, clamp, smooth, road, phone } from './util';
import { closeDialog } from './dialog';
import { setFlip } from './cards';

/* The drive. Tablet and desktop: boards pass by while the section is pinned. Phone: a sideways swipe with scroll snap. */
const drive = $('#experience')!, boards = $('.boards', drive)!, cards = $$('.card', drive), stops = $$<HTMLButtonElement>('[data-stop]', drive), fill = $('.fill', drive)!;
const n = cards.length; let cur = -1, styled = false, swiped = false;
const swipe = () => phone.matches && !calm();
const progress = () => { const b = drive.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)) * (n - 1); };
const mark = (e: number) => {
  fill.style.transform = `scaleX(${(e / (n - 1)).toFixed(4)})`;
  const a = Math.round(e); if (a !== cur) { cur = a; stops.forEach((s, k) => { s.toggleAttribute('data-done', k <= a); if (k === a) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); }); }
};
const pitch = () => (cards[1].offsetLeft - cards[0].offsetLeft) || 1;
function place() {
  const sw = swipe();
  if (sw !== swiped) { cards.forEach((c) => { c.style.cssText = ''; }); styled = false; swiped = sw; }
  if (sw) {
    const x = boards.scrollLeft, e = clamp(x / pitch(), 0, n - 1);
    road.x = x * 0.9; road.p = e / (n - 1); styled = true;
    cards.forEach((c, k) => { c.style.visibility = Math.abs(k - e) >= 0.98 ? 'hidden' : 'visible'; if (c.style.visibility === 'hidden' && c.hasAttribute('data-flipped')) setFlip(c, false, false); });
    mark(e); return;
  }
  road.x = 0; road.p = -1;
  const p = calm() ? n - 1 : progress(), i = Math.min(n - 2, Math.floor(p)), e = i + smooth((p - i - 0.28) / 0.6);
  if (calm()) { cards.forEach((c) => { c.style.cssText = ''; }); styled = false; }
  else {
    styled = true;
    if (gentle()) cards.forEach((c, k) => { const d = k - e; c.style.transform = `translate3d(${(d * 10).toFixed(1)}px,0,0)`; c.style.opacity = String(clamp(1 - Math.abs(d) * 1.4)); c.style.visibility = Math.abs(d) > 0.7 ? 'hidden' : 'visible'; });
    else { const gap = Math.max(cards[0].offsetWidth + 48, innerWidth * 0.94, 680); cards.forEach((c, k) => { const d = k - e; c.style.transform = `translate3d(${(d * gap).toFixed(1)}px,${(Math.abs(d) * 14).toFixed(1)}px,0) rotate(${(d * 2.4).toFixed(2)}deg)`; c.style.opacity = ''; c.style.visibility = Math.abs(d) >= 0.98 ? 'hidden' : 'visible'; }); }
  }
  cards.forEach((c) => { if (c.style.visibility === 'hidden' && c.hasAttribute('data-flipped')) setFlip(c, false, false); });
  mark(e);
}
// The scroller can be reached by keyboard only while it scrolls.
const sync = () => { if (swipe()) { boards.tabIndex = 0; boards.setAttribute('aria-label', 'Jobs, swipe sideways'); } else { boards.removeAttribute('tabindex'); boards.removeAttribute('aria-label'); } };
const goStop = (k: number, link = false) => {
  if (calm()) { cards[k].scrollIntoView({ block: 'center' }); return; }
  if (phone.matches) {
    boards.scrollTo({ left: cards[k].offsetLeft - cards[0].offsetLeft, behavior: gentle() || link ? 'auto' : 'smooth' });
    if (link) cards[k].scrollIntoView({ block: 'center', behavior: gentle() ? 'auto' : 'smooth' });
    return;
  }
  const top = drive.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (k / (n - 1)) * (drive.offsetHeight - innerHeight), behavior: gentle() ? 'auto' : 'smooth' });
};
stops.forEach((s, k) => s.addEventListener('click', () => goStop(k)));
const arrows = (e: KeyboardEvent) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const k = clamp(cur + d, 0, n - 1); if (e.currentTarget !== boards) stops[k].focus({ preventScroll: true }); goStop(k); };
$('.stops', drive)!.addEventListener('keydown', arrows); boards.addEventListener('keydown', (e) => { if (e.target === boards && swipe()) arrows(e); });
// Company links in the skill panels and in the sheet.
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-job]'); if (!a) return; e.preventDefault();
  const sheet = a.closest<HTMLElement>('#sheet'); if (sheet) closeDialog(sheet);
  goStop(cards.findIndex((c) => c.id === 'job-' + a.dataset.job), true);
});
let q = 0;
export const layout = () => { sync(); place(); q = 0; };
const queue = () => { if (!q) q = requestAnimationFrame(layout); };
addEventListener('scroll', queue, { passive: true }); boards.addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); phone.addEventListener('change', layout); layout();
