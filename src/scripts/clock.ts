// One clock for the whole site: the dashboard, the tower, About and the Live sky all read from here.
// Manila time comes from Intl, with the fixed UTC+8 as fallback (Manila has no clock changes).
export interface Manila { y: number; mo: number; d: number; wd: number; h: number; m: number; s: number }
const ZONE = 'Asia/Manila', EIGHT = 8 * 3600000, MIN = 60000;
const make = (o: Intl.DateTimeFormatOptions, loc?: string) => { try { return new Intl.DateTimeFormat(loc ?? [], { timeZone: ZONE, ...o }); } catch { return null; } };
const parts = make({ hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }, 'en-GB');
// 12 or 24 hours follows the visitor's browser.
const full = make({ hour: 'numeric', minute: '2-digit', second: '2-digit' }), short = make({ hour: 'numeric', minute: '2-digit' }), date = make({ weekday: 'long', month: 'long', day: 'numeric' }, 'en-US');
const two = (n: number) => String(n).padStart(2, '0');

let cacheAt = -1, cache: Manila;
export function manila(now = Date.now()): Manila {
  const sec = Math.floor(now / 1000); if (sec === cacheAt) return cache;
  const u = new Date(sec * 1000 + EIGHT); // read with the UTC getters, this is Manila
  let o: Manila = { y: u.getUTCFullYear(), mo: u.getUTCMonth() + 1, d: u.getUTCDate(), wd: u.getUTCDay(), h: u.getUTCHours(), m: u.getUTCMinutes(), s: u.getUTCSeconds() };
  if (parts) try {
    const v: Record<string, number> = {}; for (const p of parts.formatToParts(sec * 1000)) v[p.type] = parseInt(p.value, 10);
    if (isFinite(v.year + v.month + v.day + v.hour + v.minute + v.second)) o = { y: v.year, mo: v.month, d: v.day, wd: new Date(Date.UTC(v.year, v.month - 1, v.day)).getUTCDay(), h: v.hour % 24, m: v.minute, s: v.second };
  } catch { /* the fixed offset is right too */ }
  cacheAt = sec; return (cache = o);
}
export function handAngles() { const { h, m, s } = manila(), T = Math.PI * 2; return { s: (s / 60) * T, m: ((m + s / 60) / 60) * T, h: (((h % 12) + m / 60) / 12) * T }; }
const say = (f: Intl.DateTimeFormat | null, sec: boolean) => { if (f) try { return f.format(Date.now()); } catch { /* below */ } const t = manila(); return `${t.h % 12 || 12}:${two(t.m)}${sec ? ':' + two(t.s) : ''} ${t.h < 12 ? 'AM' : 'PM'}`; };
export const timeText = () => say(full, true);
export const shortText = () => say(short, false);
export const dateText = () => { if (date) try { return date.format(Date.now()); } catch { /* below */ } const t = manila(); return `${t.y}-${two(t.mo)}-${two(t.d)}`; };
// The visitor's own offset is asked every time, so a clock change abroad shows up at once.
export function diffText() {
  const d = -new Date().getTimezoneOffset() - EIGHT / MIN; if (!d) return 'Same time as you.';
  const n = Math.round((Math.abs(d) / 60) * 100) / 100; return `You’re ${n} ${n === 1 ? 'hour' : 'hours'} ${d < 0 ? 'behind' : 'ahead of'} me.`;
}
export const greeting = () => { const { h } = manila(); return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening'; };

/* one timer, lined up with the start of each second */
const subs = new Set<() => void>(); let timer = 0;
const run = () => { subs.forEach((f) => f()); };
const arm = () => { clearTimeout(timer); timer = 0; if (subs.size && !document.hidden) timer = window.setTimeout(() => { run(); arm(); }, 1000 - (Date.now() % 1000) + 4); };
export function onTick(f: () => void) { subs.add(f); f(); if (!timer) arm(); return () => { subs.delete(f); if (!subs.size) arm(); }; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); arm(); });
addEventListener('pageshow', () => { run(); arm(); });

/* every [data-clock] on the page is filled here */
// Motion off means nothing on the page ticks: hours and minutes only, like the tower.
const TEXT: Record<string, () => string> = { time: () => (document.documentElement.dataset.motion === 'calm' ? shortText() : timeText()), short: shortText, date: dateText, diff: diffText, greet: greeting };
const spots = [...document.querySelectorAll<HTMLElement>('[data-clock]')];
if (spots.length) onTick(() => {
  const t = manila();
  for (const e of spots) {
    const k = e.dataset.clock!, v = TEXT[k](); if (e.textContent !== v) e.textContent = v;
    if (e instanceof HTMLTimeElement) e.dateTime = k === 'date' ? `${t.y}-${two(t.mo)}-${two(t.d)}` : `${t.y}-${two(t.mo)}-${two(t.d)}T${two(t.h)}:${two(t.m)}${k === 'time' ? ':' + two(t.s) : ''}+08:00`;
  }
});
