import { $, $$, clamp, still } from './util';

// A small jeepney drives down the road and each job lights up as it passes.
const road = $('#road');
const done = $('#done');
const car = $('#car');
const stops = $$('.stop');
let queued = 0;

function tick() {
  queued = 0;
  if (!road || !done || !car) return;
  const b = road.getBoundingClientRect();
  const span = b.height - 60;
  const y = still ? span : clamp((innerHeight * 0.6 - b.top) / b.height) * span;
  done.style.height = y + 'px';
  car.style.transform = `translateY(${y}px)`;
  stops.forEach((s) => s.classList.toggle('on', still || s.offsetTop <= y + 30));
}
const queue = () => { if (!queued) queued = requestAnimationFrame(tick); };
if (!still) { addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); }
tick();
