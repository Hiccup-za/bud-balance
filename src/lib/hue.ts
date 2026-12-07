const KEY = 'bud-balance-foil-hue';

/** Foil hue shift in degrees, kept per device. */
export function readHue(): number {
  try {
    const raw = window.localStorage.getItem(KEY);
    const n = raw === null ? 0 : Number(raw);
    return Number.isFinite(n) ? ((n % 360) + 360) % 360 : 0;
  } catch {
    return 0;
  }
}

export function applyHue(deg: number): void {
  document.documentElement.style.setProperty('--hue', `${deg}deg`);
}

export function saveHue(deg: number): void {
  applyHue(deg);
  try {
    window.localStorage.setItem(KEY, String(deg));
  } catch {
    // storage can be unavailable (private mode); the hue still applies for this visit
  }
}
