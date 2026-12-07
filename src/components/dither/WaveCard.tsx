import type { ReactNode } from 'react';
import { DitherWaveCanvas } from './DitherWaveCanvas';
import type { WavePhase } from './useWaveProgress';

type Props = {
  phase: WavePhase;
  progress: number;
  dissolve: number;
  intensity?: number;
  testId?: string;
  className?: string;
  children: ReactNode;
  overlay?: ReactNode;
};

export function WaveCard({
  phase,
  progress,
  dissolve,
  intensity = 1,
  testId,
  className = 'bb-card bb-card-wave',
  children,
  overlay,
}: Props) {
  const showingConfirm = phase === 'confirm';

  return (
    <div className={className} data-testid={testId}>
      <div className={showingConfirm ? 'bb-card-inner hidden' : 'bb-card-inner'}>
        {children}
      </div>
      {showingConfirm && overlay ? (
        <div className="bb-card-overlay" data-testid="session-confirm">
          {overlay}
        </div>
      ) : null}
      <DitherWaveCanvas
        mode={phase === 'out' ? 'out' : phase === 'in' ? 'in' : 'idle'}
        progress={progress}
        intensity={intensity}
        dissolve={dissolve}
        className="bb-wave-layer"
      />
    </div>
  );
}