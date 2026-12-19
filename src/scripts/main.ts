import { $, $$, calm, gentle, clamp, smooth, store } from './util';
import { startWorld } from './world';
import './contact';

const R = document.documentElement;
startWorld();

/* theme, motion, menu */
const theme = $('#theme')!, motion = $('#motion')!;
const label = () => { theme.textContent = R.dataset.theme === 'day' ? 'Sunset' : 'Day'; theme.setAttribute('aria-label', `Switch to ${theme.textContent} theme`); motion.textContent = calm() ? 'Motion off' : 'Motion on'; motion.setAttribute('aria-pressed', String(!calm())); };
label();
theme.addEventListener('click', () => { R.dataset.theme = R.dataset.theme === 'day' ? 'sunset' : 'day'; store.set('theme', R.dataset.theme); label(); document.dispatchEvent(new Event('world:redraw')); });
const setMotion = (m: 'full' | 'calm') => {
  store.set('motion', m); R.dataset.motion = m; delete R.dataset.ask;
  if (m === 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches) R.setAttribute('data-gentle', ''); else R.removeAttribute('data-gentle');
  label(); layout(); document.dispatchEvent(new Event('world:redraw'));
};
motion.addEventListener('click', () => setMotion(calm() ? 'full' : 'calm'));
/* the one-time note on gentle devices: leaves after use, after Close, or after 8 seconds */
const hideAsk = () => { delete R.dataset.ask; };
$('#calm-now')?.addEventListener('click', () => setMotion('calm'));
$('#ask-x')?.addEventListener('click', hideAsk);
if (R.dataset.ask) { const t = () => setTimeout(hideAsk, 8000); if (R.classList.contains('go') || !$('#intro')) t(); else document.addEventListener('intro:done', t, { once: true }); }
const menu = $('#menu')!, drawer = $('#drawer')!;
const openMenu = (o: boolean) => { drawer.hidden = !o; menu.setAttribute('aria-expanded', String(o)); };
menu.addEventListener('click', () => openMenu(drawer.hidden)); drawer.addEventListener('click', () => openMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) { openMenu(false); menu.focus(); } });

/* the drive: billboards pass by while the section is pinned */
const drive = $('#experience')!, cards = $$('.card', drive), stops = $$<HTMLButtonElement>('[data-stop]', drive), fill = $('.fill', drive)!;
const n = cards.length; let cur = -1;
const progress = () => { const b = drive.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)) * (n - 1); };
function place() {
  const p = calm() ? n - 1 : progress(), i = Math.min(n - 2, Math.floor(p)), e = i + smooth((p - i - 0.28) / 0.6), gap = Math.max(innerWidth * 0.94, 680);
  if (calm()) cards.forEach((c) => { c.style.cssText = ''; });
  else if (gentle()) cards.forEach((c, k) => { const d = k - e; c.style.transform = `translate3d(${(d * 10).toFixed(1)}px,0,0)`; c.style.opacity = String(clamp(1 - Math.abs(d) * 1.4)); c.style.visibility = Math.abs(d) > 0.7 ? 'hidden' : 'visible'; });
  else cards.forEach((c, k) => { const d = k - e; c.style.transform = `translate3d(${(d * gap).toFixed(1)}px,${(Math.abs(d) * 14).toFixed(1)}px,0) rotate(${(d * 2.4).toFixed(2)}deg)`; c.style.opacity = ''; c.style.visibility = Math.abs(d) > 1.05 ? 'hidden' : 'visible'; });
  fill.style.transform = `scaleX(${(e / (n - 1)).toFixed(4)})`;
  const a = Math.round(e); if (a !== cur) { cur = a; stops.forEach((s, k) => { s.toggleAttribute('data-done', k <= a); if (k === a) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); }); }
}
const goStop = (k: number) => {
  if (calm()) { cards[k].scrollIntoView({ block: 'center' }); return; }
  const top = drive.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (k / (n - 1)) * (drive.offsetHeight - innerHeight), behavior: gentle() ? 'auto' : 'smooth' });
};
stops.forEach((s, k) => s.addEventListener('click', () => goStop(k)));
$('.stops', drive)!.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const k = clamp(cur + d, 0, n - 1); stops[k].focus({ preventScroll: true }); goStop(k); });
$$<HTMLAnchorElement>('[data-job]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goStop(cards.findIndex((c) => c.id === 'job-' + a.dataset.job)); }));
let q = 0; const layout = () => { place(); q = 0; };
const queue = () => { if (!q) q = requestAnimationFrame(layout); };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); layout();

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

/* skills */
const tabs = $$<HTMLButtonElement>('[role=tab]');
const pick = (k: number, focus = false) => tabs.forEach((t, i) => { const on = i === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#p' + i)!.toggleAttribute('data-on', on); if (on && focus) t.focus(); });
tabs.forEach((t, i) => { t.addEventListener('click', () => pick(i)); t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); });
  t.addEventListener('keydown', (e) => { const d = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });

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
  if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.grip')) return; // touch elsewhere keeps scrolling the page e.preventDefault();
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
