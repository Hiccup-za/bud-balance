import { useEffect, useRef } from 'react';
import type { Rgb } from '../../lib/bayer';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
  sampleAmbientField,
  sampleGatherPixel,
  sampleSwellPixel,
  WAVE_PIXEL,
  type WaveRect,
} from '../../lib/waveFrame';

export type DitherWaveMode = 'idle' | 'out' | 'in' | 'ambient';

type Props = {
  mode: DitherWaveMode;
  gatherT: number;
  swellT: number;
  dissolve?: number;
  originRect: WaveRect | null;
  className?: string;
  paused?: boolean;
  testId?: string;
};

function paintPixel(
  data: Uint8ClampedArray,
  pw: number,
  ph: number,
  dpr: number,
  gx: number,
  gy: number,
  rgb: Rgb,
  alpha: number,
) {
  const x0 = Math.floor(gx * WAVE_PIXEL * dpr);
  const y0 = Math.floor(gy * WAVE_PIXEL * dpr);
  const ps = Math.ceil(WAVE_PIXEL * dpr);
  const a = Math.round(255 * Math.max(0, Math.min(1, alpha)));
  for (let dy = 0; dy < ps; dy++) {
    for (let dx = 0; dx < ps; dx++) {
      const x = x0 + dx;
      const y = y0 + dy;
      if (x >= pw || y >= ph) continue;
      const i = (y * pw + x) * 4;
      const blend = a / 255;
      data[i] = Math.round(data[i]! * (1 - blend) + rgb[0] * blend);
      data[i + 1] = Math.round(data[i + 1]! * (1 - blend) + rgb[1] * blend);
      data[i + 2] = Math.round(data[i + 2]! * (1 - blend) + rgb[2] * blend);
      data[i + 3] = Math.max(data[i + 3]!, a);
    }
  }
}

export function DitherWaveCanvas({
  mode,
  gatherT,
  swellT,
  dissolve = 0,
  originRect,
  className,
  paused = false,
  testId = 'dither-wave-canvas',
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const ambientRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const host = canvas.parentElement;
    if (!host) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let raf = 0;
    let visible = !document.hidden;
    let inView = true;

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    io.observe(host);

    const onVis = () => {
      visible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);

    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible || !inView || paused) return;

      const rect = host.getBoundingClientRect();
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

      ctx.clearRect(0, 0, pw, ph);

      const cols = Math.ceil(w / WAVE_PIXEL);
      const rows = Math.ceil(h / WAVE_PIXEL);
      const img = ctx.createImageData(pw, ph);
      const data = img.data;

      if (mode === 'ambient') {
        ambientRef.current = time / 1000;
        for (let gy = 0; gy < rows; gy++) {
          for (let gx = 0; gx < cols; gx++) {
            const px = sampleAmbientField(gx, gy, cols, rows, ambientRef.current);
            if (!px) continue;
            paintPixel(data, pw, ph, dpr, gx, gy, px.rgb, px.alpha);
          }
        }
        ctx.putImageData(img, 0, 0);
        return;
      }

      const active = mode === 'out' || mode === 'in';
      if (!active || !originRect) {
        ctx.putImageData(img, 0, 0);
        return;
      }

      const gT = reduced ? 1 : gatherT;
      const sT = reduced ? (mode === 'out' ? 1 : 0) : swellT;
      const dir = mode === 'in' ? 'in' : 'out';

      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const px = (gx + 0.5) * WAVE_PIXEL;
          const py = (gy + 0.5) * WAVE_PIXEL;
          let sample = null;

          if (gT < 1 && mode === 'out') {
            sample = sampleGatherPixel(px, py, gx, gy, gT, originRect, w, h);
          }
          if (!sample && sT > 0) {
            sample = sampleSwellPixel(
              px,
              py,
              sT,
              dir,
              originRect,
              w,
              h,
              dissolve,
            );
          }

          if (sample) {
            paintPixel(data, pw, ph, dpr, gx, gy, sample.rgb, sample.alpha);
          }
        }
      }

      ctx.putImageData(img, 0, 0);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [mode, gatherT, swellT, dissolve, originRect, paused, reduced]);

  if (mode === 'idle') return null;

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden
      data-testid={testId}
    />
  );
}