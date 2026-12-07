/**
 * Sound and touch feedback for logging. Everything is synthesised (no files),
 * created lazily on the first gesture, and can be switched off in You.
 */

const SOUND_KEY = 'bud-balance-sound';

export function soundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    // private mode: the choice lasts this visit only
  }
}

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!soundOn()) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Call from a pointerdown so iOS lets audio play later in the gesture. */
export function primeAudio(): void {
  audio();
}

function blip(freq: number, at: number, dur: number, gain: number, type: OscillatorType = 'triangle') {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** A click that climbs in pitch as the slide gets closer to the end. */
export function tickSound(progress: number): void {
  blip(380 + progress * 980, 0, 0.05, 0.05, 'square');
}

/** The payout: a bright arpeggio, with a longer shimmer on a rare pull. */
export function payoutSound(rare: boolean): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => blip(f, i * 0.065, 0.32, 0.09));
  blip(1567.98, 0.28, 0.5, 0.05, 'sine');
  if (rare) {
    [1318.5, 1567.98, 2093, 2637, 3136].forEach((f, i) => blip(f, 0.36 + i * 0.07, 0.4, 0.05, 'sine'));
  }
}

let switchLabel: HTMLLabelElement | null = null;

/** iOS Safari has no vibrate(); toggling a native switch gives a system haptic. */
function iosTap() {
  if (!switchLabel) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9px;top:-9px';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    label.appendChild(input);
    document.body.appendChild(label);
    switchLabel = label;
  }
  switchLabel.click();
}

export function haptic(kind: 'tick' | 'snap' | 'payout'): void {
  const pattern = kind === 'tick' ? 6 : kind === 'snap' ? 18 : [14, 40, 22, 40, 40];
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
    return;
  }
  try {
    iosTap();
    if (kind === 'payout') {
      window.setTimeout(iosTap, 90);
      window.setTimeout(iosTap, 200);
    }
  } catch {
    // no haptics on this device
  }
}

const MESSAGES = ['Lit.', 'Clean pull.', 'Logged. Smooth.', 'That one’s counted.', 'Noted, legend.', 'Easy does it.'];

/** Variable reward: a random line, and now and then a rare pull. */
export function rollReward(strain: string): { rare: boolean; message: string; key: number } {
  const rare = Math.random() < 1 / 8;
  return {
    rare,
    message: rare ? `Rare pull on ${strain}.` : MESSAGES[Math.floor(Math.random() * MESSAGES.length)]!,
    key: Date.now(),
  };
}
