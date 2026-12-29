import { readJson } from '@/lib/readJson';
import { saveStoredPlayer } from '@/lib/playerSession';
import type { Difficulty, GameMode } from '@/lib/types';

interface CatalogQuizPayload {
  title: string;
  subject: string;
  difficulty: Difficulty;
  questions: Array<{
    questionText: string;
    imageUrl?: string | null;
    options: string[];
    correctOptionIndex: number;
    timeLimit: number;
  }>;
  error?: string;
}

interface CreatedGame {
  pinCode: string;
  hostToken: string;
  error?: string;
}

interface JoinedPlayer {
  playerId: string;
  nickname: string;
  skin: string;
  playerToken?: string;
  error?: string;
}

export interface DemoGameSession {
  pinCode: string;
  hostToken: string;
}

/**
 * Katalogdaki hazır testle anında oyun kurar, demo oyuncu ekler ve
 * oyuncu oturumunu kaydeder. Ev sahibi bağlantısı döner; çağıran taraf
 * `/play/<pin>?host=<hostToken>` adresine gider.
 */
export async function startDemoGame(quizId: string, mode: GameMode): Promise<DemoGameSession> {
  const quizResponse = await fetch(`/api/catalog?id=${encodeURIComponent(quizId)}`);
  const quiz = await readJson<CatalogQuizPayload>(quizResponse);
  if (!quizResponse.ok || !quiz) {
    throw new Error(quiz?.error ?? `Test yüklenemedi (HTTP ${quizResponse.status}).`);
  }

  const createResponse = await fetch('/api/quizzes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      teacherEmail: 'deneme@tubitak.local',
      title: quiz.title,
      subject: quiz.subject,
      difficulty: quiz.difficulty,
      gameMode: mode,
      questions: quiz.questions.map((question) => ({
        questionText: question.questionText,
        imageUrl: question.imageUrl ?? null,
        options: question.options,
        correctOptionIndex: question.correctOptionIndex,
        timeLimit: question.timeLimit,
      })),
    }),
  });
  const created = await readJson<CreatedGame>(createResponse);
  if (!createResponse.ok || !created) {
    throw new Error(created?.error ?? `Oyun kurulamadı (HTTP ${createResponse.status}).`);
  }

  const joinResponse = await fetch(`/api/games/${created.pinCode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'join',
      nickname: 'Deneme Oyuncusu',
      realName: 'Deneme Oyuncusu',
      skin: 'astro',
    }),
  });
  const joined = await readJson<JoinedPlayer>(joinResponse);
  if (!joinResponse.ok || !joined) {
    throw new Error(joined?.error ?? `Demo oyuncu katılamadı (HTTP ${joinResponse.status}).`);
  }

  // Oyuncu odası oturum bilgisini depodan okur (sekme + kalıcı depo).
  saveStoredPlayer(created.pinCode, {
    playerId: joined.playerId,
    nickname: joined.nickname,
    skin: joined.skin,
    token: joined.playerToken,
  });

  return { pinCode: created.pinCode, hostToken: created.hostToken };
}
