import emailjs from '@emailjs/browser';
import { $, $$ } from './util';
import { profile } from '../data/profile';

const form = $<HTMLFormElement>('#form');
const err = $('#err');
const card = $('#card');
const cardText = $('#cardt');
const send = $<HTMLButtonElement>('#send');
const KEY = import.meta.env.PUBLIC_EMAILJS_PUBLIC_KEY as string | undefined;
const SERVICE = import.meta.env.PUBLIC_EMAILJS_SERVICE_ID as string | undefined;
const TEMPLATE = import.meta.env.PUBLIC_EMAILJS_TEMPLATE_ID as string | undefined;
let hideTimer = 0;

function fail(text: string, withLinkedIn = false, focus?: HTMLElement | null) {
  if (!err) return;
  err.textContent = text + ' ';
  if (withLinkedIn) {
    const a = document.createElement('a');
    a.href = profile.linkedin; a.rel = 'noopener'; a.textContent = 'Message me on LinkedIn instead.';
    err.append(a);
  }
  err.hidden = false;
  focus?.focus();
}

function closeCard() {
  clearTimeout(hideTimer);
  if (!card?.classList.contains('show')) return;
  card.classList.remove('show');
  send?.focus();
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
card?.addEventListener('click', closeCard);

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form || !send) return;
  if (err) err.hidden = true;
  const v = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() ?? '';
  const name = v('from_name'), email = v('reply_to'), message = v('message');
  if (v('website')) return; // honeypot: bots fill it, people never see it
  if (!name) return fail('Add your name so I know who to reply to.', false, $('#f-name'));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Add a valid email address, for example name@company.com.', false, $('#f-email'));
  if (!message) return fail('Write a short message about the task.', false, $('#f-msg'));
  if (!KEY || !SERVICE || !TEMPLATE) return fail('The form is not connected yet. Your text is kept.', true);

  send.disabled = true;
  const label = send.textContent;
  send.textContent = 'Sending';
  try {
    await emailjs.send(SERVICE, TEMPLATE, { from_name: name, reply_to: email, handoff: v('handoff'), message },
      { publicKey: KEY, blockHeadless: true, limitRate: { id: 'portfolio-contact', throttle: 60000 } });
    form.reset();
    const n = $$('#builder input[name=task]:checked').length;
    if (cardText) cardText.textContent = n ? `${n} ${n > 1 ? 'jobs' : 'job'} on the board. I will reply by email.` : 'I will reply by email.';
    card?.classList.add('show');
    hideTimer = window.setTimeout(closeCard, 3200);
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 429) fail('Please wait a minute before sending again. Your text is kept.', false);
    else fail('The message did not send. Your text is kept.', true);
  } finally {
    send.disabled = false;
    send.textContent = label;
  }
});
