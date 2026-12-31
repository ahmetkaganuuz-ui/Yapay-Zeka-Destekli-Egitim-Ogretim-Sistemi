import { describe, expect, test } from 'bun:test';
import { assertGameMode, calculateScore, mapPlayerRow } from '@/lib/scoring';
import {
  METEOR_MULTIPLIER,
  meteorIndexFor,
  progressForStep,
  questionSecondsFor,
  readStep,
  rewardForCorrect,
  stepPosition,
} from '@/lib/gameplay';
import {
  assignTeams,
  buildTeams,
  modulesForCorrect,
  pickWinnerTeams,
  teamCountFor,
} from '@/lib/teams';
import { buildTeacherReport } from '@/lib/report';
import type { Player, Question } from '@/lib/types';
import { makePlayerToken, verifyPlayerToken } from '@/lib/playerToken';
import {
  SKINS,
  decodeCustomSkin,
  decodePngSkin,
  encodeCustomSkin,
  encodePngSkin,
  getSkin,
  normalizeSkinValue,
} from '@/lib/skins';
import {
  CATALOG,
  findCatalogQuiz,
  getCatalogQuiz,
  normalizeText,
  searchCatalog,
} from '@/lib/catalog';
import { MAARIF_TOPICS } from '@/lib/maarifTopics';
import {
  MAARIF_QUESTION_COUNTS,
  MAARIF_QUESTION_COUNT,
  MAARIF_TEST_COUNT,
  MAARIF_TESTS_PER_TOPIC,
  getMaarifQuiz,
  searchMaarifSummaries,
} from '@/lib/maarifCatalog';
import { analyzeQuestionTime } from '@/lib/questionTime';
import { localDateKey, nextDailyStreak } from '@/lib/dailyStreak';
import { DAILY_QUESTIONS, dailyQuestionFor, dailyQuestionIndex } from '@/lib/dailyQuestion';
import { questionTimeLimitFor } from '@/lib/gameplay';
import { LANG_CODES, LANG_LABELS, RTL_LANGS, isLang } from '@/lib/i18n';
import { LOCALE_EXTRAS } from '@/lib/locales';
import { EXTRA_KEYS } from '@/lib/locales/extraKeys';
import {
  VISUAL_RATE,
  isCalculationQuestion,
  keywordVisual,
  visualForQuestion,
} from '@/lib/questionVisuals';
import { containsProfanity, maskProfanity } from '@/lib/profanity';
import { hasOffensiveName } from '@/lib/nameFilter';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function player(partial: Partial<Player> & { id: string; nickname: string }): Player {
  return {
    sessionId: 's1',
    realName: '',
    selectedSkin: 'astro',
    score: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    position3d: { progress: 0, step: 0 },
    answers: {},
    answerMs: {},
    joinedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

const questions: Question[] = [
  {
    id: 'q1',
    quizId: 'quiz',
    questionText: 'Su formülü?',
    imageUrl: null,
    options: ['H2O', 'CO2'],
    correctOptionIndex: 0,
    timeLimit: 20,
  },
  {
    id: 'q2',
    quizId: 'quiz',
    questionText: 'Güneşe en yakın gezegen?',
    imageUrl: null,
    options: ['Venüs', 'Merkür', 'Dünya'],
    correctOptionIndex: 1,
    timeLimit: 20,
  },
];

describe('puanlama', () => {
  test('doğru cevap hız bonusu ve seri bonusu kazanır', () => {
    const fast = calculateScore({ correct: true, elapsedMs: 0, timeLimitSec: 20, currentStreak: 2 });
    expect(fast.gained).toBe(100 + 100 + 40);
    expect(fast.nextStreak).toBe(3);
    const slow = calculateScore({ correct: true, elapsedMs: 20_000, timeLimitSec: 20, currentStreak: 0 });
    expect(slow.gained).toBe(100);
  });

  test('yanlış cevap puan vermez ve seriyi sıfırlar', () => {
    const wrong = calculateScore({ correct: false, elapsedMs: 1000, timeLimitSec: 20, currentStreak: 4 });
    expect(wrong.gained).toBe(0);
    expect(wrong.nextStreak).toBe(0);
  });
});

describe('oyun kuralları', () => {
  test('meteor sorusu tek soruda yok, çok soruda aralıkta', () => {
    expect(meteorIndexFor('abc', 1)).toBeNull();
    const index = meteorIndexFor('oturum-123', 5);
    expect(index).not.toBeNull();
    expect(index!).toBeGreaterThanOrEqual(0);
    expect(index!).toBeLessThan(5);
    expect(METEOR_MULTIPLIER).toBe(2);
  });

  test('basamak ilerlemesi 0..1 aralığında kalır', () => {
    expect(progressForStep(0)).toBe(0);
    expect(progressForStep(100)).toBe(1);
    expect(stepPosition(999).step).toBe(40);
    const fast = rewardForCorrect(0, 20);
    const slow = rewardForCorrect(19_000, 20);
    expect(fast).toBeGreaterThan(slow);
  });
});

describe('takım modu', () => {
  test('takımlar dengeli dağılır ve beraberlik paylaşılır', () => {
    const players = Array.from({ length: 6 }, (_, i) =>
      player({
        id: `p${i}`,
        nickname: `Oyuncu${i}`,
        score: 100,
        correctCount: 2,
        joinedAt: `2026-01-01T00:00:0${i}.000Z`,
      }),
    );
    const teams = buildTeams(players);
    expect(teams.length).toBe(3);
    expect(teams.reduce((sum, team) => sum + team.score, 0)).toBe(600);
    expect(teams.every((team) => team.members === 2)).toBe(true);
    expect(pickWinnerTeams(teams).length).toBe(3);
  });
});

describe('oyuncu jetonu ve karakter', () => {
  test('jeton yalnızca doğru gizli anahtarla doğrulanır', () => {
    const token = makePlayerToken('gizli-host', 's1', 'p1');
    expect(verifyPlayerToken('gizli-host', 's1', 'p1', token)).toBe(true);
    expect(verifyPlayerToken('baska-host', 's1', 'p1', token)).toBe(false);
    expect(verifyPlayerToken('gizli-host', 's1', 'p2', token)).toBe(false);
    expect(verifyPlayerToken('gizli-host', 's1', 'p1', undefined)).toBe(false);
  });

  test('PNG karakter yalnızca güvenli adreslerle kabul edilir', () => {
    const png = encodePngSkin('https://ornek.supabase.co/storage/v1/object/public/quiz-assets/player-skins/a.png');
    expect(decodePngSkin(png)).toContain('https://');
    expect(getSkin(png).image).toBeTruthy();
    expect(normalizeSkinValue(png)).toBe(png);
    expect(normalizeSkinValue('png|javascript:alert(1)')).toBe('astro');
    expect(normalizeSkinValue('custom|s:orb|c:2de2ff|a:0b3c5d|h:crown')).toStartWith('custom|');
    expect(normalizeSkinValue('bilinmeyen')).toBe('astro');
  });
});

describe('öğretmen raporu', () => {
  test('özet, en çok yanlış ve öğrenci istatistikleri doğru hesaplanır', () => {
    const players = [
      player({
        id: 'a',
        nickname: 'Kartal',
        realName: 'Ali Berber',
        score: 200,
        correctCount: 1,
        bestStreak: 1,
        answers: { '0': 0, '1': 0 },
        answerMs: { '0': 800, '1': 1200 },
      }),
      player({
        id: 'b',
        nickname: 'Şahin',
        realName: 'Veli Kaya',
        score: 0,
        correctCount: 0,
        answers: { '0': 1 },
        answerMs: { '0': 600 },
      }),
    ];
    const report = buildTeacherReport(players, questions, 'Fen');
    expect(report.totalPlayers).toBe(2);
    expect(report.accuracy).toBe(33);
    expect(report.overview.totalAnswered).toBe(3);
    expect(report.overview.avgScore).toBe(100);
    expect(report.overview.fastest?.realName).toBe('Ali Berber');
    expect(report.questionStats[1].topWrong?.text).toBe('Venüs');
    expect(report.questionStats[1].skipped).toBe(1);
    const ali = report.students.find((s) => s.id === 'a')!;
    expect(ali.accuracy).toBe(50);
    expect(ali.answeredQuestions).toEqual([0, 1]);
    expect(ali.fastestMs).toBe(800);
    expect(report.teams).toEqual([]);
  });

  test('takım modunda takım özeti eklenir', () => {
    const players = [
      player({
        id: 'a',
        nickname: 'A',
        answers: { '0': 0 },
        score: 100,
        correctCount: 1,
        joinedAt: '2026-01-01T00:00:01.000Z',
      }),
      player({
        id: 'b',
        nickname: 'B',
        answers: { '0': 1 },
        score: 0,
        correctCount: 0,
        joinedAt: '2026-01-01T00:00:02.000Z',
      }),
    ];
    const report = buildTeacherReport(players, questions, 'Fen', buildTeams(players));
    expect(report.teams.length).toBe(3);
    const totalMembers = report.teams.reduce((sum, team) => sum + team.members, 0);
    expect(totalMembers).toBe(2);
    expect(report.teams.some((team) => team.accuracy === 100)).toBe(true);
  });

  test('Postgres Date alanıyla gelen oyuncular takım raporunda çökmez', () => {
    const row = (id: string, nickname: string, joinedAt: Date) => ({
      id,
      session_id: 's1',
      nickname,
      real_name: nickname,
      selected_skin: 'astro',
      score: 0,
      correct_count: 0,
      streak: 0,
      best_streak: 0,
      position_3d: { progress: 0, step: 0 },
      answers: {},
      answer_ms: {},
      joined_at: joinedAt,
    });
    const players = [
      mapPlayerRow(row('a', 'A', new Date('2026-01-01T00:00:01.000Z'))),
      mapPlayerRow(row('b', 'B', new Date('2026-01-01T00:00:02.000Z'))),
    ];
    expect(typeof players[0].joinedAt).toBe('string');
    const report = buildTeacherReport(players, questions, 'Fen', buildTeams(players));
    expect(report.teams.length).toBe(3);
  });

  test('boş sınıfta rapor çökmez ve kazanan yoktur', () => {
    const report = buildTeacherReport([], questions, 'Fen');
    expect(report.totalPlayers).toBe(0);
    expect(report.accuracy).toBe(0);
    expect(report.questionStats.length).toBe(2);
    expect(report.overview.fastest).toBeNull();
    expect(report.teams).toEqual([]);
    expect(report.feedback.length).toBeGreaterThan(0);
  });

  test('cevap vermeyen oyuncunun doğruluğu 0 ve en hızlı süresi yoktur', () => {
    const report = buildTeacherReport([player({ id: 'c', nickname: 'Sessiz' })], questions, 'Fen');
    const student = report.students[0];
    expect(student.accuracy).toBe(0);
    expect(student.answered).toBe(0);
    expect(student.answeredQuestions).toEqual([]);
    expect(student.fastestMs).toBeNull();
    expect(report.overview.avgScore).toBe(0);
  });
});

describe('oyun kütüphanesi', () => {
  test('kütüphane güneş sistemi testini ve dosya testlerini içerir', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(270);
    const quiz = getCatalogQuiz('gunes-sistemi');
    expect(quiz?.title).toBe('Güneş Sistemi Bilgi Yarışması');
    expect(quiz?.questions.length).toBeGreaterThanOrEqual(5);
    expect(getCatalogQuiz('olmayan-test')).toBeNull();
  });

  test('her testin kimliği benzersiz, soruları ve seçenekleri geçerlidir', () => {
    const ids = new Set(CATALOG.map((quiz) => quiz.id));
    expect(ids.size).toBe(CATALOG.length);
    for (const quiz of CATALOG) {
      expect(quiz.title.length).toBeGreaterThan(0);
      expect(quiz.questions.length).toBeGreaterThan(0);
      for (const question of quiz.questions) {
        expect(question.options.length).toBe(4);
        expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctOptionIndex).toBeLessThan(4);
        expect(question.timeLimit).toBeGreaterThan(0);
      }
    }
  });

  test('arama ve serbest metin eşleşmesi doğru çalışır', () => {
    expect(searchCatalog('güneş').some((quiz) => quiz.id === 'gunes-sistemi')).toBe(true);
    expect(searchCatalog('').length).toBe(CATALOG.length);
    expect(findCatalogQuiz('Güneş Sistemi Bilgi Yarışması')?.id).toBe('gunes-sistemi');
    expect(findCatalogQuiz('')).toBeNull();
    expect(normalizeText('Güneş Sistemi')).toBe('gunes sistemi');
  });
});

