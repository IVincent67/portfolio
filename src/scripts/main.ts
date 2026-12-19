import { $, $$, calm, clamp, store } from './util';
import { startWorld } from './world';
import './contact';
import './sky';
import './menu';
import { layout } from './drive';
import './skills';
import './tabbar';
import './kb';
import { initSummary } from './summary';
import { initRoute } from './route';
import { initHorn } from './horn';
import { initPage } from './page';
import './cards';

const R = document.documentElement;
startWorld(); initSummary(); initRoute(); initHorn(); initPage();

/* motion */
const motion = $('#motion')!;
const label = () => { motion.textContent = calm() ? 'Motion off' : 'Motion on'; motion.setAttribute('aria-pressed', String(!calm())); };
label();
const setMotion = (m: 'full' | 'calm') => {
  store.set('motion', m); R.dataset.motion = m; delete R.dataset.ask;
  R.removeAttribute('data-gentle'); // an explicit choice beats the device setting
  label(); layout(); document.dispatchEvent(new Event('world:redraw'));
};
motion.addEventListener('click', () => setMotion(calm() ? 'full' : 'calm'));
/* the one-time note on gentle devices: leaves after use, after Close, or after 8 seconds */
const hideAsk = () => { delete R.dataset.ask; };
$('#calm-now')?.addEventListener('click', () => setMotion('calm'));
$('#play-full')?.addEventListener('click', () => setMotion('full'));
$('#ask-x')?.addEventListener('click', hideAsk);
if (R.dataset.ask) { const t = () => setTimeout(hideAsk, 8000); if (R.classList.contains('go') || !$('#intro')) t(); else document.addEventListener('intro:done', t, { once: true }); }

/* reveal, count up, active link */
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('in');
  const s = e.target.querySelector<HTMLElement>('[data-count]'); if (!s || calm()) return;
  const to = +s.dataset.count!, from = s.dataset.plain ? to - 18 : 0, t0 = performance.now();
  const step = (t: number) => { const f = clamp((t - t0) / 1300); s.textContent = Math.round(from + (to - from) * (1 - (1 - f) ** 4)) + (s.dataset.suffix ?? ''); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}), { rootMargin: '0px 0px -12% 0px' });
$$('.rv').forEach((x) => io.observe(x));
const nav = new Map($$<HTMLAnchorElement>('.links a[href^="#"]').map((a) => [a.hash.slice(1), a]));
const spy = new IntersectionObserver((es) => es.forEach((e) => { const a = nav.get(e.target.id); if (e.isIntersecting) a?.setAttribute('aria-current', 'true'); else a?.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -50% 0px' });
nav.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

/* sorting game */
const list = $('#steps')!, score = $('#score')!; let t0 = 0, won = false;
const items = () => $$<HTMLLIElement>('li', list);
const flip = (act: () => void, skip?: Element) => {
  const a = new Map(items().map((l) => [l, l.getBoundingClientRect().top])); act(); if (calm()) return;
  items().forEach((l) => { const d = a.get(l)! - l.getBoundingClientRect().top; if (d && l !== skip) l.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); });
};
const moved = () => { if (!t0) t0 = performance.now(); won = false; items().forEach((l) => l.classList.remove('ok', 'no')); score.textContent = 'Clock is running.'; };
list.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('[data-d]'); if (!b) return; const li = b.closest('li')!; const s = b.dataset.d === '-1' ? li.previousElementSibling : li.nextElementSibling; if (!s) return; moved(); flip(() => (b.dataset.d === '-1' ? s.before(li) : s.after(li))); b.focus(); });
list.addEventListener('pointerdown', (e) => {
  const li = (e.target as Element).closest('li'); if (!li || (e.target as Element).closest('button') || e.button) return;
  if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.grip')) return; // touch elsewhere keeps scrolling the page
  e.preventDefault(); // mouse and grip drags must not select text
  let y0 = e.clientY; li.setPointerCapture(e.pointerId); li.classList.add('drag');
  const mv = (m: PointerEvent) => {
    li.style.transform = `translateY(${m.clientY - y0}px)`; const r = li.getBoundingClientRect(), mid = r.top + r.height / 2;
    const p = li.previousElementSibling as HTMLElement | null, x = li.nextElementSibling as HTMLElement | null, o = li.offsetTop;
    if (p && mid < p.getBoundingClientRect().top + p.offsetHeight / 2) { moved(); flip(() => p.before(li), li); } else if (x && mid > x.getBoundingClientRect().top + x.offsetHeight / 2) { moved(); flip(() => x.after(li), li); } else return;
    y0 += li.offsetTop - o; li.style.transform = `translateY(${m.clientY - y0}px)`;
  };
  const up = () => { li.classList.remove('drag'); li.style.transform = ''; li.removeEventListener('pointermove', mv); li.removeEventListener('pointerup', up); li.removeEventListener('pointercancel', up); };
  li.addEventListener('pointermove', mv); li.addEventListener('pointerup', up); li.addEventListener('pointercancel', up);
});
$('#check')!.addEventListener('click', () => {
  if (won) return; const l = items(), good = l.filter((x, i) => +x.dataset.n! === i).length; l.forEach((x, i) => { const ok = +x.dataset.n! === i; x.classList.toggle('ok', ok); x.classList.toggle('no', !ok); });
  if (good < l.length) { score.textContent = `${good} of ${l.length} in the right place. Keep going.`; return; }
  won = true; const s = Math.max(1, Math.round((performance.now() - (t0 || performance.now())) / 1000)), best = Math.min(s, +(store.get('best') ?? 9999)); store.set('best', String(best));
  score.textContent = (score.dataset.win ?? 'Standardized in {n} seconds.').replace('{n}', String(s)) + ` Your best is ${best}.`; document.dispatchEvent(new Event('world:party'));
});
$('#shuffle')!.addEventListener('click', () => { t0 = 0; won = false; flip(() => { let o: HTMLLIElement[]; do { o = items().sort(() => Math.random() - 0.5); } while (o.some((x, i) => +x.dataset.n! === i)); list.append(...o); }); items().forEach((l) => l.classList.remove('ok', 'no')); score.textContent = 'The clock starts on your first move.'; });

/* clocks */
const clock = () => { const f = (tz?: string) => new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date()); $('#clk-m')!.textContent = f('Asia/Manila'); $('#clk-v')!.textContent = f(); };
clock(); setInterval(clock, 15000);
