import { $ } from './util';

const R = document.documentElement;
const btn = $<HTMLButtonElement>('#tog');

function paint() {
  const day = R.dataset.theme === 'day';
  if (btn) { btn.textContent = day ? 'Sunset mode' : 'Day mode'; btn.setAttribute('aria-pressed', String(day)); }
}
btn?.addEventListener('click', () => {
  const next = R.dataset.theme === 'day' ? 'sunset' : 'day';
  R.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch { /* storage blocked, choice lasts for this visit */ }
  paint();
});
paint();
