import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const OUT_MS = 900;
const IN_MS = 700;

export type WavePhase = 'idle' | 'out' | 'confirm' | 'in';

export function useWaveSequence() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<WavePhase>('idle');
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(0);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearConfirmTimer = useCallback(() => {
    if (confirmTimer.current) {
      clearTimeout(confirmTimer.current);
      confirmTimer.current = null;
    }
  }, []);

  const animate = useCallback(
    (direction: 'out' | 'in', onDone: () => void) => {
      if (reduced) {
        setProgress(direction === 'out' ? 1 : 0);
        onDone();
        return;
      }
      const duration = direction === 'out' ? OUT_MS : IN_MS;
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - t, 2.4);
        setProgress(direction === 'out' ? eased : 1 - eased);
        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          onDone();
        }
      };
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [reduced],
  );

  const startInRef = useRef<() => void>(() => {});

  const startIn = useCallback(() => {
    clearConfirmTimer();
    setPhase('in');
    animate('in', () => {
      setPhase('idle');
      setProgress(0);
    });
  }, [animate, clearConfirmTimer]);

  useEffect(() => {
    startInRef.current = startIn;
  }, [startIn]);

  const startOut = useCallback(() => {
    clearConfirmTimer();
    setPhase('out');
    setProgress(0);
    animate('out', () => {
      setPhase('confirm');
      confirmTimer.current = setTimeout(() => {
        startInRef.current();
      }, 6000);
    });
  }, [animate, clearConfirmTimer]);

  const startLightOut = useCallback(
    (onDone?: () => void) => {
      setPhase('out');
      setProgress(0);
      animate('out', () => {
        setPhase('idle');
        setProgress(0);
        onDone?.();
      });
    },
    [animate],
  );

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      clearConfirmTimer();
    };
  }, [clearConfirmTimer]);

  return {
    phase,
    progress,
    reduced,
    startOut,
    startIn,
    startLightOut,
    dissolve:
      phase === 'in' ? Math.min(1, progress * 1.2) : phase === 'out' ? progress * 0.3 : 0,
  };
}