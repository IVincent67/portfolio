import { $ } from './util';
import { openDialog } from './dialog';
import { profile } from '../data/profile';

const form = $<HTMLFormElement>('#form')!, err = $('#err')!, send = $<HTMLButtonElement>('#send')!, sent = $('#sent')!;
sent.dataset.full = ''; // covers the whole screen, so the world stops drawing
// EmailJS loads when the form is first used. Checks below run without it.
let mail: Promise<typeof import('@emailjs/browser')> | null = null;
const loadMail = () => (mail ??= import('@emailjs/browser'));
form.addEventListener('focusin', () => { loadMail().catch(() => { mail = null; }); }, { once: true });
const KEY = import.meta.env.PUBLIC_EMAILJS_PUBLIC_KEY, SERVICE = import.meta.env.PUBLIC_EMAILJS_SERVICE_ID, TEMPLATE = import.meta.env.PUBLIC_EMAILJS_TEMPLATE_ID;
function fail(text: string, field?: string) {
  err.textContent = text + ' '; err.hidden = false;
  if (field) { const f = $(field)!; f.setAttribute('aria-invalid', 'true'); f.focus(); return; }
  const a = document.createElement('a'); a.href = profile.linkedin; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Message Ian on LinkedIn instead.'; err.append(a);
}
form.addEventListener('input', (e) => (e.target as Element).removeAttribute('aria-invalid'));
form.addEventListener('submit', async (e) => {
  e.preventDefault(); err.hidden = true;
  const d = new FormData(form), v = (k: string) => String(d.get(k) ?? '').trim();
  if (v('website')) return; // bots fill this, people never see it
  if (!v('from_name')) return fail('Add your name.', '#f-name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('reply_to'))) return fail('Add a valid email, for example name@company.com.', '#f-email');
  if (!v('message')) return fail('Write a short message.', '#f-msg');
  if (!KEY || !SERVICE || !TEMPLATE) return fail('The form is not connected yet. Your text is kept.');
  send.disabled = true; send.textContent = 'Sending';
  try {
    const emailjs = (await loadMail()).default;
    await emailjs.send(SERVICE, TEMPLATE, { from_name: v('from_name'), reply_to: v('reply_to'), handoff: v('handoff'), message: v('message') }, { publicKey: KEY, blockHeadless: true, limitRate: { id: 'contact', throttle: 60000 } });
    form.reset(); openDialog(sent, send); document.dispatchEvent(new Event('world:party'));
  } catch (x) {
    if ((x as { status?: number })?.status === 429) { err.textContent = 'Wait a minute before sending again. Your text is kept.'; err.hidden = false; } else fail('The message did not send. Your text is kept.');
  } finally { send.disabled = false; send.textContent = 'Send message'; }
});
