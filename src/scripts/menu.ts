import { $ } from './util';
const menu = $('#menu')!, drawer = $('#drawer')!, head = $('#top')!, motion = $('#motion')!, slot = $('#dmotion')!, tools = $('.tools')!;
const set = (o: boolean) => { drawer.hidden = !o; menu.setAttribute('aria-expanded', String(o)); };
menu.addEventListener('click', () => set(drawer.hidden));
// Choosing an item closes the menu. Focus goes back to the button unless the item moved it somewhere else (a dialog).
drawer.addEventListener('click', (e) => {
  if (!(e.target as Element).closest('a,button')) return;
  const here = drawer.contains(document.activeElement); set(false); if (here) menu.focus({ preventScroll: true });
});
document.addEventListener('click', (e) => { if (!drawer.hidden && !head.contains(e.target as Node)) set(false); });
head.addEventListener('focusout', (e) => { const t = (e as FocusEvent).relatedTarget as Node | null; if (!drawer.hidden && t && !head.contains(t)) set(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) { set(false); menu.focus({ preventScroll: true }); } });
// On very narrow screens the Motion button lives in the menu. It stays one element.
const narrow = matchMedia('(max-width: 359px)');
const home = () => { if (narrow.matches) slot.append(motion); else tools.prepend(motion); };
home(); narrow.addEventListener('change', home);
