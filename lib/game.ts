import type { GameSession, GameState, Player, Question } from '@/lib/types';
import { getStore, type DataStore } from '@/lib/store';
import { PLAY, expandQuestions, meteorIndexFor, progressForStep, questionSecondsFor, questionTimeLimitFor, readStep } from '@/lib/gameplay';
import { clearSessionCache, getChatSnapshot, getQuizBundle, getSessionSnapshot } from '@/lib/gameCache';
import { buildTeams, pickWinnerTeams } from '@/lib/teams';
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
 * Soruları zamanla otomatik ilerletir: her soru kendi süresi kadar ekranda kalır,
 * sonra sıradaki gelir. Süre soruda yoksa testin zorluğuna göre yedek süre kullanılır.
 * Hesaplama mutlak olduğu için aynı anda gelen istekler aynı sonucu üretir.
 *
 * Eşzamanlı istekler aynı ilerletmeyi tetiklediğinde yazma bir kez yapılır ve
 * diğer istekler bu yazmanın bitmesini bekler. Böylece istemci yeni soruyu
 * görürken veritabanında hâlâ eski soru kalmaz ("Bu soruya zaten cevap verdin" hatası).
 */
interface AdvanceEntry {
  at: number;
  promise: Promise<void>;
}
const recentAdvances = new Map<string, AdvanceEntry>();
const ADVANCE_DEDUPE_MS = 5000;

async function runAdvanceOnce(key: string, work: () => Promise<void>): Promise<void> {
  const now = Date.now();
  if (recentAdvances.size > 200) {
    for (const [item, entry] of recentAdvances) {
      if (now - entry.at > ADVANCE_DEDUPE_MS) recentAdvances.delete(item);
    }
  }
  const existing = recentAdvances.get(key);
  if (existing) {
    await existing.promise;
    return;
  }
  const promise = work();
  recentAdvances.set(key, { at: now, promise });
  try {
    await promise;
  } catch (error) {
    recentAdvances.delete(key);
    throw error;
  }
}

async function advanceOnSchedule(
  session: GameSession,
  questions: Question[],
  fallbackSeconds: number,
  store: DataStore,
): Promise<GameSession> {
  if (session.status !== 'active' || !session.questionStartedAt || questions.length === 0) {
    return session;
  }

  const started = new Date(session.questionStartedAt).getTime();
  if (!Number.isFinite(started)) return session;

  const elapsedMs = Math.max(0, Date.now() - started);
  let index = session.currentQuestionIndex;
  let consumedMs = 0;
  while (index < questions.length) {
    const seconds = questionTimeLimitFor(questions[index], fallbackSeconds);
    const limitMs = seconds * 1000;
    if (elapsedMs - consumedMs < limitMs) break;
    consumedMs += limitMs;
    index += 1;
  }
  if (index === session.currentQuestionIndex) return session;

  const advanceKey = `${session.id}:${session.questionStartedAt}:${index}`;
  if (index >= questions.length) {
    await runAdvanceOnce(advanceKey, async () => {
      await store.updateSession(session.id, { status: 'finished' });
      clearSessionCache(session.id);
    });
    return { ...session, status: 'finished' };
  }

  const nextStartedAt = new Date(started + consumedMs).toISOString();
  await runAdvanceOnce(advanceKey, async () => {
    await store.updateSession(session.id, {
      currentQuestionIndex: index,
      questionStartedAt: nextStartedAt,
    });
    clearSessionCache(session.id);
  });
  return { ...session, currentQuestionIndex: index, questionStartedAt: nextStartedAt };
}

/**
 * Oyun sonu kazananları: en yüksek puanı alan tüm oyuncular. Aynı puanda birden
 * fazla oyuncu varsa hepsi kazanan sayılır (berabere). Hiç puan yoksa kazanan yoktur.
 */
function pickWinners(players: Player[]): Player[] {
  if (players.length === 0) return [];
  const ordered = [...players].sort((a, b) => {
    const stepDiff = readStep(b.position3d) - readStep(a.position3d);
    if (stepDiff !== 0) return stepDiff;
    return b.score - a.score;
  });
  const top = ordered[0];
  if (top.score <= 0) return [];
  return ordered.filter((player) => player.score === top.score);
}

