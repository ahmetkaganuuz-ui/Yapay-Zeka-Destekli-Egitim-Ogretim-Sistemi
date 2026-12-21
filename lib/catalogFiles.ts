import fs from 'node:fs';
import path from 'node:path';
import type { Difficulty } from '@/lib/types';
import type { CatalogQuestion, CatalogQuiz } from '@/lib/catalog';
import { analyzeQuestionTime } from '@/lib/questionTime';

/**
 * Dosya tabanlı soru bankası.
 *
 * `data/quizler/*.json` içindeki testler uygulama açılırken bir kez okunur ve
 * kütüphaneye eklenir. Böylece içerik kod değişikliği gerektirmeden
 * güncellenebilir; AI sağlayıcısı gerekmez.
 *
 * Dosya biçimi (kısa):
 * {
 *   "id": "astronomi-gunes-yapisi",
 *   "title": "Güneş'in Yapısı",
 *   "subject": "Astronomi",
 *   "difficulty": "easy",
 *   "questions": [
 *     ["Soru metni", "doğru", "yanlış 1", "yanlış 2", "yanlış 3"],
 *     ["Görselli soru", "doğru", "y1", "y2", "y3", "/soru-gorselleri/x.svg"]
 *   ]
 * }
 */

const QUESTIONS_DIR = path.join(process.cwd(), 'data', 'quizler');

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

/** Deterministik karıştırma: her derlemede aynı sıra (sunucu/istemci tutarlı). */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], seed: string): T[] {
  const rand = seeded(seed);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type Row = [text: string, correct: string, ...rest: string[]];

interface QuizFile {
  id?: unknown;
  title?: unknown;
  subject?: unknown;
  difficulty?: unknown;
  questions?: unknown;
}

function buildQuestion(
  row: unknown,
  quizId: string,
  index: number,
  difficulty: Difficulty,
  subject: string,
): CatalogQuestion | null {
  if (!Array.isArray(row) || row.length < 5) return null;
  const [text, correct, ...others] = row.map((value) => String(value ?? '').trim());
  if (!text || !correct) return null;
  const wrong = others.filter((option) => option && option !== correct).slice(0, 3);
  if (wrong.length < 3) return null;

  const options = shuffled([correct, ...wrong], `${quizId}-${index}`);
  const imageUrl = others.length > 3 ? others[3] : '';
  const correctOptionIndex = options.indexOf(correct);
  if (correctOptionIndex < 0) return null;

  const validImage = imageUrl.startsWith('/') ? imageUrl : null;
  return {
    questionText: text,
    options,
    correctOptionIndex,
    timeLimit: analyzeQuestionTime({ text, options, difficulty, subject, imageUrl: validImage }),
    ...(validImage ? { imageUrl: validImage } : {}),
  };
}

function parseQuiz(fileName: string, raw: string): CatalogQuiz | null {
  let data: QuizFile;
  try {
    data = JSON.parse(raw) as QuizFile;
  } catch {
    console.warn(`[soru-bankasi] ${fileName}: geçersiz JSON, atlandı.`);
    return null;
  }

  const id = String(data.id ?? '').trim();
  const title = String(data.title ?? '').trim();
  const subject = String(data.subject ?? '').trim() || 'Genel Kültür';
  if (!id || !title || !Array.isArray(data.questions)) {
    console.warn(`[soru-bankasi] ${fileName}: id/title/questions eksik, atlandı.`);
    return null;
  }

  const difficulty = DIFFICULTIES.includes(data.difficulty as Difficulty)
    ? (data.difficulty as Difficulty)
    : 'medium';

  const questions = (data.questions as unknown[])
    .map((row, index) => buildQuestion(row, id, index, difficulty, subject))
    .filter((question): question is CatalogQuestion => question !== null);

  if (questions.length === 0) {
    console.warn(`[soru-bankasi] ${fileName}: geçerli soru yok, atlandı.`);
    return null;
  }

  return { id, title, subject, difficulty, questions };
}

const globalForFiles = globalThis as unknown as { __tubitakFileQuizzes?: CatalogQuiz[] };

/** Dosyadan gelen testler (bir kez okunur, sonra önbellekten döner). */
export function loadFileQuizzes(): CatalogQuiz[] {
  if (globalForFiles.__tubitakFileQuizzes) return globalForFiles.__tubitakFileQuizzes;

  let quizzes: CatalogQuiz[] = [];
  try {
    const files = fs
      .readdirSync(QUESTIONS_DIR)
      .filter((name) => name.endsWith('.json'))
      .sort();
    quizzes = files
      .map((name) => parseQuiz(name, fs.readFileSync(path.join(QUESTIONS_DIR, name), 'utf8')))
      .filter((quiz): quiz is CatalogQuiz => quiz !== null);
  } catch (error) {
    // Klasör yoksa uygulama kod içindeki kütüphaneyle çalışmaya devam eder.
    console.warn('[soru-bankasi] data/quizler okunamadı:', (error as Error).message);
    quizzes = [];
  }

  globalForFiles.__tubitakFileQuizzes = quizzes;
  return quizzes;
}
