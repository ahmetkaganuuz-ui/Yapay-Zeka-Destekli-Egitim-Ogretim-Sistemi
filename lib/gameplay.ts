/**
 * Oyun mekaniği sabitleri ve tırmanma yardımcıları.
 *
 * Oyun artık yalnızca soru-cevap değil: her oyuncu kulede tırmanır.
 * Doğru cevap büyük bir sıçrama kazandırır, yanlış cevap birkaç basamak
 * kaybettirir, "zıpla" düğmesi ise nefes (enerji) harcayarak küçük
 * basamaklar tırmandırır. Zirveye ilk ulaşan oyunu kazanır.
 *
 * Bu dosya sunucu ve tarayıcı tarafında birlikte kullanılır; Node API'si yok.
 */

export const PLAY = {
  /** Her sorunun ekranda kaldığı süre — yeni soru otomatik gelir. */
  questionSeconds: 15,
  /** Zirveye ulaşmak için gereken basamak sayısı. */
  summitSteps: 40,
  /** Doğru cevabın kazandırdığı basamak. */
  stepsPerCorrect: 8,
  /** Soruyu yarı sürede doğru bilenin ekstra basamağı. */
  fastStepBonus: 2,
  /** Yanlış cevapta geri kayılan basamak. */
  fallSteps: 3,
  /** Bir zıplayışın kazandırdığı basamak. */
  hopSteps: 1,
  /** Aynı anda biriktirilebilecek nefes. */
  maxEnergy: 4,
  /** Nefesin yenilenme süresi (ms). */
  energyRegenMs: 3000,
  /** Doğru cevabın geri kazandırdığı nefes. */
  energyPerCorrect: 2,
} as const;

export interface Climb {
  step: number;
  energy: number;
  energyAt: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Basamaktan 0..1 arası ilerleme. */
export function progressForStep(step: number): number {
  return clamp(step / PLAY.summitSteps, 0, 1);
}

/** Kayıtlı position3d alanını güvenli bir tırmanma durumuna çevirir. */
export function readClimb(position:
  | { progress?: number; step?: number; energy?: number; energyAt?: number }
  | null
  | undefined): Climb {
  const now = Date.now();
  const rawStep = Number(position?.step);
  // Eski kayıtlarda yalnızca progress vardı; ondan basamak türet.
  const fallbackStep = Math.round(clamp(Number(position?.progress) || 0, 0, 1) * PLAY.summitSteps);
  const step = Number.isFinite(rawStep) ? Math.round(rawStep) : fallbackStep;
  const energy = Number.isFinite(Number(position?.energy))
    ? Number(position?.energy)
    : PLAY.maxEnergy;
  const energyAt = Number.isFinite(Number(position?.energyAt))
    ? Number(position?.energyAt)
    : now;
  return {
    step: clamp(step, 0, PLAY.summitSteps),
    energy: clamp(energy, 0, PLAY.maxEnergy),
    energyAt,
  };
}

/** Zamana göre nefesi yeniler. */
export function refillEnergy(climb: Climb, now = Date.now()): Climb {
  const gained = Math.floor(Math.max(0, now - climb.energyAt) / PLAY.energyRegenMs);
  if (gained <= 0) return climb;
  return {
    step: climb.step,
    energy: Math.min(PLAY.maxEnergy, climb.energy + gained),
    energyAt: climb.energyAt + gained * PLAY.energyRegenMs,
  };
}

/** Kaydedilecek position3d alanı. */
export function climbPosition(climb: Climb): {
  progress: number;
  step: number;
  energy: number;
  energyAt: number;
} {
  return {
    progress: progressForStep(climb.step),
    step: climb.step,
    energy: climb.energy,
    energyAt: climb.energyAt,
  };
}
