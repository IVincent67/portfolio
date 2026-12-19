/* Paste this into the inline <script> in Base.astro, after the existing theme line, so the first frame has the right theme.
   It is ES5 and needs no Intl: Manila is UTC+8 all year. Day is 06:00 to 17:30, as in liveTheme() below.

   try{if(localStorage.getItem('theme')==='live'){var d=new Date(),m=((d.getUTCHours()+8)%24)*60+d.getUTCMinutes();R.dataset.sky='live';R.dataset.theme=m>=360&&m<1050?'day':'sunset'}}catch(e){}
*/
import { setSky } from './world';
import { manila, onTick } from './clock';

const DAY_FROM = 6 * 60, DAY_TO = 17 * 60 + 30;
// Minutes since midnight in Manila.
const manilaMinutes = () => { const t = manila(); return t.h * 60 + t.m + t.s / 60; };

// 0..1 across the Manila day, 0 = midnight.
export function manilaTime(): number { return Math.min(1, Math.max(0, manilaMinutes() / 1440)); }
export function liveTheme(): 'day' | 'sunset' { const m = manilaMinutes(); return m >= DAY_FROM && m < DAY_TO ? 'day' : 'sunset'; }

function apply(snap: boolean) {
  const R = document.documentElement, th = liveTheme();
  if (R.dataset.theme !== th) { R.dataset.theme = th; document.dispatchEvent(new Event('world:redraw')); }
  R.dataset.sky = 'live';
  setSky('live', manilaTime(), snap);
}

let stop: (() => void) | null = null, shown = -1;
export function startLive() {
  stopTick(); shown = -1; // the shared clock ticks every second, the sky moves once a minute
  stop = onTick(() => { const t = manila(), k = t.h * 60 + t.m; if (k !== shown) { apply(shown < 0); shown = k; } });
}
const stopTick = () => { stop?.(); stop = null; };

export function stopLive() {
  stopTick();
  delete document.documentElement.dataset.sky;
  setSky(null, null);
}
