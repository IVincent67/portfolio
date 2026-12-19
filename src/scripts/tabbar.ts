import { $$ } from './util';
// Marks the tab for the section on screen.
const tabs = $$<HTMLAnchorElement>('#tabbar a'), secs = tabs.map((a) => document.getElementById(a.hash.slice(1))!);
let q = 0;
const mark = () => {
  q = 0; let hit = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) hit = i; });
  tabs.forEach((a, i) => { if (i === hit) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
};
const queue = () => { if (!q) q = requestAnimationFrame(mark); };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); mark();
