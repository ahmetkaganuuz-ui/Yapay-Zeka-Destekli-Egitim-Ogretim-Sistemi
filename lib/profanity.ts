/**
 * Sohbet ve ad filtresi için ortak uygunsuz kelime denetimi.
 * Büyük/küçük harf, tekrar eden harf, leet rakamları, araya nokta/boşluk koyma
 * ve tek harfleri ayrı yazma gibi yazım oyunlarını çözer.
 * Kelimeler yalnızca kelime sınırında aranır; "yaparak", "Yagami", "I am"
 * gibi masum ifadeler yanlışlıkla engellenmez.
 */

// Kısa veya başka kelimelerle karışabilen kelimeler: yalnızca tam kelime eşleşir.
const EXACT_WORDS = [
  'amk', 'amq', 'aq', 'mk', 'oç', 'oc', 'piç', 'pic', 'sik', 'siki', 'sike', 'sikin', 'sikler',
  'göt', 'götü', 'göte', 'götün', 'mal', 'hıyar', 'hiyar',
  'amına', 'amını',
  'sex', 'seks', 'sexy', 'penis', 'vagina', 'vajina', 'vulva', 'ass', 'dick', 'cock', 'cunt',
];

// Uzun ve ayırt edici kökler: ek almış halleri de (orospuya, siktirgit, fucking) yakalanır.
const STEM_WORDS = [
  'orospu', 'pezevenk', 'kaltak', 'sürtük', 'siktir', 'sikeyim', 'sikerim', 'sikik', 'sikim',
  'sikiş', 'sikis', 'sikti', 'siktim', 'sikmek', 'sikmeye', 'sikmeyin', 'sikmiş', 'sikiyor',
  'sikiyim', 'sikicem', 'sikecem', 'sikecek', 'sikil', 'sikilen', 'sikilmiş',
  'yarrak', 'yarak', 'amcık', 'amcik', 'amcığ', 'amcig', 'gavat', 'kerhane', 'kahpe',
  'götveren', 'gotveren', 'şerefsiz', 'serefsiz', 'namussuz', 'dangalak', 'embesil',
  'gerizekalı', 'gerizekali', 'salak', 'aptal', 'yavşak', 'yavsak', 'yavşağ', 'yavsag',
  'puşt', 'pust', 'kancık', 'kancik', 'piç', 'siktirik', 'oçocuğu', 'orospuçocuğu',
  'fuck', 'fucking', 'fucked', 'fucker', 'motherfucker', 'shit', 'bitch', 'asshole',
  'bastard', 'whore', 'slut', 'nigger', 'faggot', 'pussy', 'porn', 'porno', 'retard',
  'idiot', 'moron', 'stupid',
];

// Masum kelimeler: içinde uygunsuz kök geçse bile engellenmez.
const ALLOWED_WORDS = new Set(['brainfuck', 'penisilin', 'sekstet', 'yaparak', 'kayarak']);

const LEET: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g',
  '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't', '*': 'i',
};

function normalize(raw: string): string {
  let text = raw.toLocaleLowerCase('tr-TR').replace(/İ/g, 'i̇');
  text = text.replace(/[0-9@$!|+*]/g, (ch) => LEET[ch] ?? ch);
  // Tekrar eden harfleri teke indir: "siiikk" -> "sik", "yarraak" -> "yarak"
  text = text.replace(/(.)\1+/g, '$1');
  // Harf ve rakam dışını boşluğa çevir: "s.i.k" -> "s i k"
  text = text.replace(/[^a-zçğıöşü\s]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

/** Metni filtrenin karşılaştıracağı kelime dizisine çevirir. */
function tokensOf(raw: string): string[] {
  const normalized = normalize(raw);
  if (!normalized) return [];
  const tokens: string[] = [];
  let singles = '';
  for (const token of normalized.split(' ')) {
    if (token.length === 1) {
      singles += token;
      continue;
    }
    if (singles) {
      tokens.push(singles);
      singles = '';
    }
    tokens.push(token);
  }
  if (singles) tokens.push(singles);
  return tokens;
}

function tokenIsBad(token: string): boolean {
  if (!token || ALLOWED_WORDS.has(token)) return false;
  if (EXACT_WORDS.includes(token)) return true;
  for (const stem of STEM_WORDS) {
    if (token === stem || token.startsWith(stem)) return true;
  }
  return false;
}

/** Metinde uygunsuz kelime varsa true döner. */
export function containsProfanity(raw: string): boolean {
  return tokensOf(raw).some(tokenIsBad);
}

/** Uygunsuz mesajı göstermek için maskeler; temiz mesaj aynen döner. */
export function maskProfanity(raw: string): string {
  if (!containsProfanity(raw)) return raw;
  let changed = false;
  const masked = raw
    .split(/\s+/)
    .map((part) => {
      if (part && containsProfanity(part)) {
        changed = true;
        return '***';
      }
      return part;
    })
    .join(' ');
  return changed ? masked : '***';
}
