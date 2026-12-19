// The 60-second version: a dialog with the short text, a Copy button and two ways on.
import { $ } from './util';
import { openDialog, closeDialog } from './dialog';

function copyText(text: string): Promise<boolean> {
  const old = () => {
    const a = document.createElement('textarea'); a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(a); a.select(); a.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
    a.remove(); return ok;
  };
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => old());
  return Promise.resolve(old());
}

export function initSummary() {
  const d = $('#sum'), op = $('#sum-open'); if (!d || !op) return;
  const copy = $<HTMLButtonElement>('#sum-copy'), note = $('#sum-note'), txt = $('#sum-text'), go = $<HTMLAnchorElement>('#sum-contact'); let t = 0, still = false;
  // Focus goes back to the opener when the dialog closes, unless the visitor is leaving for the contact form.
  const back = { isConnected: true, focus() { if (!still) op.focus(); } } as unknown as HTMLElement;
  op.addEventListener('click', () => { still = false; reset(); openDialog(d, back); });
  const reset = () => { clearTimeout(t); if (copy) copy.textContent = 'Copy'; if (note) note.textContent = ''; };
  d.addEventListener('close', reset);
  copy?.addEventListener('click', async () => {
    const text = (txt?.textContent ?? '').trim(); clearTimeout(t);
    if (await copyText(text)) { copy.textContent = 'Copied'; if (note) note.textContent = 'Copied.'; t = window.setTimeout(reset, 2000); }
    else {
      if (txt) { const r = document.createRange(); r.selectNodeContents(txt); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); }
      if (note) note.textContent = 'Select the text and copy it';
    }
  });
  go?.addEventListener('click', (e) => {
    const to = $('#contact'); if (!to) return; e.preventDefault(); still = true;
    d.addEventListener('close', () => { to.scrollIntoView(); const h = $<HTMLElement>('h2', to) ?? to; if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); history.replaceState(null, '', '#contact'); still = false; }, { once: true });
    closeDialog(d);
  });
}
