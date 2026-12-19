import { $, store } from './util';
import { press, release } from './gas';
import { openDialog } from './dialog';
import { toggleDash } from './dash';

// Hold the right arrow to drive, the left to reverse. H horn, L lights, C controls, ? the list. Single keys can be turned off.
const R = document.documentElement, sc = $('#sc')!, list = $('#keys')!;
let on = store.get('keys') !== 'off', paused = false, down = '';
const paint = () => sc.setAttribute('aria-checked', String(on));
paint();
sc.addEventListener('click', () => { on = !on; store.set('keys', on ? 'on' : 'off'); paint(); });
$('#keys-open')!.addEventListener('click', (e) => openDialog(list, e.currentTarget as HTMLElement));
document.addEventListener('world:pause', () => { paused = true; }); document.addEventListener('world:resume', () => { paused = false; });

const FIELD = 'input,textarea,select,[contenteditable]:not([contenteditable=false])';
const OWN = '[role=tablist],.stops,.boards,#steps,#trip-stage,#trip-root'; // these use the arrows themselves
const busy = () => paused || R.classList.contains('lock') || !!document.querySelector('dialog[open],[role=dialog][open]');
addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || busy()) return;
  const t = e.target as Element; if (t.closest?.(FIELD)) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    if (t.closest?.(OWN)) return; e.preventDefault();
    if (!e.repeat) { down = e.key; press(e.key === 'ArrowRight' ? 1 : -1, e.key); }
    return;
  }
  if (!on || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'h') $('#honk')!.click(); else if (k === 'l') $('#lights')!.click(); else if (k === 'c') toggleDash(); else if (e.key === '?') openDialog(list, document.activeElement as HTMLElement);
});
addEventListener('keyup', (e) => { if (e.key === down) { down = ''; release(); } });
