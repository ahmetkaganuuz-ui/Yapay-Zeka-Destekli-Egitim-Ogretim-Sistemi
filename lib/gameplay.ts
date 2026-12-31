/**
 * Oyun mekaniği sabitleri ve tırmanma yardımcıları.
 *
 * İlerleme yalnızca doğru cevapla olur: cevap ne kadar hızlı ve doğruysa
 * o kadar çok basamak kazandırır. Elle zıplama/nefes gibi bir etki yoktur.
 * Zirveye ilk ulaşan oyunu kazanır.
 *
 * Bu dosya sunucu ve tarayıcı tarafında birlikte kullanılır; Node API'si yok.
 */

export const PLAY = {
  /** Her sorunun ekranda kaldığı süre — yeni soru otomatik gelir. */
  questionSeconds: 15,
  /** Zirveye ulaşmak için gereken basamak sayısı. */
  summitSteps: 40,
  /** Doğru cevabın kazandırdığı en az basamak. */
  stepsPerCorrect: 6,
  /** Hızlı doğru cevabın ekleyebileceği en fazla basamak. */
  fastStepBonus: 6,
} as const;

/** Bir odaya aynı anda katılabilecek en fazla oyuncu sayısı. */
export const MAX_PLAYERS = 150;

/** Oyun turu: testin soruları bu katla uzatılır (10 soruluk test = 30 soru). */
export const ROUND_MULTIPLIER = 3;

/**
 * Testin sorularını oyun turu için uzatır: sorular 3 katına çıkarılır.
 * İlk tur testin kendi sırasını korur; sonraki turlar oturuma göre
 * deterministik karıştırılır. Böylece her istemci aynı sırayı görür.
 */
