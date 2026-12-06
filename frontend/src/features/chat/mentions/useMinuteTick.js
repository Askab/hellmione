import { useEffect, useState } from 'react';

// A number that changes every minute while `enabled` (re-renders "in 5 minutes"-style times)
export function useMinuteTick(enabled) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setInterval(() => setTick((value) => value + 1), 60_000);
    return () => clearInterval(timer);
  }, [enabled]);

  return tick;
}
