// Marks the header link of the section in view with aria-current.
const links = [...document.querySelectorAll<HTMLAnchorElement>('header nav a[href^="#"]')];
const map = new Map(links.map((a) => [a.getAttribute('href')!.slice(1), a]));
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    links.forEach((a) => a.removeAttribute('aria-current'));
    map.get(e.target.id)?.setAttribute('aria-current', 'true');
  }
}, { rootMargin: '-40% 0px -55% 0px' });
map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
