import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { CATALOG, getCatalogQuiz, searchCatalog } from '@/lib/catalog';
import {
  maarifSubjects,
  maarifTotalQuestions,
  searchMaarifSummaries,
} from '@/lib/maarifCatalog';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

/**
 * Yerel oyun kütüphanesi.
 *   GET /api/catalog            → sayfalı test özetleri (isteğe bağlı ?q=, ?subject=, ?limit=, ?offset=)
 *   GET /api/catalog?id=<id>    → testin sorularıyla birlikte tamamı
 *
 * AI sağlayıcısı gerektirmez. Maarif Modeli testleri istek anında üretilir;
 * tüm katalog belleğe yüklenmez.
 */
const CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
};

const BASE_QUESTION_COUNT = CATALOG.reduce((sum, quiz) => sum + quiz.questions.length, 0);
const SUBJECTS = Array.from(
  new Set([...CATALOG.map((quiz) => quiz.subject), ...maarifSubjects()]),
).sort((a, b) => a.localeCompare(b, 'tr'));
const TOTAL_QUESTIONS = BASE_QUESTION_COUNT + maarifTotalQuestions();

function clampInt(value: string | null, fallback: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(Math.floor(parsed), max);
}

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = params.get('id');
  if (id) {
    const quiz = getCatalogQuiz(id);
    if (!quiz) return errorJson('Oyun bulunamadı.', 404);
    return json(quiz, 200, CACHE_HEADERS);
  }

  const query = params.get('q') ?? '';
  const subject = params.get('subject') ?? '';
  const offset = Math.max(0, Math.floor(Number(params.get('offset')) || 0));
  const defaultLimit = query || subject ? 60 : 400;
  const limit = clampInt(params.get('limit'), defaultLimit, 500);

  const baseAll = searchCatalog(query).filter((entry) => !subject || entry.subject === subject);
  const generated = searchMaarifSummaries({ query, subject, limit: limit + offset, offset: 0 });
  let combined;
  if (query) {
    combined = [...baseAll, ...generated.quizzes];
  } else {
    // Arama yokken dosya testleri ile Maarif testlerini sırayla karıştır.
    combined = [];
    const max = Math.max(baseAll.length, generated.quizzes.length);
    for (let index = 0; index < max; index += 1) {
      if (index < baseAll.length) combined.push(baseAll[index]);
      if (index < generated.quizzes.length) combined.push(generated.quizzes[index]);
    }
  }
  const quizzes = combined.slice(offset, offset + limit);
  const total = baseAll.length + generated.total;

  return json(
    { total, questionTotal: TOTAL_QUESTIONS, subjects: SUBJECTS, quizzes },
    200,
    CACHE_HEADERS,
  );
}
