'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import {
  DAILY_STREAK_KEY,
  localDateKey,
  nextDailyStreak,
  type DailyStreak,
} from '@/lib/dailyStreak';

/**
 * Günlük seri rozeti: kullanıcı her gün siteye uğradıkça seri artar.
 * Değer yalnızca bu cihazın tarayıcısında saklanır.
 */
export function StreakBadge() {
  const { t } = useI18n();
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DAILY_STREAK_KEY);
      const previous = raw ? (JSON.parse(raw) as DailyStreak) : null;
      const next = nextDailyStreak(previous, localDateKey(new Date()));
      window.localStorage.setItem(DAILY_STREAK_KEY, JSON.stringify(next));
      setStreak(next.streak);
    } catch {
      setStreak(1);
    }
  }, []);

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-neon-amber/40 bg-neon-amber/10 px-3 py-1 text-xs font-bold text-neon-amber"
      title={t('home.streakHint')}
    >
      🔥{' '}
      {streak === null
        ? '…'
        : streak > 1
          ? t('home.streak', { n: streak })
          : t('home.streakFirst')}
    </span>
  );
}