export function expandQuestions<T>(questions: T[], sessionId: string): T[] {
  if (questions.length === 0) return [];
  const target = questions.length * ROUND_MULTIPLIER;
  const out: T[] = [];
  let round = 0;
  while (out.length < target) {
    const order = questions.map((_, index) => index);
    if (round > 0) {
      let hash = 2166136261;
      const seed = `${sessionId}:${round}`;
      for (let i = 0; i < seed.length; i += 1) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      const rand = () => {
        hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
        hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
        return ((hash ^= hash >>> 16) >>> 0) / 4294967296;
      };
      for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    for (const index of order) {
      if (out.length >= target) break;
      out.push(questions[index]);
    }
    round += 1;
  }
  return out;
}

/** Sohbet kuralları: mesajlar arası en az 2 saniye, 3 ihlalde oyun boyu susturma. */
export const CHAT_MIN_INTERVAL_MS = 2000;
export const CHAT_SPAM_STRIKES = 3;

export type SurpriseBoxTier = 'bad' | 'bronze' | 'silver' | 'gold';

export interface SurpriseBox {
  tier: SurpriseBoxTier;
  emoji: string;
  title: string;
  message: string;
  /** Kutu başına kazanılan altın. */
  gold: number;
}

/**
 * Sürpriz kutu: her sorudan sonra açılır. Sonuç herkese aynıdır; hızlı ve
 * doğru cevap iyi kutuyu, yanlış cevap kötü kutuyu verir.
 */
export function surpriseBoxFor(correct: boolean, elapsedMs: number, timeLimitSec: number): SurpriseBox {
  if (!correct) {
    return {
      tier: 'bad',
      emoji: '🧦',
      title: 'Bozuk Kutu',
      message: 'Kötü sürpriz: eski bir çorap çıktı. Altın yok.',
      gold: 0,
    };
  }
  const limitMs = Math.max(1, timeLimitSec * 1000);
  const ratio = clamp((limitMs - elapsedMs) / limitMs, 0, 1);
  if (ratio >= 0.6) {
    return {
      tier: 'gold',
      emoji: '🏆',
      title: 'Altın Kutu',
      message: 'Çok hızlı ve doğru! Büyük ödül senin.',
      gold: 25,
    };
  }
  if (ratio >= 0.3) {
    return {
      tier: 'silver',
      emoji: '🥈',
      title: 'Gümüş Kutu',
      message: 'Doğru ve hızlı cevap. Güzel ödül!',
      gold: 12,
    };
  }
  return {
    tier: 'bronze',
    emoji: '🥉',
    title: 'Bronz Kutu',
    message: 'Doğru cevap, biraz daha hızlanırsan daha iyi ödül.',
    gold: 5,
  };
}

/** Meteor sorusunda doğru cevabın puan çarpanı. */
export const METEOR_MULTIPLIER = 2;

/**
 * Her oyunda rastgele bir soru "meteor sorusu" olur ve doğru cevabı 2 kat puan verir.
 * Seçim oturum kimliğinden türetilir; oyun boyunca değişmez ve ek veri gerektirmez.
 * Tek soruluk oyunda meteor olmaz.
 */
export function meteorIndexFor(sessionId: string, totalQuestions: number): number | null {
  if (totalQuestions < 2) return null;
  let hash = 0;
  for (let i = 0; i < sessionId.length; i += 1) {
    hash = (Math.imul(hash, 31) + sessionId.charCodeAt(i)) >>> 0;
  }
  return hash % totalQuestions;
}

/** Soru süresi testin zorluğuna göre değişir (saniye). */
export const QUESTION_SECONDS_BY_DIFFICULTY = {
  easy: 20,
  medium: 15,
  hard: 12,
} as const;

export function questionSecondsFor(difficulty: string | null | undefined): number {
  if (difficulty === 'easy') return QUESTION_SECONDS_BY_DIFFICULTY.easy;
  if (difficulty === 'hard') return QUESTION_SECONDS_BY_DIFFICULTY.hard;
  return QUESTION_SECONDS_BY_DIFFICULTY.medium;
}

/** Soruya özel süre sınırları (saniye). */
export const QUESTION_TIME_MIN = 5;
export const QUESTION_TIME_MAX = 180;

/** Sorunun kendi süresini güvenli biçimde döndürür; yoksa yedek süreyi kullanır. */
export function questionTimeLimitFor(
  question: { timeLimit?: number } | null | undefined,
  fallback: number = PLAY.questionSeconds,
): number {
  const value = Number(question?.timeLimit);
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(QUESTION_TIME_MAX, Math.max(QUESTION_TIME_MIN, Math.round(value)));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Basamaktan 0..1 arası ilerleme. */
export function progressForStep(step: number): number {
  return clamp(step / PLAY.summitSteps, 0, 1);
}

/** Doğru cevabın basamak ödülü: hızlı cevap daha çok ilerletir. */
export function rewardForCorrect(elapsedMs: number, timeLimitSec: number): number {
  const limitMs = Math.max(1, timeLimitSec * 1000);
  const remainingRatio = clamp((limitMs - elapsedMs) / limitMs, 0, 1);
  return PLAY.stepsPerCorrect + Math.round(PLAY.fastStepBonus * remainingRatio);
}

/** Kayıtlı position3d alanını güvenli bir basamak sayısına çevirir. */
export function readStep(
  position: { progress?: number; step?: number } | null | undefined,
): number {
  const rawStep = Number(position?.step);
  // Eski kayıtlarda yalnızca progress vardı; ondan basamak türet.
  const fallbackStep = Math.round(clamp(Number(position?.progress) || 0, 0, 1) * PLAY.summitSteps);
  const step = Number.isFinite(rawStep) ? Math.round(rawStep) : fallbackStep;
  return clamp(step, 0, PLAY.summitSteps);
}

/** Kaydedilecek position3d alanı. */
export function stepPosition(step: number): { progress: number; step: number } {
  const safe = clamp(Math.round(step), 0, PLAY.summitSteps);
  return { progress: progressForStep(safe), step: safe };
}
