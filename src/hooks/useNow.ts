import { useCallback, useEffect, useState } from 'react';

/**
 * Current time, refreshed every `intervalMs` so "43h since" stays honest.
 * Call `refresh` after logging so the new session isn't "in the future".
 */
export function useNow(intervalMs = 60_000): [Date, () => void] {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);
  const refresh = useCallback(() => setNow(new Date()), []);
  return [now, refresh];
}
