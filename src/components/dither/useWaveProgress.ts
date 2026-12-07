import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cardBulgeScale,
  GATHER_MS,
  SWELL_MS,
  WAVE_IN_MS,
  WAVE_OUT_MS,
} from '../../lib/waveFrame';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export type WavePhase = 'idle' | 'out' | 'confirm' | 'in';

export function useWaveSequence() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<WavePhase>('idle');
  const [gatherT, setGatherT] = useState(0);
  const [swellT, setSwellT] = useState(0);
  const [scale, setScale] = useState(1);
  const rafRef = useRef(0);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearConfirmTimer = useCallback(() => {
    if (confirmTimer.current) {
      clearTimeout(confirmTimer.current);
      confirmTimer.current = null;
    }
  }, []);

  const resetMotion = useCallback(() => {
    setGatherT(0);
    setSwellT(0);
    setScale(1);
  }, []);

  const animateOut = useCallback(
    (onDone: () => void) => {
      if (reduced) {
        setGatherT(1);
        setSwellT(1);
        setScale(1);
        onDone();
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const elapsed = now - t0;
        if (elapsed < GATHER_MS) {
          const g = elapsed / GATHER_MS;
          setGatherT(g);
          setSwellT(0);
          setScale(1);
        } else {
          setGatherT(1);
          const s = Math.min(1, (elapsed - GATHER_MS) / SWELL_MS);
          setSwellT(s);
          setScale(cardBulgeScale(s, 'out'));
        }
        if (elapsed < WAVE_OUT_MS) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setSwellT(1);
          setScale(1);
          onDone();
        }
      };
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [reduced],
  );

  const animateIn = useCallback(
    (onDone: () => void) => {
      if (reduced) {
        resetMotion();
        onDone();
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const elapsed = now - t0;
        const s = Math.min(1, elapsed / WAVE_IN_MS);
        setGatherT(1);
        setSwellT(1 - s);
        setScale(cardBulgeScale(1 - s, 'in'));
        if (elapsed < WAVE_IN_MS) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          resetMotion();
          onDone();
        }
      };
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [reduced, resetMotion],
  );

  const startInRef = useRef<() => void>(() => {});

  const startIn = useCallback(() => {
    clearConfirmTimer();
    setPhase('in');
    setGatherT(1);
    setSwellT(1);
    animateIn(() => {
      setPhase('idle');
      resetMotion();
    });
  }, [animateIn, clearConfirmTimer, resetMotion]);

  useEffect(() => {
    startInRef.current = startIn;
  }, [startIn]);

  const startOut = useCallback(() => {
    clearConfirmTimer();
    if (reduced) {
      setPhase('confirm');
      resetMotion();
      confirmTimer.current = setTimeout(() => {
        startInRef.current();
      }, 6000);
      return;
    }
    setPhase('out');
    resetMotion();
    animateOut(() => {
      setPhase('confirm');
      setScale(1);
      confirmTimer.current = setTimeout(() => {
        startInRef.current();
      }, 6000);
    });
  }, [animateOut, clearConfirmTimer, resetMotion, reduced]);

  const startLightOut = useCallback(
    (onDone?: () => void) => {
      setPhase('out');
      resetMotion();
      const t0 = performance.now();
      const short = 500;
      const tick = (now: number) => {
        const s = Math.min(1, (now - t0) / short);
        setGatherT(Math.min(1, s * 0.3));
        setSwellT(s);
        if (now - t0 < short) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setPhase('idle');
          resetMotion();
          onDone?.();
        }
      };
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [resetMotion],
  );

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      clearConfirmTimer();
    };
  }, [clearConfirmTimer]);

  const dissolve =
    phase === 'out' ? Math.min(1, swellT * 1.05) : phase === 'in' ? swellT * 0.5 : 0;

  return {
    phase,
    gatherT,
    swellT,
    scale,
    reduced,
    startOut,
    startIn,
    startLightOut,
    dissolve,
  };
}