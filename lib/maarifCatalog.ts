import { loadFileQuizzes } from '@/lib/catalogFiles';
import type { CatalogQuestion, CatalogQuiz } from '@/lib/catalog';
import type { Difficulty } from '@/lib/types';
import { analyzeQuestionTime } from '@/lib/questionTime';
import { visualForQuestion } from '@/lib/questionVisuals';
import { MAARIF_TOPICS, type FactRow, type MaarifGen, type MaarifTopicDef } from '@/lib/maarifTopics';

/**
 * Maarif Modeli sanal kataloğu.
 *
 * 200.000+ test; her konuda 5, 10, 15 ve 20 soruluk testler dönüşümlü
 * gelir. Toplam 1.000.000+ soru. Testler bellekte tutulmaz; kimlikten
 * (maarif-<konu>-<sıra>) istek anında deterministik üretilir.
 * Böylece liste/arama hızlı kalır ve sayfa yükü büyümez.
 * Soru başına süre analyzeQuestionTime ile derse ve zorluğa göre hesaplanır.
 */

/** Desteklenen test soru sayıları; test sırasına göre sırayla döner. */
export const MAARIF_QUESTION_COUNTS = [5, 10, 15, 20] as const;

export function maarifQuestionCountForTest(testNo: number): number {
  const index = (Math.max(1, Math.trunc(testNo)) - 1) % MAARIF_QUESTION_COUNTS.length;
  return MAARIF_QUESTION_COUNTS[index];
}

export const MAARIF_MIN_TESTS = 200_000;
export const MAARIF_TESTS_PER_TOPIC = Math.ceil(MAARIF_MIN_TESTS / MAARIF_TOPICS.length);
export const MAARIF_TEST_COUNT = MAARIF_TOPICS.length * MAARIF_TESTS_PER_TOPIC;
const MAARIF_QUESTIONS_PER_TOPIC = Array.from(
  { length: MAARIF_TESTS_PER_TOPIC },
  (_, index) => maarifQuestionCountForTest(index + 1),
).reduce((sum, count) => sum + count, 0);
export const MAARIF_QUESTION_COUNT = MAARIF_TOPICS.length * MAARIF_QUESTIONS_PER_TOPIC;

const TOPIC_BY_ID = new Map(MAARIF_TOPICS.map((topic) => [topic.id, topic]));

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

