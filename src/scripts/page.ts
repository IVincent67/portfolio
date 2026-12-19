/* Inline snippet for the <head> of every page (Base.astro, after the existing script). pagereveal can fire before a module script runs,
   so this one must be inline. In the full version it marks the page so the name and the paper do not animate while the name travels.

   addEventListener('pagereveal',function(e){var v=e.viewTransition,R=document.documentElement;if(!v)return;if(R.dataset.motion==='calm'){v.skipTransition();return}if(!R.hasAttribute('data-gentle'))R.setAttribute('data-vt','')});
*/
import { calm } from './util';
import '../styles/page.css';

// Cross-document View Transitions: Chrome and Edge 126+, Safari 18.2+. Elsewhere this does nothing and pages load as usual.
let on = false;
export function initPage() {
  if (on) return; on = true;
  addEventListener('pageswap', (e) => {
    const v = (e as Event & { viewTransition?: { skipTransition(): void } }).viewTransition;
    if (v && calm()) v.skipTransition();
  });
  addEventListener('pagereveal', (e) => {
    const v = (e as Event & { viewTransition?: { skipTransition(): void } }).viewTransition, R = document.documentElement;
    if (!v) return;
    if (calm()) { v.skipTransition(); return; }
    if (!R.hasAttribute('data-gentle')) R.setAttribute('data-vt', '');
  });
}
