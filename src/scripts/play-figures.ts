// Plays a diagram's animation while it is on screen: adds .play to any [data-play] figure.
// data-then="value" also picks that option once, so a before/after diagram shows its change by itself.
const seen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    target.classList.toggle('play', isIntersecting);
    const then = (target as HTMLElement).dataset.then;
    if (!isIntersecting || !then || matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
    delete (target as HTMLElement).dataset.then;
    const timer = setTimeout(() => { target.querySelector<HTMLInputElement>(`input[value="${then}"]`)!.checked = true; }, 1800);
    target.addEventListener('input', () => clearTimeout(timer), { once: true });
  }
}, { threshold: 0.5 });

document.addEventListener('astro:page-load', () => document.querySelectorAll('[data-play]').forEach((el) => seen.observe(el)));
