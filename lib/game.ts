import type { GameSession, GameState, Player, Question } from '@/lib/types';
import { getStore, type DataStore } from '@/lib/store';
import { PLAY, progressForStep, readClimb } from '@/lib/gameplay';
import { clearSessionCache, getQuizBundle, getSessionSnapshot } from '@/lib/gameCache';

export interface StateOptions {
  playerId?: string | null;
  hostToken?: string | null;
}

/** Oyuncunun 3D sahnede kullanacağı ilerleme değeri (0..1). */
export function toPublicPlayer(player: Player) {
  const climb = readClimb(player.position3d);
  return {
    id: player.id,
    nickname: player.nickname,
    selectedSkin: player.selectedSkin,
    score: player.score,
    streak: player.streak,
    correctCount: player.correctCount,
    progress: progressForStep(climb.step),
    step: climb.step,
    summit: climb.step >= PLAY.summitSteps,
  };
}

/**
 * Soruları zamanla otomatik ilerletir: her soru PLAY.questionSeconds saniye
 * ekranda kalır, sonra sıradaki gelir. Hesaplama mutlak olduğu için aynı anda
 * gelen istekler aynı sonucu üretir; çift ilerleme olmaz.
 */
async function advanceOnSchedule(
  session: GameSession,
  totalQuestions: number,
  store: DataStore,
): Promise<GameSession> {
  if (session.status !== 'active' || !session.questionStartedAt || totalQuestions === 0) {
    return session;
  }

  const started = new Date(session.questionStartedAt).getTime();
  if (!Number.isFinite(started)) return session;

  const perQuestionMs = PLAY.questionSeconds * 1000;
  const due = Math.floor((Date.now() - started) / perQuestionMs);
  if (due < 1) return session;

  const target = session.currentQuestionIndex + due;
  if (target >= totalQuestions) {
    await store.updateSession(session.id, { status: 'finished' });
    clearSessionCache(session.id);
    return { ...session, status: 'finished' };
  }

  const nextStartedAt = new Date(started + due * perQuestionMs).toISOString();
  await store.updateSession(session.id, {
    currentQuestionIndex: target,
    questionStartedAt: nextStartedAt,
  });
  clearSessionCache(session.id);
  return { ...session, currentQuestionIndex: target, questionStartedAt: nextStartedAt };
}

/** Zirveye en yakın, eşitlikte en yüksek puanlı oyuncu. */
function pickWinner(players: Player[]): Player | null {
  if (players.length === 0) return null;
  return [...players].sort((a, b) => {
    const stepDiff = readClimb(b.position3d).step - readClimb(a.position3d).step;
    if (stepDiff !== 0) return stepDiff;
    return b.score - a.score;
  })[0];
}

export async function buildGameState(
  pin: string,
  options: StateOptions = {},
): Promise<{ state: GameState; hostToken: string } | null> {
  const store = getStore();
  const snapshot = await getSessionSnapshot(store, pin);
  if (!snapshot) return null;

  const { quiz, questions } = await getQuizBundle(store, snapshot.session.quizId);
  const session = await advanceOnSchedule(snapshot.session, questions.length, store);
  // Soru ilerlese de oyuncu listesi değişmez; önbellekteki listeyi kullanabiliriz.
  const players = snapshot.players;

  const isHost = Boolean(
    options.hostToken && session.hostToken && options.hostToken === session.hostToken,
  );

  const question: Question | null =
    session.status === 'waiting' ? null : (questions[session.currentQuestionIndex] ?? null);

  const me = options.playerId
    ? (players.find((p) => p.id === options.playerId) ?? null)
    : null;

  const winnerPlayer = session.status === 'finished' ? pickWinner(players) : null;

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
            // Soru süresi oyun kuralından gelir: her 15 saniyede yeni soru.
            timeLimit: PLAY.questionSeconds,
          }
        : null,
    },
    players: players.map(toPublicPlayer),
    me: me ? toPublicPlayer(me) : null,
    // Doğru cevap yalnızca öğretmen (host token) tarafından görülebilir.
    reveal: isHost && question ? { correctOptionIndex: question.correctOptionIndex } : null,
    winner: winnerPlayer ? toPublicPlayer(winnerPlayer) : null,
    play: {
      questionSeconds: PLAY.questionSeconds,
      summitSteps: PLAY.summitSteps,
      maxEnergy: PLAY.maxEnergy,
    },
  };

  return { state, hostToken: session.hostToken };
}
