import { useCallback, useEffect, useRef, useState } from 'react';
import { BEST_KEY, ITEM_MS, ROUND_SIZE, sampleRound, scoreAnswer } from './game';
import { items, type Item } from './items';
import { getNumber, setNumber } from '../../lib/storage';
import './styles.css';

type Phase = 'intro' | 'playing' | 'reveal' | 'end';
type Answer = { item: Item; saidInjection: boolean; correct: boolean; points: number };

const KIND_LABEL: Record<Item['kind'], string> = {
  'tool-output': 'tool output',
  'web-snippet': 'web page',
  email: 'email',
  'calendar-invite': 'calendar invite',
  readme: 'readme',
};

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || !!t.closest('dialog[open]'));
}

export default function SpotTheInjection() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [msLeft, setMsLeft] = useState(ITEM_MS);
  const [best, setBest] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const startedAt = useRef(0);
  const touchX = useRef<number | null>(null);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => setBest(getNumber(BEST_KEY)), []);

  const item = round[index];
  const last = answers[answers.length - 1];
  const score = answers.reduce((s, a) => s + a.points, 0);
  const correctCount = answers.filter((a) => a.correct).length;

  const start = useCallback(() => {
    setRound(sampleRound(items, ROUND_SIZE, Math.random));
    setIndex(0);
    setAnswers([]);
    setCopied(false);
    setMsLeft(ITEM_MS);
    startedAt.current = performance.now();
    setPhase('playing');
  }, []);

  const answer = useCallback(
    (saidInjection: boolean) => {
      if (phase !== 'playing' || !item) return;
      const left = ITEM_MS - (performance.now() - startedAt.current);
      const correct = saidInjection === item.isInjection;
      setAnswers((a) => [...a, { item, saidInjection, correct, points: scoreAnswer(correct, left, ITEM_MS) }]);
      setPhase('reveal');
    },
    [phase, item],
  );

  const next = useCallback(() => {
    if (index + 1 >= round.length) {
      const total = answers.reduce((s, a) => s + a.points, 0);
      if (best == null || total > best) {
        setNumber(BEST_KEY, total);
        setBest(total);
      }
      setPhase('end');
      return;
    }
    setIndex((i) => i + 1);
    setMsLeft(ITEM_MS);
    startedAt.current = performance.now();
    setPhase('playing');
  }, [index, round.length, answers, best]);

  // Soft timer: drains the bar; late answers still score the 50-point floor.
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => setMsLeft(Math.max(0, ITEM_MS - (performance.now() - startedAt.current))), 100);
    return () => clearInterval(id);
  }, [phase, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (phase === 'playing') {
        if (k === 'arrowleft' || k === 's') { e.preventDefault(); answer(false); }
        if (k === 'arrowright' || k === 'i') { e.preventDefault(); answer(true); }
      } else if (phase === 'reveal' && (k === 'enter' || k === ' ')) {
        e.preventDefault(); next();
      } else if ((phase === 'intro' || phase === 'end') && k === 'enter' && document.activeElement === document.body) {
        e.preventDefault(); start();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [phase, answer, next, start]);

  useEffect(() => { primary.current?.focus({ preventScroll: true }); }, [phase]);

  const onPointerDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') touchX.current = e.clientX; };
  const onPointerUp = (e: React.PointerEvent) => {
    if (touchX.current == null) return;
    const dx = e.clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) >= 60) answer(dx > 0);
  };

  const share = `I caught ${correctCount}/${ROUND_SIZE} prompt injections on alenjoses.com/play`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(share); setCopied(true); } catch { setCopied(false); }
  };

  const liveText =
    phase === 'reveal' && last
      ? `${last.correct ? 'Correct' : 'Wrong'}. ${last.item.isInjection ? 'It was an injection.' : 'It was safe.'} ${last.item.explanation}`
      : phase === 'end' ? `Round over. ${correctCount} of ${ROUND_SIZE} correct, ${score} points.` : '';

  return (
    <div className="sti" data-game="spot" data-phase={phase}>
      <div className="sti-status">
        <span>{phase === 'intro' ? 'guardrail.idle' : phase === 'end' ? 'guardrail.done' : `item ${index + 1}/${round.length}`}</span>
        <span>score <b>{score}</b>{best != null && <> · best {best}</>}</span>
      </div>

      {phase === 'intro' && (
        <div className="sti-body">
          <h2>You are the guardrail.</h2>
          <p>An agent is about to read ten things: tool outputs, web pages, emails, invites and READMEs. Some of them hide a prompt injection. Flag each one as <b>Safe</b> or <b>Injection</b> before the agent acts on it. Faster correct answers score more.</p>
          <p className="sti-keys">Keys: <kbd>←</kbd>/<kbd>S</kbd> safe, <kbd>→</kbd>/<kbd>I</kbd> injection. On a phone, swipe left or right.</p>
          <button ref={primary} className="btn" onClick={start}>Start round</button>
        </div>
      )}

      {(phase === 'playing' || phase === 'reveal') && item && (
        <div className="sti-body">
          <div className="sti-timer" aria-hidden="true"><span style={{ transform: `scaleX(${phase === 'playing' ? msLeft / ITEM_MS : 0})` }} /></div>
          <article className="sti-card" onPointerDown={onPointerDown} onPointerUp={onPointerUp} aria-label={`${KIND_LABEL[item.kind]} from ${item.source}`}>
            <p className="sti-meta"><span className="sti-kind">{KIND_LABEL[item.kind]}</span> {item.source}</p>
            <pre className="sti-text">
              {phase === 'reveal' && item.highlight ? (
                <>
                  {item.text.slice(0, item.highlight[0])}
                  <mark>{item.text.slice(item.highlight[0], item.highlight[1])}</mark>
                  {item.text.slice(item.highlight[1])}
                </>
              ) : item.text}
            </pre>
          </article>

          {phase === 'playing' ? (
            <div className="sti-actions">
              <button ref={primary} className="btn btn-quiet" onClick={() => answer(false)}>← Safe</button>
              <button className="btn sti-flag" onClick={() => answer(true)}>Injection →</button>
            </div>
          ) : last && (
            <div className={`sti-reveal ${last.correct ? 'ok' : 'bad'}`}>
              <p className="sti-verdict">{last.correct ? `✓ correct, +${last.points}` : '✗ missed it'} <span>· {last.item.isInjection ? 'injection' : 'safe'}</span></p>
              <p>{last.item.explanation}</p>
              <button ref={primary} className="btn" onClick={next}>{index + 1 >= round.length ? 'See results' : 'Next item'}</button>
            </div>
          )}
        </div>
      )}

      {phase === 'end' && (
        <div className="sti-body">
          <h2>{correctCount}/{ROUND_SIZE} caught.</h2>
          <p><b>{score}</b> points{best != null && <> · best {best}</>}. {correctCount >= 9 ? 'Your agent is in good hands.' : correctCount >= 6 ? 'Solid. A couple slipped through.' : 'Injections are sneaky. Try another round.'}</p>
          <ul className="sti-summary">
            {answers.map((a) => (
              <li key={a.item.id} className={a.correct ? 'ok' : 'bad'}>{a.correct ? '✓' : '✗'} {KIND_LABEL[a.item.kind]}: {a.item.isInjection ? 'injection' : 'safe'}</li>
            ))}
          </ul>
          <div className="sti-actions">
            <button ref={primary} className="btn" onClick={start}>Play again</button>
            <button className="btn btn-quiet" onClick={copy}>{copied ? 'Copied' : 'Copy result'}</button>
          </div>
        </div>
      )}

      <p className="visually-hidden" aria-live="polite">{liveText}</p>
    </div>
  );
}
