import { $$, clamp, still } from './util';

// Scrolling the first screen sets the sun, shows stars and lights the city in three groups.
const R = document.documentElement;
const wins = $$('.w');
let queued = 0;

function tick() {
  queued = 0;
  const p = still ? 0 : clamp(scrollY / (innerHeight * 1.05));
  R.style.setProperty('--s', p.toFixed(3));
  R.style.setProperty('--n', clamp((p - 0.3) / 0.7).toFixed(3));
  wins.forEach((w, i) => w.classList.toggle('lit', p > 0.35 + (i % 3) * 0.2));
}
const queue = () => { if (!queued && !document.hidden) queued = requestAnimationFrame(tick); };

if (!still) {
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
}
// Pause the looping scene animations while the tab is hidden.
document.addEventListener('visibilitychange', () => {
  R.classList.toggle('paused', document.hidden);
  if (!document.hidden) queue();
});
tick();
