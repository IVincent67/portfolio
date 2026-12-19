import { $, store } from './util';
import { startLive, stopLive } from './live';
// One button cycles the skies in this order. Live follows the real time in Manila.
const SKIES: { id: string; name: string }[] = [{ id: 'sunset', name: 'Sunset' }, { id: 'day', name: 'Day' }, { id: 'live', name: 'Live' }];
const R = document.documentElement, btn = $('#theme')!;
let i = Math.max(0, SKIES.findIndex((s) => s.id === (store.get('theme') ?? R.dataset.theme)));
function paint() {
  const s = SKIES[i], next = SKIES[(i + 1) % SKIES.length];
  if (s.id === 'live') startLive(); else { stopLive(); R.dataset.theme = s.id; }
  const pre = document.createElement('span'), nm = document.createElement('span'); pre.className = 'pre'; pre.textContent = 'Sky: '; nm.textContent = s.name;
  btn.textContent = ''; btn.append(pre, nm);
  btn.setAttribute('aria-label', `Sky: ${s.name}. Change to ${next.name}`);
}
paint();
btn.addEventListener('click', () => { i = (i + 1) % SKIES.length; store.set('theme', SKIES[i].id); paint(); document.dispatchEvent(new Event('world:redraw')); });
