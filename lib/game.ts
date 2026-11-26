import type { GameState, Player, Question } from '@/lib/types';
import { getStore } from '@/lib/store';

export interface StateOptions {
  playerId?: string | null;
  hostToken?: string | null;
}

/** Oyuncunun 3D sahnede kullanacağı ilerleme değeri (0..1). */
export function toPublicPlayer(player: Player) {
  return {
    id: player.id,
    nickname: player.nickname,
    selectedSkin: player.selectedSkin,
    score: player.score,
    streak: player.streak,
    correctCount: player.correctCount,
    progress: Math.max(0, Math.min(1, player.position3d.progress ?? 0)),
  };
}

export async function buildGameState(
  pin: string,
  options: StateOptions = {},
): Promise<{ state: GameState; hostToken: string } | null> {
  const store = getStore();
  const session = await store.getSessionByPin(pin);
  if (!session) return null;

  const [quiz, questions, players] = await Promise.all([
    store.getQuiz(session.quizId),
    store.getQuestions(session.quizId),
    store.getPlayers(session.id),
  ]);

  const isHost = Boolean(
    options.hostToken && session.hostToken && options.hostToken === session.hostToken,
  );

  const question: Question | null =
    session.status === 'waiting' ? null : (questions[session.currentQuestionIndex] ?? null);

  const me = options.playerId
    ? (players.find((p) => p.id === options.playerId) ?? null)
    : null;

  const state: GameState = {
    session: {
      id: session.id,
      pinCode: session.pinCode,
      title: quiz?.title ?? 'Tübitak Yarışması',
      subject: quiz?.subject ?? 'Genel',
      gameMode: session.gameMode,
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
      totalQuestions: questions.length,
      questionStartedAt: session.questionStartedAt,
      question: question
        ? {
            index: session.currentQuestionIndex,
            text: question.questionText,
            imageUrl: question.imageUrl,
            options: question.options,
            timeLimit: question.timeLimit,
          }
        : null,
    },
    players: players.map(toPublicPlayer),
    me: me ? toPublicPlayer(me) : null,
    // Doğru cevap yalnızca öğretmen (host token) tarafından görülebilir.
    reveal: isHost && question ? { correctOptionIndex: question.correctOptionIndex } : null,
  };

  return { state, hostToken: session.hostToken };
}
