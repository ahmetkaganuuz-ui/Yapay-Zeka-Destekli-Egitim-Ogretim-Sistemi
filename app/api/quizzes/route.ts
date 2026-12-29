import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { getStore } from '@/lib/store';
import { assertDifficulty, assertGameMode, assertLobbyStyle } from '@/lib/scoring';
import type { Difficulty, GameMode } from '@/lib/types';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

interface QuestionPayload {
  questionText?: string;
  imageUrl?: string | null;
  options?: unknown;
  correctOptionIndex?: number;
  timeLimit?: number;
}

interface QuizPayload {
  teacherEmail?: string;
  title?: string;
  subject?: string;
  difficulty?: string;
  gameMode?: string;
  lobbyStyle?: string;
  questions?: QuestionPayload[];
}

/** Testi kaydeder, 6 haneli PIN ile oyun oturumu açar. */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`quiz:${clientKey(request)}`, 20, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla yarışma isteği. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }

  let body: QuizPayload;
  try {
    body = (await request.json()) as QuizPayload;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const title = String(body.title ?? '').trim();
  if (!title) return errorJson('Test başlığı gerekli.');
  if (title.length > 120) return errorJson('Test başlığı en fazla 120 karakter olabilir.');
  const subject = (String(body.subject ?? 'Genel').trim() || 'Genel').slice(0, 60);

  const rawQuestions = Array.isArray(body.questions) ? body.questions : [];
  if (rawQuestions.length === 0) return errorJson('En az bir soru ekleyin.');
  if (rawQuestions.length > 60) return errorJson('En fazla 60 soru eklenebilir.');

  let questions: Array<{
    questionText: string;
    imageUrl: string | null;
    options: string[];
    correctOptionIndex: number;
    timeLimit: number;
  }>;
  try {
    questions = rawQuestions.map((q, index) => {
      const options = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [];
      if (options.length < 2 || options.some((o) => o.length === 0)) {
        throw new Error(`${index + 1}. sorunun en az iki dolu seçeneği olmalı.`);
      }
      if (options.length > 4 || options.some((o) => o.length > 300)) {
        throw new Error(`${index + 1}. sorunun seçenekleri en fazla 4 seçenek ve 300 karakter olabilir.`);
      }
      const correct = Number(q.correctOptionIndex);
      if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) {
        throw new Error(`${index + 1}. soru için geçerli doğru seçenek işaretlenmeli.`);
      }
      const questionText = String(q.questionText ?? '').trim() || `Soru ${index + 1}`;
      if (questionText.length > 1000) {
        throw new Error(`${index + 1}. soru metni en fazla 1000 karakter olabilir.`);
      }
      const imageUrl = q.imageUrl ? String(q.imageUrl).trim() : '';
      if (imageUrl && !/^(\/(?!\/)|https?:\/\/|data:image\/)/.test(imageUrl)) {
        throw new Error(`${index + 1}. sorudaki görsel adresi geçersiz.`);
      }
      if (imageUrl.length > 900_000) {
        throw new Error(`${index + 1}. sorudaki görsel çok büyük.`);
      }
      return {
        questionText,
        imageUrl: imageUrl || null,
        options,
        correctOptionIndex: correct,
        timeLimit: Math.min(180, Math.max(5, Number(q.timeLimit) || 20)),
      };
    });
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Sorular geçersiz.', 400);
  }

  const store = getStore();
  const teacherEmail =
    String(body.teacherEmail ?? '').trim().toLowerCase().slice(0, 120) || 'ogretmen@tubitak.local';

  try {
    const created = await store.createQuizWithSession({
      teacherEmail,
      title,
      subject,
      difficulty: assertDifficulty(body.difficulty) as Difficulty,
      gameMode: assertGameMode(body.gameMode) as GameMode,
      lobbyStyle: assertLobbyStyle(body.lobbyStyle),
      questions,
    });
    return json({ ...created, store: store.kind }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Test kaydedilemedi.';
    return errorJson(message, 500);
  }
}
