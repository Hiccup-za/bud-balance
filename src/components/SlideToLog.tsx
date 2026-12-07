import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { haptic, primeAudio, tickSound } from '../lib/feedback';
import type { FoilPattern, FoilTone } from '../lib/foil';
import { useHolo } from '../hooks/useHolo';
import { HoloLayers } from './Holo';

type Phase = 'idle' | 'drag' | 'snap' | 'done' | 'settle' | 'nudge';

const KNOB = 64;
const PAD = 6;
const TICKS = 12;
const SNAP_AT = 0.78;

/**
 * The lever. Drag the coin: the rail lights up with a rising click and a
 * haptic tick at every step, past the line it snaps home and pays out.
 * A plain tap only nudges (no pocket logs); Enter/Space logs straight away.
 */
export function SlideToLog({
  label,
  onComplete,
  pattern,
  tone,
  disabled = false,
}: {
  label: string;
  /** Called with the coin's centre, so the payout can burst from it. */
  onComplete: (origin: { x: number; y: number }) => Promise<void> | void;
  pattern: FoilPattern;
  tone: FoilTone;
  disabled?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ startX: number; max: number; moved: boolean; lastTick: number } | null>(null);
  const xRef = useRef(0);
  const [phase, setPhase] = useState<Phase>('idle');
  useHolo(knob, 0, true);

  const maxX = () => (track.current?.clientWidth ?? 320) - KNOB - PAD * 2;

  const setX = (v: number) => {
    xRef.current = v;
    const el = track.current;
    if (!el) return;
    el.style.setProperty('--x', `${v}px`);
    el.style.setProperty('--p', (v / Math.max(1, maxX())).toFixed(4));
  };

  // every so often the coin peeks right to invite a pull
  useEffect(() => {
    if (phase !== 'idle' || disabled) return;
    const t = window.setInterval(() => {
      setPhase((p) => (p === 'idle' ? 'nudge' : p));
      window.setTimeout(() => setPhase((p) => (p === 'nudge' ? 'idle' : p)), 700);
    }, 7000);
    return () => window.clearInterval(t);
  }, [phase, disabled]);

  function settle() {
    setPhase('settle');
    requestAnimationFrame(() => requestAnimationFrame(() => setX(0)));
    window.setTimeout(() => setPhase((p) => (p === 'settle' ? 'idle' : p)), 560);
  }

  async function finish() {
    setPhase('snap');
    setX(maxX());
    haptic('snap');
    const r = knob.current?.getBoundingClientRect();
    const origin = r
      ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight - 120 };
    window.setTimeout(() => setPhase('done'), 160);
    await onComplete(origin);
    window.setTimeout(settle, 1300);
  }

  function onPointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
    if (disabled || phase === 'done' || phase === 'snap') return;
    primeAudio();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX - xRef.current, max: maxX(), moved: false, lastTick: 0 };
    setPhase('drag');
  }

  function onPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    const next = Math.min(d.max, Math.max(0, e.clientX - d.startX));
    if (next > 4) d.moved = true;
    setX(next);
    const p = next / Math.max(1, d.max);
    const tick = Math.floor(p * TICKS);
    if (tick > d.lastTick) {
      d.lastTick = tick;
      tickSound(p);
      haptic('tick');
    } else if (tick < d.lastTick) {
      d.lastTick = tick;
    }
    if (p >= SNAP_AT) {
      drag.current = null;
      void finish();
    }
  }

  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      setX(0);
      setPhase('nudge');
      window.setTimeout(() => setPhase('idle'), 700);
    } else {
      settle();
    }
  }

  return (
    <div ref={track} className={`lever ${phase}`} data-testid="slide-to-log">
      <div className="lever-fill" aria-hidden="true" />
      <div className="lever-ticks" aria-hidden="true">
        {Array.from({ length: TICKS }, (_, i) => (
          <span key={i} style={{ ['--i' as string]: (i + 1) / TICKS }} />
        ))}
      </div>
      <div className="lever-label" aria-hidden="true">
        <span>{phase === 'done' || phase === 'snap' ? 'logged' : label}</span>
      </div>
      <button
        ref={knob}
        type="button"
        className="lever-coin holo"
        data-pattern={pattern}
        data-tone={tone}
        aria-label={`${label}. Slide right, or press Enter`}
        data-testid="log-session-btn"
        disabled={disabled}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={(e) => {
          // keyboard activation reports detail 0; pointer taps are handled above
          if (e.detail === 0 && phase !== 'done' && phase !== 'snap') {
            primeAudio();
            void finish();
          }
        }}
      >
        <HoloLayers />
        <span className="lever-face" aria-hidden="true">
          {phase === 'done' || phase === 'snap' ? (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5 10 17 19 7" />
            </svg>
          ) : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          )}
        </span>
      </button>
    </div>
  );
}

