export const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q);
export const $$ = <T extends Element = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)];
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
