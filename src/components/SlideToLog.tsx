import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { emitPulse } from '../lib/pulse';
import { useHolo } from '../hooks/useHolo';
import { HoloLayers } from './Holo';

type Phase = 'idle' | 'drag' | 'done' | 'settle' | 'nudge';

const KNOB = 52;
const PAD = 6;

/**
 * Slide the knob to the end to log. A plain tap only nudges (no pocket logs);
 * keyboard Enter/Space on the knob logs straight away.
 */
export function SlideToLog({
  label,
  onComplete,
  disabled = false,
}: {
  label: string;
  onComplete: () => Promise<void> | void;
  disabled?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ startX: number; max: number; moved: boolean } | null>(null);
  const xRef = useRef(0);
  const [phase, setPhase] = useState<Phase>('idle');
  useHolo(knob, 0);

  const maxX = () => (track.current?.clientWidth ?? 320) - KNOB - PAD * 2;

  const setX = (v: number) => {
    xRef.current = v;
    const el = track.current;
    if (!el) return;
    el.style.setProperty('--x', `${v}px`);
    el.style.setProperty('--p', String(Math.min(1, v / Math.max(1, maxX()))));
  };

  function settle() {
    setPhase('settle');
    // let the 'settle' class (with its spring transition) land before moving
    requestAnimationFrame(() => requestAnimationFrame(() => setX(0)));
    window.setTimeout(() => setPhase((p) => (p === 'settle' ? 'idle' : p)), 440);
  }

  async function finish() {
    setPhase('done');
    setX(maxX());
    navigator.vibrate?.([10, 40, 18]);
    const r = knob.current?.getBoundingClientRect();
    if (r) emitPulse({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    await onComplete();
    window.setTimeout(settle, 650);
  }

  function onPointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
    if (disabled || phase === 'done') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX - xRef.current, max: maxX(), moved: false };
    setPhase('drag');
  }

  function onPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    const next = Math.min(d.max, Math.max(0, e.clientX - d.startX));
    if (next > 4) d.moved = true;
    setX(next);
  }

  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (xRef.current >= d.max * 0.82) {
      void finish();
    } else if (!d.moved) {
      setX(0);
      setPhase('nudge');
      window.setTimeout(() => setPhase('idle'), 540);
    } else {
      settle();
    }
  }

  return (
    <div ref={track} className={`slider ${phase}`} data-testid="slide-to-log">
      <div className="slider-fill" aria-hidden="true" />
      <div className="slider-label" aria-hidden="true">
        <span>{phase === 'done' ? 'logged' : label}</span>
      </div>
      <button
        ref={knob}
        type="button"
        className="slider-knob holo"
        aria-label={`${label}. Slide right, or press Enter`}
        data-testid="log-session-btn"
        disabled={disabled}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={(e) => {
          // keyboard activation reports detail 0; pointer taps are handled above
          if (e.detail === 0 && phase !== 'done') void finish();
        }}
      >
        <HoloLayers />
        {phase === 'done' ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5 10 17 19 7" />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </button>
    </div>
  );
}