describe('oyun ilerlemesi ayrıntıları', () => {
  test('soru süresi zorluğa göre seçilir', () => {
    expect(questionSecondsFor('easy')).toBe(20);
    expect(questionSecondsFor('medium')).toBe(15);
    expect(questionSecondsFor('hard')).toBe(12);
    expect(questionSecondsFor(null)).toBe(15);
  });

  test('tüm oyun modları kabul edilir, bilinmeyen mod tower olur', () => {
    for (const mode of ['tower', 'race', 'defense', 'station', 'volcano', 'submarine', 'ice', 'cloud', 'desert']) {
      expect(assertGameMode(mode)).toBe(mode);
    }
    expect(assertGameMode('yok')).toBe('tower');
    expect(assertGameMode(null)).toBe('tower');
  });

  test('kayıtlı basamak güvenli okunur ve sınırda kalır', () => {
    expect(readStep(null)).toBe(0);
    expect(readStep({ progress: 0.5 })).toBe(20);
    expect(readStep({ step: 999 })).toBe(40);
    expect(readStep({ step: -3 })).toBe(0);
    expect(readStep({ step: 17 })).toBe(17);
  });
});

describe('takım dağılımı ayrıntıları', () => {
  test('takım sayısı 12 oyuncuda 4 olur ve modüller sınırlı artar', () => {
    expect(teamCountFor(11)).toBe(3);
    expect(teamCountFor(12)).toBe(4);
    expect(modulesForCorrect(0)).toBe(0);
    expect(modulesForCorrect(5)).toBe(2);
    expect(modulesForCorrect(500)).toBe(24);
  });

  test('oyuncular katılım sırasına göre sırayla takımlara dağıtılır', () => {
    const players = ['p1', 'p2', 'p3', 'p4'].map((id, index) =>
      player({
        id,
        nickname: id,
        joinedAt: `2026-01-01T00:00:0${index + 1}.000Z`,
      }),
    );
    const assignment = assignTeams([...players].reverse());
    expect([0, 1, 2, 3].map((index) => assignment.get(`p${index + 1}`))).toEqual([0, 1, 2, 0]);
  });

  test('boş oyuncu listesinde kazanan takım yoktur', () => {
    const teams = buildTeams([]);
    expect(teams.length).toBe(3);
    expect(pickWinnerTeams(teams)).toEqual([]);
    expect(pickWinnerTeams(null)).toEqual([]);
  });
});

