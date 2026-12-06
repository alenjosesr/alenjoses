import { useCallback, useEffect, useRef, useState } from 'react';
import { BEST_KEY, createWorld, step, type World } from './physics';
import { getNumber, setNumber } from '../../lib/storage';

type Phase = 'ready' | 'running' | 'paused' | 'over';
const STEP_MS = 1000 / 60;

function palette(el: Element) {
  const cs = getComputedStyle(el);
  const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
  return { bg: v('--bg', '#0a0c0b'), grid: v('--grid', '#ffffff08'), rule: v('--rule', '#26302a'), accent: v('--accent', '#b6ff4a'), warn: v('--warn', '#ffb547'), text: v('--text', '#d7dccf'), muted: v('--muted', '#8f9b90') };
}

export default function LostPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const risingRef = useRef(false);
  const phaseRef = useRef<Phase>('ready');
  const [phase, setPhaseState] = useState<Phase>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const startBtn = useRef<HTMLButtonElement>(null);

  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const w = worldRef.current;
    if (!canvas || !w) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const c = palette(rootRef.current ?? document.documentElement);
    const dpr = canvas.width / w.width;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w.width, w.height);
    // scrolling grid
    ctx.strokeStyle = c.rule;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    const off = w.distance % 28;
    ctx.beginPath();
    for (let x = -off; x < w.width; x += 28) { ctx.moveTo(x, 0); ctx.lineTo(x, w.height); }
    for (let y = 0; y < w.height; y += 28) { ctx.moveTo(0, y); ctx.lineTo(w.width, y); }
    ctx.stroke();
    ctx.globalAlpha = 1;
    // corrupted blocks
    for (const b of w.blobs) {
      ctx.fillStyle = c.warn + '22';
      ctx.strokeStyle = c.warn;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      ctx.strokeRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      ctx.fillStyle = c.warn;
      ctx.fillRect(b.x - b.r + 4, b.y - 1, b.r * 2 - 8, 2);
    }
    // trail
    ctx.fillStyle = c.accent;
    for (let i = 1; i <= 5; i++) {
      ctx.globalAlpha = 0.25 - i * 0.04;
      ctx.fillRect(w.plane.x - 10 - i * 9, w.plane.y - 1 + (w.plane.vy * i) / 220, 4, 2);
    }
    ctx.globalAlpha = 1;
    // paper plane, tilted with vertical speed
    const { x, y, vy } = w.plane;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.max(-0.6, Math.min(0.6, vy / 600)));
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(14, 0); ctx.lineTo(-12, -9); ctx.lineTo(-6, 0); ctx.lineTo(-12, 9); ctx.closePath();
    ctx.moveTo(-6, 0); ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.restore();
    // hud
    ctx.fillStyle = c.muted;
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText(`distance ${Math.floor(w.distance / 10)}m`, 12, 20);
  }, []);

  const fit = useCallback(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const width = Math.max(280, Math.floor(root.clientWidth));
    const height = width < 520 ? 320 : 360;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.height = `${height}px`;
    if (phaseRef.current !== 'running' || !worldRef.current) worldRef.current = createWorld(width, height);
    draw();
  }, [draw]);

  const start = useCallback(() => {
    fit();
    const w = worldRef.current;
    if (!w) return;
    worldRef.current = createWorld(w.width, w.height);
    risingRef.current = false;
    setScore(0);
    setPhase('running');
    rootRef.current?.focus({ preventScroll: true });
  }, [fit]);

  const resume = () => { setPhase('running'); rootRef.current?.focus({ preventScroll: true }); };

  useEffect(() => {
    setBest(getNumber(BEST_KEY));
    fit();
    const ro = new ResizeObserver(() => fit());
    if (rootRef.current) ro.observe(rootRef.current);
    const onVis = () => { if (document.hidden && phaseRef.current === 'running') setPhase('paused'); };
    const onTheme = () => draw();
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('themechange', onTheme);
    return () => { ro.disconnect(); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('themechange', onTheme); };
  }, [fit, draw]);

  useEffect(() => {
    if (phase !== 'running') return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const rng = Math.random;
    const loop = (now: number) => {
      acc += Math.min(now - last, 250);
      last = now;
      while (acc >= STEP_MS && worldRef.current && !worldRef.current.over) {
        worldRef.current = step(worldRef.current, { rising: risingRef.current }, STEP_MS, rng);
        acc -= STEP_MS;
      }
      draw();
      const w = worldRef.current;
      if (w?.over) {
        const s = Math.floor(w.distance / 10);
        setScore(s);
        setBest((b) => {
          if (b == null || s > b) { setNumber(BEST_KEY, s); return s; }
          return b;
        });
        setPhase('over');
        return;
      }
      if (w) setScore(Math.floor(w.distance / 10));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, draw]);

  useEffect(() => { if (phase !== 'running') startBtn.current?.focus({ preventScroll: true }); }, [phase]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (phaseRef.current === 'running') risingRef.current = true;
    }
    if ((e.key === 'r' || e.key === 'R') && phaseRef.current === 'over') { e.preventDefault(); start(); }
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); risingRef.current = false; }
  };

  return (
    <div
      ref={rootRef}
      className="lost"
      data-game="lost"
      data-phase={phase}
      tabIndex={0}
      aria-label="Lost Page game. Hold Space, the up arrow, or press and hold to fly up."
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => { e.preventDefault(); risingRef.current = true; }}
        onPointerUp={() => { risingRef.current = false; }}
        onPointerLeave={() => { risingRef.current = false; }}
        onPointerCancel={() => { risingRef.current = false; }}
      />
      <div className="lost-hud mono">
        <span>{phase === 'over' ? `crashed at ${score}m` : `${score}m`}</span>
        <span>best {best ?? 0}m</span>
      </div>
      {phase !== 'running' && (
        <div className="lost-overlay">
          {phase === 'ready' && <p>Hold <kbd>Space</kbd> (or press and hold) to climb. Let go to drop. Dodge the corrupted blocks.</p>}
          {phase === 'paused' && <p>Paused while you were away.</p>}
          {phase === 'over' && <p>Request dropped at <b>{score}m</b>. {best != null && score >= best ? 'New best.' : 'Press R to retry.'}</p>}
          <button ref={startBtn} className="btn" onClick={phase === 'paused' ? resume : start}>
            {phase === 'ready' ? 'Start' : phase === 'paused' ? 'Resume' : 'Try again'}
          </button>
        </div>
      )}
      <p className="visually-hidden" aria-live="polite">{phase === 'over' ? `Game over. ${score} metres. Best ${best ?? 0}.` : ''}</p>
      <style>{`
        .lost { position: relative; border: 1px solid var(--rule); background: var(--bg); outline-offset: 4px; touch-action: none; user-select: none; -webkit-user-select: none; }
        .lost canvas { display: block; width: 100%; cursor: pointer; }
        .lost-hud { display: flex; justify-content: space-between; padding: var(--space-2) var(--space-4); border-top: 1px solid var(--rule); color: var(--muted); }
        .lost-overlay { position: absolute; inset: 0 0 2.5rem; display: grid; place-content: center; justify-items: center; gap: var(--space-4); text-align: center; padding: var(--space-5); background: color-mix(in srgb, var(--bg) 70%, transparent); }
        .lost-overlay p { margin: 0; max-width: 38ch; font-family: var(--font-body); }
        .lost kbd { font-family: var(--font-mono); border: 1px solid var(--rule); padding: 0 0.35em; }
      `}</style>
    </div>
  );
}
