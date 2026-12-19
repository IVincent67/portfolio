import { $, $$, calm, clamp, phone, store } from './util';
import { openDialog, closeDialog } from './dialog';
import { press, release, step } from './gas';
import { lights, lightsOn } from './world';
import { getCursor, setCursor } from './hover';

/* The dashboard. One node: a strip on desktop, a bottom sheet on phones. Small copies (gutters, the row under the boards) call it through data-act. */
const R = document.documentElement, dash = $('#dash')!, wheel = $('#wheel')!, head = $('#top')!, boards = $('.boards');
const land = matchMedia('(max-height:499px) and (min-width:600px)');
const fold = $('#fold')!, lightsBtn = $('#lights')!, needle = $('#needle');
const ACT: Record<string, [string, number]> = { gas: ['gas', 1], rev: ['rev', -1] };
for (const [id, a] of [['rev', 'rev'], ['prev', 'prev'], ['gas', 'gas'], ['next', 'next']]) $('#' + id)!.dataset.act = a;

/* open and close the sheet (phones) */
export function openSheet(from?: HTMLElement) { if (phone.matches) openDialog(dash, from ?? wheel); }
dash.addEventListener('close', () => { dash.setAttribute('role', 'group'); dash.removeAttribute('aria-modal'); });
phone.addEventListener('change', () => { if (!phone.matches) closeDialog(dash); tuck(); });
$('#dash-open')!.addEventListener('click', (e) => openSheet(e.currentTarget as HTMLElement));

/* fold: remembered; phones always show everything in the sheet */
export function setFold(open: boolean) { want = open; auto = false; if (open) R.dataset.dash = 'open'; else R.removeAttribute('data-dash'); fold.setAttribute('aria-expanded', String(open)); store.set('dash', open ? 'open' : 'fold'); tuck(); }
export const toggleDash = () => { if (phone.matches) openSheet(); else setFold(!want); };
fold.setAttribute('aria-expanded', String(R.dataset.dash === 'open'));
fold.addEventListener('click', () => setFold(R.dataset.dash !== 'open'));

/* buttons: hold to drive, tap for the rest */
const ctl = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-act]');
const drive = (el: HTMLElement | null) => { const a = el && ACT[el.dataset.act!]; return a ? a[1] : 0; };
let keyHeld = false;
document.addEventListener('pointerdown', (e) => {
  const el = ctl(e), d = drive(el); if (!d || e.button) return;
  try { el!.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  press(d as 1 | -1);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(t, (e) => { if (drive(ctl(e))) release(); });
document.addEventListener('contextmenu', (e) => { if (drive(ctl(e))) e.preventDefault(); });
document.addEventListener('keydown', (e) => { const d = drive(ctl(e)); if (!d || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); if (!e.repeat && !keyHeld) { keyHeld = true; press(d as 1 | -1, e.key); } });
document.addEventListener('keyup', (e) => { const el = ctl(e); if (!drive(el) || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); keyHeld = false; release(); });
document.addEventListener('focusout', (e) => { if (keyHeld && drive(ctl(e))) { keyHeld = false; release(); } });
document.addEventListener('click', (e) => {
  const el = ctl(e); if (!el) return; const a = el.dataset.act!;
  if (a === 'prev' || a === 'next') step(a === 'next' ? 1 : -1);
  else if (a === 'horn') $('#honk')!.click();
  else if (a === 'route') $('#route-open')!.click();
  else if (e.detail === 0 && ACT[a]) { press(ACT[a][1] as 1 | -1); setTimeout(release, 700); } // a screen reader's activation, no key or pointer
});

/* the other controls */
lightsBtn.addEventListener('click', () => { lights(!lightsOn()); sync(); });
$('#party')!.addEventListener('click', () => document.dispatchEvent(new Event('world:party')));
const curs = $$<HTMLButtonElement>('[data-cur]');
const paintCur = () => curs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cur === getCursor())));
curs.forEach((b) => b.addEventListener('click', () => { setCursor(b.dataset.cur!); paintCur(); }));
paintCur();
const sync = () => lightsBtn.setAttribute('aria-pressed', String(lightsOn()));
document.addEventListener('world:redraw', sync);

