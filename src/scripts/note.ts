import { $, $$, still } from './util';

const spans = $$('#note span');
const items = $$('#steps li');
let timers: number[] = [];

function play() {
  timers.forEach(clearTimeout);
  timers = [];
  spans.forEach((s) => (s.className = ''));
  items.forEach((l) => l.classList.remove('in'));
  if (still) { items.forEach((l) => l.classList.add('in')); return; }
  spans.forEach((s, i) => {
    timers.push(
      window.setTimeout(() => (s.className = 'on'), 350 + i * 520),
      window.setTimeout(() => { s.className = 'gone'; items[i]?.classList.add('in'); }, 750 + i * 520),
    );
  });
}

const sheet = $('#sheet');
if (sheet) {
  if (still) play();
  else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { play(); o.disconnect(); } }, { threshold: 0.35 }).observe(sheet);
}
$('#again')?.addEventListener('click', play);