export async function buildGameState(
  pin: string,
  options: StateOptions = {},
): Promise<{ state: GameState; hostToken: string } | null> {
  const store = getStore();
  const snapshot = await getSessionSnapshot(store, pin);
  if (!snapshot) return null;

  const { quiz, questions: baseQuestions } = await getQuizBundle(store, snapshot.session.quizId);
  // Oyun turu: sorular 3 katına çıkarılır; sıra oturuma göre deterministiktir.
  const questions = expandQuestions(baseQuestions, snapshot.session.id);
  // Her sorunun kendi süresi vardır; yoksa testin zorluğuna göre yedek süre kullanılır.
  const fallbackSeconds = questionSecondsFor(quiz?.difficulty);
  const session = await advanceOnSchedule(snapshot.session, questions, fallbackSeconds, store);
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

  const meteorIndex = meteorIndexFor(session.id, questions.length);
  const isStation = session.gameMode === 'station';
  const teams = isStation ? buildTeams(players) : null;
  const winnerTeams = isStation && session.status === 'finished' ? pickWinnerTeams(teams) : [];
  const winnerPlayers = session.status === 'finished' && !isStation ? pickWinners(players) : [];
  const winnerTeam = winnerTeams[0] ?? null;
  const winnerPlayer = winnerPlayers[0] ?? null;
  // Öğretmen özeti yalnızca ev sahibine ve oyun bitince gönderilir.
  // Anlık görüntüde cevap ayrıntıları yok; rapor için tam oyuncu listesi okunur.
  const report =
    isHost && session.status === 'finished'
      ? buildTeacherReport(
          await store.getPlayers(session.id),
          questions,
          quiz?.subject ?? 'Genel',
          isStation ? buildTeams(players) : null,
        )
      : null;

  // Lobi sohbeti: oyun bittiyse gerek yok; tablo yoksa depo boş dizi döner.
  // Kısa süreli önbellekten okunur; her yoklamada ayrı sohbet sorgusu yapılmaz.
  const chat = session.status === 'finished' ? [] : await getChatSnapshot(store, session.id);

  const state: GameState = {
    session: {
      id: session.id,
      pinCode: session.pinCode,
      title: quiz?.title ?? 'Yörünge Yarışması',
      subject: quiz?.subject ?? 'Genel',
      gameMode: session.gameMode,
      lobbyStyle: session.lobbyStyle,
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
      totalQuestions: questions.length,
      questionStartedAt: session.questionStartedAt,
      answeredCount:
        session.status === 'active'
          ? players.filter((p) => p.answers[String(session.currentQuestionIndex)] !== undefined).length
          : 0,
      serverNow: Date.now(),
      question: question
        ? {
            index: session.currentQuestionIndex,
            text: question.questionText,
            imageUrl: question.imageUrl,
            ...(isHost
              ? {
                  backupImageUrl: question.backupImageUrl ?? null,
                  imageOverridden: Boolean(question.imageOverridden),
                }
              : {}),
            options: question.options,
            // Süre soruya özeldir (zorluk, okuma ve hesaplama yüküne göre).
            timeLimit: questionTimeLimitFor(question, fallbackSeconds),
            meteor: session.currentQuestionIndex === meteorIndex,
          }
        : null,
    },
    players: players.map(toPublicPlayer),
    me: me ? toPublicPlayer(me) : null,
    // Doğru cevap yalnızca öğretmen (host token) tarafından görülebilir.
    reveal: isHost && question ? { correctOptionIndex: question.correctOptionIndex } : null,
    winner: winnerPlayer ? toPublicPlayer(winnerPlayer) : null,
    winners: winnerPlayers.map(toPublicPlayer),
    play: {
      questionSeconds: question ? questionTimeLimitFor(question, fallbackSeconds) : fallbackSeconds,
      summitSteps: PLAY.summitSteps,
      stepsPerCorrect: PLAY.stepsPerCorrect,
      fastStepBonus: PLAY.fastStepBonus,
    },
    teams,
    winnerTeam,
    winnerTeams,
    report,
    chat,
  };

  return { state, hostToken: session.hostToken };
}
