import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export type PayoutInfo = {
  key: number;
  session: number;
  cost: string;
  message: string;
  rare: boolean;
  origin: { x: number; y: number };
  palette: [string, string, string];
};

const GOLD: [string, string, string] = ['#ffd66b', '#fff1c2', '#ffb84d'];

/** The reward after a log: a burst of foil, a flash, and numbers that land like slot reels. */
export function Payout({ info, onDone }: { info: PayoutInfo; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const t = window.setTimeout(onDone, info.rare ? 2600 : 2100);
    return () => window.clearTimeout(t);
  }, [info, onDone]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = window.innerWidth * dpr;
    c.height = window.innerHeight * dpr;
    const g = c.getContext('2d');
    if (!g) return;
    g.scale(dpr, dpr);

    const colours = [...(info.rare ? GOLD : info.palette), '#ffffff'];
    type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number; star: boolean };
    const parts: P[] = [];
    const burst = (n: number, power: number) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
        const v = power * (0.45 + Math.random() * 0.75);
        parts.push({
          x: info.origin.x,
          y: info.origin.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          r: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.4,
          w: 5 + Math.random() * 7,
          h: 3 + Math.random() * 5,
          c: colours[Math.floor(Math.random() * colours.length)]!,
          life: 1,
          star: Math.random() < 0.22,
        });
      }
    };
    burst(info.rare ? 150 : 90, info.rare ? 17 : 14);
    const second = info.rare ? window.setTimeout(() => burst(90, 13), 380) : 0;

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(2, (now - last) / 16.7);
      last = now;
      g.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of parts) {
        p.vy += 0.38 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        p.life -= 0.0105 * dt;
        if (p.life <= 0) continue;
        g.save();
        g.globalAlpha = Math.min(1, p.life * 1.4);
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        if (p.star) {
          g.fillRect(-p.w / 2, -0.8, p.w, 1.6);
          g.fillRect(-0.8, -p.w / 2, 1.6, p.w);
        } else {
          // a foil chip: its width flips as it spins, catching the light
          g.scale(Math.cos(p.r * 3), 1);
          g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        g.restore();
      }
      if (parts.some((p) => p.life > 0)) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(second);
    };
  }, [info]);

  return createPortal(
    <div className={`payout${info.rare ? ' rare' : ''}`} aria-live="polite" data-testid="payout">
      <div
        className="payout-flash"
        style={{ left: info.origin.x, top: info.origin.y }}
        aria-hidden="true"
      />
      <canvas ref={canvas} className="payout-canvas" aria-hidden="true" />
      <div className="payout-card" style={{ top: Math.max(90, info.origin.y - 230) }}>
        {info.rare ? <div className="payout-rare">Rare pull</div> : null}
        <div className="payout-row">
          <div>
            <div className="px payout-label">Session</div>
            <Reels value={String(info.session)} className="payout-big" />
          </div>
          <div className="payout-div" aria-hidden="true" />
          <div>
            <div className="px payout-label">Cost</div>
            <Reels value={info.cost} className="payout-mid" />
          </div>
        </div>
        <div className="payout-msg">{info.message}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Digits spin like slot reels and land one after another. */
function Reels({ value, className }: { value: string; className?: string }) {
  let digitIndex = 0;
  return (
    <span className={`reels ${className ?? ''}`} aria-label={value}>
      {value.split('').map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={i} className="reel-static" aria-hidden="true">
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        const order = digitIndex++;
        return (
          <span key={i} className="reel" aria-hidden="true">
            <span
              className="reel-strip"
              style={{
                ['--to' as string]: d + 20,
                ['--delay' as string]: `${order * 140}ms`,
              }}
            >
              {Array.from({ length: 30 }, (_, n) => (
                <span key={n}>{n % 10}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
