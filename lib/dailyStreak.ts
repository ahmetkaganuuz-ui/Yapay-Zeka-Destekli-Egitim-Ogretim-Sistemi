/**
 * Günlük oynama serisi.
 *
 * Kullanıcı siteye her gün girdiğinde seri bir artar; bir gün boşluk olursa
 * seri 1'e döner. Değer yalnızca tarayıcıda (localStorage) saklanır.
 */

export const DAILY_STREAK_KEY = 'yorunge:dailyStreak';

export interface DailyStreak {
  /** Son ziyaret günü: YYYY-MM-DD (yerel saat). */
  lastDate: string;
  streak: number;
}

const MAX_STREAK = 9999;

/** Yerel saate göre gün anahtarı (YYYY-MM-DD). */
export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Bir önceki seriyi bugüne göre günceller. Saf fonksiyon: depoya dokunmaz. */
export function nextDailyStreak(
  previous: DailyStreak | null | undefined,
  today: string,
): DailyStreak {
  if (
    !previous ||
    typeof previous.lastDate !== 'string' ||
    !Number.isFinite(previous.streak) ||
    previous.streak < 1
  ) {
    return { lastDate: today, streak: 1 };
  }
  const safeStreak = Math.min(MAX_STREAK, Math.round(previous.streak));
  if (previous.lastDate === today) return { lastDate: today, streak: safeStreak };

  const previousTime = Date.parse(`${previous.lastDate}T00:00:00`);
  const todayTime = Date.parse(`${today}T00:00:00`);
  if (!Number.isFinite(previousTime) || !Number.isFinite(todayTime)) {
    return { lastDate: today, streak: 1 };
  }
  const diffDays = Math.round((todayTime - previousTime) / 86_400_000);
  if (diffDays === 1) return { lastDate: today, streak: Math.min(MAX_STREAK, safeStreak + 1) };
  return { lastDate: today, streak: 1 };
}
