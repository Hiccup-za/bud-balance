import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { DitherWaveCanvas } from './DitherWaveCanvas';
import type { WavePhase } from './useWaveProgress';
import type { WaveRect } from '../../lib/waveFrame';

type Props = {
  phase: WavePhase;
  gatherT: number;
  swellT: number;
  dissolve: number;
  scale: number;
  testId?: string;
  className?: string;
  children: ReactNode;
  overlay?: ReactNode;
};

export function WaveCard({
  phase,
  gatherT,
  swellT,
  dissolve,
  scale,
  testId,
  className = 'bb-card bb-card-wave',
  children,
  overlay,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [originRect, setOriginRect] = useState<WaveRect | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const card = cardRef.current;
      if (!card) return;
      const btn = card.querySelector<HTMLElement>('[data-wave-origin]');
      const cardBox = card.getBoundingClientRect();
      if (!btn) return;
      const b = btn.getBoundingClientRect();
      setOriginRect({
        x: b.left - cardBox.left,
        y: b.top - cardBox.top,
        w: b.width,
        h: b.height,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (cardRef.current) ro.observe(cardRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [phase, children]);

  const animating = phase === 'out' || phase === 'in';
  const showConfirm =
    phase === 'confirm' || (phase === 'out' && swellT > 0.88 && gatherT >= 1);

  return (
    <div
      ref={cardRef}
      className={className}
      data-testid={testId}
      data-wave-phase={phase}
      style={{
        transform: animating ? `scale(${scale})` : undefined,
      }}
    >
      <div className={showConfirm ? 'bb-card-inner bb-card-inner-dim' : 'bb-card-inner'}>
        {children}
      </div>
      {showConfirm && overlay ? (
        <div
          className="bb-card-overlay"
          data-testid="session-confirm"
          style={{ opacity: phase === 'confirm' ? 1 : Math.min(1, (swellT - 0.88) / 0.12) }}
        >
          {overlay}
        </div>
      ) : null}
      <DitherWaveCanvas
        mode={phase === 'out' ? 'out' : phase === 'in' ? 'in' : 'idle'}
        gatherT={gatherT}
        swellT={swellT}
        dissolve={dissolve}
        originRect={originRect}
        className="bb-wave-layer"
      />
    </div>
  );
}