// The jeepney horn: two short beeps made with Web Audio, only on a click. Nothing is created before that.
import { $, } from './util';
import { jeepAt, flash } from './world';

type Ctx = AudioContext;
let ctx: Ctx | null = null, dead = false;
const lastBy: Record<string, number> = {};

function audio(): Ctx | null {
  if (ctx || dead) return ctx;
  try {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!A) { dead = true; return null; }
    ctx = new A();
  } catch { dead = true; }
  return ctx;
}

function beep(c: Ctx, at: number) {
  const out = c.createGain(); out.gain.setValueAtTime(0.0001, at); out.gain.exponentialRampToValueAtTime(0.1, at + 0.02); out.gain.setValueAtTime(0.1, at + 0.15); out.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; out.connect(lp); lp.connect(c.destination);
  for (const f of [392, 494]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(out); o.start(at); o.stop(at + 0.22); }
}

function honk() {
  flash(); document.dispatchEvent(new Event('horn')); // the dashboard buzzes a phone for it
  const c = audio(); if (!c) return;
  const go = () => { try { const t = c.currentTime + 0.02; beep(c, t); beep(c, t + 0.25); } catch { /* no sound is fine */ } };
  try { if (c.state === 'suspended') { const r = c.resume(); if (r && r.then) r.then(go, () => {}); else go(); } else go(); } catch { /* ignore */ }
}

// One honk per 600 ms for each way of asking.
function ask(src: string) { const n = performance.now(); if (n - (lastBy[src] ?? -1e9) < 600) return; lastBy[src] = n; honk(); }

const SKIP = 'a[href],button,input,select,textarea,label,summary,dialog,[role=button],[role=dialog],[tabindex]:not([tabindex="-1"]),.panel,.card,.stat,.top,.ask,.stops,.sign,.tabp';

export function initHorn() {
  if (!$('#world') && !$('#honk')) return;
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null; if (!t || !t.closest) return;
    if (t.closest('#honk')) { ask('button'); return; }
    if (e.button === 0 && !t.closest(SKIP) && jeepAt(e.clientX, e.clientY)) ask('jeep');
  });
  const R = document.documentElement; let over = false;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target as Element | null, on = !!t && !!t.closest && !t.closest(SKIP) && jeepAt(e.clientX, e.clientY);
    if (on !== over) { over = on; R.classList.toggle('over-jeep', on); }
  }, { passive: true });
}
