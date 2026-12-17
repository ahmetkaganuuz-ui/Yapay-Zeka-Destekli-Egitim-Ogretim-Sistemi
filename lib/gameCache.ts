import type { GameSession, Player, Question, Quiz } from '@/lib/types';
import type { DataStore } from '@/lib/store';

/**
 * Oyun durumu için küçük sunucu içi önbellek.
 *
 * Soru listesi ve test bilgisi oturum boyunca değişmez; her yoklamada veritabanına
 * gitmek yerine 5 dakika bellekte tutulur. Oturum + oyuncular ise çok kısa ömürlü
 * (800 ms) bir anlık görüntü olarak tutulur: aynı anda yoklayan onlarca istemci tek
 * okuma yapar, her yazma işleminden sonra önbellek temizlendiği için bayat veri
 * dönmez.
 */

const QUIZ_TTL_MS = 5 * 60_000;
const SNAPSHOT_TTL_MS = 800;

interface QuizBundle {
  quiz: Quiz | null;
  questions: Question[];
  at: number;
}

interface SessionSnapshot {
  session: GameSession;
  players: Player[];
  at: number;
}

const quizCache = new Map<string, QuizBundle>();
const snapshotCache = new Map<string, SessionSnapshot>();

/** Yazma işleminden sonra çağrılır; o oturumun anlık görüntüsünü geçersiz kılar. */
export function clearSessionCache(sessionId?: string): void {
  if (!sessionId) {
    snapshotCache.clear();
    return;
  }
  // Önbellek PIN ile anahtarlanır; oturum kimliğine göre tüm eşleşen kayıtları sil.
  snapshotCache.delete(sessionId);
  for (const [key, value] of snapshotCache) {
    if (value.session.id === sessionId) snapshotCache.delete(key);
  }
}

/** Test değiştiğinde (ör. yeniden yükleme) soru önbelleğini temizler. */
export function clearQuizCache(quizId?: string): void {
  if (quizId) quizCache.delete(quizId);
  else quizCache.clear();
}

export async function getQuizBundle(
  store: DataStore,
  quizId: string,
): Promise<{ quiz: Quiz | null; questions: Question[] }> {
  const hit = quizCache.get(quizId);
  if (hit && Date.now() - hit.at < QUIZ_TTL_MS) {
    return { quiz: hit.quiz, questions: hit.questions };
  }

  const [quiz, questions] = await Promise.all([store.getQuiz(quizId), store.getQuestions(quizId)]);
  if (quizCache.size > 300) quizCache.clear();
  quizCache.set(quizId, { quiz, questions, at: Date.now() });
  return { quiz, questions };
}

export async function getSessionSnapshot(
  store: DataStore,
  pin: string,
): Promise<{ session: GameSession; players: Player[] } | null> {
  const hit = snapshotCache.get(pin);
  if (hit && Date.now() - hit.at < SNAPSHOT_TTL_MS) {
    return { session: hit.session, players: hit.players };
  }

  const snapshot = await store.getSessionSnapshot(pin);
  if (!snapshot) return null;

  if (snapshotCache.size > 300) snapshotCache.clear();
  snapshotCache.set(pin, { session: snapshot.session, players: snapshot.players, at: Date.now() });
  return snapshot;
}
