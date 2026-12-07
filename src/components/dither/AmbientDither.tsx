import { DitherWaveCanvas } from './DitherWaveCanvas';

export function AmbientDither() {
  return (
    <DitherWaveCanvas
      mode="ambient"
      progress={0}
      intensity={0.7}
      className="bb-ambient-wave"
    />
  );
}