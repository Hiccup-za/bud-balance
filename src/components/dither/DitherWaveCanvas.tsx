import { useEffect, useRef } from 'react';
import { bayerDither, type Rgb } from '../../lib/bayer';
import {
  DEFAULT_WAVE_BANDS,
  sampleAmbientWave,
  sampleWavePixel,
  type WaveBand,
  type WaveOrigin,
} from '../../lib/ditherWave';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const PIXEL = 3;
const BASE_RGB: Rgb = [14, 16, 20];

export type DitherWaveMode = 'idle' | 'out' | 'in' | 'ambient';

type Props = {
  mode: DitherWaveMode;
  progress: number;
  origin?: WaveOrigin;
  intensity?: number;
  bands?: WaveBand[];
  dissolve?: number;
  className?: string;
  paused?: boolean;
  onFrame?: (progress: number) => void;
};

export function DitherWaveCanvas({
  mode,
  progress,
  origin,
  intensity = 1,
  bands = DEFAULT_WAVE_BANDS,
  dissolve = 0,
  className,
  paused = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const ambientRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let raf = 0;
    let visible = !document.hidden;
    let inView = true;

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    const onVis = () => {
      visible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);

    const draw = (time: number) => {
      if (!visible || !inView || paused) {
        raf = requestAnimationFrame(draw);
        return;
      }

      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }

      const cols = Math.ceil(w / PIXEL);
      const rows = Math.ceil(h / PIXEL);
      const img = ctx.createImageData(pw, ph);
      const data = img.data;

      const waveOrigin: WaveOrigin = origin ?? {
        x: 0.5,
        y: 0.92,
        rx: 0.38,
        ry: 0.07,
      };

      const maxR = 1.35;
      const showWave = mode === 'out' || mode === 'in';
      const prog =
        reduced && showWave
          ? mode === 'out'
            ? 1
            : 0
          : progress;

      if (mode === 'ambient') {
        ambientRef.current = time / 1000;
      }

      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const px = (gx + 0.5) / cols;
          const py = (gy + 0.5) / rows;

          let lit = 0.04;
          let rgb: Rgb = BASE_RGB;

          if (mode === 'ambient') {
            lit = sampleAmbientWave(px, py, ambientRef.current, 0.1 * intensity);
          } else if (showWave && prog > 0.001) {
            const dissolveAmt = mode === 'in' ? dissolve : mode === 'out' ? dissolve : 0;
            lit = sampleWavePixel({
              px,
              py,
              progress: prog,
              maxRadius: maxR,
              origin: waveOrigin,
              baseColor: BASE_RGB,
              bands,
              intensity,
              dissolve: dissolveAmt,
            });
            if (lit > 0.2) {
              rgb = [212, 146, 42];
              if (lit > 0.45) rgb = [232, 236, 228];
              if (lit > 0.65) rgb = [92, 184, 127];
            }
          }

          const on = bayerDither(lit, gx, gy);
          if (!on) continue;

          const x0 = Math.floor(gx * PIXEL * dpr);
          const y0 = Math.floor(gy * PIXEL * dpr);
          const ps = Math.ceil(PIXEL * dpr);
          for (let dy = 0; dy < ps; dy++) {
            for (let dx = 0; dx < ps; dx++) {
              const x = x0 + dx;
              const y = y0 + dy;
              if (x >= pw || y >= ph) continue;
              const i = (y * pw + x) * 4;
              data[i] = rgb[0];
              data[i + 1] = rgb[1];
              data[i + 2] = rgb[2];
              data[i + 3] = Math.round(255 * Math.min(1, lit + 0.15));
            }
          }
        }
      }

      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [mode, progress, origin, intensity, bands, dissolve, paused, reduced]);

  if (mode === 'idle') return null;

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden
      data-testid="dither-wave-canvas"
    />
  );
}