describe('karakter ve jeton ayrıntıları', () => {
  test('kendi karakteri gidiş-dönüş korunur', () => {
    const encoded = encodeCustomSkin({ shape: 'orb', hat: 'crown', color: '#2DE2FF', accent: '#0b3c5d' });
    const decoded = decodeCustomSkin(encoded);
    expect(decoded).toEqual({ shape: 'orb', hat: 'crown', color: '#2de2ff', accent: '#0b3c5d' });
    expect(getSkin(encoded).name).toBe('Kendi Karakterim');
    expect(decodeCustomSkin('custom|s:yok|h:yok|c:zzz|a:zzz')).toEqual({
      shape: 'capsule',
      hat: 'none',
      color: '#2de2ff',
      accent: '#0b3c5d',
    });
  });

  test('PNG karakter yalnızca güvenli ve kısa adresleri kabul eder', () => {
    expect(SKINS.length).toBe(175);
    expect(getSkin('bilinmeyen').id).toBe('astro');
    expect(decodePngSkin(encodePngSkin('javascript:alert(1)'))).toBeNull();
    expect(decodePngSkin(encodePngSkin('http://ornek.com/a.png'))).toBeNull();
    const longData = `data:image/png;base64,${'A'.repeat(90_000)}`;
    expect(decodePngSkin(encodePngSkin(longData))).toBeNull();
  });

  test('jeton 64 karakterdir ve bozuk jeton reddedilir', () => {
    const token = makePlayerToken('host', 's1', 'p1');
    expect(token.length).toBe(64);
    expect(verifyPlayerToken('host', 's1', 'p1', `${token}0`)).toBe(false);
    expect(verifyPlayerToken('host', 's1', 'p1', 'kisa')).toBe(false);
    expect(verifyPlayerToken('host', 's1', 'p1', 123)).toBe(false);
  });
});

