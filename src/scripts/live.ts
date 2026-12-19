/* Paste this into the inline <script> in Base.astro, after the existing theme line, so the first frame has the right theme.
   It is ES5 and needs no Intl: Manila is UTC+8 all year. Day is 06:00 to 17:30, as in liveTheme() below.

   try{if(localStorage.getItem('theme')==='live'){var d=new Date(),m=((d.getUTCHours()+8)%24)*60+d.getUTCMinutes();R.dataset.sky='live';R.dataset.theme=m>=360&&m<1050?'day':'sunset'}}catch(e){}
*/
import { setSky } from './world';

const DAY_FROM = 6 * 60, DAY_TO = 17 * 60 + 30;
let fmt: Intl.DateTimeFormat | null | undefined, timer = 0;

// Minutes since midnight in Manila.
function manilaMinutes(): number {
  const now = new Date(Date.now());
  if (fmt === undefined) {
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch { fmt = null; }
  }
  if (fmt) {
    try {
      let h = 0, m = 0, s = 0;
      for (const p of fmt.formatToParts(now)) { if (p.type === 'hour') h = parseInt(p.value, 10); else if (p.type === 'minute') m = parseInt(p.value, 10); else if (p.type === 'second') s = parseInt(p.value, 10); }
      if (isFinite(h + m + s)) return (h % 24) * 60 + m + s / 60; // "24" at midnight becomes 0
    } catch { /* fall through to the fixed offset */ }
  }
  return ((now.getUTCHours() + 8) % 24) * 60 + now.getUTCMinutes() + now.getUTCSeconds() / 60;
}

// 0..1 across the Manila day, 0 = midnight.
export function manilaTime(): number { return Math.min(1, Math.max(0, manilaMinutes() / 1440)); }
export function liveTheme(): 'day' | 'sunset' { const m = manilaMinutes(); return m >= DAY_FROM && m < DAY_TO ? 'day' : 'sunset'; }

function apply(snap: boolean) {
  const R = document.documentElement, th = liveTheme();
  if (R.dataset.theme !== th) { R.dataset.theme = th; document.dispatchEvent(new Event('world:redraw')); }
  R.dataset.sky = 'live';
  setSky('live', manilaTime(), snap);
}

export function startLive() {
  clearInterval(timer); apply(true);
  timer = window.setInterval(() => apply(false), 60000);
}

export function stopLive() {
  clearInterval(timer); timer = 0;
  delete document.documentElement.dataset.sky;
  setSky(null, null);
}
