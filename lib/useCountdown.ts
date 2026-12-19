'use client';

import { useEffect, useState } from 'react';

/** Sunucudaki soru başlangıç zamanına göre kalan süre (saniye). */
/**
 * Sunucudaki soru başlangıç zamanına göre kalan süre (saniye).
 * `clockOffsetMs`: sunucu saati - cihaz saati. Cihazın saati yanlış olsa bile
 * kalan süre sunucuya göre hesaplanır.
 */
export function useCountdown(
  startedAt: string | null,
  limitSec: number,
  clockOffsetMs = 0,
): number {
  const [remaining, setRemaining] = useState(limitSec);

  useEffect(() => {
    if (!startedAt) {
      setRemaining(limitSec);
      return;
    }
    const started = new Date(startedAt).getTime();
    const tick = () => {
      const elapsed = (Date.now() + clockOffsetMs - started) / 1000;
      setRemaining(Math.max(0, Math.ceil(limitSec - elapsed)));
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [startedAt, limitSec, clockOffsetMs]);

  return remaining;
}
