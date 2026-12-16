// First visit to the home page: an agent's cursor builds the page, gets one thing wrong, is corrected, and ships.
// The real content is in the page the whole time; this only covers and uncovers it.
import { BUILT_KEY } from '../lib/build';

const root = document.documentElement;
const FIRST_TRY = 'Welcome to\nmy website.';
let current: { stop: () => void } | null = null;

const clock = (ms: number) => `00:${(ms / 1000).toFixed(2).padStart(5, '0')}`;
const el = (tag: string, className: string) => Object.assign(document.createElement(tag), { className });

export function playBuild() {
  current?.stop();
  const h1 = document.querySelector<HTMLElement>('h1[data-build]');
  const trace = [...document.querySelectorAll<HTMLElement>('[data-trace] li')];
  if (!h1 || trace.length === 0) return root.classList.remove('building');

  try { localStorage.setItem(BUILT_KEY, '1'); } catch { /* plays again next time */ }
  scrollTo(0, 0);
  const pieces = [...document.querySelectorAll<HTMLElement>('[data-build]')];
  pieces.forEach((p) => p.classList.remove('placed'));
  trace.forEach((li) => li.classList.remove('on'));
  root.classList.remove('built');
  root.classList.add('building');

  const layer = el('div', 'build-layer');
  layer.dataset.buildLayer = '';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="build-cursor"><svg width="22" height="24" viewBox="0 0 20 22"><path d="M2 2l15 8-7 2-3 7z" /></svg><span>agent</span></div>';
  const cursor = layer.firstElementChild as HTMLElement;
  const label = cursor.querySelector('span')!;
  const typed = el('span', 'build-typed');
  typed.dataset.typed = '';
  typed.setAttribute('aria-hidden', 'true');
  const skip = el('button', 'btn btn-quiet build-skip');
  skip.dataset.buildSkip = '';
  skip.textContent = 'Skip';
  document.body.append(layer, skip);

  const original = trace.map((li) => ({ li, className: li.className, text: [...li.children].map((c) => c.textContent) }));
  const abort = new AbortController();
  const { signal } = abort;
  const started = performance.now();
  const width = innerWidth;
  let next = 0;

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const id = setTimeout(resolve, ms);
      signal.addEventListener('abort', () => { clearTimeout(id); reject(signal.reason); }, { once: true });
    });
  const log = (step: string, text: string, tone?: 'ok' | 'warn') => {
    const li = trace[next++];
    if (!li) return;
    li.classList.remove('ok', 'warn');
    if (tone) li.classList.add(tone);
    [clock(performance.now() - started), step, text].forEach((t, i) => { li.children[i].textContent = t; });
    li.classList.add('on');
  };
  const point = (left: number, top: number) => {
    cursor.style.transform = `translate(${Math.min(left, innerWidth - 130)}px, ${Math.min(top, innerHeight - 110)}px)`;
  };
  const moveTo = (target: Element, x: number, y: number, says: string, warn = false) => {
    const r = target.getBoundingClientRect();
    cursor.classList.remove('following');
    point(r.left + r.width * x, r.top + r.height * y);
    cursor.classList.toggle('warn', warn);
    label.textContent = says;
  };
  // Paced by the clock, so a slow device types in bigger steps instead of taking longer.
  const type = async (text: string, ms: number) => {
    cursor.classList.add('following');
    const from = performance.now();
    for (let i = 0; i < text.length; ) {
      await wait(ms);
      i = Math.min(text.length, Math.max(i + 1, Math.floor((performance.now() - from) / ms)));
      typed.textContent = text.slice(0, i);
      const end = document.createRange();
      end.setStart(typed.firstChild!, i - 1);
      end.setEnd(typed.firstChild!, i);
      const r = end.getBoundingClientRect();
      if (r.width) point(r.right + 6, r.bottom - 14);
    }
  };

  const reveal = () => {
    root.classList.remove('building');
    root.classList.add('built');
    h1.classList.remove('typing');
    typed.remove();
    skip.remove();
    listeners.abort();
  };
  const stop = () => {
    abort.abort();
    reveal();
    layer.remove();
    original.forEach(({ li, className, text }) => {
      li.className = className;
      [...li.children].forEach((c, i) => { c.textContent = text[i]; });
    });
    current = null;
  };

  // Whatever the visitor does next matters more than the animation.
  const listeners = new AbortController();
  const on = (target: EventTarget, type: string, run: (e: Event) => void) => target.addEventListener(type, run, { signal: listeners.signal, passive: true });
  on(skip, 'click', stop);
  for (const type of ['wheel', 'touchmove', 'pointerdown']) on(window, type, (e) => { if (e.target !== skip) stop(); });
  on(window, 'keydown', (e) => { if (!['Shift', 'Control', 'Alt', 'Meta'].includes((e as KeyboardEvent).key) && e.target !== skip) stop(); });
  on(window, 'resize', () => { if (innerWidth !== width) stop(); });
  on(document, 'astro:before-swap', stop);
  current = { stop };

  void (async () => {
    await Promise.race([document.fonts.ready, wait(600)]);
    const inView = pieces.filter((p) => { const r = p.getBoundingClientRect(); return r.top < innerHeight - 60 && r.bottom > 0; });
    const rest = inView.filter((p) => p !== h1);
    // Break the typed headline where the real one breaks, so nothing jumps when they swap.
    const headline = [...h1.querySelectorAll<HTMLElement>('.w')].reduce((text, w, i, all) => {
      const newLine = i > 0 && w.offsetTop > all[i - 1].offsetTop;
      return (newLine ? `${text.trimEnd()}\n` : text) + w.textContent;
    }, '').trimEnd();

    cursor.style.transform = `translate(${innerWidth * 0.5}px, ${innerHeight + 20}px)`;
    cursor.getBoundingClientRect();
    cursor.classList.add('on');
    log('plan', 'build alenjoses.com');
    moveTo(h1, 0.5, 0.4, 'planning');
    await wait(550);

    log('tool', 'draw the layout');
    const boxes = new Map<HTMLElement, HTMLElement>();
    for (const p of inView) {
      const r = p.getBoundingClientRect();
      const box = el('div', 'build-box');
      Object.assign(box.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
      layer.prepend(box);
      boxes.set(p, box);
      moveTo(p, 0.96, 0.92, 'drawing');
      await wait(190);
    }

    log('tool', 'write the headline');
    moveTo(h1, 0.02, 0.2, 'writing');
    await wait(350);
    h1.classList.add('typing');
    h1.append(typed);
    boxes.get(h1)?.classList.add('gone');
    await type(FIRST_TRY, 24);
    await wait(250);

    log('eval', 'too generic, try again', 'warn');
    typed.classList.add('rejected');
    moveTo(h1, 0.5, 0.68, 'too generic', true);
    await wait(1000);

    log('tool', 'rewrite it, add the work');
    typed.classList.remove('rejected');
    moveTo(h1, 0.02, 0.2, 'rewriting');
    await type(headline, 20);
    h1.classList.replace('typing', 'placed');
    typed.remove();

    for (const p of rest) {
      moveTo(p, 0.6, 0.6, 'placing');
      await wait(280);
      p.classList.add('placed');
      boxes.get(p)?.classList.add('gone');
    }
    await wait(350);

    log('eval', 'all checks passed', 'ok');
    moveTo(rest[0] ?? h1, 0.7, 0.4, 'checking');
    await wait(550);

    log('done', 'shipped', 'ok');
    reveal();
    const prompt = document.querySelector('[data-term-form]');
    const promptInView = prompt && prompt.getBoundingClientRect().bottom < innerHeight;
    if (promptInView) moveTo(prompt, 0.5, 0.35, 'your turn');
    else moveTo(document.querySelector('[data-featured]') ?? h1, 0.5, 0.95, 'your turn');
    await wait(1300);
    cursor.classList.remove('on');
    await wait(400);
    layer.remove();
    current = null;
  })().catch(() => { /* stopped by the visitor */ });
}

/** Runs once per full page load. The page's inline script has already added `building` if this is a first visit. */
export function startBuild() {
  addEventListener('home:build', playBuild);
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-replay]')) playBuild(); });
  const w = window as Window & { buildFailsafe?: number };
  if (!root.classList.contains('building')) return;
  clearTimeout(w.buildFailsafe);
  const begin = () => (scrollY > 0 ? root.classList.remove('building') : playBuild());
  if (document.visibilityState === 'visible') begin();
  else document.addEventListener('visibilitychange', begin, { once: true });
}
