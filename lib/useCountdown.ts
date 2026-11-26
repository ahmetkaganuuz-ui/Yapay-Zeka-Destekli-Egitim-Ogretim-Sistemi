'use client';

import { useEffect, useState } from 'react';

/** Sunucudaki soru başlangıç zamanına göre kalan süre (saniye). */
export function useCountdown(startedAt: string | null, limitSec: number): number {
  const [remaining, setRemaining] = useState(limitSec);

  useEffect(() => {
    if (!startedAt) {
      setRemaining(limitSec);
      return;
    }
    const started = new Date(startedAt).getTime();
    const tick = () => {
      const elapsed = (Date.now() - started) / 1000;
      setRemaining(Math.max(0, Math.ceil(limitSec - elapsed)));
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [startedAt, limitSec]);

  return remaining;
}
