import type { Difficulty, GameMode, LobbyStyle, Player, Question } from '@/lib/types';

/** Puanlama sabitleri — tamamen bilgi, hız ve seriye dayalıdır. */
export const SCORING = {
  baseCorrect: 100,
  /** Doğru cevabın hız bonusu en fazla bu kadar puan ekler. */
  maxSpeedBonus: 100,
  /** Her ardışık doğru için eklenen puan (en fazla 5 seri sayılır). */
  streakBonusPerStep: 20,
  maxStreakSteps: 5,
  secondsPerStep: 1.2,
} as const;

/**
 * Sunucu tarafı puanlama. Rastgelelik yoktur: aynı cevap + aynı süre
 * her zaman aynı puanı üretir.
 */
export function calculateScore(params: {
  correct: boolean;
  elapsedMs: number;
  timeLimitSec: number;
  currentStreak: number;
}): { gained: number; streak: number; nextStreak: number } {
  const { correct, elapsedMs, timeLimitSec, currentStreak } = params;

  if (!correct) {
    return { gained: 0, streak: currentStreak, nextStreak: 0 };
  }

  const limitMs = Math.max(1, timeLimitSec * 1000);
  const remainingRatio = Math.max(0, Math.min(1, (limitMs - elapsedMs) / limitMs));
  const speedBonus = Math.round(SCORING.maxSpeedBonus * remainingRatio);
  const streakSteps = Math.min(currentStreak, SCORING.maxStreakSteps);
  const streakBonus = streakSteps * SCORING.streakBonusPerStep;

  return {
    gained: SCORING.baseCorrect + speedBonus + streakBonus,
    streak: currentStreak + 1,
    nextStreak: currentStreak + 1,
  };
}

/** Supabase satırlarını uygulama tiplerine çevirir. */
export function mapQuestionRow(row: {
  id: string;
  quiz_id: string;
  question_text: string;
  image_url: string | null;
  backup_image_url?: string | null;
  image_overridden?: boolean | null;
  options: unknown;
  correct_option_index: number;
  time_limit: number;
}): Question {
  return {
    id: row.id,
    quizId: row.quiz_id,
    questionText: row.question_text,
    imageUrl: row.image_url ?? null,
    backupImageUrl: row.backup_image_url ?? null,
    imageOverridden: Boolean(row.image_overridden),
    options: Array.isArray(row.options) ? (row.options as string[]) : [],
    correctOptionIndex: row.correct_option_index,
    timeLimit: row.time_limit,
  };
}

/** jsonb sütunu nesne ya da (eski kayıtlarda) JSON metni olarak gelebilir. */
function parseJsonValue<T>(value: unknown, fallback: T): T {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return (parsed ?? fallback) as T;
    } catch {
      return fallback;
    }
  }
  return (value ?? fallback) as T;
}

export function mapPlayerRow(row: {
  id: string;
  session_id: string;
  nickname: string;
  real_name?: string | null;
  selected_skin: string;
  score: number;
  correct_count: number;
  streak: number;
  best_streak: number;
  position_3d: unknown;
  answers: unknown;
  answer_ms?: unknown;
  joined_at: string | Date;
}): Player {
  const pos = parseJsonValue<{ progress?: number; step?: number }>(row.position_3d, {});
  return {
    id: row.id,
    sessionId: row.session_id,
    nickname: row.nickname,
    realName: row.real_name ?? '',
    selectedSkin: row.selected_skin,
    score: row.score,
    correctCount: row.correct_count,
    streak: row.streak,
    bestStreak: row.best_streak,
    position3d: {
      progress: Number(pos.progress ?? 0),
      step: Number(pos.step ?? 0),
    },
    answers: parseJsonValue<Record<string, number>>(row.answers, {}),
    answerMs: parseJsonValue<Record<string, number>>(row.answer_ms, {}),
    // Postgres timestamptz alanını Date olarak döndürebilir; her zaman ISO metni tut.
    joinedAt:
      typeof row.joined_at === 'string'
        ? row.joined_at
        : new Date(row.joined_at ?? 0).toISOString(),
  };
}

export function assertDifficulty(value: unknown): Difficulty {
  return value === 'easy' || value === 'medium' || value === 'hard' ? value : 'medium';
}

const GAME_MODES: GameMode[] = [
  'tower',
  'race',
  'defense',
  'station',
  'volcano',
  'submarine',
  'ice',
  'cloud',
  'desert',
];

export function assertGameMode(value: unknown): GameMode {
  return typeof value === 'string' && (GAME_MODES as string[]).includes(value)
    ? (value as GameMode)
    : 'tower';
}

export function assertLobbyStyle(value: unknown): LobbyStyle {
  return value === 'classic' ? 'classic' : 'solar';
}
