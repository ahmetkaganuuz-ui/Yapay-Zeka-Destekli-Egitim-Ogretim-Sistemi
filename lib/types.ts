export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'tower' | 'race' | 'defense';
export type SessionStatus = 'waiting' | 'active' | 'finished';

export interface Question {
  id: string;
  quizId: string;
  questionText: string;
  imageUrl: string | null;
  options: string[];
  correctOptionIndex: number;
  timeLimit: number;
}

export interface Quiz {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  gameMode: GameMode;
  createdAt: string;
}

export interface GameSession {
  id: string;
  quizId: string;
  pinCode: string;
  gameMode: GameMode;
  status: SessionStatus;
  currentQuestionIndex: number;
  questionStartedAt: string | null;
  hostToken: string;
  createdAt: string;
}

export interface Player {
  id: string;
  sessionId: string;
  nickname: string;
  selectedSkin: string;
  score: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
  position3d: { progress: number; step: number; energy?: number; energyAt?: number };
  answers: Record<string, number>;
  joinedAt: string;
}

/** Puanlamada kullanılan ham veri — şans faktörü içermez. */
export interface AnswerResult {
  correct: boolean;
  correctOptionIndex: number;
  gained: number;
  score: number;
  streak: number;
  speedMs: number;
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  selectedSkin: string;
  score: number;
  streak: number;
  correctCount: number;
  progress: number;
  /** Kuledeki basamak (0..summitSteps). */
  step: number;
  /** Zirveye ulaştı mı? */
  summit: boolean;
}

export interface GameState {
  session: {
    /** Oturum kimliği — Realtime aboneliğini filtrelemek için kullanılır. */
    id: string;
    pinCode: string;
    title: string;
    subject: string;
    gameMode: GameMode;
    status: SessionStatus;
    currentQuestionIndex: number;
    totalQuestions: number;
    questionStartedAt: string | null;
    question: {
      index: number;
      text: string;
      imageUrl: string | null;
      options: string[];
      timeLimit: number;
    } | null;
  };
  players: PublicPlayer[];
  me: PublicPlayer | null;
  reveal: { correctOptionIndex: number } | null;
  /** Oyun bittiğinde zirveye en yakın (kazanan) oyuncu. */
  winner: PublicPlayer | null;
  /** Tırmanma oyununun kuralları — arayüz aynı sabitleri gösterir. */
  play: { questionSeconds: number; summitSteps: number; maxEnergy: number };
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};

export const GAME_MODE_LABELS: Record<GameMode, string> = {
  tower: '3D Kule Tırmanışı',
  race: '3D Uzay Pist Yarışı',
  defense: '3D Kale Savunması',
};
