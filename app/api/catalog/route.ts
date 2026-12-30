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

interface SummaryEntry {
  id: string;
  title: string;
  subject: string;
  difficulty: string;
  questionCount: number;
}

/**
 * Arama yokken listeyi derslere göre dengeler. Her derste ilk olarak dosya
 * testi, ardından 10, 15, 20 ve 5 soruluk testler gelir; böylece galeride ve
 * kütüphanede her dersin 5, 10, 15 ve 20 soruluk testleri görünür.
 */
function balancedSummaries(baseAll: SummaryEntry[], generated: SummaryEntry[]): SummaryEntry[] {
  const subjects: string[] = [];
  const groups = new Map<string, { base: SummaryEntry[]; gen: SummaryEntry[] }>();
  const ensure = (subject: string) => {
    let group = groups.get(subject);
    if (!group) {
      group = { base: [], gen: [] };
      groups.set(subject, group);
      subjects.push(subject);
    }
    return group;
  };
  for (const entry of baseAll) ensure(entry.subject).base.push(entry);
  for (const entry of generated) ensure(entry.subject).gen.push(entry);

  const ordered = new Map<string, SummaryEntry[]>();
  for (const subject of subjects) {
    const { base, gen } = groups.get(subject)!;
    const list: SummaryEntry[] = [];
    const used = new Set<SummaryEntry>();
    const takeSize = (count: number) => {
      const found = gen.find((entry) => !used.has(entry) && entry.questionCount === count);
      if (found) {
        used.add(found);
        list.push(found);
      }
    };
    if (base.length > 0) {
      list.push(base[0]);
      takeSize(10);
      takeSize(15);
      takeSize(20);
      takeSize(5);
    } else {
      takeSize(5);
      takeSize(10);
      takeSize(15);
      takeSize(20);
    }
    for (const entry of base.slice(1)) list.push(entry);
    for (const entry of gen) if (!used.has(entry)) list.push(entry);
    ordered.set(subject, list);
  }

  const out: SummaryEntry[] = [];
  for (let round = 0; ; round += 1) {
    let added = false;
    for (const subject of subjects) {
      const entry = ordered.get(subject)![round];
      if (entry) {
        out.push(entry);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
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
  const filesOnly = params.get('files') === '1';

  const baseAll = searchCatalog(query).filter((entry) => !subject || entry.subject === subject);
  if (filesOnly) {
    // Galeri yalnızca dosya testlerini ister; üretilen Maarif testleri listeyi doldurmasın.
    return json(
      {
        total: baseAll.length,
        questionTotal: TOTAL_QUESTIONS,
        subjects: SUBJECTS,
        quizzes: baseAll.slice(offset, offset + limit),
      },
      200,
      CACHE_HEADERS,
    );
  }
  let combined;
  let total;
  if (query) {
    const generated = searchMaarifSummaries({ query, subject, limit: limit + offset, offset: 0 });
    combined = [...baseAll, ...generated.quizzes];
    total = baseAll.length + generated.total;
  } else {
    // Arama yokken dersleri sırayla gez; her derste 5, 10, 15 ve 20 soruluk testler yer alsın.
    const extended = searchMaarifSummaries({ query, subject, limit: 2000, offset: 0 });
    combined = balancedSummaries(baseAll, extended.quizzes);
    total = baseAll.length + extended.total;
  }
  const quizzes = combined.slice(offset, offset + limit);

  return json(
    { total, questionTotal: TOTAL_QUESTIONS, subjects: SUBJECTS, quizzes },
    200,
    CACHE_HEADERS,
  );
}
