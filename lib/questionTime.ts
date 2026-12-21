/**
 * Soru başına süre analizi.
 *
 * Süre sabit bir kalıptan gelmez. Her sorunun:
 *  - zorluk derecesi,
 *  - metin ve seçenek uzunluğu (okuma yükü),
 *  - sayı, işlem ve çok adımlı anlatım (hesaplama yükü),
 *  - yorum/karşılaştırma isteyen ifadeler,
 *  - dersin yapısı ve görsel varlığı
 * ayrı ayrı değerlendirilir. Aynı zorluktaki iki soru farklı süre alır.
 *
 * Sonuç deterministiktir: aynı soru her zaman aynı süreyi alır.
 */

export const QUESTION_TIME_MIN = 5;
export const QUESTION_TIME_MAX = 180;

export interface QuestionTimeInput {
  text: string;
  options: string[];
  difficulty?: string | null;
  subject?: string | null;
  imageUrl?: string | null;
}

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function clampTime(value: number): number {
  return Math.max(QUESTION_TIME_MIN, Math.min(QUESTION_TIME_MAX, Math.round(value)));
}

export function analyzeQuestionTime(input: QuestionTimeInput): number {
  const text = (input.text ?? '').trim();
  const options = (input.options ?? []).map((option) => String(option ?? '').trim());
  const difficulty = input.difficulty === 'easy' || input.difficulty === 'hard' ? input.difficulty : 'medium';
  const subject = (input.subject ?? '').toLocaleLowerCase('tr-TR');

  const words = wordCount(text);
  const optionWords = options.reduce((sum, option) => sum + wordCount(option), 0);
  const maxOptionWords = options.reduce((max, option) => Math.max(max, wordCount(option)), 0);

  // 1) Temel süre + zorluk payı.
  let seconds = 6;
  seconds += difficulty === 'easy' ? 3 : difficulty === 'hard' ? 14 : 7;

  // 2) Okuma yükü: soru metni ve seçenekler.
  seconds += words / 2.7;
  seconds += optionWords / 6.5;
  if (words > 16) seconds += (words - 16) * 0.55;
  if (maxOptionWords > 2) seconds += (maxOptionWords - 2) * 1.3;

  // 3) Hesaplama yükü: sayılar ve işlem ifadeleri.
  const numbers = text.match(/\d+(?:[.,]\d+)?/g) ?? [];
  const operators = text.match(/[+\-×÷*/=^%√∫]|(?:\b(?:kaç|hesapla|bulunuz|toplam|fark|çarp|böl|yüzde|oran|denklem|eşitsizlik|türev|integral|limit)\b)/gi) ?? [];
  seconds += numbers.length * 1.7;
  seconds += operators.length * 2.4;

  // 4) Çok adımlı sorular.
  const steps = text.match(/[.;:]|\b(?:ise|sonra|buna göre|önce|ardından)\b/gi) ?? [];
  seconds += steps.length * 2.6;

  // 5) Yorum, karşılaştırma ve dikkat isteyen sorular.
  const reasoning = text.match(/\b(?:neden|niçin|yorum|yorumla|karşılaştır|sırala|çıkarım|analiz|değerlendir|farkı|benzerlik|ilişki|kanıt|hangisi doğru|değildir|olamaz)\b/gi) ?? [];
  seconds += reasoning.length * 4.2;

  // 6) Derse özgü ağırlık.
  if (/(matematik|fizik|kimya)/.test(subject) && (numbers.length >= 2 || operators.length > 0)) {
    seconds += 5 + Math.min(10, numbers.length * 1.2);
  }
  if (/(felsefe|edebiyat|tarih|din|coğrafya|sosyal|türkçe|medya)/.test(subject) && words >= 10) {
    seconds += 4;
  }
  if (input.imageUrl) seconds += 6;

  // 7) Bilgi yoğunluğu: uzun ve çok seçenekli sorular daha çok düşünme ister.
  if (difficulty === 'hard' && words >= 20) seconds += 8;
  if (numbers.length >= 3 && operators.length >= 3) seconds += 10;

  // 8) Deterministik kişisel fark: aynı zorluktaki sorular aynı süreyi almasın.
  const variation = hashString(`${text}|${options.join('|')}|${difficulty}|${subject}`);
  seconds += (variation % 13) - 5; // -5 .. +7 saniye

  return clampTime(seconds);
}
