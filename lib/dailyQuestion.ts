/**
 * Günün sorusu: her gün aynı soru, ertesi gün yenisini gösterir.
 * Soru seçimi gün anahtarından (YYYY-MM-DD) deterministik türetilir.
 */

export interface DailyQuestionItem {
  text: string;
  options: string[];
  correctOptionIndex: number;
  fact: string;
}

export const DAILY_QUESTIONS: DailyQuestionItem[] = [
  {
    text: 'Dünyanın en büyük okyanusu hangisidir?',
    options: ['Pasifik Okyanusu', 'Atlas Okyanusu', 'Hint Okyanusu', 'Arktik Okyanusu'],
    correctOptionIndex: 0,
    fact: 'Pasifik Okyanusu, tüm kara parçalarının toplamından daha geniştir.',
  },
  {
    text: 'Bir ışık yılı neyin birimidir?',
    options: ['Uzaklık', 'Zaman', 'Hız', 'Kütle'],
    correctOptionIndex: 0,
    fact: 'Işık bir yılda yaklaşık 9,46 trilyon kilometre yol alır.',
  },
  {
    text: 'Su deniz seviyesinde kaç derecede kaynar?',
    options: ['100 °C', '90 °C', '110 °C', '80 °C'],
    correctOptionIndex: 0,
    fact: 'Yükseklik arttıkça hava basıncı düşer ve su daha düşük sıcaklıkta kaynar.',
  },
  {
    text: 'Türkiye’nin en uzun nehri hangisidir?',
    options: ['Kızılırmak', 'Fırat', 'Sakarya', 'Dicle'],
    correctOptionIndex: 0,
    fact: 'Kızılırmak yaklaşık 1.355 kilometre uzunluğundadır.',
  },
  {
    text: 'İnsan vücudunda kanı pompalayan organ hangisidir?',
    options: ['Kalp', 'Akciğer', 'Böbrek', 'Karaciğer'],
    correctOptionIndex: 0,
    fact: 'Yetişkin bir kalp dakikada yaklaşık 60-80 kez atar.',
  },
  {
    text: 'Fibonacci dizisinde 1, 1, 2, 3, 5, 8 dizisinden sonra hangi sayı gelir?',
    options: ['13', '11', '12', '10'],
    correctOptionIndex: 0,
    fact: 'Her sayı kendinden önceki iki sayının toplamıdır: 5 + 8 = 13.',
  },
  {
    text: 'Mona Lisa tablosunun ressamı kimdir?',
    options: ['Leonardo da Vinci', 'Michelangelo', 'Van Gogh', 'Picasso'],
    correctOptionIndex: 0,
    fact: 'Mona Lisa, Paris’teki Louvre Müzesi’nde sergilenir.',
  },
  {
    text: 'Bilgisayarda “CPU” neyin kısaltmasıdır?',
    options: ['Merkezi işlem birimi', 'Ekran kartı', 'Sabit disk', 'Güç kaynağı'],
    correctOptionIndex: 0,
    fact: 'CPU, komutları yorumlar ve hesaplamaları yapar.',
  },
  {
    text: 'Bir üçgenin iç açılarının toplamı kaç derecedir?',
    options: ['180', '90', '270', '360'],
    correctOptionIndex: 0,
    fact: 'Üçgenin iç açıları her zaman 180 dereceye tamamlanır.',
  },
  {
    text: 'Yazıyı ilk kullanan uygarlık hangisidir?',
    options: ['Sümerler', 'Mısırlılar', 'Romalılar', 'Yunanlılar'],
    correctOptionIndex: 0,
    fact: 'Sümerler çivi yazısını MÖ 3200 civarında kullanmaya başladı.',
  },
  {
    text: 'Güneş Sistemi’nin en büyük gezegeni hangisidir?',
    options: ['Jüpiter', 'Satürn', 'Dünya', 'Neptün'],
    correctOptionIndex: 0,
    fact: 'Jüpiter’in içine yaklaşık 1.300 Dünya sığabilir.',
  },
  {
    text: 'Bir yılda kaç hafta vardır?',
    options: ['52', '48', '50', '56'],
    correctOptionIndex: 0,
    fact: 'Bir yıl 365 gün olduğu için 52 hafta ve 1 gün artar.',
  },
];

/** Gün anahtarından deterministik soru indeksi seçer. */
export function dailyQuestionIndex(dateKey: string): number {
  let hash = 0;
  for (let index = 0; index < dateKey.length; index += 1) {
    hash = (Math.imul(hash, 31) + dateKey.charCodeAt(index)) >>> 0;
  }
  return hash % DAILY_QUESTIONS.length;
}

/** Gün anahtarından sayısal tohum üretir (seçenek karıştırma için). */
function dateSeed(dateKey: string): number {
  let hash = 2166136261;
  for (let index = 0; index < dateKey.length; index += 1) {
    hash = Math.imul(hash ^ dateKey.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

/** Gün anahtarına göre seçenekleri deterministik karıştırır; doğru cevap hep ilk sırada olmaz. */
function shuffleOptions(base: DailyQuestionItem, dateKey: string): DailyQuestionItem {
  const order = base.options.map((_, index) => index);
  let seed = dateSeed(dateKey);
  for (let i = order.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    ...base,
    options: order.map((index) => base.options[index]),
    correctOptionIndex: order.indexOf(base.correctOptionIndex),
  };
}

const dailyCache = new Map<string, DailyQuestionItem>();

/** Günün sorusunu döndürür. Aynı gün her çağrıda aynı nesne ve aynı seçenek sırası gelir. */
export function dailyQuestionFor(dateKey: string): DailyQuestionItem {
  const cached = dailyCache.get(dateKey);
  if (cached) return cached;
  const question = shuffleOptions(DAILY_QUESTIONS[dailyQuestionIndex(dateKey)], dateKey);
  dailyCache.set(dateKey, question);
  return question;
}