describe('Maarif Modeli kataloğu', () => {
  test('en az 1 milyon soru ve 19 binden çok test üretir', () => {
    expect(MAARIF_TOPICS.length).toBeGreaterThanOrEqual(200);
    expect(MAARIF_TEST_COUNT).toBeGreaterThanOrEqual(19_000);
    expect(MAARIF_QUESTION_COUNT).toBeGreaterThanOrEqual(1_000_000);
    expect(MAARIF_QUESTION_COUNTS).toEqual([5, 10, 15, 20]);
    expect(MAARIF_QUESTION_COUNT).toBeGreaterThanOrEqual(MAARIF_TEST_COUNT * 5);
    expect(MAARIF_TESTS_PER_TOPIC * MAARIF_TOPICS.length).toBe(MAARIF_TEST_COUNT);
  });

  test('her Maarif konusunun 5, 10, 15 ve 20 soruluk geçerli testleri vardır', () => {
    const ids = new Set(MAARIF_TOPICS.map((topic) => topic.id));
    expect(ids.size).toBe(MAARIF_TOPICS.length);
    for (const topic of MAARIF_TOPICS) {
      expect(topic.name.length).toBeGreaterThan(0);
      expect(topic.subject.length).toBeGreaterThan(0);
      for (const [index, expected] of MAARIF_QUESTION_COUNTS.entries()) {
        const quiz = getMaarifQuiz(`maarif-${topic.id}-${index + 1}`);
        expect(quiz).not.toBeNull();
        expect(quiz!.questions.length).toBe(expected);
        for (const question of quiz!.questions) {
          expect(question.questionText.length).toBeGreaterThan(0);
          expect(question.options.length).toBe(4);
          expect(new Set(question.options).size).toBe(4);
          expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
          expect(question.correctOptionIndex).toBeLessThan(4);
        }
      }
    }
    expect(getMaarifQuiz('maarif-olmayan-konu-1')).toBeNull();
    expect(getMaarifQuiz('maarif-mat-kesirler-0')).toBeNull();
  }, 30_000);

  test('Maarif Modeli derslerinin tamamı katalogda kapsanır', () => {
    const subjects = new Set(MAARIF_TOPICS.map((topic) => topic.subject));
    for (const subject of [
      'Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler',
      'T.C. İnkılap Tarihi', 'Din Kültürü', 'İngilizce', 'Beden Eğitimi', 'Görsel Sanatlar',
      'Müzik', 'Teknoloji', 'Bilişim', 'Tarih', 'Coğrafya', 'Fizik', 'Kimya', 'Biyoloji',
      'Felsefe', 'Demokrasi', 'Psikoloji', 'Sosyoloji', 'Ekonomi', 'Girişimcilik',
      'Sağlık Bilgisi', 'Trafik ve İlk Yardım', 'Çevre ve Afet',
      'Almanca', 'Fransızca', 'İspanyolca',
    ]) {
      expect(subjects.has(subject)).toBe(true);
    }
  });

  test('Almanca, Fransızca ve İspanyolca 5, 10, 15, 20 soruluk testler üretir', () => {
    for (const subject of ['Almanca', 'Fransızca', 'İspanyolca']) {
      const topics = MAARIF_TOPICS.filter((topic) => topic.subject === subject);
      expect(topics.length).toBeGreaterThanOrEqual(4);
      for (const topic of topics) {
        for (const [index, expected] of MAARIF_QUESTION_COUNTS.entries()) {
          const quiz = getMaarifQuiz(`maarif-${topic.id}-${index + 1}`);
          expect(quiz).not.toBeNull();
          expect(quiz!.subject).toBe(subject);
          expect(quiz!.questions.length).toBe(expected);
          const texts = quiz!.questions.map((question) => question.questionText);
          expect(new Set(texts).size).toBe(texts.length);
          for (const question of quiz!.questions) {
            expect(question.timeLimit).toBeGreaterThanOrEqual(5);
            expect(question.timeLimit).toBeLessThanOrEqual(180);
          }
        }
      }
    }
  });

  test('beden eğitimi, müzik ve bilişim testleri 5, 10, 15, 20 soruluk üretilir', () => {
    for (const subject of ['Beden Eğitimi', 'Müzik', 'Bilişim']) {
      const topic = MAARIF_TOPICS.find((entry) => entry.subject === subject)!;
      for (const [index, expected] of MAARIF_QUESTION_COUNTS.entries()) {
        const quiz = getMaarifQuiz(`maarif-${topic.id}-${index + 1}`);
        expect(quiz).not.toBeNull();
        expect(quiz!.questions.length).toBe(expected);
        for (const question of quiz!.questions) {
          expect(question.timeLimit).toBeGreaterThanOrEqual(5);
          expect(question.timeLimit).toBeLessThanOrEqual(180);
        }
      }
    }
  });

  test('anime ve yazılım dilleri 5, 10, 15, 20 soruluk testler üretir', () => {
    for (const subject of ['Anime', 'Yazılım Dilleri']) {
      const topics = MAARIF_TOPICS.filter((topic) => topic.subject === subject);
      expect(topics.length).toBeGreaterThan(0);
      for (const topic of topics) {
        for (const [index, expected] of MAARIF_QUESTION_COUNTS.entries()) {
          const quiz = getMaarifQuiz(`maarif-${topic.id}-${index + 1}`);
          expect(quiz).not.toBeNull();
          expect(quiz!.subject).toBe(subject);
          expect(quiz!.questions.length).toBe(expected);
          for (const question of quiz!.questions) {
            expect(question.timeLimit).toBeGreaterThanOrEqual(5);
            expect(question.timeLimit).toBeLessThanOrEqual(180);
          }
        }
      }
    }
  });

  test('lise ve üniversite konuları katalogda kapsanır', () => {
    const subjects = new Set(MAARIF_TOPICS.map((topic) => topic.subject));
    for (const subject of [
      'Lise Matematik', 'Lise Fizik', 'Lise Kimya', 'Lise Biyoloji',
      'Lise Türk Dili ve Edebiyatı', 'Lise Tarih', 'Lise Coğrafya', 'Lise Felsefe',
      'Lise İngilizce', 'Lise Bilgisayar',
      'Üniversite Matematik', 'Üniversite Fizik', 'Üniversite Kimya', 'Üniversite Biyoloji',
      'Üniversite Hukuk', 'Üniversite Ekonomi', 'Üniversite Psikoloji', 'Üniversite Mühendislik',
      'Üniversite Tıp', 'Üniversite Bilgisayar',
      'Basit Bilgi',
    ]) {
      expect(subjects.has(subject)).toBe(true);
    }
    expect(searchMaarifSummaries({ query: 'lise', limit: 5 }).total).toBeGreaterThan(0);
    expect(searchMaarifSummaries({ query: 'üniversite', limit: 5 }).total).toBeGreaterThan(0);
  });

  test('Maarif kataloğu aranır ve sayfalanır', () => {
    const all = searchMaarifSummaries({ limit: 10 });
    expect(all.quizzes.length).toBe(10);
    expect(all.total).toBe(MAARIF_TEST_COUNT);
    const found = searchMaarifSummaries({ query: 'psikoloji', limit: 5 });
    expect(found.total).toBeGreaterThan(0);
    expect(found.quizzes[0].subject).toBe('Psikoloji');
    const math = searchMaarifSummaries({ subject: 'Matematik', limit: 5 });
    expect(math.total).toBeGreaterThan(0);
    expect(math.quizzes.every((quiz) => quiz.subject === 'Matematik')).toBe(true);
  });
});

