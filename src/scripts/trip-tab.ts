// The Play section tabs. The game itself (src/scripts/trip.ts) is fetched the first time its tab opens, never before.
import { $, $$ } from './util';

const root = $('#try'); const tabs = $$<HTMLButtonElement>('[role=tab]', root ?? document);
if (root && tabs.length === 2) {
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!), stage = $('#trip-stage')!;
  let mod: Promise<unknown> | null = null;
  const load = () => (mod ??= import('./trip').then((m) => m.mount(stage)).catch(() => { mod = null; }));
  const show = (i: number, focus = false) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; panels[k].classList.toggle('on', k === i); });
    if (focus) tabs[i].focus();
    if (i === 1) { load().then(() => document.dispatchEvent(new Event('trip:show'))); } else document.dispatchEvent(new Event('trip:hide'));
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? 1 : -1;
      if (k < 0) return; e.preventDefault(); show((k + 2) % 2, true);
    });
  });
  panels[1].hidden = true;
}