/* a short buzz for the horn and for stamps, where the phone has one and Motion is on */
const buzz = () => { if (!calm() && navigator.vibrate) try { navigator.vibrate(12); } catch { /* not allowed */ } };
document.addEventListener('horn', buzz); document.addEventListener('route:stamp', buzz);

/* while the game fills the screen: no gutters, no wheel */
document.addEventListener('world:pause', () => R.classList.add('gm')); document.addEventListener('world:resume', () => R.classList.remove('gm'));

/* the speed needle follows the real scrolling, and sleeps when everything is still */
let lx = scrollY, lt = 0, sp = 0, still = 0, nraf = 0;
const frame = (t: number) => {
  nraf = 0; const y = scrollY + (boards?.scrollLeft ?? 0), dt = Math.max(1, t - lt) / 1000; lt = t;
  sp += (Math.abs(y - lx) / dt - sp) * 0.3; lx = y; still = sp < 8 ? still + 1 : 0; if (sp < 8 && still > 8) sp = 0;
  needle?.setAttribute('transform', `rotate(${(clamp(sp / 1800) * 240 - 120).toFixed(1)} 50 50)`);
  if (sp || still <= 8) nraf = requestAnimationFrame(frame); else needle?.setAttribute('transform', 'rotate(-120 50 50)');
};
const wake = () => { if (!nraf && !document.hidden && dash.getClientRects().length) { lt = performance.now(); lx = scrollY + (boards?.scrollLeft ?? 0); still = 0; nraf = requestAnimationFrame(frame); } };
needle?.setAttribute('transform', 'rotate(-120 50 50)');
/* desktop: the strip tucks into one wheel button when it would sit on a panel, a stat or the footer */
const solids = $$('.panel,.stat,.foot,.card,.stops button,.hero h1,.hero .role,.hero .row .btn,.hero .lead');
let hot = false, over = false, tucked = false;
// Where it would sit unfolded. While it is folded we unfold it for a moment, measure, and fold it back before anything is drawn.
const covers = (open: boolean) => {
  const was = R.dataset.dash; if (open && was !== 'open') R.dataset.dash = 'open';
  const d = dash.getBoundingClientRect(); if (open && was !== 'open') { if (was) R.dataset.dash = was; else R.removeAttribute('data-dash'); }
  return solids.some((e) => { if (e.hasAttribute('data-off')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > d.top && r.top < d.bottom && r.right > d.left && r.left < d.right; });
};
let want = R.dataset.dash === 'open', auto = false;
function tuck() {
  if (phone.matches) { if (tucked) { tucked = false; R.removeAttribute('data-tuck'); } return; }
  if (document.querySelector('dialog[open]')) return; // a dialog is open: leave it as it is
  const busy = hot || over || R.dataset.drv || dash.contains(document.activeElement);
  // unfolded and something comes under it: it folds itself, and opens again when the way is clear
  if (want && !busy) { const c = covers(true); if (c && !auto) { auto = true; R.removeAttribute('data-dash'); } else if (!c && auto) { auto = false; R.dataset.dash = 'open'; } }
  const t = !hot && !over && !R.dataset.drv && R.dataset.dash !== 'open' && !dash.contains(document.activeElement) && covers(false);
  if (t !== tucked) { tucked = t; R.toggleAttribute('data-tuck', t); }
}
dash.addEventListener('pointerenter', () => { over = true; }); dash.addEventListener('pointerleave', () => { over = false; setTimeout(tuck, 500); });
wheel.addEventListener('pointerenter', () => { if (phone.matches) return; hot = true; tuck(); setTimeout(() => { hot = false; if (!over) tuck(); }, 900); });
wheel.addEventListener('focus', () => { if (phone.matches) return; hot = true; tuck(); $('#gas')!.focus(); hot = false; });
wheel.addEventListener('click', () => { if (phone.matches) openSheet(wheel); else { hot = true; tuck(); $('#gas')!.focus(); hot = false; } });
dash.addEventListener('focusout', () => setTimeout(tuck, 0)); document.addEventListener('close', () => setTimeout(tuck, 700), true);

/* phone: the wheel slides away on the way down and comes back on the way up, or at rest in the hero and the drive */
const row = $('.drow');
let ly = scrollY, idle = 0, qr = 0;
const calmSpot = () => { const d = $('#experience')!.getBoundingClientRect(); return scrollY < innerHeight * 0.5 || (d.top < innerHeight * 0.6 && d.bottom > innerHeight * 0.4); };
const onScroll = () => {
  qr = 0; const dy = scrollY - ly;
  if (Math.abs(dy) > 6) {
    ly = scrollY;
    if (land.matches) head.classList.toggle('hid', dy > 0 && scrollY > 60); else wheel.classList.toggle('away', dy > 0 && scrollY > 80);
  }
  if (!land.matches && scrollY < 60) head.classList.remove('hid');
  clearTimeout(idle); idle = window.setTimeout(() => { if (calmSpot()) wheel.classList.remove('away'); }, 700);
  if (row) { const r = row.getBoundingClientRect(); wheel.classList.toggle('near', !land.matches && r.width > 0 && r.bottom > innerHeight - 140 && r.top < innerHeight); }
  sync(); tuck(); wake();
};
const queue = () => { if (!qr) qr = requestAnimationFrame(onScroll); };
addEventListener('scroll', queue, { passive: true }); boards?.addEventListener('scroll', wake, { passive: true }); addEventListener('resize', queue);
head.addEventListener('focusin', () => head.classList.remove('hid')); head.addEventListener('pointerdown', () => head.classList.remove('hid'));
land.addEventListener('change', () => { head.classList.remove('hid'); wheel.classList.remove('away'); });

/* turning the phone keeps the same stop: remember where we were, put it back after the new layout */
const secs = () => ['.hero', '#experience', '#skills', '#try', '#about', '#contact'].map((q) => $(q)).filter(Boolean) as HTMLElement[];
let anc: { el: HTMLElement | null; k: number } = { el: null, k: 0 }, quiet = 0, was = land.matches;
const note = () => { if (performance.now() - quiet < 1600) return; let el: HTMLElement | null = null; for (const s of secs()) if (s.getBoundingClientRect().top <= innerHeight * 0.45) el = s; const c = $$('.card'), pt = c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : 0; anc = { el, k: boards && phone.matches && pt ? Math.round(boards.scrollLeft / pt) : +($('.stops [aria-current]')?.getAttribute('data-stop') ?? 0) }; };
addEventListener('scroll', note, { passive: true }); boards?.addEventListener('scroll', note, { passive: true }); note();
addEventListener('resize', () => {
  quiet = performance.now(); if (land.matches === was) return; was = land.matches; const a = anc;
  const back = () => {
    if (!a.el) return; const h = R.style.scrollBehavior; R.style.scrollBehavior = 'auto';
    if (a.el.classList.contains('hero')) scrollTo(0, 0); else a.el.scrollIntoView({ block: 'start' });
    const c = $$('.card'); if (a.el.id === 'experience' && boards && phone.matches && c[a.k]) boards.scrollLeft = c[a.k].offsetLeft - c[0].offsetLeft;
    R.style.scrollBehavior = h;
  };
  requestAnimationFrame(() => requestAnimationFrame(() => { back(); setTimeout(back, 250); })); // twice: fonts and boards settle late
});
// the page settles late (loading screen, fonts, entrances): look again
addEventListener('load', () => setTimeout(tuck, 300)); document.addEventListener('intro:done', () => setTimeout(tuck, 1800)); addEventListener('resize', () => setTimeout(tuck, 400));
setInterval(() => { if (!document.hidden && !phone.matches) tuck(); }, 1500); // entrances and late layout move things without a scroll
tuck(); sync(); onScroll();
