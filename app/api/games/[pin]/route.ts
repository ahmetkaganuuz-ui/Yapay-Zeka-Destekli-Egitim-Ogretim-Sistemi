import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { getStore } from '@/lib/store';
import { currentAccountId } from '@/lib/auth';
import { buildGameState } from '@/lib/game';
import { calculateScore } from '@/lib/scoring';
import { clearSessionCache, getQuizBundle } from '@/lib/gameCache';
import {
  PLAY,
  climbPosition,
  progressForStep,
  readClimb,
  refillEnergy,
} from '@/lib/gameplay';
import type { SessionStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

/** Lobideki / oyundaki güncel durum. */
export async function GET(request: NextRequest, { params }: { params: { pin: string } }) {
  const playerId = request.nextUrl.searchParams.get('playerId');
  const hostToken = request.nextUrl.searchParams.get('hostToken');

  const result = await buildGameState(params.pin, { playerId, hostToken });
  if (!result) return errorJson('Bu PIN ile aktif bir oyun bulunamadı.', 404);
  return json(result.state);
}

interface ActionBody {
  action?: string;
  nickname?: string;
  skin?: string;
  playerId?: string;
  optionIndex?: number;
  hostToken?: string;
}

export async function POST(request: NextRequest, { params }: { params: { pin: string } }) {
  let body: ActionBody;
  try {
    body = (await request.json()) as ActionBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const store = getStore();
  const session = await store.getSessionByPin(params.pin);
  if (!session) return errorJson('Bu PIN ile aktif bir oyun bulunamadı.', 404);

  const { questions } = await getQuizBundle(store, session.quizId);
  const isHost = Boolean(body.hostToken && body.hostToken === session.hostToken);

  switch (body.action) {
    /* ---------------------------- Öğrenci katılımı --------------------------- */
    case 'join': {
      if (session.status === 'finished') return errorJson('Bu oyun sona erdi.', 409);
      if (session.status === 'active') return errorJson('Oyun başladı, yeni oyuncu alınmıyor.', 409);

      const nickname = String(body.nickname ?? '').trim();
      if (nickname.length < 1 || nickname.length > 24) {
        return errorJson('Takma ad 1-24 karakter olmalı.');
      }

      const players = await store.getPlayers(session.id);
      if (players.length >= 60) return errorJson('Oda dolu (en fazla 60 oyuncu).', 409);
      if (players.some((p) => p.nickname.toLowerCase() === nickname.toLowerCase())) {
        return errorJson('Bu takma ad bu odada kullanılıyor.', 409);
      }

      const skin = String(body.skin ?? 'astro');
      try {
        const player = await store.addPlayer(session.id, nickname, skin, currentAccountId());
        clearSessionCache(session.id);
        return json({ playerId: player.id, nickname: player.nickname, skin: player.selectedSkin }, 201);
      } catch (error) {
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

      const player = body.playerId ? await store.getPlayer(body.playerId) : null;
      if (!player || player.sessionId !== session.id) {
        return errorJson('Oyuncu bulunamadı.', 404);
      }

      const questionKey = String(session.currentQuestionIndex);
      if (player.answers[questionKey] !== undefined) {
        return errorJson('Bu soruya zaten cevap verdin.', 409);
      }

      const optionIndex = Number(body.optionIndex);
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= question.options.length) {
        return errorJson('Geçersiz seçenek.', 400);
      }

      const now = Date.now();
      const limitSec = PLAY.questionSeconds;
      const startedAt = session.questionStartedAt ? new Date(session.questionStartedAt).getTime() : now;
      const elapsedMs = Math.max(0, now - startedAt);
      const graceMs = 1200;
      if (elapsedMs > limitSec * 1000 + graceMs) {
        return errorJson('Süre doldu.', 409);
      }

      const correct = optionIndex === question.correctOptionIndex;
      const { gained, nextStreak } = calculateScore({
        correct,
        elapsedMs,
        timeLimitSec: limitSec,
        currentStreak: player.streak,
      });

      // Doğru cevap büyük sıçrama, yanlış cevap basamak kaybı.
      const climb = refillEnergy(readClimb(player.position3d), now);
      const reward = PLAY.stepsPerCorrect + (elapsedMs <= (limitSec * 1000) / 2 ? PLAY.fastStepBonus : 0);
      const nextStep = correct
        ? Math.min(PLAY.summitSteps, climb.step + reward)
        : Math.max(0, climb.step - PLAY.fallSteps);
      const nextEnergy = correct
        ? Math.min(PLAY.maxEnergy, climb.energy + PLAY.energyPerCorrect)
        : climb.energy;

      const score = player.score + gained;
      const answers = { ...player.answers, [questionKey]: optionIndex };

      await store.updatePlayer(player.id, {
        score,
        correctCount: player.correctCount + (correct ? 1 : 0),
        streak: nextStreak,
        bestStreak: Math.max(player.bestStreak, nextStreak),
        answers,
        position3d: climbPosition({ step: nextStep, energy: nextEnergy, energyAt: now }),
      });

      const summit = nextStep >= PLAY.summitSteps;
      if (summit) {
        await store.updateSession(session.id, { status: 'finished' as SessionStatus });
      }
      clearSessionCache(session.id);

      return json({
        correct,
        correctOptionIndex: question.correctOptionIndex,
        gained,
        score,
        streak: nextStreak,
        speedMs: elapsedMs,
        step: nextStep,
        progress: progressForStep(nextStep),
        energy: nextEnergy,
        summit,
      });
    }

    /* --------------------------- Parkur: zıplama ---------------------------- */
    case 'hop': {
      if (session.status !== 'active') return errorJson('Oyun aktif değil.', 409);

      const player = body.playerId ? await store.getPlayer(body.playerId) : null;
      if (!player || player.sessionId !== session.id) {
        return errorJson('Oyuncu bulunamadı.', 404);
      }

      const now = Date.now();
      const climb = refillEnergy(readClimb(player.position3d), now);
      if (climb.energy < 1) {
        return errorJson('Nefesin yetmedi, biraz bekle.', 429);
      }

      const nextStep = Math.min(PLAY.summitSteps, climb.step + PLAY.hopSteps);
      const energy = climb.energy - 1;

      await store.updatePlayer(player.id, {
        position3d: climbPosition({ step: nextStep, energy, energyAt: now }),
      });

      const summit = nextStep >= PLAY.summitSteps;
      if (summit) {
        await store.updateSession(session.id, { status: 'finished' as SessionStatus });
      }
      clearSessionCache(session.id);

      return json({
        step: nextStep,
        progress: progressForStep(nextStep),
        energy,
        summit,
        summitSteps: PLAY.summitSteps,
      });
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