describe('soru görselleri', () => {
  test('soruların yaklaşık %45’i deterministik görsel alır', () => {
    let withImage = 0;
    const total = 2000;
    for (let index = 0; index < total; index += 1) {
      const visual = visualForQuestion(`gorsel-test-${index}`, 'Bir soru metni', 'Genel Kültür');
      if (visual) withImage += 1;
      expect(visualForQuestion(`gorsel-test-${index}`, 'Bir soru metni', 'Genel Kültür')).toBe(visual);
    }
    expect(VISUAL_RATE).toBe(45);
    expect(withImage / total).toBeGreaterThan(0.38);
    expect(withImage / total).toBeLessThan(0.52);
  });

  test('görsel adresleri yerel ve dosya tabanlı katalogda görsel vardır', () => {
    const imageQuestions = CATALOG.flatMap((quiz) => quiz.questions).filter((question) => question.imageUrl);
    expect(imageQuestions.length).toBeGreaterThan(200);
    for (const question of imageQuestions) {
      expect(question.imageUrl!.startsWith('/soru-gorselleri/')).toBe(true);
    }
    const visualQuiz = getCatalogQuiz('gorsel-hayvanlar');
    expect(visualQuiz?.questions[0]?.imageUrl).toBe('/soru-gorselleri/hayvan-aslan.jpg');
    expect(getCatalogQuiz('gorsel-sekiller')?.questions.length).toBe(8);
  });

  test('hesap sorularına rastgele tema görseli eklenmez', () => {
    const calcTexts = [
      '14 + 27 kaçtır?',
      '84 – 39 kaçtır?',
      '12 × 8 kaçtır?',
      '144 ÷ 12 kaçtır?',
      '200 sayısının %25’i kaçtır?',
      'f(x) = 2x + 1 ise f(3) kaçtır?',
      'Kısa kenarı 12 cm, uzun kenarı 18 cm olan dikdörtgenin alanı kaç cm² olur?',
    ];
    for (const text of calcTexts) {
      expect(isCalculationQuestion(text)).toBe(true);
      for (let index = 0; index < 60; index += 1) {
        expect(visualForQuestion(`hesap-${index}`, text, 'Matematik')).toBeNull();
      }
    }
    expect(isCalculationQuestion('Türkiye’nin başkenti hangi ildir?')).toBe(false);
    expect(isCalculationQuestion('İkinci Dünya Savaşı hangi yıllar arasında yaşanmıştır?')).toBe(false);
    // Hesap sorusu görsel alırsa bu yalnızca soruyla ilgili anahtar sözcük eşleşmesidir.
    const calcImages = CATALOG.flatMap((quiz) => quiz.questions).filter(
      (question) => question.imageUrl && isCalculationQuestion(question.questionText),
    );
    for (const question of calcImages) {
      expect(question.imageUrl).toBe(keywordVisual(question.questionText));
    }
  });

  test('ergenlik, genetik, bağışıklık, duyu organları ve hormon testleri katalogdadır', () => {
    const expected: Record<string, string> = {
      'biyoloji-ergenlik-sagligi': 'Biyoloji',
      'biyoloji-genetik-temeller': 'Biyoloji',
      'biyoloji-bagisiklik': 'Biyoloji',
      'biyoloji-duyu-organlari': 'Biyoloji',
      'biyoloji-hormonlar': 'Biyoloji',
    };
    for (const [id, subject] of Object.entries(expected)) {
      const quiz = getCatalogQuiz(id);
      expect(quiz).not.toBeNull();
      expect(quiz!.subject).toBe(subject);
      expect(quiz!.questions.length).toBeGreaterThanOrEqual(8);
    }
    for (const topicId of ['biyo-ergenlik', 'biyo-genetik', 'biyo-bagisiklik', 'biyo-duyu', 'biyo-hormonlar']) {
      expect(MAARIF_TOPICS.some((topic) => topic.id === topicId)).toBe(true);
    }
  });

  test('anime, yazılım dilleri ve genel kültür testleri katalogdadır', () => {
    const expected: Record<string, string> = {
      'anime-death-note': 'Anime',
      'anime-jujutsu-kaisen': 'Anime',
      'anime-attack-on-titan': 'Anime',
      'yazilim-dilleri-temel': 'Yazılım Dilleri',
      'genel-kultur-karisik': 'Genel Kültür',
    };
    for (const [id, subject] of Object.entries(expected)) {
      const quiz = getCatalogQuiz(id);
      expect(quiz).not.toBeNull();
      expect(quiz!.subject).toBe(subject);
      expect(quiz!.questions.length).toBeGreaterThanOrEqual(5);
      for (const question of quiz!.questions) {
        expect(question.timeLimit).toBeGreaterThanOrEqual(5);
        expect(question.timeLimit).toBeLessThanOrEqual(180);
      }
    }
  });

  test('günlük seri aynı gün artmaz, ertesi gün artar, ara verince sıfırlanır', () => {
    expect(localDateKey(new Date(2026, 11, 29))).toBe('2026-12-29');
    const first = nextDailyStreak(null, '2026-12-29');
    expect(first).toEqual({ lastDate: '2026-12-29', streak: 1 });
    expect(nextDailyStreak(first, '2026-12-29')).toEqual({ lastDate: '2026-12-29', streak: 1 });
    expect(nextDailyStreak(first, '2026-12-30')).toEqual({ lastDate: '2026-12-30', streak: 2 });
    expect(nextDailyStreak({ lastDate: '2026-12-30', streak: 2 }, '2027-01-01')).toEqual({
      lastDate: '2027-01-01',
      streak: 1,
    });
  });

  test('günün sorusu deterministiktir ve seçenekleri geçerlidir', () => {
    expect(DAILY_QUESTIONS.length).toBeGreaterThanOrEqual(10);
    for (let day = 1; day <= 28; day += 1) {
      const key = `2026-12-${String(day).padStart(2, '0')}`;
      const question = dailyQuestionFor(key);
      expect(question).toBe(dailyQuestionFor(key));
      expect(dailyQuestionIndex(key)).toBeGreaterThanOrEqual(0);
      expect(dailyQuestionIndex(key)).toBeLessThan(DAILY_QUESTIONS.length);
      expect(question.options.length).toBe(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctOptionIndex).toBeLessThan(4);
      expect(question.fact.length).toBeGreaterThan(0);
    }
  });

  test('yeni dil, beden eğitimi ve müzik testleri katalogdadır', () => {
    const ids = [
      'almanca-gunluk-ifadeler',
      'fransizca-gunluk-ifadeler',
      'ispanyolca-gunluk-ifadeler',
      'beden-egitimi-hentbol',
      'muzik-muzik-turleri',
    ];
    for (const id of ids) {
      const quiz = getCatalogQuiz(id);
      expect(quiz).not.toBeNull();
      expect(quiz!.questions.length).toBeGreaterThanOrEqual(5);
      for (const question of quiz!.questions) {
        expect(question.timeLimit).toBeGreaterThanOrEqual(5);
        expect(question.timeLimit).toBeLessThanOrEqual(180);
      }
    }
  });

  test('telif hakları ve bilişim hukuku testleri katalogdadır', () => {
    const ids = [
      'bilisim-telif-haklari',
      'bilisim-acik-kaynak-lisanslar',
      'bilisim-dijital-etik',
      'bilisim-fikri-mulkiyet',
      'bilisim-bilisim-hukuku',
      'bilisim-yazilim-korsanligi',
      'bilisim-e-ticaret-guvenligi',
      'bilisim-yapay-zeka-etigi',
      'bilisim-veri-okuryazarligi',
      'bilisim-siber-zorbalik',
    ];
    for (const id of ids) {
      const quiz = getCatalogQuiz(id);
      expect(quiz?.subject).toBe('Bilişim');
      expect(quiz?.questions.length).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('soru süresi analizi', () => {
  test('aynı zorluktaki farklı sorular farklı süre alır', () => {
    const easyShort = analyzeQuestionTime({
      text: 'Türkiye’nin başkenti hangi ildir?',
      options: ['Ankara', 'İstanbul', 'İzmir', 'Bursa'],
      difficulty: 'easy',
      subject: 'Sosyal Bilgiler',
    });
    const easyLong = analyzeQuestionTime({
      text: 'Bir sınıfta öğrenciler her gün düzenli olarak kitap okumakta ve okudukları kitapları arkadaşlarına anlatmaktadır. Bu davranışın öğrencilere kazandırdığı en önemli özellik hangisidir?',
      options: ['Okuma alışkanlığı kazanmak', 'Hızlı yazı yazmak', 'Yüksek sesle konuşmak', 'Ezber yapmak'],
      difficulty: 'easy',
      subject: 'Türkçe',
    });
    expect(easyShort).not.toBe(easyLong);
    expect(easyLong).toBeGreaterThan(easyShort);

    const hardNumeric = analyzeQuestionTime({
      text: 'Kısa kenarı 12 cm, uzun kenarı 18 cm olan dikdörtgenin alanı 3 katına çıkarılırsa yeni alan kaç cm² olur?',
      options: ['648', '216', '432', '324'],
      difficulty: 'hard',
      subject: 'Matematik',
    });
    expect(hardNumeric).toBeGreaterThan(easyShort);
  });

  test('süre 5-180 saniye aralığında kalır ve katalogda çeşitlilik vardır', () => {
    expect(analyzeQuestionTime({ text: '', options: [], difficulty: 'easy' })).toBeGreaterThanOrEqual(5);
    const longText = Array.from({ length: 300 }, () => 'değerlendirme').join(' ');
    const longTime = analyzeQuestionTime({ text: longText, options: ['a', 'b', 'c', 'd'], difficulty: 'hard' });
    expect(longTime).toBeLessThanOrEqual(180);
    expect(longTime).toBeGreaterThanOrEqual(5);
    expect(questionTimeLimitFor({ timeLimit: 300 }, 15)).toBe(180);
    expect(questionTimeLimitFor({ timeLimit: 1 }, 15)).toBe(5);
    expect(questionTimeLimitFor(null, 15)).toBe(15);

    const times = CATALOG.flatMap((quiz) => quiz.questions.map((question) => question.timeLimit));
    expect(times.every((time) => time >= 5 && time <= 180)).toBe(true);
    expect(new Set(times).size).toBeGreaterThan(15);

    const sampleTimes = MAARIF_TOPICS.slice(0, 25).map(
      (topic) => getMaarifQuiz(`maarif-${topic.id}-1`)!.questions[0].timeLimit,
    );
    expect(sampleTimes.every((time) => time >= 5 && time <= 180)).toBe(true);
    expect(new Set(sampleTimes).size).toBeGreaterThan(3);
  });
});

describe('uygunsuz kelime filtresi', () => {
  test('argo, küfür ve yazım oyunlarını yakalar', () => {
    const blocked = [
      'siktir', 'orospu', 'yarrak', 'amk', 'oç', 'salak', 'göt',
      's.i.k', 's i k', 'siiiiktir', 'orooospu', 'FUCK', 'sh1t', 'b!tch', 'p0rn0',
      'orospu çocuğu', 'siktir git', 'fucking', 'bitch',
      'siktim', 'sikiyorum', 'yavşağım', 'salaklar', 'amına', 'götü',
    ];
    for (const text of blocked) expect(containsProfanity(text)).toBe(true);
    expect(hasOffensiveName('siktir')).toBe(true);
  });

  test('masum kelimeleri ve cümleleri engellemez', () => {
    const allowed = [
      'I am fine, thank you', 'yaparak öğrenme', 'Yumurtlayarak çoğalan kuşlar',
      'Yagami Light', 'İstiklal Marşı\'nın bestecisi', 'yaparak yaşayarak',
      'kayarak gelen çığ', 'penisilin antibiyotiktir', 'brainfuck', 'sekstet', '',
      'I got it, nice picture', 'Amina',
    ];
    for (const text of allowed) expect(containsProfanity(text)).toBe(false);
    expect(hasOffensiveName('Zeynep42')).toBe(false);
  });

  test('maskProfanity uygunsuz kelimeyi gizler, temiz metne dokunmaz', () => {
    expect(maskProfanity('Merhaba arkadaşlar')).toBe('Merhaba arkadaşlar');
    expect(maskProfanity('siktir git')).not.toContain('siktir');
    expect(maskProfanity('s i k')).toBe('***');
  });

  test('üreme ve embriyo testlerinde argo veya uygunsuz kelime yoktur', () => {
    const dir = join(process.cwd(), 'data', 'quizler');
    const slang = /vajina|vulva|penis|sikiş|orospu|yarrak|amcık|porno|tecavüz|argo|küfür|hakaret/i;
    const files = readdirSync(dir).filter(
      (name) => name.endsWith('.json') && /(ureme|embriyo)/.test(name),
    );
    expect(files.length).toBeGreaterThanOrEqual(7);
    for (const file of files) {
      const quiz = JSON.parse(readFileSync(join(dir, file), 'utf8')) as {
        questions: string[][];
      };
      for (const row of quiz.questions) {
        const joined = row.join(' | ');
        expect(containsProfanity(joined)).toBe(false);
        expect(slang.test(joined)).toBe(false);
      }
    }
  });
});

describe('dil desteği', () => {
  test('en az 25 yaygın dil desteklenir', () => {
    expect(LANG_CODES.length).toBeGreaterThanOrEqual(25);
    for (const code of ['tr', 'en', 'de', 'fr', 'es', 'pt', 'ru', 'ar', 'zh', 'ja', 'ko', 'hi', 'id']) {
      expect(LANG_CODES).toContain(code as (typeof LANG_CODES)[number]);
    }
    for (const code of LANG_CODES) {
      expect(LANG_LABELS[code].length).toBeGreaterThan(0);
      expect(isLang(code)).toBe(true);
    }
    expect(isLang('xx')).toBe(false);
    expect(isLang(null)).toBe(false);
    expect(RTL_LANGS).toContain('ar');
    expect(RTL_LANGS).toContain('he');
  });

  test('yeni dillerde ayarlar, katılım ve lobi anahtarları tam çevrilidir', () => {
    for (const code of LANG_CODES) {
      if (code === 'tr' || code === 'en' || code === 'de') continue;
      const dict = LOCALE_EXTRAS[code];
      expect(dict).toBeDefined();
      for (const key of EXTRA_KEYS) {
        expect(dict?.[key]?.length ?? 0).toBeGreaterThan(0);
      }
    }
  });
});
