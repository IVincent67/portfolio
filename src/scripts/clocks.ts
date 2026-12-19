import { $ } from './util';
import { profile } from '../data/profile';

const fmt = (tz?: string) => new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit', timeZone: tz });
const manila = $('#clk-m');
const you = $('#clk-v');

function paint() {
  const now = new Date();
  if (manila) manila.textContent = fmt(profile.timeZone).format(now);
  if (you) you.textContent = fmt().format(now);
}
paint();
setInterval(() => { if (!document.hidden) paint(); }, 15000);
