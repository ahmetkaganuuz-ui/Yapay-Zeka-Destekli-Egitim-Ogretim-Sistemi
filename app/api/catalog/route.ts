import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { CATALOG, getCatalogQuiz, searchCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

/**
 * Yerel oyun kütüphanesi.
 *   GET /api/catalog            → tüm testlerin özeti (isteğe bağlı ?q= arama)
 *   GET /api/catalog?id=<id>    → testin sorularıyla birlikte tamamı
 *
 * AI sağlayıcısı gerektirmez; jüri sunumu bu kütüphaneden çalışır.
 */
export function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (id) {
    const quiz = getCatalogQuiz(id);
    if (!quiz) return errorJson('Oyun bulunamadı.', 404);
    return json(quiz);
  }

  const query = request.nextUrl.searchParams.get('q') ?? '';
  return json({ total: CATALOG.length, quizzes: searchCatalog(query) });
}
