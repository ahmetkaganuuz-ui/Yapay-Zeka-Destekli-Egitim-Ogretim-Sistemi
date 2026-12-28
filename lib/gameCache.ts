import type { ChatMessage, GameSession, Player, Question, Quiz } from '@/lib/types';
import type { DataStore } from '@/lib/store';

/**
 * Oyun durumu için küçük sunucu içi önbellek.
 *
 * Soru listesi ve test bilgisi oturum boyunca değişmez; her yoklamada veritabanına
 * gitmek yerine 5 dakika bellekte tutulur. Oturum + oyuncular ise çok kısa ömürlü
 * (800 ms) bir anlık görüntü olarak tutulur: aynı anda yoklayan onlarca istemci tek
 * okuma yapar, her yazma işleminden sonra önbellek temizlendiği için bayat veri
 * dönmez. Aynı anda gelen ilk istekler de tek sorguda birleştirilir (single-flight).
 */

const QUIZ_TTL_MS = 5 * 60_000;
const SNAPSHOT_TTL_MS = 800;
const CHAT_TTL_MS = 1500;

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
const chatCache = new Map<string, { messages: ChatMessage[]; at: number }>();
const pendingQuizzes = new Map<string, Promise<{ quiz: Quiz | null; questions: Question[] }>>();
const pendingSnapshots = new Map<string, Promise<{ session: GameSession; players: Player[] } | null>>();
const pendingChats = new Map<string, Promise<ChatMessage[]>>();
/** Her önbellek temizliğinde artar; uçuşta olan eski okuma önbelleğe yazılmaz. */
let snapshotGeneration = 0;
let chatGeneration = 0;

/** Yazma işleminden sonra çağrılır; o oturumun anlık görüntüsünü geçersiz kılar. */
export function clearSessionCache(sessionId?: string): void {
  snapshotGeneration += 1;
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

/** Yeni sohbet mesajından sonra çağrılır; o oturumun sohbet önbelleğini geçersiz kılar. */
export function clearChatCache(sessionId?: string): void {
  chatGeneration += 1;
  if (!sessionId) {
    chatCache.clear();
    return;
  }
  chatCache.delete(sessionId);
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

  const pending = pendingQuizzes.get(quizId);
  if (pending) return pending;

  const request = (async () => {
    const [quiz, questions] = await Promise.all([store.getQuiz(quizId), store.getQuestions(quizId)]);
    if (quizCache.size > 300) quizCache.clear();
    quizCache.set(quizId, { quiz, questions, at: Date.now() });
    return { quiz, questions };
  })().finally(() => pendingQuizzes.delete(quizId));

  pendingQuizzes.set(quizId, request);
  return request;
}

export async function getSessionSnapshot(
  store: DataStore,
  pin: string,
): Promise<{ session: GameSession; players: Player[] } | null> {
  const hit = snapshotCache.get(pin);
  if (hit && Date.now() - hit.at < SNAPSHOT_TTL_MS) {
    return { session: hit.session, players: hit.players };
  }

  // Aynı PIN için uçuşta bir okuma varsa ona katıl (30 eşzamanlı yoklama = 1 sorgu).
  const pending = pendingSnapshots.get(pin);
  if (pending) return pending;

  const generation = snapshotGeneration;
  const request = (async () => {
    const snapshot = await store.getSessionSnapshot(pin);
    if (!snapshot) return null;
    // Bu okuma sürerken bir yazma olduysa eski veriyi önbelleğe koyma.
    if (generation === snapshotGeneration) {
      if (snapshotCache.size > 300) snapshotCache.clear();
      snapshotCache.set(pin, { session: snapshot.session, players: snapshot.players, at: Date.now() });
    }
    return snapshot;
  })().finally(() => pendingSnapshots.delete(pin));

  pendingSnapshots.set(pin, request);
  return request;
}

/**
 * Lobi sohbeti kısa süre önbellekte tutulur. Böylece her oyuncu yoklamasında
 * ayrı bir sohbet sorgusu yapılmaz; yeni mesaj yazılınca önbellek temizlenir.
 */
export async function getChatSnapshot(store: DataStore, sessionId: string): Promise<ChatMessage[]> {
  const hit = chatCache.get(sessionId);
  if (hit && Date.now() - hit.at < CHAT_TTL_MS) return hit.messages;

  const pending = pendingChats.get(sessionId);
  if (pending) return pending;

  const generation = chatGeneration;
  const request = (async () => {
    const messages = await store.getChatMessages(sessionId);
    if (generation === chatGeneration) {
      if (chatCache.size > 300) chatCache.clear();
      chatCache.set(sessionId, { messages, at: Date.now() });
    }
    return messages;
  })().finally(() => pendingChats.delete(sessionId));

  pendingChats.set(sessionId, request);
  return request;
}
