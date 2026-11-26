import type { Difficulty, GameMode, Player, Question } from '@/lib/types';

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

/** 3D sahnedeki ilerleme adımı — puana doğrusal bağlıdır. */
export function progressForScore(score: number, totalQuestions: number): { progress: number; step: number } {
  const maxScore = Math.max(1, totalQuestions * (SCORING.baseCorrect + SCORING.maxSpeedBonus + SCORING.streakBonusPerStep * SCORING.maxStreakSteps));
  const progress = Math.min(1, score / maxScore);
  return { progress, step: Math.round(progress * 20) };
}

/** Supabase satırlarını uygulama tiplerine çevirir. */
export function mapQuestionRow(row: {
  id: string;
  quiz_id: string;
  question_text: string;
  image_url: string | null;
  options: unknown;
  correct_option_index: number;
  time_limit: number;
}): Question {
  return {
    id: row.id,
    quizId: row.quiz_id,
    questionText: row.question_text,
    imageUrl: row.image_url ?? null,
    options: Array.isArray(row.options) ? (row.options as string[]) : [],
    correctOptionIndex: row.correct_option_index,
    timeLimit: row.time_limit,
  };
}

export function mapPlayerRow(row: {
  id: string;
  session_id: string;
  nickname: string;
  selected_skin: string;
  score: number;
  correct_count: number;
  streak: number;
  best_streak: number;
  position_3d: unknown;
  answers: unknown;
  joined_at: string;
}): Player {
  const pos = (row.position_3d ?? {}) as { progress?: number; step?: number };
  return {
    id: row.id,
    sessionId: row.session_id,
    nickname: row.nickname,
    selectedSkin: row.selected_skin,
    score: row.score,
    correctCount: row.correct_count,
    streak: row.streak,
    bestStreak: row.best_streak,
    position3d: { progress: Number(pos.progress ?? 0), step: Number(pos.step ?? 0) },
    answers: (row.answers ?? {}) as Record<string, number>,
    joinedAt: row.joined_at,
  };
}

export function assertDifficulty(value: unknown): Difficulty {
  return value === 'easy' || value === 'medium' || value === 'hard' ? value : 'medium';
}

export function assertGameMode(value: unknown): GameMode {
  return value === 'tower' || value === 'race' || value === 'defense' ? value : 'tower';
}
