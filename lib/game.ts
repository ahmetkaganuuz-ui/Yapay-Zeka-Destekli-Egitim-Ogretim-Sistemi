import type { GameSession, GameState, Player, Question } from '@/lib/types';
import { getStore, type DataStore } from '@/lib/store';
import { PLAY, progressForStep, readStep } from '@/lib/gameplay';
import { clearSessionCache, getQuizBundle, getSessionSnapshot } from '@/lib/gameCache';
import { buildTeams, pickWinnerTeam } from '@/lib/teams';
import { buildTeacherReport } from '@/lib/report';

export interface StateOptions {
  playerId?: string | null;
  hostToken?: string | null;
}

/** Oyuncunun 3D sahnede kullanacağı ilerleme değeri (0..1). */
export function toPublicPlayer(player: Player) {
  const step = readStep(player.position3d);
  return {
    id: player.id,
    nickname: player.nickname,
    selectedSkin: player.selectedSkin,
    score: player.score,
    streak: player.streak,
    correctCount: player.correctCount,
    progress: progressForStep(step),
    step,
    summit: step >= PLAY.summitSteps,
  };
}

/**
 * Soruları zamanla otomatik ilerletir: her soru PLAY.questionSeconds saniye
 * ekranda kalır, sonra sıradaki gelir. Hesaplama mutlak olduğu için aynı anda
 * gelen istekler aynı sonucu üretir; çift ilerleme olmaz.
 */
/** Aynı ilerletmenin eşzamanlı isteklerde birden fazla kez yazılmasını engeller. */
const recentAdvances = new Map<string, number>();
const ADVANCE_DEDUPE_MS = 5000;

function claimAdvance(key: string): boolean {
  const now = Date.now();
  if (recentAdvances.size > 200) {
    for (const [item, at] of recentAdvances) {
      if (now - at > ADVANCE_DEDUPE_MS) recentAdvances.delete(item);
    }
  }
  if (recentAdvances.has(key)) return false;
  recentAdvances.set(key, now);
  return true;
}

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
  const advanceKey = `${session.id}:${session.questionStartedAt}:${due}`;
  if (target >= totalQuestions) {
    if (claimAdvance(advanceKey)) {
      await store.updateSession(session.id, { status: 'finished' });
      clearSessionCache(session.id);
    }
    return { ...session, status: 'finished' };
  }

  const nextStartedAt = new Date(started + due * perQuestionMs).toISOString();
  if (claimAdvance(advanceKey)) {
    await store.updateSession(session.id, {
      currentQuestionIndex: target,
      questionStartedAt: nextStartedAt,
    });
    clearSessionCache(session.id);
  }
  return { ...session, currentQuestionIndex: target, questionStartedAt: nextStartedAt };
}

/** Zirveye en yakın, eşitlikte en yüksek puanlı oyuncu. */
function pickWinner(players: Player[]): Player | null {
  if (players.length === 0) return null;
  return [...players].sort((a, b) => {
    const stepDiff = readStep(b.position3d) - readStep(a.position3d);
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

  const isStation = session.gameMode === 'station';
  const teams = isStation ? buildTeams(players) : null;
  const winnerTeam = isStation && session.status === 'finished' ? pickWinnerTeam(teams) : null;
  const winnerPlayer = session.status === 'finished' && !isStation ? pickWinner(players) : null;
  // Öğretmen özeti yalnızca ev sahibine ve oyun bitince gönderilir.
  const report =
    isHost && session.status === 'finished'
      ? buildTeacherReport(players, questions, quiz?.subject ?? 'Genel')
      : null;

  const state: GameState = {
    session: {
      id: session.id,
      pinCode: session.pinCode,
      title: quiz?.title ?? 'Yörünge Yarışması',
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
      stepsPerCorrect: PLAY.stepsPerCorrect,
      fastStepBonus: PLAY.fastStepBonus,
    },
    teams,
    winnerTeam,
    report,
  };

  return { state, hostToken: session.hostToken };
}