function int(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(rand: () => number, items: T[]): T {
  return items[Math.floor(rand() * items.length)];
}

function choiceQuestion(
  text: string,
  correct: string,
  wrong: [string, string, string],
  seed: string,
): CatalogQuestion {
  const options = shuffled([correct, wrong[0], wrong[1], wrong[2]], seed);
  return {
    questionText: text,
    options,
    correctOptionIndex: options.indexOf(correct),
    timeLimit: 20,
  };
}

function numericQuestion(text: string, answer: number, seed: string, spread = 10): CatalogQuestion {
  const rand = seeded(seed);
  const distractors = new Set<number>();
  let guard = 0;
  while (distractors.size < 3 && guard < 120) {
    guard += 1;
    const delta = 1 + Math.floor(rand() * Math.max(2, spread));
    const candidate = answer + (rand() < 0.5 ? -delta : delta);
    if (candidate !== answer) distractors.add(candidate);
  }
  let extra = 1;
  while (distractors.size < 3) {
    if (answer + extra !== answer) distractors.add(answer + extra);
    extra += 1;
  }
  const options = shuffled([String(answer), ...[...distractors].map(String)], seed);
  return {
    questionText: text,
    options,
    correctOptionIndex: options.indexOf(String(answer)),
    timeLimit: 20,
  };
}

function formatDecimal(value: number): string {
  return String(value / 10).replace('.', ',');
}

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

const MATH_GEN: MaarifGen[] = [
  'add', 'sub', 'mul', 'div', 'integers', 'fraction', 'decimal', 'percent', 'ratio', 'equation',
  'area', 'perimeter', 'volume', 'angle', 'statistics', 'pattern', 'gcd', 'lcm', 'exponent',
  'sqrt', 'rounding', 'divisibility', 'placevalue', 'time', 'mixed',
];

function generateQuestion(kind: MaarifGen | undefined, seed: string): CatalogQuestion {
  const rand = seeded(seed);
  switch (kind) {
    case 'add': {
      const a = int(rand, 10, 99);
      const b = int(rand, 10, 99);
      return numericQuestion(`${a} + ${b} işleminin sonucu kaçtır?`, a + b, seed, 15);
    }
    case 'sub': {
      const a = int(rand, 20, 99);
      const b = int(rand, 1, a - 1);
      return numericQuestion(`${a} - ${b} işleminin sonucu kaçtır?`, a - b, seed, 12);
    }
    case 'mul': {
      const a = int(rand, 2, 12);
      const b = int(rand, 2, 13);
      return numericQuestion(`${a} × ${b} işleminin sonucu kaçtır?`, a * b, seed, Math.max(8, b));
    }
    case 'div': {
      const b = int(rand, 2, 10);
      const answer = int(rand, 2, 12);
      return numericQuestion(`${b * answer} ÷ ${b} işleminin sonucu kaçtır?`, answer, seed, 5);
    }
    case 'mixed': {
      return generateQuestion(pick(rand, MATH_GEN.filter((g) => g !== 'mixed')), `${seed}-m`);
    }
    case 'integers': {
      const a = int(rand, 1, 40);
      const b = int(rand, 1, 40);
      if (rand() < 0.5) return numericQuestion(`(-${a}) + ${b} işleminin sonucu kaçtır?`, b - a, seed, 10);
      return numericQuestion(`${a} + (-${b}) işleminin sonucu kaçtır?`, a - b, seed, 10);
    }
    case 'fraction': {
      const d = int(rand, 4, 12);
      const n1 = int(rand, 1, d - 1);
      const n2 = int(rand, 1, d - 1);
      const sum = n1 + n2;
      return choiceQuestion(
        `${n1}/${d} + ${n2}/${d} işleminin sonucu hangisidir?`,
        `${sum}/${d}`,
        [`${sum - 1}/${d}`, `${sum}/${d + 1}`, `${sum + 1}/${d + 1}`],
        seed,
      );
    }
    case 'decimal': {
      const a = int(rand, 10, 90);
      const b = int(rand, 10, 90);
      const sum = a + b;
      return choiceQuestion(
        `${formatDecimal(a)} + ${formatDecimal(b)} işleminin sonucu kaçtır?`,
        formatDecimal(sum),
        [formatDecimal(sum + 10), formatDecimal(sum - 10), formatDecimal(sum + 1)],
        seed,
      );
    }
    case 'percent': {
      const base = int(rand, 1, 9) * 100;
      const p = int(rand, 1, 9) * 10;
      return numericQuestion(`${base} sayısının %${p} değeri kaçtır?`, (base * p) / 100, seed, 20);
    }
    case 'ratio': {
      const a = int(rand, 1, 5);
      const b = int(rand, 1, 5);
      const k = int(rand, 2, 9);
      return numericQuestion(
        `${(a + b) * k} TL, ${a}:${b} oranında paylaşılıyor. ${a} paya düşen para kaç TL'dir?`,
        a * k,
        seed,
        k * 2 + 5,
      );
    }
    case 'equation': {
      const a = int(rand, 2, 9);
      const x = int(rand, 1, 10);
      const b = int(rand, 1, 20);
      return numericQuestion(`${a}x + ${b} = ${a * x + b} ise x kaçtır?`, x, seed, 4);
    }
    case 'area': {
      const w = int(rand, 3, 18);
      const h = int(rand, 3, 18);
      return numericQuestion(
        `Kısa kenarı ${w} cm, uzun kenarı ${h} cm olan dikdörtgenin alanı kaç cm²'dir?`,
        w * h,
        seed,
        15,
      );
    }
    case 'perimeter': {
      const w = int(rand, 3, 18);
      const h = int(rand, 3, 18);
      return numericQuestion(
        `Kenar uzunlukları ${w} cm ve ${h} cm olan dikdörtgenin çevresi kaç cm'dir?`,
        2 * (w + h),
        seed,
        12,
      );
    }
    case 'volume': {
      const a = int(rand, 2, 9);
      const b = int(rand, 2, 9);
      const c = int(rand, 2, 9);
      return numericQuestion(
        `Ayrıt uzunlukları ${a} cm, ${b} cm ve ${c} cm olan dikdörtgenler prizmasının hacmi kaç cm³'tür?`,
        a * b * c,
        seed,
        20,
      );
    }
    case 'angle': {
      const a = int(rand, 30, 80);
      const b = int(rand, 30, 80);
      return numericQuestion(
        `Bir üçgenin iki iç açısı ${a}° ve ${b}° ise üçüncü açısı kaç derecedir?`,
        180 - a - b,
        seed,
        10,
      );
    }
    case 'statistics': {
      const mean = int(rand, 6, 30);
      const values = [mean - 3, mean - 1, mean + 1, mean + 3];
      return numericQuestion(
        `${values.join(', ')} sayılarının aritmetik ortalaması kaçtır?`,
        mean,
        seed,
        8,
      );
    }
    case 'pattern': {
      const start = int(rand, 1, 10);
      const step = int(rand, 2, 7);
      const terms = [start, start + step, start + 2 * step, start + 3 * step];
      return numericQuestion(
        `${terms.join(', ')}, ? örüntüsünde soru işareti yerine hangi sayı gelir?`,
        start + 4 * step,
        seed,
        step * 2,
      );
    }
    case 'gcd': {
      const a = int(rand, 4, 24);
      const b = int(rand, 4, 24);
      return numericQuestion(`${a} ve ${b} sayılarının EBOB'u kaçtır?`, gcd(a, b), seed, 5);
    }
    case 'lcm': {
      const a = int(rand, 2, 12);
      const b = int(rand, 2, 12);
      const answer = (a * b) / gcd(a, b);
      return numericQuestion(`${a} ve ${b} sayılarının EKOK'u kaçtır?`, answer, seed, Math.max(6, Math.round(answer / 3)));
    }
    case 'exponent': {
      const base = int(rand, 2, 7);
      const exp = int(rand, 2, 3);
      return numericQuestion(`${base}${exp === 2 ? '²' : '³'} kaçtır?`, base ** exp, seed, base * 2);
    }
    case 'sqrt': {
      const n = int(rand, 4, 20);
      return numericQuestion(`√${n * n} kaçtır?`, n, seed, 4);
    }
    case 'rounding': {
      const number = int(rand, 15, 999);
      const to = rand() < 0.5 ? 10 : 100;
      const answer = Math.round(number / to) * to;
      return numericQuestion(
        `${number} sayısı en yakın ${to === 10 ? 'onluğa' : 'yüzlüğe'} yuvarlandığında hangi sayı elde edilir?`,
        answer,
        seed,
        to,
      );
    }
    case 'divisibility': {
      const m = int(rand, 2, 9);
      const correct = m * int(rand, 3, 20);
      const wrong: number[] = [];
      let candidate = correct + 1;
      while (wrong.length < 3) {
        if (candidate % m !== 0) wrong.push(candidate);
        candidate += 1;
      }
      return choiceQuestion(
        `Aşağıdaki sayılardan hangisi ${m} ile tam bölünür?`,
        String(correct),
        [String(wrong[0]), String(wrong[1]), String(wrong[2])],
        seed,
      );
    }
    case 'placevalue': {
      let number = int(rand, 1000, 9999);
      const place = pick(rand, [1000, 100, 10, 1]);
      const digit = Math.floor(number / place) % 10;
      if (digit === 0) number += place;
      return numericQuestion(
        `${number} sayısındaki ${Math.floor(number / place) % 10} rakamının basamak değeri kaçtır?`,
        (Math.floor(number / place) % 10) * place,
        seed,
        place,
      );
    }
    case 'time': {
      const h = int(rand, 8, 18);
      const m = pick(rand, [0, 15, 30, 45]);
      const start = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const minutes = int(rand, 2, 12) * 5;
      const correct = addMinutes(start, minutes);
      return choiceQuestion(
        `${start}'te başlayan etkinlik ${minutes} dakika sürerse saat kaçta biter?`,
        correct,
        [addMinutes(start, minutes + 10), addMinutes(start, minutes + 30), addMinutes(start, minutes - 10)],
        seed,
      );
    }
    case 'speed': {
      const v = int(rand, 2, 12) * 10;
      const t = int(rand, 2, 5);
      return numericQuestion(
        `Bir araç ${v * t} km yolu ${t} saatte alırsa hızı kaç km/sa'tir?`,
        v,
        seed,
        15,
      );
    }
    case 'force': {
      const m = int(rand, 2, 20);
      const a = int(rand, 2, 9);
      return numericQuestion(
        `Kütlesi ${m} kg olan cisme ${a} m/s² ivme kazandıran net kuvvet kaç N'dur?`,
        m * a,
        seed,
        12,
      );
    }
    case 'work': {
      const f = int(rand, 5, 30);
      const d = int(rand, 2, 15);
      return numericQuestion(
        `${f} N'luk kuvvetle ${d} m yol alan cisme yapılan iş kaç J'dür?`,
        f * d,
        seed,
        20,
      );
    }
    case 'density': {
      const density = int(rand, 2, 9);
      const v = int(rand, 2, 10);
      return numericQuestion(
        `Kütlesi ${density * v} g, hacmi ${v} cm³ olan maddenin yoğunluğu kaç g/cm³'tür?`,
        density,
        seed,
        3,
      );
    }
    case 'pressure': {
      const p = int(rand, 20, 50);
      const a = int(rand, 2, 9);
      return numericQuestion(
        `${p * a} N'luk kuvvet ${a} m² yüzeye uygulanırsa basınç kaç Pa olur?`,
        p,
        seed,
        12,
      );
    }
    case 'ohm': {
      const i = int(rand, 1, 5);
      const r = int(rand, 2, 16);
      return numericQuestion(
        `Direnci ${r} Ω olan iletkenden ${i} A akım geçerse uçları arasındaki gerilim kaç V'tur?`,
        i * r,
        seed,
        10,
      );
    }
    case 'heat': {
      const m = int(rand, 1, 5);
      const dt = int(rand, 5, 20);
      return numericQuestion(
        `Kütlesi ${m} kg olan suyun sıcaklığı ${dt} °C artırılırsa gereken ısı kaç kJ olur? (c = 4 kJ/kg·°C)`,
        m * 4 * dt,
        seed,
        12,
      );
    }
    case 'kinetic': {
      const m = int(rand, 2, 10);
      const v = int(rand, 1, 6) * 2;
      return numericQuestion(
        `Kütlesi ${m} kg olan cisim ${v} m/s hızla hareket ederse kinetik enerjisi kaç J'dür?`,
        (m * v * v) / 2,
        seed,
        20,
      );
    }
    case 'potential': {
      const m = int(rand, 1, 10);
      const h = int(rand, 2, 11);
      return numericQuestion(
        `Kütlesi ${m} kg olan cisim ${h} m yükseklikteyken yer çekimi potansiyel enerjisi kaç J'dür? (g = 10 m/s²)`,
        m * 10 * h,
        seed,
        20,
      );
    }
    case 'lever': {
      const f = int(rand, 10, 30);
      const d = int(rand, 1, 5);
      return numericQuestion(
        `Bir kaldıraca ${f} N'luk kuvvet destek noktasından ${d} m uzakta uygulanırsa moment kaç N·m olur?`,
        f * d,
        seed,
        12,
      );
    }
    case 'wave': {
      const f = int(rand, 2, 9);
      const l = int(rand, 1, 5);
      return numericQuestion(
        `Frekansı ${f} Hz, dalga boyu ${l} m olan dalganın hızı kaç m/s'dir?`,
        f * l,
        seed,
        8,
      );
    }
    case 'binary': {
      const dec = int(rand, 5, 250);
      const correct = dec.toString(2);
      const wrong = new Set<string>();
      for (let offset = 1; wrong.size < 3; offset += 1) {
        const candidate = (dec + offset * 3).toString(2);
        if (candidate !== correct) wrong.add(candidate);
      }
      const [w1, w2, w3] = [...wrong];
      return choiceQuestion(
        `${dec} sayısının ikilik (binary) karşılığı hangisidir?`,
        correct,
        [w1, w2, w3],
        seed,
      );
    }
    default:
      return numericQuestion('2 + 2 işleminin sonucu kaçtır?', 4, seed, 4);
  }
}
interface PoolFact {
  text: string;
  correct: string;
  wrong: [string, string, string];
}

let baseQuizList: CatalogQuiz[] | null = null;
function baseQuizzes(): CatalogQuiz[] {
  if (!baseQuizList) baseQuizList = loadFileQuizzes();
  return baseQuizList;
}

function fromSources(sources: string[] | undefined): PoolFact[] {
  if (!sources || sources.length === 0) return [];
  const out: PoolFact[] = [];
  for (const source of sources) {
    const matches = source.endsWith('*')
      ? baseQuizzes().filter((quiz) => quiz.id.startsWith(source.slice(0, -1)))
      : baseQuizzes().filter((quiz) => quiz.id === source);
    for (const quiz of matches) {
      for (const question of quiz.questions) {
        const correct = question.options[question.correctOptionIndex];
        const wrong = question.options.filter((_, index) => index !== question.correctOptionIndex);
        if (wrong.length < 3 || !correct) continue;
        out.push({ text: question.questionText, correct, wrong: [wrong[0], wrong[1], wrong[2]] });
      }
    }
  }
  return out;
}

function fromFacts(facts: FactRow[] | undefined): PoolFact[] {
  if (!facts) return [];
  return facts.map(([text, correct, w1, w2, w3]) => ({ text, correct, wrong: [w1, w2, w3] }));
}

function dedupeFacts(facts: PoolFact[]): PoolFact[] {
  const seen = new Set<string>();
  const out: PoolFact[] = [];
  for (const fact of facts) {
    if (seen.has(fact.text)) continue;
    if (new Set([fact.correct, ...fact.wrong]).size !== 4) continue;
    seen.add(fact.text);
    out.push(fact);
  }
  return out;
}

const poolCache = new Map<string, PoolFact[]>();

function poolFor(topic: MaarifTopicDef, minimum = 5): PoolFact[] {
  const cached = poolCache.get(topic.id);
  if (cached && cached.length >= minimum) return cached;
  let pool = dedupeFacts([...fromSources(topic.sources), ...fromFacts(topic.facts)]);
  if (pool.length < minimum) {
    // Yedek: aynı dersteki diğer dosyalardan soru ekle (içerik yine doğrulanmış olur).
    const extra = fromSources(
      baseQuizzes()
        .filter((quiz) => quiz.subject === topic.subject)
        .map((quiz) => quiz.id),
    );
    pool = dedupeFacts([...pool, ...extra]);
  }
  if (pool.length < minimum) {
    // Son çare: tüm kütüphanedeki sorulardan ekle; sorular tekrar etmesin.
    pool = dedupeFacts([
      ...pool,
      ...fromSources(baseQuizzes().map((quiz) => quiz.id)),
    ]);
  }
  poolCache.set(topic.id, pool);
  return pool;
}

function poolQuestion(fact: PoolFact, seed: string): CatalogQuestion {
  const options = shuffled([fact.correct, fact.wrong[0], fact.wrong[1], fact.wrong[2]], seed);
  return {
    questionText: fact.text,
    options,
    correctOptionIndex: options.indexOf(fact.correct),
    timeLimit: 20,
  };
}

function buildQuiz(topic: MaarifTopicDef, testNo: number): CatalogQuiz {
  const id = `maarif-${topic.id}-${testNo}`;
  const questionCount = maarifQuestionCountForTest(testNo);
  let questions: CatalogQuestion[];
  if (topic.gen) {
    questions = Array.from({ length: questionCount }, (_, q) =>
      generateQuestion(topic.gen, `${id}-${q}`),
    );
  } else {
    const pool = poolFor(topic, questionCount);
    const order = shuffled(pool.map((_, index) => index), `${id}-shuffle`);
    questions = Array.from({ length: questionCount }, (_, q) => {
      const fact = pool[order[q % pool.length]];
      const seed = `${id}-${q}`;
      const question = poolQuestion(fact, seed);
      const visual = visualForQuestion(seed, question.questionText, topic.subject);
      return visual ? { ...question, imageUrl: visual } : question;
    });
  }
  return {
    id,
    title: `${topic.name} · Test ${testNo}`,
    subject: topic.subject,
    difficulty: topic.difficulty as Difficulty,
    questions: questions.map((question) => ({
      ...question,
      timeLimit: analyzeQuestionTime({
        text: question.questionText,
        options: question.options,
        difficulty: topic.difficulty,
        subject: topic.subject,
        imageUrl: question.imageUrl ?? null,
      }),
    })),
  };
}

function summaryFor(topic: MaarifTopicDef, testNo: number): MaarifSummary {
  return {
    id: `maarif-${topic.id}-${testNo}`,
    title: `${topic.name} · Test ${testNo}`,
    subject: topic.subject,
    difficulty: topic.difficulty,
    questionCount: maarifQuestionCountForTest(testNo),
  };
}

export interface MaarifSummary {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  questionCount: number;
}

export function getMaarifQuiz(id: string): CatalogQuiz | null {
  const match = /^maarif-(.+)-(\d+)$/.exec(id);
  if (!match) return null;
  const topic = TOPIC_BY_ID.get(match[1]);
  const testNo = Number(match[2]);
  if (!topic || !Number.isInteger(testNo) || testNo < 1 || testNo > MAARIF_TESTS_PER_TOPIC) return null;
  return buildQuiz(topic, testNo);
}

export function maarifSubjects(): string[] {
  return Array.from(new Set(MAARIF_TOPICS.map((topic) => topic.subject))).sort((a, b) =>
    a.localeCompare(b, 'tr'),
  );
}

export function maarifTopics(): MaarifTopicDef[] {
  return MAARIF_TOPICS;
}

export function maarifTotalTests(): number {
  return MAARIF_TEST_COUNT;
}

export function maarifTotalQuestions(): number {
  return MAARIF_QUESTION_COUNT;
}

export function normalizeMaarifText(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function topicMatches(topic: MaarifTopicDef, tokens: string[]): boolean {
  const haystack = normalizeMaarifText(`${topic.name} ${topic.subject} ${topic.id}`);
  return tokens.every((token) => haystack.includes(token));
}

export function searchMaarifSummaries(options: {
  query?: string;
  subject?: string;
  limit?: number;
  offset?: number;
}): { total: number; quizzes: MaarifSummary[] } {
  const query = options.query ?? '';
  const subject = options.subject ?? '';
  const limit = Math.max(1, Math.min(options.limit ?? 60, 2000));
  const offset = Math.max(0, options.offset ?? 0);
  const tokens = normalizeMaarifText(query).split(' ').filter(Boolean);
  const topics = MAARIF_TOPICS.filter((topic) => {
    if (subject && topic.subject !== subject) return false;
    if (tokens.length > 0 && !topicMatches(topic, tokens)) return false;
    return true;
  });
  const total = topics.length * MAARIF_TESTS_PER_TOPIC;
  const want = Math.min(offset + limit, 2000);
  const rows: MaarifSummary[] = [];
  for (let round = 1; round <= MAARIF_TESTS_PER_TOPIC && rows.length < want; round += 1) {
    for (const topic of topics) {
      if (rows.length >= want) break;
      rows.push(summaryFor(topic, round));
    }
    if (topics.length === 0) break;
  }
  return { total, quizzes: rows.slice(offset, offset + limit) };
}

export function findMaarifQuizForQuery(query: string): CatalogQuiz | null {
  const tokens = normalizeMaarifText(query).split(' ').filter((token) => token.length > 1);
  if (tokens.length === 0) return null;
  let best: MaarifTopicDef | null = null;
  let bestScore = 0;
  for (const topic of MAARIF_TOPICS) {
    const haystack = normalizeMaarifText(`${topic.name} ${topic.subject}`);
    const hits = tokens.filter((token) => haystack.includes(token)).length;
    const score = hits / tokens.length;
    if (score > bestScore) {
      bestScore = score;
      best = topic;
    }
  }
  const threshold = tokens.length === 1 ? 1 : 0.6;
  if (!best || bestScore < threshold) return null;
  return buildQuiz(best, 1);
}
