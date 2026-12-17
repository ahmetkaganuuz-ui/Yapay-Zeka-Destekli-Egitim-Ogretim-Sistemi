/**
 * Uygunsuz takma ad / görünen ad filtresi.
 * Küfür, hakaret ve cinsel içerikli kelimeleri yakalar; yazım oyunlarını
 * (büyük harf, tekrar eden harf, leet rakamları, araya nokta koyma) da çözer.
 */

// 4+ harfli kelimeler: kelime içinde geçse de yakalanır.
const LONG_WORDS = [
  'orospu', 'pezevenk', 'kaltak', 'sürtük', 'siktir', 'sikeyim', 'sikik', 'sikim', 'yarrak', 'yarak',
  'amcık', 'amcik', 'gavat', 'kerhane', 'kahpe', 'götveren', 'gotveren', 'şerefsiz', 'serefsiz',
  'namussuz', 'dangalak', 'embesil', 'gerizekalı', 'gerizekali', 'yavşak', 'yavsak', 'puşt', 'pust',
  'kancık', 'kancik', 'hıyar', 'hiyar', 'siktirik', 'oçocuğu', 'orospuçocuğu',
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'bastard', 'whore', 'slut', 'nigger', 'faggot',
  'pussy', 'penis', 'vagina', 'porn', 'porno', 'retard', 'idiot', 'moron', 'stupid', 'sex',
];

// 2-3 harfli kelimeler: yalnızca tek başına (boşluk/nokta ile ayrılmış) yazılınca yakalanır.
const SHORT_WORDS = ['am', 'amk', 'aq', 'mk', 'oç', 'oc', 'piç', 'pic', 'sik', 'göt', 'got', 'mal', 'salak', 'aptal'];

const LEET: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g',
  '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't',
};

function normalize(raw: string): string {
  let text = raw.toLocaleLowerCase('tr-TR').replace(/İ/g, 'i̇');
  text = text.replace(/[0-9@$!|+]/g, (ch) => LEET[ch] ?? ch);
  // Tekrar eden harfleri teke indir: "siiikk" -> "sik"
  text = text.replace(/(.)\1+/g, '$1');
  // Harf ve rakam dışını boşluğa çevir: "s.i.k" -> "s i k"
  text = text.replace(/[^a-zçğıöşü\s]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

export function hasOffensiveName(raw: string): boolean {
  const normalized = normalize(raw);
  if (!normalized) return false;

  // Tek harflerle ayrılmış yazımı birleştir: "s i k" -> "sik"
  // (regex lookbehind kullanmadan; eski Safari sürümlerinde de çalışsın)
  const parts: string[] = [];
  let buffer = '';
  for (const token of normalized.split(' ')) {
    if (token.length === 1) {
      buffer += token;
      continue;
    }
    if (buffer) {
      parts.push(buffer);
      buffer = '';
    }
    parts.push(token);
  }
  if (buffer) parts.push(buffer);

  const tokens = parts;
  const compact = parts.join('');

  for (const word of SHORT_WORDS) {
    if (tokens.includes(word)) return true;
  }
  for (const word of LONG_WORDS) {
    if (tokens.some((token) => token.includes(word))) return true;
    if (compact.includes(word)) return true;
  }
  return false;
}

export function isNameAllowed(raw: string): boolean {
  return !hasOffensiveName(raw);
}
