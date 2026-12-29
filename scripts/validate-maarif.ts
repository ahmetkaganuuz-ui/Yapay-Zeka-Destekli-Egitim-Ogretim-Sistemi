#!/usr/bin/env bun
/**
 * Maarif Modeli sanal kataloğu doğrulaması:
 *  - her konu benzersiz ve ders/ünite adı dolu mu
 *  - her konu 5, 10, 15 ve 20 soruluk geçerli testler üretiyor mu
 *  - toplam soru sayısı en az 1.000.000 mu
 *  - Maarif Modeli derslerinin tamamı kapsanıyor mu
 */
import { MAARIF_TOPICS } from '../lib/maarifTopics';
import {
  MAARIF_QUESTION_COUNTS,
  MAARIF_QUESTION_COUNT,
  MAARIF_TEST_COUNT,
  MAARIF_TESTS_PER_TOPIC,
  getMaarifQuiz,
  maarifQuestionCountForTest,
} from '../lib/maarifCatalog';

const errors: string[] = [];
const requiredSubjects = [
  'Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi', 'Din Kültürü', 'İngilizce', 'Beden Eğitimi', 'Görsel Sanatlar',
  'Müzik', 'Teknoloji', 'Bilişim', 'Tarih', 'Coğrafya', 'Fizik', 'Kimya', 'Biyoloji',
  'Felsefe', 'Demokrasi', 'Psikoloji', 'Sosyoloji', 'Ekonomi', 'Girişimcilik',
  'Sağlık Bilgisi', 'Trafik ve İlk Yardım', 'Çevre ve Afet',
  'Almanca', 'Fransızca', 'İspanyolca', 'Anime', 'Yazılım Dilleri',
];
const requiredLiseSubjects = [
  'Lise Matematik', 'Lise Fizik', 'Lise Kimya', 'Lise Biyoloji',
  'Lise Türk Dili ve Edebiyatı', 'Lise Tarih', 'Lise Coğrafya', 'Lise Felsefe',
  'Lise İngilizce', 'Lise Bilgisayar',
];
const requiredBasitSubjects = ['Basit Bilgi'];
const requiredUniversiteSubjects = [
  'Üniversite Matematik', 'Üniversite Fizik', 'Üniversite Kimya', 'Üniversite Biyoloji',
  'Üniversite Hukuk', 'Üniversite Ekonomi', 'Üniversite Psikoloji', 'Üniversite Mühendislik',
  'Üniversite Tıp', 'Üniversite Bilgisayar',
];

const ids = new Set<string>();
const subjectCounts = new Map<string, number>();

for (const topic of MAARIF_TOPICS) {
  if (ids.has(topic.id)) errors.push(`konu kimliği tekrar ediyor: ${topic.id}`);
  ids.add(topic.id);
  if (!topic.name.trim()) errors.push(`${topic.id}: konu adı boş`);
  if (!topic.subject.trim()) errors.push(`${topic.id}: ders adı boş`);
  subjectCounts.set(topic.subject, (subjectCounts.get(topic.subject) ?? 0) + 1);

  for (const testNo of [1, 2, 3, 4, 5, MAARIF_TESTS_PER_TOPIC]) {
    const quiz = getMaarifQuiz(`maarif-${topic.id}-${testNo}`);
    if (!quiz) {
      errors.push(`${topic.id}: test ${testNo} üretilemedi`);
      continue;
    }
    const expected = maarifQuestionCountForTest(testNo);
    if (quiz.questions.length !== expected) {
      errors.push(`${topic.id}: test ${testNo} ${expected} soru değil (${quiz.questions.length})`);
    }
    quiz.questions.forEach((question, index) => {
      const label = `${topic.id} #${testNo}.${index + 1}`;
      if (!question.questionText.trim()) errors.push(`${label}: soru metni boş`);
      if (question.options.length !== 4) errors.push(`${label}: 4 seçenek yok`);
      if (new Set(question.options).size !== 4) errors.push(`${label}: seçenekler tekrar ediyor`);
      if (question.correctOptionIndex < 0 || question.correctOptionIndex >= 4) {
        errors.push(`${label}: doğru cevap indeksi geçersiz`);
      }
    });
  }
}

for (const subject of requiredSubjects) {
  if (!subjectCounts.has(subject)) errors.push(`Maarif dersi eksik: ${subject}`);
}
for (const subject of requiredLiseSubjects) {
  if (!subjectCounts.has(subject)) errors.push(`Lise dersi eksik: ${subject}`);
}
for (const subject of requiredBasitSubjects) {
  if (!subjectCounts.has(subject)) errors.push(`Basit bilgi dersi eksik: ${subject}`);
}
for (const subject of requiredUniversiteSubjects) {
  if (!subjectCounts.has(subject)) errors.push(`Üniversite dersi eksik: ${subject}`);
}

if (MAARIF_QUESTION_COUNT < 1_000_000) {
  errors.push(`toplam soru 1.000.000'dan az: ${MAARIF_QUESTION_COUNT}`);
}
if (MAARIF_TEST_COUNT < 19_000) {
  errors.push(`toplam test 19.000'den az: ${MAARIF_TEST_COUNT}`);
}

if (errors.length > 0) {
  console.error(`✖ ${errors.length} hata bulundu:`);
  for (const error of errors.slice(0, 40)) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(
  `✓ ${MAARIF_TOPICS.length} konu, ${MAARIF_TEST_COUNT.toLocaleString('tr-TR')} test, ` +
    `${MAARIF_QUESTION_COUNT.toLocaleString('tr-TR')} soru ` +
    `(test başına ${MAARIF_QUESTION_COUNTS.join(', ')} soru).`,
);
for (const [subject, count] of [...subjectCounts.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${subject.padEnd(24)} ${count} konu`);
}
