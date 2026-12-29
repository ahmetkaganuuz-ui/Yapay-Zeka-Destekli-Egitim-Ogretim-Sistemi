import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { AiNotConfiguredError, generateQuestions, isAiConfigured } from '@/lib/ai';
import { assertDifficulty, assertGameMode } from '@/lib/scoring';
import { consumeQuota, quotaIdentities, quotaLimitFromEnv } from '@/lib/quota';
import { findCatalogQuiz } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export function OPTIONS() {
  return preflight();
}

export function GET() {
  return json({ configured: isAiConfigured() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const topic = String(body.topic ?? '').trim().slice(0, 200);
  const sourceText = typeof body.sourceText === 'string' ? body.sourceText.slice(0, 20_000) : '';
  if (!topic && !sourceText.trim()) {
    return errorJson('Konu başlığı veya kaynak doküman gerekli.');
  }

  // 1) Yerel kütüphane: AI gerekmez. Jüri sunumu bu yoldan çalışır.
  const catalogQuiz = findCatalogQuiz(topic) ?? findCatalogQuiz(String(body.title ?? '').slice(0, 200));
  if (catalogQuiz) {
    return json({
      questions: catalogQuiz.questions,
      source: 'catalog',
      quizId: catalogQuiz.id,
      title: catalogQuiz.title,
      subject: catalogQuiz.subject,
      difficulty: catalogQuiz.difficulty,
    });
  }

  // 2) Kütüphanede yoksa yapay zekâ (anahtar yoksa kotadan düşmeden uyarı dön).
  if (!isAiConfigured()) {
    return errorJson(
      `${new AiNotConfiguredError().message} Bu konu hazır kütüphanede bulunamadı.`,
      501,
    );
  }

  const email = String(body.teacherEmail ?? '').trim().toLowerCase();
  const quota = consumeQuota(
    quotaIdentities(request, 'ai-questions', email),
    quotaLimitFromEnv('AI_QUOTA_QUESTIONS_PER_HOUR', 20),
  );
  if (!quota.ok) {
    return errorJson(
      `Soru üretim kotası doldu (saatte ${quota.limit} istek). ${quota.retryAfterSeconds} saniye sonra tekrar deneyin.`,
      429,
      { 'Retry-After': String(quota.retryAfterSeconds), 'X-RateLimit-Remaining': '0' },
    );
  }

  try {
    const questions = await generateQuestions({
      topic,
      subject: String(body.subject ?? 'Genel').slice(0, 80),
      difficulty: assertDifficulty(body.difficulty),
      count: Number(body.count) || 5,
      exampleFormat: typeof body.exampleFormat === 'string' ? body.exampleFormat.slice(0, 2000) : undefined,
      sourceText,
      gameMode: assertGameMode(body.gameMode),
    });
    return json({ questions, source: 'ai' }, 200, {
      'X-RateLimit-Remaining': String(quota.remaining),
    });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return errorJson(error.message, 501);
    const message = error instanceof Error ? error.message : 'Sorular üretilemedi.';
    return errorJson(message, 502);
  }
}
