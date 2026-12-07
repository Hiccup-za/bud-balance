import { useEffect, type RefObject } from 'react';
import { registerHolo } from '../lib/holo';

/** Make an element's foil follow the pointer, the phone's tilt, or drift. */
export function useHolo(ref: RefObject<HTMLElement | null>, maxTilt = 10, idle = false) {
  useEffect(() => {
    if (!ref.current) return;
    return registerHolo(ref.current, { maxTilt, idle });
  }, [ref, maxTilt, idle]);
}
