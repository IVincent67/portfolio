// The route card: six stops, stamped as the visitor reaches them. Saved in localStorage ('route').
import { $, $$, calm, gentle, store, phone } from './util';
import { openDialog, closeDialog } from './dialog';

const SLOTS: [string, string, string][] = [['drive', 'Drive', '#experience'], ['skills', 'Skills', '#skills'], ['play', 'Play', '#try'], ['about', 'About', '#about'], ['cv', 'CV', '/cv/'], ['contact', 'Contact', '#contact']];
const IDS = SLOTS.map((s) => s[0]), NAME: Record<string, string> = Object.fromEntries(SLOTS.map((s) => [s[0], s[1]]));
const readList = (k: string): string[] => { try { const v = JSON.parse(store.get(k) || '[]'); return Array.isArray(v) ? IDS.filter((i) => v.includes(i)) : []; } catch { return []; } };
const got = () => readList('route');
let onAdd: ((id: string) => void) | null = null;

// Also used on /cv/: the stop is saved, and the card on the home page shows it.
export function stamp(id: string) {
  if (!IDS.includes(id)) return;
  const a = got(); if (a.includes(id)) return;
  store.set('route', JSON.stringify([...a, id])); if (onAdd) onAdd(id); document.dispatchEvent(new Event('route:stamp'));
}

export function initRoute() {
  const d = $('#route'); if (!d) return;
  const open = $('#route-open'), pg = $('#route-pg'), reset = $('#route-reset'), items = $$<HTMLElement>('#route .stamp');
  const who = new Map<Element, string>(), timers = new Map<string, number>(), inBand = new Set<string>(), needLeave = new Set<string>(), fresh = new Set<string>();
  let shown = false;
  const toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite'); document.body.appendChild(toast);
  // Phones: just under the header (or at the top edge when the header is hidden), moved down past any control it would cover.
  const place = () => {
    if (!phone.matches) { toast.style.top = ''; return; }
    const hd = $('#top'), hb = hd?.getBoundingClientRect(), base = hb && hb.bottom > 4 && getComputedStyle(hd!).visibility !== 'hidden' ? hb.bottom + 6 : 6;
    const w = toast.offsetWidth, h = toast.offsetHeight, l = (innerWidth - w) / 2 - 4, r = l + w + 8, ctl: DOMRect[] = [];
    for (const e of $$('a,button,input,textarea,select,summary,.sign,[role=tab]')) { if (e.closest('.toast,#top')) continue; const b = e.getBoundingClientRect(); if (b.width && b.bottom > base && b.top < innerHeight && b.right > l && b.left < r && getComputedStyle(e).visibility !== 'hidden') ctl.push(b); }
    let y = base; while (y < innerHeight * 0.6 && ctl.some((b) => b.bottom > y - 4 && b.top < y + h + 4)) y += 8;
    toast.style.top = `calc(env(safe-area-inset-top, 0px) + ${y < innerHeight * 0.6 ? y : base}px)`;
  };
  let tt = 0; const say = (id: string) => { toast.textContent = ''; window.setTimeout(() => { toast.textContent = `Stamped: ${NAME[id]}`; place(); toast.setAttribute('data-show', ''); }, 30); clearTimeout(tt); tt = window.setTimeout(() => toast.removeAttribute('data-show'), 2000); };

  function render() {
    const a = got();
    for (const li of items) {
      const k = li.dataset.k!, on = a.includes(k), link = $<HTMLAnchorElement>('.slot', li)!, sr = $('.sr', li)!;
      if (on) li.setAttribute('data-on', ''); else li.removeAttribute('data-on');
      if (on) link.removeAttribute('href'); else link.setAttribute('href', link.dataset.href!);
      sr.textContent = on ? 'stamped' : 'not stamped';
    }
    if (pg) pg.textContent = a.length === IDS.length ? 'Full route complete' : `${a.length} of ${IDS.length} stops`;
  }

  function add(id: string) { // a stop was reached while the visitor is on this page
    fresh.add(id); if (!shown) say(id); // the card is closed, so the toast is the news
    if (shown) { render(); } 
  }
  onAdd = add;

  // A section counts after it has been in the middle of the screen for about 600 ms. Nothing counts while the card is open.
  function arm(k: string) {
    if (shown || timers.has(k) || !inBand.has(k) || needLeave.has(k) || got().includes(k)) return;
    timers.set(k, window.setTimeout(() => { timers.delete(k); if (!shown && inBand.has(k)) stamp(k); }, 600));
  }
  const stopAll = () => { timers.forEach((t) => clearTimeout(t)); timers.clear(); };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const k = who.get(e.target)!;
        if (e.isIntersecting) { inBand.add(k); arm(k); } else { inBand.delete(k); needLeave.delete(k); const t = timers.get(k); if (t) { clearTimeout(t); timers.delete(k); } }
      }
    }, { rootMargin: '-42% 0px -42% 0px' });
    for (const [k, , href] of SLOTS) { if (href[0] !== '#') continue; const el = $(href); if (el) { who.set(el, k); io.observe(el); } }
  }

  d.addEventListener('close', () => { shown = false; for (const k of inBand) arm(k); });
  // The opener may sit in a menu that closes itself. Then focus goes to the menu button.
  const visible = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const back = { isConnected: true, focus() { const o = open as HTMLElement | null, m = $<HTMLElement>('#menu'); (visible(o) ? o! : visible(m) ? m! : o ?? m)?.focus(); } } as unknown as HTMLElement;

  open?.addEventListener('click', () => {
    stopAll(); shown = true; render();
    const seen = readList('route-seen'), a = got(), news = a.filter((k) => !seen.includes(k) || fresh.has(k)); fresh.clear();
    store.set('route-seen', JSON.stringify(a));
    openDialog(d, back);
    const motion = !calm() && !gentle();
    if (motion && news.length) { requestAnimationFrame(() => { for (const li of items) if (news.includes(li.dataset.k!)) { li.classList.add('thump'); li.addEventListener('animationend', () => li.classList.remove('thump'), { once: true }); } }); }
    if (a.length === IDS.length && news.length && motion) window.setTimeout(() => document.dispatchEvent(new Event('world:party')), 450);
  });

  reset?.addEventListener('click', () => {
    store.set('route', '[]'); store.set('route-seen', '[]'); fresh.clear(); stopAll();
    for (const k of inBand) needLeave.add(k); // stamped again only after leaving and coming back
    render();
  });

  // An empty slot leads to its section. The card closes first.
  d.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a.slot[href]'); if (!a) return;
    const h = a.getAttribute('href')!; if (h[0] !== '#') { closeDialog(d); return; }
    const to = $(h); if (!to) return; e.preventDefault();
    d.addEventListener('close', () => { to.scrollIntoView(); history.replaceState(null, '', h); }, { once: true }); closeDialog(d);
  });
  render();
}
