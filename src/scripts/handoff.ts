import { $, $$ } from './util';

const out = $('#req');

export function buildRequest(): string {
  const tasks = $$<HTMLInputElement>('#builder input[name=task]:checked').map((i) => '- ' + i.value);
  const freq = $<HTMLInputElement>('#builder input[name=freq]:checked')?.value ?? 'once';
  if (!tasks.length) return `Tick a task to start. Frequency: ${freq}.`;
  return `Tasks:\n${tasks.join('\n')}\nFrequency: ${freq}`;
}

const update = () => { if (out) out.textContent = buildRequest(); };
$('#builder')?.addEventListener('change', update);
update();

$('#use')?.addEventListener('click', () => {
  if (!$$('#builder input[name=task]:checked').length) {
    if (out) out.textContent = 'Tick at least one task first. Frequency: ' + ($<HTMLInputElement>('#builder input[name=freq]:checked')?.value ?? 'once') + '.';
    return;
  }
  const field = $<HTMLTextAreaElement>('#f-handoff');
  if (field) field.value = buildRequest();
  $('#contact')?.scrollIntoView();
  $('#f-name')?.focus({ preventScroll: true });
});
