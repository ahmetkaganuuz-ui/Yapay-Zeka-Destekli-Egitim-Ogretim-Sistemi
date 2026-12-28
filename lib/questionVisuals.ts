/**
 * Soru görselleri.
 *
 * Katalogdaki soruların yaklaşık %45'ine deterministik seçimle bir görsel
 * eklenir. Görsel önce soru metnindeki anahtar sözcükle eşleşen resimden,
 * yoksa dersin tema görselinden seçilir. Aynı soru her zaman aynı görseli alır.
 */

export const VISUAL_RATE = 45;

export interface VisualAsset {
  url: string;
  keywords: string[];
}

export const VISUAL_ASSETS: VisualAsset[] = [
  { url: '/soru-gorselleri/hayvan-aslan.jpg', keywords: ['aslan'] },
  { url: '/soru-gorselleri/hayvan-fil.jpg', keywords: ['fil'] },
  { url: '/soru-gorselleri/hayvan-yunus.jpg', keywords: ['yunus'] },
  { url: '/soru-gorselleri/hayvan-penguen.jpg', keywords: ['penguen'] },
  { url: '/soru-gorselleri/hayvan-kartal.jpg', keywords: ['kartal'] },
  { url: '/soru-gorselleri/hayvan-timsah.jpg', keywords: ['timsah'] },
  { url: '/soru-gorselleri/meyve-elma.jpg', keywords: ['elma'] },
  { url: '/soru-gorselleri/meyve-muz.jpg', keywords: ['muz'] },
  { url: '/soru-gorselleri/tasit-gemi.jpg', keywords: ['gemi'] },
  { url: '/soru-gorselleri/tasit-ucak.jpg', keywords: ['ucak'] },
  { url: '/soru-gorselleri/sekil-ucgen.svg', keywords: ['ucgen'] },
  { url: '/soru-gorselleri/sekil-kare.svg', keywords: ['kare'] },
  { url: '/soru-gorselleri/sekil-daire.svg', keywords: ['daire'] },
  { url: '/soru-gorselleri/sekil-dikdortgen.svg', keywords: ['dikdortgen'] },
  { url: '/soru-gorselleri/sekil-besgen.svg', keywords: ['besgen'] },
  { url: '/soru-gorselleri/sekil-altigen.svg', keywords: ['altigen'] },
];

function normalize(text: string): string {
  return text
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

/** Deterministik karma (FNV-1a). */
export function visualHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  return (h >>> 0) % 100000;
}

/** Derse göre tema görseli. */
export function themeVisual(subject: string): string {
  const s = normalize(subject);
  if (/(astronomi|uzay|fizik|kuantum)/.test(s)) return '/soru-gorselleri/tema-uzay.jpg';
  if (/(cografya|cevre|afet|iklim|doga|biyoloji|tip|saglik|fen|hayat|basit|beslenme)/.test(s)) {
    return '/soru-gorselleri/tema-doga.svg';
  }
  if (/(tarih|edebiyat|turkce|turk dili|inkilap|felsefe|din|hukuk|sosyal|demokrasi|psikoloji|sosyoloji|ekonomi|girisimcilik|medya|kariyer|gorsel sanat|muzik|oyun)/.test(s)) {
    return '/soru-gorselleri/tema-kitap.svg';
  }
  return '/soru-gorselleri/tema-bilim.svg';
}

/** Soru metnindeki anahtar sözcüğe uyan görseli döndürür. */
export function keywordVisual(text: string): string | null {
  const tokens = new Set(normalize(text).split(' ').filter(Boolean));
  for (const asset of VISUAL_ASSETS) {
    if (asset.keywords.some((keyword) => tokens.has(keyword))) return asset.url;
  }
  return null;
}

/** Soruların %45'ine görsel seçer; bu oranın dışındaki sorular null alır. */
export function visualForQuestion(seed: string, text: string, subject: string): string | null {
  if (visualHash(seed) % 100 >= VISUAL_RATE) return null;
  return keywordVisual(text) ?? themeVisual(subject);
}
