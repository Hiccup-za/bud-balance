/** A burst of light through the background, e.g. when a session is logged. */
export type Pulse = { x: number; y: number };

const EVENT = 'bb:pulse';

export function emitPulse(p: Pulse): void {
  window.dispatchEvent(new CustomEvent<Pulse>(EVENT, { detail: p }));
}

export function onPulse(fn: (p: Pulse) => void): () => void {
  const handler = (e: Event) => fn((e as CustomEvent<Pulse>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
