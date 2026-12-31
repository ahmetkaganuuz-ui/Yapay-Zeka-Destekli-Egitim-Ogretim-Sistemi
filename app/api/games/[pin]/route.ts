import { NextRequest } from 'next/server';
import { errorJson, json, preflight, withDbRetry } from '@/lib/api';
import { getStore } from '@/lib/store';
import { currentAccountId } from '@/lib/auth';
import { buildGameState } from '@/lib/game';
import { calculateScore } from '@/lib/scoring';
import { clearChatCache, clearQuizCache, clearSessionCache, getQuizBundle } from '@/lib/gameCache';
import { hasOffensiveName } from '@/lib/nameFilter';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';
import { makePlayerToken, verifyPlayerToken } from '@/lib/playerToken';
import { normalizeSkinValue } from '@/lib/skins';
import {
  CHAT_MIN_INTERVAL_MS,
  CHAT_SPAM_STRIKES,
  MAX_PLAYERS,
  METEOR_MULTIPLIER,
  PLAY,
  expandQuestions,
  meteorIndexFor,
  progressForStep,
  questionSecondsFor,
  questionTimeLimitFor,
  readStep,
  rewardForCorrect,
  stepPosition,
  surpriseBoxFor,
} from '@/lib/gameplay';
import type { GameSession, Player, SessionStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';
export function OPTIONS() {
  return preflight();
}

/** Sohbet spam koruması: oyuncu başına son mesaj zamanı ve ihlal sayısı. */
const chatGuards = new Map<string, { lastAt: number; strikes: number; muted: boolean }>();

/** Lobideki / oyundaki güncel durum. */
export async function GET(request: NextRequest, { params }: { params: { pin: string } }) {
  const playerId = request.nextUrl.searchParams.get('playerId');
  const hostToken = request.nextUrl.searchParams.get('hostToken');

  const result = await withDbRetry(() => buildGameState(params.pin, { playerId, hostToken }));
  if (!result) return errorJson('Bu PIN ile aktif bir oyun bulunamadı.', 404);
  return json(result.state);
}

interface ActionBody {
  action?: string;
  nickname?: string;
  realName?: string;
  skin?: string;
  playerId?: string;
  playerToken?: string;
  text?: string;
  optionIndex?: number;
  hostToken?: string;
  imageUrl?: string | null;
  /** Sunucudaki yedek görsele dön. */
  restore?: boolean;
  /** Tarayıcıda kalan eski yedeği sunucuya taşı. */
  adoptBackup?: boolean;
}

export async function POST(request: NextRequest, { params }: { params: { pin: string } }) {
  let body: ActionBody;
  try {
    body = (await request.json()) as ActionBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }
  // Hız sınırı: okul ağında tüm sınıf aynı IP'den gelebilir, bu yüzden sınırlar geniş.
  const ip = clientKey(request);
  const limit =
    body.action === 'join'
      ? checkRateLimit(`join:${ip}`, 300, 60_000)
      : body.action === 'answer'
        ? body.playerId
          ? checkRateLimit(`answer:${body.playerId}`, 30, 60_000)
          : checkRateLimit(`answer-ip:${ip}`, 3000, 60_000)
        : body.action === 'chat'
          ? body.playerId
            ? checkRateLimit(`chat:${body.playerId}`, 12, 10_000)
            : checkRateLimit(`chat-ip:${ip}`, 600, 10_000)
          : body.action === 'skin'
            ? checkRateLimit(`skin:${ip}`, 600, 60_000)
            : checkRateLimit(`host:${ip}:${body.action ?? ''}`, 120, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla istek. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }
  return withDbRetry(() => handlePost(body, params));
}

async function handlePost(body: ActionBody, params: { pin: string }) {
  const store = getStore();
  // Cevap isteğinde oturum ve oyuncu tek sorguda gelir (bir gidiş-dönüş daha az).
  let session: GameSession | null;
  let prefetchedPlayer: Player | null = null;
  if (body.action === 'answer' && body.playerId) {
    const pair = await store.getAnswerPair(params.pin, body.playerId);
    session = pair?.session ?? null;
    prefetchedPlayer = pair?.player ?? null;
  } else {
    session = await store.getSessionByPin(params.pin);
  }
  if (!session) return errorJson('Bu PIN ile aktif bir oyun bulunamadı.', 404);

  const { quiz, questions: baseQuestions } = await getQuizBundle(store, session.quizId);
  // Oyun turu: sorular 3 katına çıkarılır; istemci de aynı listeyi alır.
  const questions = expandQuestions(baseQuestions, session.id);
  const isHost = Boolean(body.hostToken && body.hostToken === session.hostToken);

  switch (body.action) {
    /* ---------------------------- Öğrenci katılımı --------------------------- */
    case 'join': {
      const nickname = String(body.nickname ?? '').trim();
      if (nickname.length < 1 || nickname.length > 24) {
        return errorJson('Takma ad 1-24 karakter olmalı.');
      }
      if (hasOffensiveName(nickname)) {
        return errorJson('Bu takma ad uygun değil. Lütfen başka bir ad seç.');
      }

      // Gerçek ad zorunlu: öğretmen özetinde ad soyad + (takma ad) görünür.
      const realName = String(body.realName ?? '').replace(/\s+/g, ' ').trim();
      if (realName.length < 2 || realName.length > 40) {
        return errorJson('Adını ve soyadını 2-40 karakter olarak gir.');
      }
      if (hasOffensiveName(realName)) {
        return errorJson('Bu ad uygun değil. Lütfen gerçek adını gir.');
      }

      // Geri dönüş: aynı takma ad ve gerçek adla gelen oyuncu YALNIZCA kendi
      // jetonuyla mevcut oturumuna bağlanır. Jeton yoksa ya da yanlışsa aynı adla
      // giren başkası oyuncunun yerine geçemez.
      const sameName = (a: string, b: string) =>
        a.trim().toLocaleLowerCase('tr-TR') === b.trim().toLocaleLowerCase('tr-TR');
      const existingPlayers = await store.getPlayers(session.id);
      const returning = existingPlayers.find(
        (p) => sameName(p.nickname, nickname) && sameName(p.realName ?? '', realName),
      );
      if (returning) {
        if (!verifyPlayerToken(session.hostToken, session.id, returning.id, body.playerToken)) {
          return errorJson('Bu takma ad bu odada kullanılıyor. Farklı bir takma ad seç.', 409);
        }
        return json({
          playerId: returning.id,
          nickname: returning.nickname,
          skin: returning.selectedSkin,
          playerToken: body.playerToken,
          rejoined: true,
        });
      }

      // Oyun başladıktan sonra da yeni oyuncu girebilir; sıfırdan başlar.
      if (session.status === 'finished') return errorJson('Bu oyun sona erdi.', 409);
      const skin = normalizeSkinValue(body.skin);
      try {
        const player = await store.addPlayerIfRoom(
          session.id,
          nickname,
          skin,
          currentAccountId(),
          realName,
          MAX_PLAYERS,
        );
        if (!player) return errorJson(`Oda dolu (en fazla ${MAX_PLAYERS} oyuncu).`, 409);
        clearSessionCache(session.id);
        return json(
          {
            playerId: player.id,
            nickname: player.nickname,
            skin: player.selectedSkin,
            playerToken: makePlayerToken(session.hostToken, session.id, player.id),
          },
          201,
        );
      } catch (error) {
        if (error instanceof Error && error.message === 'Bu takma ad bu odada kullanılıyor.') {
          return errorJson(error.message, 409);
        }
        return errorJson(error instanceof Error ? error.message : 'Oyuncu eklenemedi.', 500);
      }
    }

    /* ------------------------------ Oyunu başlat ---------------------------- */
    case 'start': {
      if (!isHost) return errorJson('Bu işlem için ev sahibi yetkisi gerekiyor.', 403);
      if (session.status !== 'waiting') return errorJson('Oyun zaten başlatıldı.', 409);
      if (questions.length === 0) return errorJson('Bu testte soru yok.', 409);

      await store.updateSession(session.id, {
        status: 'active' as SessionStatus,
        currentQuestionIndex: 0,
        questionStartedAt: new Date().toISOString(),
      });
      clearSessionCache(session.id);
      break;
    }

    /* --------------------------- Sonraki soru ------------------------------- */
    case 'next': {
      if (!isHost) return errorJson('Bu işlem için ev sahibi yetkisi gerekiyor.', 403);
      if (session.status !== 'active') return errorJson('Oyun aktif değil.', 409);

      const nextIndex = session.currentQuestionIndex + 1;
      if (nextIndex >= questions.length) {
        await store.updateSession(session.id, { status: 'finished' as SessionStatus });
      } else {
        await store.updateSession(session.id, {
          currentQuestionIndex: nextIndex,
          questionStartedAt: new Date().toISOString(),
        });
      }
      clearSessionCache(session.id);
      break;
    }

    /* ------------------------------ Oyunu bitir ----------------------------- */
    case 'finish': {
      if (!isHost) return errorJson('Bu işlem için ev sahibi yetkisi gerekiyor.', 403);
      await store.updateSession(session.id, { status: 'finished' as SessionStatus });
      clearSessionCache(session.id);
      break;
    }

    /* -------------------------------- Cevap --------------------------------- */
    case 'answer': {
      if (session.status !== 'active') return errorJson('Oyun aktif değil.', 409);

      const question = questions[session.currentQuestionIndex];
      if (!question) return errorJson('Geçerli soru bulunamadı.', 409);

      const player = prefetchedPlayer && prefetchedPlayer.sessionId === session.id ? prefetchedPlayer : null;
      if (!player) {
        return errorJson('Oyuncu bulunamadı.', 404);
      }
      // Oyuncu kimliği herkese açık listede görünür; cevabı yalnızca jetonu
      // doğru olan gerçek oyuncu verebilir.
      if (!verifyPlayerToken(session.hostToken, session.id, player.id, body.playerToken)) {
        return errorJson('Oyuncu doğrulaması başarısız.', 403);
      }

      const optionIndex = Number(body.optionIndex);
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= question.options.length) {
        return errorJson('Geçersiz seçenek.', 400);
      }

      const questionKey = String(session.currentQuestionIndex);
      const previous = player.answers[questionKey];
      if (previous !== undefined) {
        // Ağ kopması nedeniyle aynı cevap tekrar geldiyse başarılı say; puan ikinci kez eklenmez.
        if (previous === optionIndex) {
          const storedMs = Number(player.answerMs?.[questionKey]);
          return json({
            correct: previous === question.correctOptionIndex,
            correctOptionIndex: question.correctOptionIndex,
            gained: 0,
            score: player.score,
            streak: player.streak,
            speedMs: Number.isFinite(storedMs) ? storedMs : 0,
            duplicate: true,
          });
        }
        return errorJson('Bu soruya zaten cevap verdin.', 409);
      }

      const now = Date.now();
      const limitSec = questionTimeLimitFor(question, questionSecondsFor(quiz?.difficulty));
      const startedAt = session.questionStartedAt ? new Date(session.questionStartedAt).getTime() : now;
      const elapsedMs = Math.max(0, now - startedAt);
      const graceMs = 1200;
      if (elapsedMs > limitSec * 1000 + graceMs) {
        return errorJson('Süre doldu.', 409);
      }

      const correct = optionIndex === question.correctOptionIndex;
      const meteor = session.currentQuestionIndex === meteorIndexFor(session.id, questions.length);
      const scored = calculateScore({
        correct,
        elapsedMs,
        timeLimitSec: limitSec,
        currentStreak: player.streak,
      });
      // Meteor sorusunda doğru cevap 2 kat puan kazandırır.
      const gained = meteor ? scored.gained * METEOR_MULTIPLIER : scored.gained;
      const nextStreak = scored.nextStreak;

      // İlerleme yalnızca doğru cevapla olur; hızlı doğru cevap daha çok basamak kazandırır.
      // Yanlış cevap basamak kaybettirmez, oyuncu yerinde kalır.
      const currentStep = readStep(player.position3d);
      const reward = rewardForCorrect(elapsedMs, limitSec);
      const nextStep = correct
        ? Math.min(PLAY.summitSteps, currentStep + reward)
        : currentStep;

      const score = player.score + gained;
      const box = surpriseBoxFor(correct, elapsedMs, limitSec);
      const answers = { ...player.answers, [questionKey]: optionIndex };
      // Öğretmen özeti için cevap süresi kaydedilir (ms).
      const answerMs = { ...(player.answerMs ?? {}), [questionKey]: Math.round(elapsedMs) };

      await store.updatePlayer(player.id, {
        score,
        correctCount: player.correctCount + (correct ? 1 : 0),
        streak: nextStreak,
        bestStreak: Math.max(player.bestStreak, nextStreak),
        answers,
        answerMs,
        position3d: stepPosition(nextStep),
      });

      const summit = nextStep >= PLAY.summitSteps;
      // Tek oyuncunun zirveye ulaşması oyunu bitirmez; oyun herkes bitirince biter.
      // Amaç: tüm oyuncular bu soruyu cevapladıysa Kahoot gibi hızlıca sıradaki soruya geç.
      const roster = await store.getPlayers(session.id);
      const allAnswered =
        roster.length > 0 && roster.every((item) => item.answers[questionKey] !== undefined);
      clearSessionCache(session.id);
      if (allAnswered) {
        // Son cevabı veren oyuncu kutuyu görebilsin diye kısa bir an bekle.
        await new Promise((resolve) => setTimeout(resolve, 800));
        const fresh = await store.getSessionByPin(params.pin);
        if (fresh && fresh.status === 'active' && fresh.currentQuestionIndex === session.currentQuestionIndex) {
          const nextIndex = session.currentQuestionIndex + 1;
          if (nextIndex >= questions.length) {
            await store.updateSession(session.id, { status: 'finished' as SessionStatus });
          } else {
            await store.updateSession(session.id, {
              currentQuestionIndex: nextIndex,
              questionStartedAt: new Date().toISOString(),
            });
          }
          clearSessionCache(session.id);
        }
      }

      return json({
        correct,
        correctOptionIndex: question.correctOptionIndex,
        gained,
        score,
        streak: nextStreak,
        speedMs: elapsedMs,
        step: nextStep,
        reward,
        progress: progressForStep(nextStep),
        summit,
        meteor,
        box,
      });
    }

    /* ------------------------------ Karakter -------------------------------- */
    case 'skin': {
      if (session.status === 'finished') return errorJson('Oyun sona erdi.', 409);
      const player = body.playerId ? await store.getPlayer(body.playerId) : null;
      if (!player || player.sessionId !== session.id) return errorJson('Oyuncu bulunamadı.', 404);
      if (!verifyPlayerToken(session.hostToken, session.id, player.id, body.playerToken)) {
        return errorJson('Oyuncu doğrulaması başarısız.', 403);
      }
      const skin = normalizeSkinValue(body.skin);
      await store.updatePlayer(player.id, { selectedSkin: skin });
      clearSessionCache(session.id);
      break;
    }

    /* ------------------------------- Sohbet --------------------------------- */
    case 'chat': {
      if (session.status === 'finished') return errorJson('Oyun sona erdi.', 409);
      const player = body.playerId ? await store.getPlayer(body.playerId) : null;
      if (!player || player.sessionId !== session.id) return errorJson('Oyuncu bulunamadı.', 404);
      if (!verifyPlayerToken(session.hostToken, session.id, player.id, body.playerToken)) {
        return errorJson('Oyuncu doğrulaması başarısız.', 403);
      }
      const text = String(body.text ?? '').replace(/\s+/g, ' ').trim();
      if (text.length < 1 || text.length > 200) {
        return errorJson('Mesaj 1-200 karakter olmalı.', 400);
      }
      if (hasOffensiveName(text)) {
        return errorJson('Bu mesaj uygun değil. Lütfen nazik bir dil kullan.', 400);
      }
      // Spam koruması: mesajlar arası en az 2 sn; 3 ihlalde oyun boyunca susturma.
      const chatKey = `${session.id}:${player.id}`;
      const guard = chatGuards.get(chatKey) ?? { lastAt: 0, strikes: 0, muted: false };
      if (guard.muted) {
        return errorJson('Çok fazla spam yaptın. Oyun boyunca sohbetten susturuldun.', 403);
      }
      const nowMs = Date.now();
      if (nowMs - guard.lastAt < CHAT_MIN_INTERVAL_MS) {
        guard.strikes += 1;
        if (guard.strikes >= CHAT_SPAM_STRIKES) {
          guard.muted = true;
          chatGuards.set(chatKey, guard);
          return errorJson('Çok hızlı mesaj yazdın. Oyun boyunca sohbetten susturuldun.', 429);
        }
        chatGuards.set(chatKey, guard);
        return errorJson(
          `Mesajlar arasında en az 2 saniye bekle (${guard.strikes}/${CHAT_SPAM_STRIKES}).`,
          429,
        );
      }
      guard.lastAt = nowMs;
      guard.strikes = 0;
      if (chatGuards.size > 500) chatGuards.clear();
      chatGuards.set(chatKey, guard);
      try {
        await store.addChatMessage(session.id, player.id, player.nickname, text);
      } catch (error) {
        if ((error as { code?: string }).code === '42P01') {
          return errorJson('Sohbet şu an kullanılamıyor.', 503);
        }
        throw error;
      }
      clearSessionCache(session.id);
      clearChatCache(session.id);
      break;
    }

    /* --------------------------- Soru görseli ------------------------------- */
    case 'questionImage': {
      if (!isHost) return errorJson('Bu işlem için ev sahibi yetkisi gerekli.', 403);
      if (session.status !== 'active') return errorJson('Görsel yalnızca oyun sırasında değiştirilir.', 409);
      const current = questions[session.currentQuestionIndex];
      if (!current) return errorJson('Görüntülenecek soru yok.', 409);
      if (body.restore) {
        if (!current.imageOverridden) return errorJson('Yedek görsel yok.', 409);
        await store.updateQuestionImage(session.quizId, current.id, null, 'restore');
      } else {
        const url = body.imageUrl === null || body.imageUrl === undefined ? '' : String(body.imageUrl).trim();
        if (url && !/^(\/(?!\/)|https?:\/\/|data:image\/)/.test(url)) {
          return errorJson('Geçersiz görsel adresi.', 400);
        }
        if (url.length > 900_000) return errorJson('Görsel çok büyük.', 413);
        const mode = body.adoptBackup ? 'adopt' : 'change';
        await store.updateQuestionImage(session.quizId, current.id, url || null, mode);
      }
      clearQuizCache(session.quizId);
      clearSessionCache(session.id);
      break;
    }

    default:
      return errorJson('Bilinmeyen işlem.', 400);
  }

  const result = await buildGameState(params.pin, {
    playerId: body.playerId ?? null,
    hostToken: body.hostToken ?? null,
  });
  return json(result?.state ?? { ok: true });
}
