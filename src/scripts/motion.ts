import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { animate, inView } from 'motion';
import { parseCountValue } from '../lib/count';

let teardown: (() => void) | null = null;
let live = 0;

function mark() {
  document.documentElement.dataset.lenisInstances = String(live);
}

function updateProgress() {
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  if (!bar) return;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.setProperty('--progress', String(max > 0 ? Math.min(1, scrollY / max) : 0));
}

/** Smooth scroll, in-view reveals, count-ups and reading progress. Idempotent per page. */
export function initMotion(): () => void {
  teardown?.();
  const reveals = [...document.querySelectorAll<HTMLElement>('.reveal')];
  const counts = [...document.querySelectorAll<HTMLElement>('[data-count]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = document.body.dataset.motion === 'off';

  addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  if (reduced || off) {
    reveals.forEach((el) => el.classList.add('is-visible'));
    mark();
    teardown = () => removeEventListener('scroll', updateProgress);
    return teardown;
  }

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, allowNestedScroll: true });
  live++;
  mark();
  let raf = requestAnimationFrame(function loop(t) {
    lenis.raf(t);
    raf = requestAnimationFrame(loop);
  });

  const stops: (() => void)[] = [];
  reveals.forEach((el) =>
    stops.push(inView(el, () => void el.classList.add('is-visible'), { amount: 0.15 })),
  );
  counts.forEach((el) => {
    const target = parseCountValue(el.dataset.count ?? el.textContent ?? '');
    if (!target) return;
    const render = (v: number) => (el.textContent = `${target.prefix}${v.toFixed(target.decimals)}${target.suffix}`);
    render(0);
    stops.push(
      inView(el, () => {
        const a = animate(0, target.value, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: render });
        return () => a.stop();
      }),
    );
  });

  teardown = () => {
    cancelAnimationFrame(raf);
    lenis.destroy();
    live--;
    mark();
    stops.forEach((s) => s());
    removeEventListener('scroll', updateProgress);
    teardown = null;
  };
  return teardown;
}
