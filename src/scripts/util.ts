export const $ = <T extends Element = HTMLElement>(q: string, r: ParentNode = document) => r.querySelector<T>(q);
export const $$ = <T extends Element = HTMLElement>(q: string, r: ParentNode = document) => [...r.querySelectorAll<T>(q)];
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
export const calm = () => document.documentElement.dataset.motion === 'calm';
// Motion is on but the device asked for less: the gentle version.
export const gentle = () => document.documentElement.hasAttribute('data-gentle');
// Shared with the world canvas: x adds to the sideways travel, p (0..1) drives the time of day when >= 0.
export const road = { x: 0, p: -1 };
export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* storage blocked: lasts for this visit only */ } },
};
