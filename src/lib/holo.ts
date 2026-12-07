/**
 * Holographic foil engine. One shared animation loop drives every registered
 * card: it follows the pointer, the phone's tilt (when allowed), or drifts on
 * its own so the foil is never still. Each card gets CSS variables:
 *   --rx --ry   3D tilt
 *   --mx --my   light position (%)
 *   --bgx --bgy spectrum offset (%)
 *   --glare     0..1 light strength
 */

type Vec = { px: number; py: number; glare: number };

type Entry = {
  el: HTMLElement;
  cur: Vec;
  pointer: Vec | null;
  visible: boolean;
  seed: number;
  maxTilt: number;
  /** drift on its own and follow the phone's tilt (hero card only) */
  idle: boolean;
  lastWrite: string;
};

const entries = new Set<Entry>();
let raf = 0;
let gyro: { beta: number; gamma: number } | null = null;
let baseline: { beta: number; gamma: number } | null = null;
let gyroAsked = false;

const reduce = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function tick(now: number) {
  raf = 0;
  const t = now / 1000;
  const still = reduce();
  for (const e of entries) {
    if (!e.visible) continue;
    let target: Vec;
    if (e.pointer) {
      target = e.pointer;
    } else if (!e.idle) {
      target = { px: 0.5, py: 0.42, glare: 0.45 };
    } else if (gyro && baseline && !still) {
      const dx = Math.max(-25, Math.min(25, gyro.gamma - baseline.gamma)) / 50;
      const dy = Math.max(-25, Math.min(25, gyro.beta - baseline.beta)) / 50;
      target = { px: 0.5 + dx, py: 0.5 + dy, glare: 0.75 };
    } else if (still) {
      target = { px: 0.35, py: 0.3, glare: 0.5 };
    } else {
      // slow Lissajous drift so the foil keeps catching the light
      target = {
        px: 0.5 + 0.38 * Math.sin(t * 0.55 + e.seed),
        py: 0.5 + 0.3 * Math.cos(t * 0.41 + e.seed * 1.7),
        glare: 0.55,
      };
    }
    const k = e.pointer ? 0.16 : 0.05;
    e.cur.px += (target.px - e.cur.px) * k;
    e.cur.py += (target.py - e.cur.py) * k;
    e.cur.glare += (target.glare - e.cur.glare) * 0.08;
    write(e);
  }
  if (entries.size) raf = requestAnimationFrame(tick);
}

function write(e: Entry) {
  const { px, py, glare } = e.cur;
  // skip repaints once a card has settled
  const key = `${px.toFixed(3)}|${py.toFixed(3)}|${glare.toFixed(2)}`;
  if (key === e.lastWrite) return;
  e.lastWrite = key;
  const s = e.el.style;
  s.setProperty('--ry', `${((px - 0.5) * 2 * e.maxTilt).toFixed(2)}deg`);
  s.setProperty('--rx', `${(-(py - 0.5) * 2 * e.maxTilt * 0.75).toFixed(2)}deg`);
  s.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
  s.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  s.setProperty('--bgx', `${(50 + (px - 0.5) * 90).toFixed(1)}%`);
  s.setProperty('--bgy', `${(50 + (py - 0.5) * 90).toFixed(1)}%`);
  s.setProperty('--glare', glare.toFixed(3));
}

function start() {
  if (!raf) raf = requestAnimationFrame(tick);
}

function onOrientation(ev: DeviceOrientationEvent) {
  if (ev.beta == null || ev.gamma == null) return;
  gyro = { beta: ev.beta, gamma: ev.gamma };
  if (!baseline) baseline = { ...gyro };
  // let the resting angle follow slowly, so "how you hold it" is neutral
  baseline.beta += (gyro.beta - baseline.beta) * 0.003;
  baseline.gamma += (gyro.gamma - baseline.gamma) * 0.003;
}

function enableGyro() {
  if (gyroAsked || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
  gyroAsked = true;
  const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (typeof D.requestPermission === 'function') {
    D.requestPermission()
      .then((state) => {
        if (state === 'granted') window.addEventListener('deviceorientation', onOrientation);
      })
      .catch(() => undefined);
  } else {
    window.addEventListener('deviceorientation', onOrientation);
  }
}

/** Register an element as foil. Returns a cleanup function. */
export function registerHolo(
  el: HTMLElement,
  opts: { maxTilt?: number; idle?: boolean } = {},
): () => void {
  const entry: Entry = {
    el,
    cur: { px: 0.5, py: 0.42, glare: 0.45 },
    pointer: null,
    visible: true,
    seed: Math.random() * 10,
    maxTilt: reduce() ? 0 : (opts.maxTilt ?? 10),
    idle: opts.idle ?? false,
    lastWrite: '',
  };
  write(entry);

  const move = (ev: PointerEvent) => {
    const r = el.getBoundingClientRect();
    entry.pointer = {
      px: Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)),
      py: Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)),
      glare: 1,
    };
  };
  const leave = () => {
    entry.pointer = null;
  };
  const down = (ev: PointerEvent) => {
    move(ev);
    if (ev.pointerType === 'touch') enableGyro();
  };

  el.addEventListener('pointermove', move);
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerleave', leave);
  el.addEventListener('pointercancel', leave);
  const up = (ev: PointerEvent) => {
    if (ev.pointerType === 'touch') leave();
  };
  el.addEventListener('pointerup', up);

  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([en]) => {
          entry.visible = en?.isIntersecting ?? true;
        })
      : null;
  io?.observe(el);

  // Android and desktop report orientation without asking
  const D = typeof window !== 'undefined' ? (window.DeviceOrientationEvent as unknown as { requestPermission?: unknown }) : undefined;
  if (D && typeof D.requestPermission !== 'function') enableGyro();

  entries.add(entry);
  start();

  return () => {
    entries.delete(entry);
    io?.disconnect();
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointerleave', leave);
    el.removeEventListener('pointercancel', leave);
    el.removeEventListener('pointerup', up);
  };
}

/** A tile of glints, made once and shared by every card. */
export function installSparkleTexture(): void {
  if (typeof document === 'undefined') return;
  const size = 220;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 520; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.3 + rnd() * 0.9;
    ctx.fillStyle = `rgba(255,255,255,${(0.25 + rnd() * 0.75).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const l = 2 + rnd() * 4;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - l, y);
    ctx.lineTo(x + l, y);
    ctx.moveTo(x, y - l);
    ctx.lineTo(x, y + l);
    ctx.stroke();
  }
  document.documentElement.style.setProperty('--sparkle', `url(${c.toDataURL('image/png')})`);
}
