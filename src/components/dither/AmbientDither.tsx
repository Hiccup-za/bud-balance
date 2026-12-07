import { DitherWaveCanvas } from './DitherWaveCanvas';

export function AmbientDither() {
  return (
    <DitherWaveCanvas
      mode="ambient"
      gatherT={0}
      swellT={0}
      originRect={null}
      className="bb-ambient-wave"
      testId="ambient-dither-canvas"
    />
  );
}