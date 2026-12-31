import type { Difficulty } from '@/lib/types';

/**
 * Türkiye Yüzyılı Maarif Modeli kapsamındaki ders ve üniteler.
 *
 * Her konu iki yoldan soru üretir:
 *  - `sources`: mevcut soru dosyalarındaki doğrulanmış soruları havuz olarak kullanır.
 *  - `gen`: matematik/fizik gibi hesaplanabilir konularda soruyu kuralla üretir.
 *  - `facts`: yeni eklenen konularda elle yazılmış doğru bilgiler.
 */
export type FactRow = [text: string, correct: string, w1: string, w2: string, w3: string];

export type MaarifGen =
  | 'add'
  | 'sub'
  | 'mul'
  | 'div'
  | 'mixed'
  | 'integers'
  | 'fraction'
  | 'decimal'
  | 'percent'
  | 'ratio'
  | 'equation'
  | 'area'
  | 'perimeter'
  | 'volume'
  | 'angle'
  | 'statistics'
  | 'pattern'
  | 'gcd'
  | 'lcm'
  | 'exponent'
  | 'sqrt'
  | 'rounding'
  | 'divisibility'
  | 'placevalue'
  | 'time'
  | 'speed'
  | 'force'
  | 'work'
  | 'density'
  | 'pressure'
  | 'ohm'
  | 'heat'
  | 'kinetic'
  | 'potential'
  | 'lever'
  | 'wave'
  | 'binary';

export interface MaarifTopicDef {
  id: string;
  subject: string;
  name: string;
  difficulty: Difficulty;
  sources?: string[];
  facts?: FactRow[];
  gen?: MaarifGen;
}

const F = (facts: FactRow[]): FactRow[] => facts;

export const MAARIF_TOPICS: MaarifTopicDef[] = [
  /* ------------------------------ Türkçe ------------------------------ */
  { id: 'turkce-okuma-anlama', subject: 'Türkçe', name: 'Okuma ve Anlama', difficulty: 'easy', sources: ['turkce-okuma', 'turkce-iletisim'] },
  { id: 'turkce-dil-bilgisi', subject: 'Türkçe', name: 'Dil Bilgisi', difficulty: 'medium', sources: ['turkce-dil-bilgisi', 'turkce-sozcuk-turleri', 'turkce-cumle-bilgisi'] },
  { id: 'turkce-yazim-kurallari', subject: 'Türkçe', name: 'Yazım Kuralları', difficulty: 'easy', sources: ['turkce-yazim-kurallari'] },
  { id: 'turkce-noktalama', subject: 'Türkçe', name: 'Noktalama İşaretleri', difficulty: 'easy', sources: ['turkce-noktalama'] },
  { id: 'turkce-soz-sanatlari', subject: 'Türkçe', name: 'Söz Sanatları', difficulty: 'medium', sources: ['turkce-soz-sanatlari', 'turkce-edebiyat-turleri'] },
  { id: 'turkce-deyimler', subject: 'Türkçe', name: 'Deyimler ve Atasözleri', difficulty: 'easy', sources: ['turkce-deyimler'] },
  { id: 'turkce-dinleme-konusma', subject: 'Türkçe', name: 'Dinleme ve Konuşma', difficulty: 'easy', sources: ['turkce-iletisim', 'turkce-okuma'] },
  { id: 'turkce-sozcuk-anlami', subject: 'Türkçe', name: 'Sözcükte Anlam', difficulty: 'medium', sources: ['turkce-sozcuk-turleri', 'turkce-okuma'] },
  { id: 'turkce-fiiller', subject: 'Türkçe', name: 'Fiiller ve Cümle Bilgisi', difficulty: 'medium', sources: ['turkce-cumle-bilgisi', 'turkce-dil-bilgisi'] },
  { id: 'turkce-paragraf', subject: 'Türkçe', name: 'Paragraf ve Metin Bilgisi', difficulty: 'medium', sources: ['turkce-okuma'] },
  { id: 'turkce-metin-turleri', subject: 'Türkçe', name: 'Metin Türleri', difficulty: 'easy', sources: ['turkce-edebiyat-turleri'] },
  { id: 'turkce-kelime-dagarcigi', subject: 'Türkçe', name: 'Kelime Dağarcığı', difficulty: 'easy', sources: ['turkce-deyimler', 'turkce-sozcuk-turleri'] },

  /* ----------------------------- Matematik ---------------------------- */
  { id: 'mat-dogal-sayilar', subject: 'Matematik', name: 'Doğal Sayılar', difficulty: 'easy', gen: 'add' },
  { id: 'mat-tam-sayilar', subject: 'Matematik', name: 'Tam Sayılar', difficulty: 'medium', gen: 'integers' },
  { id: 'mat-carpma', subject: 'Matematik', name: 'Çarpma İşlemi', difficulty: 'easy', gen: 'mul' },
  { id: 'mat-bolme', subject: 'Matematik', name: 'Bölme İşlemi', difficulty: 'easy', gen: 'div' },
  { id: 'mat-kesirler', subject: 'Matematik', name: 'Kesirler ve İşlemler', difficulty: 'medium', gen: 'fraction' },
  { id: 'mat-ondalik', subject: 'Matematik', name: 'Ondalık Sayılar', difficulty: 'medium', gen: 'decimal' },
  { id: 'mat-yuzde', subject: 'Matematik', name: 'Yüzde Problemleri', difficulty: 'medium', gen: 'percent' },
  { id: 'mat-oran-oranti', subject: 'Matematik', name: 'Oran ve Orantı', difficulty: 'medium', gen: 'ratio' },
  { id: 'mat-cebirsel-ifadeler', subject: 'Matematik', name: 'Cebirsel İfadeler', difficulty: 'medium', gen: 'equation' },
  { id: 'mat-denklemler', subject: 'Matematik', name: 'Denklemler', difficulty: 'medium', gen: 'equation' },
  {
    id: 'mat-esitsizlikler', subject: 'Matematik', name: 'Eşitsizlikler', difficulty: 'medium',
    facts: F([
      ['x + 3 > 5 eşitsizliğini sağlayan en küçük tam sayı kaçtır?', '3', '2', '1', '4'],
      ['-2x > 4 eşitsizliğinde x için doğru olan hangisidir?', 'x < -2', 'x > -2', 'x > 2', 'x < 2'],
      ['2x - 1 ≤ 5 eşitsizliğini sağlayan x değerleri hangisidir?', 'x ≤ 3', 'x ≥ 3', 'x ≤ 2', 'x ≥ 4'],
      ['Bir eşitsizliğin iki tarafı negatif sayıyla çarpılırsa ne olur?', 'Eşitsizlik yön değiştirir', 'Eşitsizlik aynı kalır', 'Eşitlik olur', 'Çözüm boş olur'],
      ['x ≥ 0 koşulunu sağlayan sayılar hangileridir?', 'Sıfır ve pozitif sayılar', 'Yalnızca negatif sayılar', 'Yalnızca sıfır', 'Yalnızca kesirler'],
    ]),
  },
  { id: 'mat-alan-cevre', subject: 'Matematik', name: 'Alan ve Çevre', difficulty: 'medium', gen: 'area' },
  { id: 'mat-cevre', subject: 'Matematik', name: 'Çevre Hesabı', difficulty: 'easy', gen: 'perimeter' },
  { id: 'mat-hacim', subject: 'Matematik', name: 'Hacim ve Geometrik Cisimler', difficulty: 'medium', gen: 'volume' },
  { id: 'mat-ucgenler', subject: 'Matematik', name: 'Üçgenler ve Açılar', difficulty: 'medium', gen: 'angle' },
  { id: 'mat-dikdortgen', subject: 'Matematik', name: 'Dikdörtgen ve Kare', difficulty: 'easy', gen: 'area' },
  { id: 'mat-olcme-birimleri', subject: 'Matematik', name: 'Ölçme ve Birimler', difficulty: 'easy', gen: 'time' },
  { id: 'mat-zaman', subject: 'Matematik', name: 'Zaman Hesapları', difficulty: 'easy', gen: 'time' },
  { id: 'mat-veri-analizi', subject: 'Matematik', name: 'Veri Analizi', difficulty: 'medium', gen: 'statistics' },
  { id: 'mat-ortalama', subject: 'Matematik', name: 'Aritmetik Ortalama', difficulty: 'easy', gen: 'statistics' },
  { id: 'mat-olasilik', subject: 'Matematik', name: 'Olasılık', difficulty: 'medium', sources: ['matematik-olasilik', 'matematik-veri-analiz'] },
  { id: 'mat-oruntuler', subject: 'Matematik', name: 'Sayı Örüntüleri', difficulty: 'medium', gen: 'pattern' },
  { id: 'mat-carpan-katlar', subject: 'Matematik', name: 'Çarpanlar ve Katlar', difficulty: 'medium', gen: 'lcm' },
  { id: 'mat-ebob-ekok', subject: 'Matematik', name: 'EBOB ve EKOK', difficulty: 'hard', gen: 'gcd' },
  { id: 'mat-uslu-ifadeler', subject: 'Matematik', name: 'Üslü İfadeler', difficulty: 'medium', gen: 'exponent' },
  { id: 'mat-karekok', subject: 'Matematik', name: 'Kareköklü İfadeler', difficulty: 'medium', gen: 'sqrt' },
  { id: 'mat-yuvarlama', subject: 'Matematik', name: 'Yuvarlama', difficulty: 'easy', gen: 'rounding' },
  { id: 'mat-bolum-kurallari', subject: 'Matematik', name: 'Bölünebilme Kuralları', difficulty: 'medium', gen: 'divisibility' },
  { id: 'mat-basamak-degeri', subject: 'Matematik', name: 'Basamak Değeri', difficulty: 'easy', gen: 'placevalue' },
  {
    id: 'mat-kumeler', subject: 'Matematik', name: 'Kümeler', difficulty: 'medium',
    facts: F([
      ['Eleman sayısı 4 olan bir kümenin alt küme sayısı kaçtır?', '16', '8', '12', '4'],
      ['Kümelerde “ve” bağlacı hangi işlemi ifade eder?', 'Kesişim', 'Birleşim', 'Fark', 'Tümleyen'],
      ['A = {1, 2, 3} kümesinin eleman sayısı kaçtır?', '3', '2', '4', '1'],
      ['Boş kümenin eleman sayısı kaçtır?', '0', '1', '2', 'Sonsuz'],
      ['A = {1, 2} ve B = {2, 3} ise A ∩ B hangisidir?', '{2}', '{1, 2, 3}', '{1, 3}', '{ }'],
    ]),
  },
  {
    id: 'mat-fonksiyonlar', subject: 'Matematik', name: 'Fonksiyonlar', difficulty: 'medium',
    facts: F([
      ['f(x) = 2x + 1 ise f(3) kaçtır?', '7', '6', '8', '5'],
      ['f(x) = x² ise f(4) kaçtır?', '16', '8', '12', '4'],
      ['Bir fonksiyonda her x değeri için kaç tane y değeri vardır?', 'Bir', 'İki', 'Sonsuz', 'Sıfır'],
      ['f(x) = 3x - 2 ise f(0) kaçtır?', '-2', '0', '2', '3'],
      ['Fonksiyonun tanım kümesi hangi değerleri içerir?', 'Girdi değerlerini', 'Çıktı değerlerini', 'Yalnızca sıfırı', 'Yalnızca pozitifleri'],
    ]),
  },
  { id: 'mat-diziler', subject: 'Matematik', name: 'Diziler', difficulty: 'medium', gen: 'pattern' },
  { id: 'mat-istatistik', subject: 'Matematik', name: 'İstatistik', difficulty: 'medium', gen: 'statistics' },
  {
    id: 'mat-limit', subject: 'Matematik', name: 'Limit', difficulty: 'hard',
    facts: F([
      ['x → 2 iken f(x) = x + 3 fonksiyonunun limiti kaçtır?', '5', '2', '3', '6'],
      ['x → 0 iken x² fonksiyonunun limiti kaçtır?', '0', '1', '2', 'Sonsuz'],
      ['Sabit bir c sayısının limiti nedir?', 'c', '0', '1', 'Sonsuz'],
      ['x → 1 iken 2x + 1 ifadesinin limiti kaçtır?', '3', '2', '1', '4'],
      ['Limit kavramı neyi inceler?', 'Bir noktaya yaklaşırken değeri', 'Fonksiyonun türevini', 'Alanı', 'Kümeyi'],
    ]),
  },
  {
    id: 'mat-turev', subject: 'Matematik', name: 'Türev', difficulty: 'hard',
    facts: F([
      ['f(x) = x² ise f′(x) nedir?', '2x', 'x', 'x²', '2'],
      ['Sabit bir sayının türevi nedir?', '0', '1', 'Sayının kendisi', 'Sonsuz'],
      ['f(x) = 3x ise f′(x) nedir?', '3', '1', '0', '3x'],
      ['f(x) = x ise f′(x) nedir?', '1', '0', 'x', '2'],
      ['Türev günlük hayatta hangi hızı ifade eder?', 'Değişim hızını', 'Toplam alanı', 'Ortalamayı', 'Kümeyi'],
    ]),
  },
  {
    id: 'mat-integral', subject: 'Matematik', name: 'İntegral', difficulty: 'hard',
    facts: F([
      ['∫ 2x dx ifadesinin sonucu nedir?', 'x² + C', '2 + C', 'x + C', '2x² + C'],
      ['∫ 1 dx ifadesinin sonucu nedir?', 'x + C', '1 + C', '0', 'x² + C'],
      ['İntegraldeki sabit C’ye ne ad verilir?', 'İntegral sabiti', 'Limit', 'Türev', 'Katsayı'],
      ['∫ 3x² dx ifadesinin sonucu nedir?', 'x³ + C', '3x + C', '6x + C', 'x² + C'],
      ['Belirli integral hangi alanı hesaplar?', 'Eğri altında kalan alanı', 'Çevreyi', 'Hacmi', 'Eğimi'],
    ]),
  },
  { id: 'mat-problemler', subject: 'Matematik', name: 'Problem Çözme', difficulty: 'medium', gen: 'mixed' },
  /* --------------------------- Fen Bilimleri -------------------------- */
  { id: 'fen-gunes-sistemi', subject: 'Fen Bilimleri', name: 'Güneş Sistemi ve Tutulmalar', difficulty: 'easy', sources: ['fen-bilimleri-gunes-sistemi'] },
  { id: 'fen-dunya-evren', subject: 'Fen Bilimleri', name: 'Dünya ve Evren', difficulty: 'easy', sources: ['fen-bilimleri-dunya-evren'] },
  { id: 'fen-canlilar', subject: 'Fen Bilimleri', name: 'Canlılar ve Yaşam', difficulty: 'easy', sources: ['fen-bilimleri-canlilar'] },
  { id: 'fen-madde', subject: 'Fen Bilimleri', name: 'Madde ve Doğası', difficulty: 'easy', sources: ['fen-bilimleri-madde'] },
  { id: 'fen-kuvvet-hareket', subject: 'Fen Bilimleri', name: 'Kuvvet ve Hareket', difficulty: 'easy', sources: ['fen-bilimleri-kuvvet-hareket'] },
  { id: 'fen-enerji', subject: 'Fen Bilimleri', name: 'Enerji ve Dönüşümleri', difficulty: 'easy', sources: ['fen-bilimleri-enerji'] },
  { id: 'fen-isik-ses', subject: 'Fen Bilimleri', name: 'Işık ve Ses', difficulty: 'easy', sources: ['fen-bilimleri-isik-ses'] },
  { id: 'fen-elektrik', subject: 'Fen Bilimleri', name: 'Elektrik ve Enerji', difficulty: 'medium', gen: 'ohm' },
  {
    id: 'fen-deney-gozlem', subject: 'Fen Bilimleri', name: 'Bilimsel Süreç ve Deney', difficulty: 'easy',
    facts: F([
      ['Bir deneyde değiştirilen değişkene ne denir?', 'Bağımsız değişken', 'Bağımlı değişken', 'Kontrol değişkeni', 'Sabit'],
      ['Deneyde ölçülen sonuca ne denir?', 'Bağımlı değişken', 'Bağımsız değişken', 'Kontrol', 'Hipotez'],
      ['Deneyde aynı kalan değişkenlere ne denir?', 'Kontrol değişkenleri', 'Bağımlı değişken', 'Bağımsız değişken', 'Sonuç'],
      ['Denenebilir tahmine ne denir?', 'Hipotez', 'Teori', 'Kanun', 'Gözlem'],
      ['Ölçümlerin tekrarlanmasının temel nedeni nedir?', 'Sonucu güvenilir kılmak', 'Deneyi uzatmak', 'Malzemeyi bitirmek', 'Hipotezi değiştirmek'],
    ]),
  },
  {
    id: 'fen-bilim-tarihi', subject: 'Fen Bilimleri', name: 'Bilim Tarihi', difficulty: 'medium',
    facts: F([
      ['Yer çekimi yasasını açıklayan bilim insanı kimdir?', 'Isaac Newton', 'Albert Einstein', 'Galileo Galilei', 'Marie Curie'],
      ['Penisilini keşfeden bilim insanı kimdir?', 'Alexander Fleming', 'Louis Pasteur', 'Robert Koch', 'Nikola Tesla'],
      ['Ampulü geliştiren bilim insanı kimdir?', 'Thomas Edison', 'Alexander Bell', 'Wright Kardeşler', 'James Watt'],
      ['Radyoaktivite üzerine çalışan Nobel sahibi bilim insanı kimdir?', 'Marie Curie', 'Rosalind Franklin', 'Ada Lovelace', 'Rachel Carson'],
      ['Dünya’nın Güneş merkezli modelini savunan bilim insanı kimdir?', 'Kopernik', 'Batlamyus', 'Aristoteles', 'Arşimet'],
    ]),
  },

  /* ------------------------------- Fizik ------------------------------ */
  { id: 'fizik-kuvvet-hareket', subject: 'Fizik', name: 'Kuvvet ve Hareket', difficulty: 'medium', sources: ['fizik-kuvvet-hareket'] },
  { id: 'fizik-hiz', subject: 'Fizik', name: 'Hız ve Hareket Problemleri', difficulty: 'medium', gen: 'speed' },
  { id: 'fizik-elektrik', subject: 'Fizik', name: 'Elektrik Devreleri', difficulty: 'medium', sources: ['fizik-elektrik-devre'] },
  { id: 'fizik-ohm', subject: 'Fizik', name: 'Ohm Yasası', difficulty: 'medium', gen: 'ohm' },
  { id: 'fizik-manyetizma', subject: 'Fizik', name: 'Manyetizma ve Elektromıknatıs', difficulty: 'medium', sources: ['fizik-manyetizma'] },
  { id: 'fizik-dalgalar', subject: 'Fizik', name: 'Dalgalar ve Titreşim', difficulty: 'medium', sources: ['fizik-dalgalar', 'fizik-ses'] },
  { id: 'fizik-optik', subject: 'Fizik', name: 'Işık ve Optik', difficulty: 'medium', sources: ['fizik-isik-optik'] },
  { id: 'fizik-isi-sicaklik', subject: 'Fizik', name: 'Isı ve Sıcaklık', difficulty: 'medium', sources: ['fizik-isi-sicaklik'] },
  { id: 'fizik-enerji', subject: 'Fizik', name: 'İş, Güç ve Enerji', difficulty: 'medium', sources: ['fizik-is-guc-enerji', 'fizik-enerji-donusumu'] },
  { id: 'fizik-is-guc', subject: 'Fizik', name: 'İş ve Güç', difficulty: 'medium', gen: 'work' },
  { id: 'fizik-basinc', subject: 'Fizik', name: 'Basınç ve Kaldırma Kuvveti', difficulty: 'medium', sources: ['fizik-basinc', 'fizik-yogunluk'] },
  { id: 'fizik-basit-makineler', subject: 'Fizik', name: 'Basit Makineler', difficulty: 'medium', sources: ['fizik-basit-makineler'] },
  {
    id: 'fizik-modern-fizik', subject: 'Fizik', name: 'Modern Fizik', difficulty: 'hard',
    facts: F([
      ['Işık hızı yaklaşık kaç m/s’dir?', '300.000.000', '3.000.000', '30.000.000', '3.000.000.000'],
      ['Görelilik teorisini geliştiren bilim insanı kimdir?', 'Albert Einstein', 'Isaac Newton', 'Niels Bohr', 'Max Planck'],
      ['Atomun çekirdeğinde hangi parçacıklar bulunur?', 'Proton ve nötron', 'Elektron ve proton', 'Yalnızca elektron', 'Foton ve nötrino'],
      ['Kuantum fiziği hangi ölçekteki olayları inceler?', 'Atom altı parçacıkları', 'Gezegenleri', 'Galaksileri', 'Kıtaları'],
      ['Foton hangi ışığın parçacığıdır?', 'Işık', 'Ses', 'Isı', 'Elektrik'],
    ]),
  },
  { id: 'fizik-gunluk-hayat', subject: 'Fizik', name: 'Günlük Hayatta Fizik', difficulty: 'easy', sources: ['fizik-gunluk-hayatta-fizik'] },
  { id: 'fizik-yogunluk', subject: 'Fizik', name: 'Yoğunluk ve Yüzdürme', difficulty: 'medium', gen: 'density' },
  { id: 'fizik-enerji-hesap', subject: 'Fizik', name: 'Enerji Hesapları', difficulty: 'medium', gen: 'kinetic' },
  { id: 'fizik-dalga-hesap', subject: 'Fizik', name: 'Dalga Hesapları', difficulty: 'medium', gen: 'wave' },
  { id: 'fizik-kaldirac', subject: 'Fizik', name: 'Kaldıraç ve Moment', difficulty: 'medium', gen: 'lever' },

  /* ------------------------------- Kimya ------------------------------ */
  { id: 'kimya-atom', subject: 'Kimya', name: 'Atomun Yapısı', difficulty: 'medium', sources: ['kimya-atom-yapisi'] },
  { id: 'kimya-periyodik', subject: 'Kimya', name: 'Periyodik Tablo ve Elementler', difficulty: 'medium', sources: ['kimya-periyodik-tablo', 'kimya-element-sembolleri'] },
  { id: 'kimya-tepkimeler', subject: 'Kimya', name: 'Kimyasal Tepkimeler', difficulty: 'medium', sources: ['kimya-kimyasal-tepkimeler'] },
  { id: 'kimya-asit-baz', subject: 'Kimya', name: 'Asitler, Bazlar ve Tuzlar', difficulty: 'medium', sources: ['kimya-asitler-bazlar'] },
  { id: 'kimya-karisimlar', subject: 'Kimya', name: 'Karışımlar ve Ayırma', difficulty: 'medium', sources: ['kimya-karisimlar', 'kimya-karisim-ayirma', 'kimya-karislar'] },
  { id: 'kimya-maddenin-halleri', subject: 'Kimya', name: 'Maddenin Halleri ve Gazlar', difficulty: 'medium', sources: ['kimya-maddenin-halleri', 'kimya-gazlar'] },
  { id: 'kimya-metaller', subject: 'Kimya', name: 'Metaller ve Alaşımlar', difficulty: 'easy', sources: ['kimya-metaller'] },
  { id: 'kimya-gunluk', subject: 'Kimya', name: 'Günlük Hayatta Kimya', difficulty: 'easy', sources: ['kimya-gunluk-kimya', 'kimya-su-ozellikleri'] },
  {
    id: 'kimya-organik', subject: 'Kimya', name: 'Organik Kimya', difficulty: 'hard',
    facts: F([
      ['Organik bileşiklerin temel elementi hangisidir?', 'Karbon', 'Oksijen', 'Azot', 'Demir'],
      ['Doğal gazın ana bileşeni hangisidir?', 'Metan', 'Etan', 'Propan', 'Bütan'],
      ['Alkol fermantasyonu sonucu hangi gaz açığa çıkar?', 'Karbondioksit', 'Oksijen', 'Hidrojen', 'Azot'],
      ['Yemeklik yağlar hangi organik bileşik sınıfındadır?', 'Lipitler', 'Proteinler', 'Karbonhidratlar', 'Asitler'],
      ['Polimerler hangi yolla oluşur?', 'Monomerlerin birleşmesiyle', 'Atomların bölünmesiyle', 'Tuzların çözünmesiyle', 'Gazların yoğuşmasıyla'],
    ]),
  },
  {
    id: 'kimya-cevre-kimya', subject: 'Kimya', name: 'Çevre Kimyası', difficulty: 'medium',
    facts: F([
      ['Sera gazlarının artması hangi soruna yol açar?', 'Küresel ısınma', 'Ozon tabakasının kalınlaşması', 'Denizlerin tatlılaşması', 'Havanın ağırlaşması'],
      ['Asit yağmurlarının başlıca nedeni hangisidir?', 'Kükürt ve azot oksitleri', 'Karbondioksit', 'Metan', 'Oksijen'],
      ['Suyun sertliğine yol açan iyonlar hangileridir?', 'Kalsiyum ve magnezyum', 'Sodyum ve klor', 'Demir ve bakır', 'Potasyum ve iyot'],
      ['Geri dönüşüm hangi kaynağı korur?', 'Doğal kaynakları', 'Ses düzeyini', 'Işık miktarını', 'Yer çekimini'],
      ['Atık suların arıtılması hangi amacı taşır?', 'Suyu kirleticilerden temizlemeyi', 'Suyu buharlaştırmayı', 'Suyu dondurmayı', 'Suyun rengini değiştirmeyi'],
    ]),
  },
  {
    id: 'kimya-lab-guvenligi', subject: 'Kimya', name: 'Laboratuvar Güvenliği', difficulty: 'easy',
    facts: F([
      ['Laboratuvarda kimyasal madde kokusu nasıl kontrol edilir?', 'Elle yelpazeleyerek', 'Doğrudan koklayarak', 'Tadına bakarak', 'Üzerine eğilerek'],
      ['Asit yanığı durumunda ilk ne yapılmalıdır?', 'Bol suyla yıkamak', 'Krem sürmek', 'Sargı yapmak', 'Isıtmak'],
      ['Laboratuvarda gözlük neden takılır?', 'Gözü sıçramalardan korumak', 'Işığı artırmak', 'Rengi görmek', 'Tozu emmek'],
      ['Cam malzeme kırıldığında ne yapılmalıdır?', 'Dikkatle temizleyip atık kabına atmak', 'Elle toplayıp cebe koymak', 'Halının altına saklamak', 'Süpürmeden bırakmak'],
      ['Kimyasal maddeler hangi kapla taşınmalıdır?', 'Etiketli ve kapalı kapla', 'Açık kapla', 'İçecek şişesiyle', 'Kağıt torbayla'],
    ]),
  },

  /* ------------------------------ Biyoloji ---------------------------- */
  { id: 'biyo-hucre', subject: 'Biyoloji', name: 'Hücre ve Organeller', difficulty: 'medium', sources: ['biyoloji-hucre'] },
  { id: 'biyo-bolunme', subject: 'Biyoloji', name: 'Hücre Bölünmesi', difficulty: 'medium', sources: ['biyoloji-hucre-bolunmesi'] },
  { id: 'biyo-kalitim', subject: 'Biyoloji', name: 'Kalıtım ve Genetik', difficulty: 'medium', sources: ['biyoloji-kalitim', 'biyoloji-ureme-cesitleri'] },
  { id: 'biyo-ureme', subject: 'Biyoloji', name: 'Üreme ve Gelişme', difficulty: 'medium', sources: ['biyoloji-insanda-ureme', 'biyoloji-ureme-sistemi', 'biyoloji-embriyo-gelisim', 'biyoloji-embriyo-gelisimi'] },
  { id: 'biyo-bitki-ureme', subject: 'Biyoloji', name: 'Bitki ve Hayvanlarda Üreme', difficulty: 'medium', sources: ['biyoloji-bitki-ureme', 'biyoloji-hayvan-ureme'] },
  { id: 'biyo-ergenlik', subject: 'Biyoloji', name: 'Ergenlik Dönemi ve Sağlık', difficulty: 'easy', sources: ['biyoloji-ergenlik-sagligi'] },
  { id: 'biyo-genetik', subject: 'Biyoloji', name: 'Genetik ve DNA', difficulty: 'medium', sources: ['biyoloji-genetik-temeller'] },
  { id: 'biyo-bagisiklik', subject: 'Biyoloji', name: 'Bağışıklık ve Aşılar', difficulty: 'medium', sources: ['biyoloji-bagisiklik'] },
  { id: 'biyo-duyu', subject: 'Biyoloji', name: 'Duyu Organları', difficulty: 'easy', sources: ['biyoloji-duyu-organlari'] },
  { id: 'biyo-hormonlar', subject: 'Biyoloji', name: 'Hormonlar ve Endokrin Sistem', difficulty: 'medium', sources: ['biyoloji-hormonlar'] },
  { id: 'biyo-dolasim', subject: 'Biyoloji', name: 'Dolaşım Sistemi', difficulty: 'easy', sources: ['biyoloji-dolasim'] },
  { id: 'biyo-solunum', subject: 'Biyoloji', name: 'Solunum Sistemi', difficulty: 'easy', sources: ['biyoloji-solunum'] },
  { id: 'biyo-sindirim', subject: 'Biyoloji', name: 'Sindirim Sistemi', difficulty: 'easy', sources: ['biyoloji-sindirim'] },
  { id: 'biyo-sinir', subject: 'Biyoloji', name: 'Sinir Sistemi ve Duyular', difficulty: 'medium', sources: ['biyoloji-sinir-sistemi'] },
  { id: 'biyo-iskelet', subject: 'Biyoloji', name: 'İskelet ve Kas Sistemi', difficulty: 'easy', sources: ['biyoloji-iskelet-kas'] },
  { id: 'biyo-ekosistem', subject: 'Biyoloji', name: 'Ekosistem ve Besin Zinciri', difficulty: 'easy', sources: ['biyoloji-ekosistem', 'biyoloji-besin-zinciri'] },
  { id: 'biyo-siniflandirma', subject: 'Biyoloji', name: 'Canlıların Sınıflandırılması', difficulty: 'medium', sources: ['biyoloji-siniflandirma'] },
  { id: 'biyo-mikroplar', subject: 'Biyoloji', name: 'Mikroorganizmalar ve Hijyen', difficulty: 'easy', sources: ['biyoloji-mikroplar'] },
  { id: 'biyo-bitkiler', subject: 'Biyoloji', name: 'Bitkiler ve Fotosentez', difficulty: 'medium', sources: ['biyoloji-bitkiler'] },
  {
    id: 'biyo-biyoteknoloji', subject: 'Biyoloji', name: 'Biyoteknoloji ve Genetik Mühendisliği', difficulty: 'hard',
    facts: F([
      ['Gen aktarımı hangi amaçla yapılır?', 'İstenen özellikleri kazandırmak', 'Canlının yaşını artırmak', 'Yeni gezegen bulmak', 'Suyu arıtmak'],
      ['DNA parmak izi hangi alanda kullanılır?', 'Adli tıp', 'Meteoroloji', 'Haritacılık', 'Maden arama'],
      ['Klonlama nedir?', 'Genetik olarak aynı birey üretmek', 'Türleri yok etmek', 'Bitki sulamak', 'Aşı üretmek'],
      ['Aşılar vücutta neyi oluşturur?', 'Bağışıklık', 'Baskı', 'Kırılganlık', 'Alışkanlık'],
      ['Biyoteknolojinin tarımda kullanılmasına örnek hangisidir?', 'Daha verimli bitki geliştirme', 'Yağmur yağdırma', 'Maden çıkarma', 'Yol yapma'],
      ['İnsan genomu projesi neyi amaçlamıştır?', 'İnsan DNA’sındaki genleri haritalamayı', 'Yeni bir gezegen bulmayı', 'Okyanusları temizlemeyi', 'Binaları güçlendirmeyi'],
    ]),
  },
  /* ------------------------------- Tarih ------------------------------ */
  { id: 'tarih-ilk-cag', subject: 'Tarih', name: 'İlk Çağ Uygarlıkları', difficulty: 'medium', sources: ['tarih-ilk-cag'] },
  { id: 'tarih-orta-cag', subject: 'Tarih', name: 'Orta Çağ', difficulty: 'medium', sources: ['tarih-orta-cag'] },
  { id: 'tarih-ilk-turk', subject: 'Tarih', name: 'İlk Türk Devletleri', difficulty: 'medium', sources: ['tarih-ilk-turk-devletleri'] },
  { id: 'tarih-selcuklu', subject: 'Tarih', name: 'Büyük Selçuklu Devleti', difficulty: 'medium', sources: ['tarih-selcuklu'] },
  { id: 'tarih-osmanli-kurulus', subject: 'Tarih', name: 'Osmanlı Kuruluş Dönemi', difficulty: 'medium', sources: ['tarih-osmanli-kurulus'] },
  { id: 'tarih-osmanli-yukselis', subject: 'Tarih', name: 'Osmanlı Yükselme Dönemi', difficulty: 'medium', sources: ['tarih-osmanli-yukselis'] },
  { id: 'tarih-osmanli-duraklama', subject: 'Tarih', name: 'Osmanlı Duraklama ve Gerileme', difficulty: 'medium', sources: ['tarih-osmanli-duraklama'] },
  { id: 'tarih-kurtulus', subject: 'Tarih', name: 'Kurtuluş Savaşı', difficulty: 'medium', sources: ['tarih-kurtulus-savasi'] },
  { id: 'tarih-cumhuriyet', subject: 'Tarih', name: 'Cumhuriyet Dönemi', difficulty: 'medium', sources: ['tarih-cumhuriyet', 'tarih-ataturk'] },
  { id: 'tarih-dunya-savaslari', subject: 'Tarih', name: 'Dünya Savaşları', difficulty: 'hard', sources: ['tarih-dunya-savaslari'] },
  { id: 'tarih-sanayi', subject: 'Tarih', name: 'Sanayi Devrimi', difficulty: 'medium', sources: ['tarih-sanayi-devrimi'] },
  {
    id: 'tarih-cagdas', subject: 'Tarih', name: 'Çağdaş Türk ve Dünya Tarihi', difficulty: 'hard',
    facts: F([
      ['Soğuk Savaş hangi iki güç arasında yaşanmıştır?', 'ABD ve SSCB', 'Almanya ve Fransa', 'Çin ve Hindistan', 'İngiltere ve İspanya'],
      ['Berlin Duvarı hangi yıl yıkılmıştır?', '1989', '1961', '1991', '1979'],
      ['SSCB hangi yıl dağılmıştır?', '1991', '1989', '1990', '1993'],
      ['NATO hangi yıl kurulmuştur?', '1949', '1955', '1945', '1961'],
      ['Küba Füze Krizi hangi yıl yaşanmıştır?', '1962', '1956', '1968', '1972'],
    ]),
  },

  /* ------------------ T.C. İnkılap Tarihi ve Atatürkçülük -------------- */
  { id: 'inkilap-kurtulus', subject: 'T.C. İnkılap Tarihi', name: 'Kurtuluş Savaşı', difficulty: 'medium', sources: ['tarih-kurtulus-savasi'] },
  { id: 'inkilap-inkilaplar', subject: 'T.C. İnkılap Tarihi', name: 'Atatürk İnkılapları', difficulty: 'medium', sources: ['tarih-cumhuriyet'] },
  { id: 'inkilap-ataturk', subject: 'T.C. İnkılap Tarihi', name: 'Atatürk’ün Hayatı ve İlkeleri', difficulty: 'easy', sources: ['tarih-ataturk'] },
  { id: 'inkilap-cagdas-turkiye', subject: 'T.C. İnkılap Tarihi', name: 'Çağdaş Türkiye', difficulty: 'medium', sources: ['tarih-cumhuriyet', 'tarih-ataturk', 'tarih-dunya-savaslari'] },

  /* ------------------------------ Coğrafya ---------------------------- */
  { id: 'cog-harita', subject: 'Coğrafya', name: 'Harita Bilgisi', difficulty: 'medium', sources: ['cografya-harita'] },
  { id: 'cog-iklim', subject: 'Coğrafya', name: 'İklim Tipleri', difficulty: 'medium', sources: ['cografya-iklim-tipleri', 'cografya-turkiye-iklim'] },
  { id: 'cog-nufus', subject: 'Coğrafya', name: 'Nüfus ve Yerleşme', difficulty: 'medium', sources: ['cografya-nufus'] },
  { id: 'cog-ekonomi', subject: 'Coğrafya', name: 'Ekonomik Faaliyetler', difficulty: 'medium', sources: ['cografya-ekonomi'] },
  { id: 'cog-turkiye-bolgeler', subject: 'Coğrafya', name: 'Türkiye’nin Coğrafi Bölgeleri', difficulty: 'medium', sources: ['cografya-turkiye-bolgeler'] },
  { id: 'cog-turkiye-akarsular', subject: 'Coğrafya', name: 'Türkiye’nin Akarsuları', difficulty: 'medium', sources: ['cografya-turkiye-akarsular'] },
  { id: 'cog-turkiye-goller', subject: 'Coğrafya', name: 'Türkiye’nin Gölleri', difficulty: 'medium', sources: ['cografya-turkiye-goller'] },
  { id: 'cog-komsular', subject: 'Coğrafya', name: 'Türkiye’nin Komşuları', difficulty: 'easy', sources: ['cografya-komsular'] },
  { id: 'cog-kitalar', subject: 'Coğrafya', name: 'Kıtalar ve Okyanuslar', difficulty: 'easy', sources: ['cografya-kitalar', 'cografya-okyanuslar'] },
  { id: 'cog-afetler', subject: 'Coğrafya', name: 'Doğal Afetler', difficulty: 'medium', sources: ['cografya-afetler', 'cografya-dogal-afetler'] },
  {
    id: 'cog-yer-sekilleri', subject: 'Coğrafya', name: 'Yer Şekilleri', difficulty: 'medium',
    facts: F([
      ['Akarsuyun taşıdığı malzemeleri biriktirmesiyle oluşan düzlüğe ne denir?', 'Delta ovası', 'Plato', 'Vadi', 'Dağ'],
      ['Yer altı sularının kireç taşını çözmesiyle oluşan mağaralara ne denir?', 'Karstik mağara', 'Buzul gölü', 'Kumul', 'Delta'],
      ['Buzulların aşındırmasıyla oluşan çukurlara ne denir?', 'Sirk', 'Delta', 'Kanyon', 'Lagün'],
      ['Rüzgârın taşıdığı kumların birikmesiyle oluşan tepeye ne denir?', 'Kumul', 'Moren', 'Sarkıt', 'Vaha'],
      ['Denizin karaya doğru sokulduğu küçük koya ne denir?', 'Koy', 'Burun', 'Ada', 'Yarımada'],
    ]),
  },
  { id: 'cog-cevre-sorunlari', subject: 'Coğrafya', name: 'Çevre Sorunları', difficulty: 'medium', sources: ['cevre-hava-kirliligi', 'cevre-su-kirliligi', 'cevre-iklim-degisikligi'] },

  /* ------------------------------ Felsefe ----------------------------- */
  { id: 'felsefe-giris', subject: 'Felsefe', name: 'Felsefeye Giriş', difficulty: 'easy', sources: ['felsefe-dusunme', 'felsefe-tarihi'] },
  { id: 'felsefe-bilgi', subject: 'Felsefe', name: 'Bilgi Felsefesi', difficulty: 'medium', sources: ['felsefe-bilgi'] },
  { id: 'felsefe-varlik', subject: 'Felsefe', name: 'Varlık Felsefesi', difficulty: 'medium', sources: ['felsefe-varlik'] },
  { id: 'felsefe-ahlak', subject: 'Felsefe', name: 'Ahlak Felsefesi', difficulty: 'medium', sources: ['felsefe-ahlak', 'felsefe-etik', 'felsefe-egitim'] },
  { id: 'felsefe-siyaset', subject: 'Felsefe', name: 'Siyaset Felsefesi', difficulty: 'medium', sources: ['felsefe-siyaset'] },
  { id: 'felsefe-estetik', subject: 'Felsefe', name: 'Estetik', difficulty: 'medium', sources: ['felsefe-estetik'] },
  { id: 'felsefe-mantik', subject: 'Felsefe', name: 'Mantık', difficulty: 'medium', sources: ['felsefe-mantik'] },
  {
    id: 'felsefe-din', subject: 'Felsefe', name: 'Din Felsefesi', difficulty: 'hard',
    facts: F([
      ['Din felsefesi neyi inceler?', 'Dinle ilgili felsefi soruları', 'Tapınak mimarisini', 'Dini törenleri', 'Kutsal metinlerin basımını'],
      ['Tanrı’nın varlığını akılla savunan görüş hangisidir?', 'Teizm', 'Ateizm', 'Agnostisizm', 'Deizm'],
      ['Evrenin bir yaratıcısı olduğunu söyleyen ama dinleri reddeden görüş hangisidir?', 'Deizm', 'Teizm', 'Ateizm', 'Panteizm'],
      ['Tanrı’nın varlığının bilinemeyeceğini savunan görüş hangisidir?', 'Agnostisizm', 'Teizm', 'Deizm', 'Panteizm'],
      ['Tanrı’nın varlığını reddeden görüş hangisidir?', 'Ateizm', 'Teizm', 'Deizm', 'Agnostisizm'],
    ]),
  },
  {
    id: 'felsefe-bilim', subject: 'Felsefe', name: 'Bilim Felsefesi', difficulty: 'hard',
    facts: F([
      ['Bilim felsefesi neyi inceler?', 'Bilimin yöntemini ve sınırlarını', 'Deney malzemelerini', 'Laboratuvar kurallarını', 'Bilim insanlarının maaşlarını'],
      ['Bir teorinin yanlışlanabilir olması gerektiğini savunan düşünür kimdir?', 'Karl Popper', 'Platon', 'Descartes', 'Spinoza'],
      ['Bilimsel bilginin temel özelliği hangisidir?', 'Kanıtlara dayanması', 'Kişisel olması', 'Değişmez olması', 'Gizli olması'],
      ['Tümevarım nedir?', 'Özelden genele çıkarım', 'Genelden özele çıkarım', 'Hiçbir çıkarım yapmama', 'Duyguya dayanma'],
      ['Bilimde deney ve gözlem hangi amaçla yapılır?', 'Kuramları test etmek için', 'Zaman geçirmek için', 'Tartışma çıkarmak için', 'Kural koymak için'],
    ]),
  },
  {
    id: 'felsefe-metafizik', subject: 'Felsefe', name: 'Metafizik', difficulty: 'hard',
    facts: F([
      ['Metafizik neyi inceler?', 'Varlığın temel ilkelerini', 'Gök cisimlerinin hareketini', 'Beden eğitimi kurallarını', 'Dil bilgisini'],
      ['Varlık felsefesinin temel sorusu hangisidir?', 'Varlık nedir?', 'Nasıl hızlı yüzerim?', 'Kaç gezegen var?', 'Hangi dil kolay?'],
      ['Değişimin olmadığını savunan düşünür kimdir?', 'Parmenides', 'Herakleitos', 'Aristoteles', 'Platon'],
      ['Her şeyin sürekli değiştiğini savunan düşünür kimdir?', 'Herakleitos', 'Parmenides', 'Platon', 'Descartes'],
      ['İdealizmin savunduğu temel görüş hangisidir?', 'Gerçekliğin temeli fikirdir', 'Gerçekliğin temeli maddedir', 'Gerçeklik yoktur', 'Gerçeklik yalnızca duygudur'],
    ]),
  },

  /* ---------------------------- Din Kültürü --------------------------- */
  { id: 'din-inanc', subject: 'Din Kültürü', name: 'İnanç', difficulty: 'easy', sources: ['din-kulturu-inanc', 'din-bilgisi-kutsal-kitaplar'] },
  { id: 'din-ibadet', subject: 'Din Kültürü', name: 'İbadet', difficulty: 'easy', sources: ['din-kulturu-ibadet', 'din-kulturu-ibadetler', 'din-bilgisi-ibadetler'] },
  { id: 'din-ahlak', subject: 'Din Kültürü', name: 'Ahlak ve Değerler', difficulty: 'easy', sources: ['din-kulturu-ahlak', 'din-bilgisi-ahlak'] },
  { id: 'din-kuran', subject: 'Din Kültürü', name: 'Kur’an-ı Kerim', difficulty: 'easy', sources: ['din-kulturu-kuran', 'din-bilgisi-ozel-gunler', 'din-kulturu-kandiller'] },
  { id: 'din-peygamberler', subject: 'Din Kültürü', name: 'Peygamberler', difficulty: 'easy', sources: ['din-kulturu-peygamberler', 'din-bilgisi-temel-bilgiler'] },
  { id: 'din-medeniyet', subject: 'Din Kültürü', name: 'İslam Medeniyeti', difficulty: 'medium', sources: ['din-kulturu-kultur-medeniyet', 'din-kulturu-kultur', 'din-kulturu-cevre'] },
  {
    id: 'din-peygamberimizin-hayati', subject: 'Din Kültürü', name: 'Hz. Muhammed’in Hayatı', difficulty: 'easy',
    facts: F([
      ['Hz. Muhammed hangi şehirde doğmuştur?', 'Mekke', 'Medine', 'Taif', 'Kudüs'],
      ['Hz. Muhammed’e vahyin ilk geldiği yer hangisidir?', 'Hira Mağarası', 'Sevr Mağarası', 'Kâbe', 'Mescid-i Nebi'],
      ['Hicret hangi şehre yapılmıştır?', 'Medine', 'Mekke', 'Taif', 'Kudüs'],
      ['Hz. Muhammed’in sütannesi kimdir?', 'Halime', 'Hatice', 'Fatıma', 'Amine'],
      ['Hz. Muhammed kaç yaşında vefat etmiştir?', '63', '40', '53', '73'],
      ['Hz. Muhammed’in ilk eşi kimdir?', 'Hz. Hatice', 'Hz. Aişe', 'Hz. Fatıma', 'Hz. Zeynep'],
    ]),
  },
  {
    id: 'din-temel-bilgiler', subject: 'Din Kültürü', name: 'Temel Dini Bilgiler', difficulty: 'easy',
    facts: F([
      ['İslam’da imanın şartı kaçtır?', '6', '5', '4', '7'],
      ['İslam’da ibadetin şartı kaçtır?', '5', '6', '4', '7'],
      ['Namaz kılmadan önce yapılan temizliğe ne denir?', 'Abdest', 'Gusül', 'Teyemmüm', 'Zekât'],
      ['Oruç hangi ayda tutulur?', 'Ramazan', 'Şevval', 'Muharrem', 'Recep'],
      ['Zekât hangi ibadet grubundadır?', 'Mali ibadet', 'Bedeni ibadet', 'Sözlü ibadet', 'Kalbi ibadet'],
    ]),
  },
  /* --------------------------- Hayat Bilgisi -------------------------- */
  { id: 'hayat-okul', subject: 'Hayat Bilgisi', name: 'Okul ve İletişim', difficulty: 'easy', sources: ['hayat-bilgisi-okul', 'hayat-bilgisi-iletisim'] },
  { id: 'hayat-aile', subject: 'Hayat Bilgisi', name: 'Aile ve Toplum', difficulty: 'easy', sources: ['hayat-bilgisi-aile', 'hayat-bilgisi-meslekler', 'hayat-bilgisi-milli-gunler', 'hayat-bilgisi-duygular'] },
  { id: 'hayat-doga', subject: 'Hayat Bilgisi', name: 'Doğa ve Sağlıklı Yaşam', difficulty: 'easy', sources: ['hayat-bilgisi-doga', 'hayat-bilgisi-saglikli-yasam'] },
  { id: 'hayat-guvenlik', subject: 'Hayat Bilgisi', name: 'Güvenli Yaşam', difficulty: 'easy', sources: ['hayat-bilgisi-guvenlik', 'hayat-bilgisi-ev-guvenligi'] },

  /* -------------------------- Sosyal Bilgiler ------------------------- */
  { id: 'sosyal-kultur', subject: 'Sosyal Bilgiler', name: 'Kültür ve Miras', difficulty: 'easy', sources: ['sosyal-bilgiler-kultur', 'sosyal-bilgiler-tarih-miras'] },
  { id: 'sosyal-cografya', subject: 'Sosyal Bilgiler', name: 'İnsan, Yer ve Çevre', difficulty: 'easy', sources: ['sosyal-bilgiler-cografya-insan'] },
  { id: 'sosyal-vatandaslik', subject: 'Sosyal Bilgiler', name: 'Vatandaşlık ve Haklar', difficulty: 'easy', sources: ['sosyal-bilgiler-vatandaslik'] },
  { id: 'sosyal-bilim-teknoloji', subject: 'Sosyal Bilgiler', name: 'Bilim, Teknoloji ve Toplum', difficulty: 'medium', sources: ['sosyal-bilgiler-cografya-insan', 'teknoloji-yapay-zeka', 'teknoloji-iletisim'] },
  { id: 'sosyal-uretim-tuketim', subject: 'Sosyal Bilgiler', name: 'Üretim, Dağıtım ve Tüketim', difficulty: 'easy', sources: ['cografya-ekonomi', 'hayat-bilgisi-meslekler'] },
  { id: 'sosyal-kuresel', subject: 'Sosyal Bilgiler', name: 'Küresel Bağlantılar', difficulty: 'medium', sources: ['cografya-kitalar', 'cografya-komsular', 'demokrasi-insan-haklari-belgeleri'] },

  /* ---------------------------- Demokrasi ----------------------------- */
  { id: 'demokrasi-temel', subject: 'Demokrasi', name: 'Demokrasi ve Temel Kavramlar', difficulty: 'medium', sources: ['demokrasi-temel-kavramlar', 'demokrasi-cocuk-haklari'] },
  { id: 'demokrasi-haklar', subject: 'Demokrasi', name: 'İnsan Hakları', difficulty: 'medium', sources: ['demokrasi-insan-haklari', 'demokrasi-insan-haklari-belgeleri'] },
  { id: 'demokrasi-hukuk', subject: 'Demokrasi', name: 'Hukuk Devleti', difficulty: 'medium', sources: ['demokrasi-hukuk-devleti', 'demokrasi-kuvvetler-ayriligi'] },
  { id: 'demokrasi-katilim', subject: 'Demokrasi', name: 'Katılım ve Seçim', difficulty: 'medium', sources: ['demokrasi-katilim', 'demokrasi-secim', 'demokrasi-sivil-toplum'] },
  { id: 'demokrasi-medya', subject: 'Demokrasi', name: 'Demokrasi ve Medya', difficulty: 'medium', sources: ['demokrasi-medya'] },

  /* ------------------------------- Bilişim ---------------------------- */
  { id: 'bilisim-donanim', subject: 'Bilişim', name: 'Donanım ve Yazılım', difficulty: 'easy', sources: ['bilisim-donanim-yazilim', 'bilisim-ofis'] },
  { id: 'bilisim-ag', subject: 'Bilişim', name: 'Ağ, İnternet ve Güvenlik', difficulty: 'medium', sources: ['bilisim-ag-internet', 'bilisim-siber-guvenlik', 'bilisim-dijital-okuryazarlik'] },
  { id: 'bilisim-algoritma', subject: 'Bilişim', name: 'Algoritma ve Kodlama', difficulty: 'medium', sources: ['bilisim-algoritma', 'bilisim-kodlama', 'bilisim-robotik'] },
  { id: 'bilisim-veri', subject: 'Bilişim', name: 'Veri ve Yapay Zekâ', difficulty: 'medium', sources: ['bilisim-veri-bilgi', 'bilisim-yapay-zeka'] },
  { id: 'bilisim-ikilik', subject: 'Bilişim', name: 'İkilik Sayı Sistemi', difficulty: 'medium', gen: 'binary' },
  {
    id: 'bilisim-etik', subject: 'Bilişim', name: 'Dijital Etik ve Güvenlik', difficulty: 'easy',
    facts: F([
      ['Başkasının hesabına izinsiz girmek hangi davranıştır?', 'Siber suç', 'Dijital okuryazarlık', 'Yazılım geliştirme', 'Veri yedekleme'],
      ['İnternette paylaşılan bilgi nasıl kontrol edilir?', 'Birden fazla güvenilir kaynaktan', 'Yalnızca sosyal medyadan', 'Hiç kontrol edilmeden', 'Yalnızca yorumlardan'],
      ['Kişisel veriler neden korunmalıdır?', 'Gizlilik ve güvenlik için', 'Dosyalar büyümesin diye', 'Ekran parlaklığı için', 'İnternet hızı için'],
      ['Telif hakkı neyi korur?', 'Eser sahibinin hakkını', 'Bilgisayarın hızını', 'Kabloyu', 'Ekranı'],
      ['Dijital ayak izi nedir?', 'İnternette bırakılan izler', 'Klavyedeki toz', 'Ekrandaki çizik', 'Kablodaki elektrik'],
    ]),
  },

  /* ----------------------- Teknoloji ve Tasarım ----------------------- */
  { id: 'teknoloji-tasarim', subject: 'Teknoloji', name: 'Tasarım Süreci', difficulty: 'medium', sources: ['teknoloji-3d-yazicilar', 'teknoloji-yazilim', 'teknoloji-bilgisayar-donanim'] },
  { id: 'teknoloji-enerji', subject: 'Teknoloji', name: 'Enerji ve Çevre Teknolojileri', difficulty: 'medium', sources: ['teknoloji-enerji-teknolojileri', 'teknoloji-cevre-teknoloji'] },
  { id: 'teknoloji-sehir', subject: 'Teknoloji', name: 'Akıllı Şehirler ve İletişim', difficulty: 'medium', sources: ['teknoloji-akilli-sehirler', 'teknoloji-iletisim'] },
  { id: 'teknoloji-uzay', subject: 'Teknoloji', name: 'Uzay Teknolojileri', difficulty: 'medium', sources: ['teknoloji-uzay-teknolojisi'] },
  { id: 'teknoloji-yapay-zeka', subject: 'Teknoloji', name: 'Yapay Zekâ', difficulty: 'medium', sources: ['teknoloji-yapay-zeka'] },
  { id: 'teknoloji-guvenlik', subject: 'Teknoloji', name: 'İnternet ve Dijital Güvenlik', difficulty: 'medium', sources: ['teknoloji-internet-guvenlik'] },

  /* ------------------------- Beden Eğitimi --------------------------- */
  { id: 'beden-atletizm', subject: 'Beden Eğitimi', name: 'Atletizm ve Jimnastik', difficulty: 'easy', sources: ['beden-egitimi-atletizm', 'beden-egitimi-jimnastik'] },
  { id: 'beden-takim', subject: 'Beden Eğitimi', name: 'Takım Sporları', difficulty: 'easy', sources: ['beden-egitimi-futbol', 'beden-egitimi-basketbol', 'beden-egitimi-voleybol'] },
  { id: 'beden-yuzme', subject: 'Beden Eğitimi', name: 'Yüzme', difficulty: 'easy', sources: ['beden-egitimi-yuzme'] },
  { id: 'beden-saglik', subject: 'Beden Eğitimi', name: 'Sağlıklı Yaşam ve Fair Play', difficulty: 'easy', sources: ['beden-egitimi-saglik', 'beden-egitimi-spor', 'beden-egitimi-fair-play'] },
  { id: 'beden-ilkyardim', subject: 'Beden Eğitimi', name: 'Sporda İlk Yardım', difficulty: 'medium', sources: ['beden-egitimi-ilk-yardim-spor'] },

  /* -------------------------- Görsel Sanatlar ------------------------- */
  { id: 'sanat-renk', subject: 'Görsel Sanatlar', name: 'Renk ve Resim', difficulty: 'easy', sources: ['gorsel-sanatlar-renk', 'gorsel-sanatlar-resim', 'gorsel-sanatlar-sanat'] },
  { id: 'sanat-akimlar', subject: 'Görsel Sanatlar', name: 'Sanat Akımları', difficulty: 'medium', sources: ['gorsel-sanatlar-akimlar', 'gorsel-sanatlar-sanat-tarihi', 'gorsel-sanatlar-sanat-turleri'] },
  { id: 'sanat-geleneksel', subject: 'Görsel Sanatlar', name: 'Geleneksel Sanatlar ve Mimari', difficulty: 'medium', sources: ['gorsel-sanatlar-geleneksel', 'gorsel-sanatlar-heykel', 'gorsel-sanatlar-mimari', 'gorsel-sanatlar-muze'] },
  {
    id: 'sanat-dijital', subject: 'Görsel Sanatlar', name: 'Dijital Sanat', difficulty: 'medium',
    facts: F([
      ['Dijital sanat hangi araçlarla yapılır?', 'Bilgisayar ve yazılımlarla', 'Yalnızca fırça ve tuvalle', 'Yalnızca taşla', 'Yalnızca çekiçle'],
      ['Piksel nedir?', 'Dijital görüntünün en küçük birimi', 'Boyanın kuruma süresi', 'Heykel malzemesi', 'Müzik notası'],
      ['Animasyonun temel ilkesi nedir?', 'Hareketsiz görüntülerin ardışık gösterimi', 'Tek kare çizmek', 'Ses eklememek', 'Renkleri karıştırmak'],
      ['3 boyutlu modelleme hangi alanda kullanılır?', 'Oyun, film ve tasarım', 'Yalnızca mutfakta', 'Yalnızca bahçede', 'Yalnızca müzikte'],
      ['Dijital fotoğrafçılıkta ışık miktarını ayarlayan ayar hangisidir?', 'Pozlama', 'Odak', 'Çözünürlük', 'Kontrast'],
    ]),
  },
  { id: 'gorsel-okuma', subject: 'Görsel Beceriler', name: 'Görsel Okuma ve Yorumlama', difficulty: 'easy', sources: ['gorsel-okuma', 'gorsel-beceriler-*'] },

  /* -------------------------------- Müzik ----------------------------- */
  { id: 'muzik-nota', subject: 'Müzik', name: 'Nota, Ölçü ve Ritim', difficulty: 'easy', sources: ['muzik-nota-bilgisi', 'muzik-temel-notalar', 'muzik-temel', 'muzik-ritim', 'muzik-ses-ozellikleri'] },
  { id: 'muzik-calgilar', subject: 'Müzik', name: 'Çalgılar', difficulty: 'easy', sources: ['muzik-calgilar'] },
  { id: 'muzik-turk', subject: 'Müzik', name: 'Türk Müziği', difficulty: 'medium', sources: ['muzik-turk-muzigi', 'muzik-turk-halk', 'muzik-sanatcilar'] },
  { id: 'muzik-bati', subject: 'Müzik', name: 'Klasik Batı Müziği', difficulty: 'medium', sources: ['muzik-klasik-bati'] },

  /* ------------------------------ Edebiyat ---------------------------- */
  { id: 'edebiyat-hikaye-roman', subject: 'Edebiyat', name: 'Hikâye ve Roman', difficulty: 'medium', sources: ['edebiyat-hikaye', 'edebiyat-roman'] },
  { id: 'edebiyat-siir', subject: 'Edebiyat', name: 'Şiir ve Edebî Sanatlar', difficulty: 'medium', sources: ['edebiyat-siir', 'edebiyat-sanatlar'] },
  { id: 'edebiyat-tiyatro-masal', subject: 'Edebiyat', name: 'Tiyatro, Masal ve Efsane', difficulty: 'easy', sources: ['edebiyat-tiyatro', 'edebiyat-masal'] },
  { id: 'edebiyat-donemler', subject: 'Edebiyat', name: 'Edebiyat Dönemleri', difficulty: 'medium', sources: ['edebiyat-donemler'] },
  {
    id: 'edebiyat-dunya', subject: 'Edebiyat', name: 'Dünya Edebiyatı', difficulty: 'medium',
    facts: F([
      ['“Romeo ve Juliet” kimin eseridir?', 'William Shakespeare', 'Victor Hugo', 'Charles Dickens', 'Molière'],
      ['“Don Kişot” romanının yazarı kimdir?', 'Miguel de Cervantes', 'Dante Alighieri', 'Franz Kafka', 'Lev Tolstoy'],
      ['“Sefiller” romanının yazarı kimdir?', 'Victor Hugo', 'Emile Zola', 'Honoré de Balzac', 'Gustave Flaubert'],
      ['“Savaş ve Barış” romanının yazarı kimdir?', 'Lev Tolstoy', 'Dostoyevski', 'Çehov', 'Gorki'],
      ['“Küçük Prens” kimin eseridir?', 'Antoine de Saint-Exupéry', 'Jules Verne', 'Alexandre Dumas', 'Albert Camus'],
    ]),
  },

  /* --------------------------- Yabancı Diller ------------------------- */
  { id: 'ingilizce-kelime', subject: 'İngilizce', name: 'Kelime ve Günlük İfadeler', difficulty: 'easy', sources: ['ingilizce-temel-kelimeler', 'ingilizce-okul', 'ingilizce-gunluk-ifadeler'] },
  { id: 'ingilizce-zamanlar', subject: 'İngilizce', name: 'Zamanlar', difficulty: 'medium', sources: ['ingilizce-zamanlar'] },
  { id: 'almanca-selamlasma', subject: 'Almanca', name: 'Selamlaşma ve Günlük İfadeler', difficulty: 'easy', sources: ['almanca-selamlasma', 'almanca-gunluk-ifadeler'] },
  { id: 'almanca-sayilar', subject: 'Almanca', name: 'Sayılar', difficulty: 'easy', sources: ['almanca-sayilar'] },
  { id: 'almanca-renkler', subject: 'Almanca', name: 'Renkler', difficulty: 'easy', sources: ['almanca-renkler'] },
  { id: 'almanca-aile', subject: 'Almanca', name: 'Aile ve İnsanlar', difficulty: 'easy', sources: ['almanca-aile'] },
  { id: 'fransizca-selamlasma', subject: 'Fransızca', name: 'Selamlaşma ve Günlük İfadeler', difficulty: 'easy', sources: ['fransizca-selamlasma', 'fransizca-gunluk-ifadeler'] },
  { id: 'fransizca-sayilar', subject: 'Fransızca', name: 'Sayılar', difficulty: 'easy', sources: ['fransizca-sayilar'] },
  { id: 'fransizca-renkler', subject: 'Fransızca', name: 'Renkler', difficulty: 'easy', sources: ['fransizca-renkler'] },
  { id: 'fransizca-aile', subject: 'Fransızca', name: 'Aile ve İnsanlar', difficulty: 'easy', sources: ['fransizca-aile'] },
  { id: 'ispanyolca-selamlasma', subject: 'İspanyolca', name: 'Selamlaşma ve Günlük İfadeler', difficulty: 'easy', sources: ['ispanyolca-selamlasma', 'ispanyolca-gunluk-ifadeler'] },
  { id: 'ispanyolca-sayilar', subject: 'İspanyolca', name: 'Sayılar', difficulty: 'easy', sources: ['ispanyolca-sayilar'] },
  { id: 'ispanyolca-renkler', subject: 'İspanyolca', name: 'Renkler', difficulty: 'easy', sources: ['ispanyolca-renkler'] },
  { id: 'ispanyolca-aile', subject: 'İspanyolca', name: 'Aile ve İnsanlar', difficulty: 'easy', sources: ['ispanyolca-aile'] },
  {
    id: 'ingilizce-dilbilgisi', subject: 'İngilizce', name: 'İngilizce Dil Bilgisi', difficulty: 'medium',
    facts: F([
      ['“I ___ a student.” cümlesini doğru tamamlayan kelime hangisidir?', 'am', 'is', 'are', 'be'],
      ['“She ___ to school every day.” cümlesinde boşluğa hangisi gelir?', 'goes', 'go', 'going', 'went'],
      ['“They ___ playing football now.” cümlesinde boşluğa hangisi gelir?', 'are', 'is', 'am', 'was'],
      ['“This” kelimesi hangi anlamda kullanılır?', 'Tekil ve yakın', 'Çoğul ve uzak', 'Tekil ve uzak', 'Çoğul ve yakın'],
      ['“How many” sorusu neyi sorar?', 'Sayılabilen miktarı', 'Yeri', 'Zamanı', 'Rengi'],
    ]),
  },
  /* ---------------------- Diğer Dersler ve Seçmeliler ---------------- */
  {
    id: 'psikoloji', subject: 'Psikoloji', name: 'Psikolojiye Giriş', difficulty: 'medium',
    facts: F([
      ['İnsan davranışını ve zihinsel süreçleri inceleyen bilim dalı hangisidir?', 'Psikoloji', 'Sosyoloji', 'Antropoloji', 'Ekonomi'],
      ['Bilgiyi zihne alma sürecine ne denir?', 'Kayıt (kodlama)', 'Hatırlama', 'Unutma', 'Karıştırma'],
      ['Maslow ihtiyaçlar hiyerarşisinin en üst basamağı hangisidir?', 'Kendini gerçekleştirme', 'Fizyolojik ihtiyaçlar', 'Güvenlik', 'Sevgi'],
      ['Koşullanmayı klasik deneylerle inceleyen bilim insanı kimdir?', 'Ivan Pavlov', 'Sigmund Freud', 'Jean Piaget', 'B. F. Skinner'],
      ['Duyguları yüz ifadelerinden tanıma hangi alanla ilgilidir?', 'Psikoloji', 'Kimya', 'Coğrafya', 'Mühendislik'],
      ['Çocukların bilişsel gelişimini evrelerle açıklayan bilim insanı kimdir?', 'Jean Piaget', 'Ivan Pavlov', 'Wilhelm Wundt', 'Abraham Maslow'],
    ]),
  },
  {
    id: 'sosyoloji', subject: 'Sosyoloji', name: 'Sosyolojiye Giriş', difficulty: 'medium',
    facts: F([
      ['Toplum ve toplumsal ilişkileri inceleyen bilim dalı hangisidir?', 'Sosyoloji', 'Psikoloji', 'Biyoloji', 'Fizik'],
      ['Sosyolojinin kurucusu sayılan düşünür kimdir?', 'Auguste Comte', 'Karl Marx', 'Max Weber', 'Emile Durkheim'],
      ['Aile, okul ve din hangi kavram altında incelenir?', 'Toplumsal kurumlar', 'Toplumsal sınıflar', 'Toplumsal hareketler', 'Toplumsal cinsiyet'],
      ['Bireylerin topluma uyum sağlama sürecine ne denir?', 'Sosyalleşme', 'Yabancılaşma', 'Göç', 'Kentleşme'],
      ['Nüfusun kırdan kente gitmesine ne denir?', 'Kentleşme', 'Sanayileşme', 'Küreselleşme', 'Modernleşme'],
    ]),
  },
  {
    id: 'ekonomi', subject: 'Ekonomi', name: 'Ekonomiye Giriş', difficulty: 'medium',
    facts: F([
      ['Bir ülkede belirli dönemde üretilen mal ve hizmetlerin toplam değeri hangisidir?', 'GSYH', 'Enflasyon', 'İşsizlik', 'Bütçe açığı'],
      ['Fiyatların genel düzeyinin sürekli artmasına ne denir?', 'Enflasyon', 'Deflasyon', 'Devalüasyon', 'Resesyon'],
      ['Arz ve talep dengesini inceleyen bilim dalı hangisidir?', 'Ekonomi', 'Coğrafya', 'Hukuk', 'Tarih'],
      ['Bir ülkenin para biriminin değerinin düşmesine ne denir?', 'Devalüasyon', 'Enflasyon', 'Deflasyon', 'Sübvansiyon'],
      ['Üretim için kullanılan doğal kaynaklara ne denir?', 'Hammadde', 'Sermaye', 'Emek', 'Girişim'],
    ]),
  },
  {
    id: 'girisimcilik', subject: 'Girişimcilik', name: 'Girişimcilik Temelleri', difficulty: 'medium',
    facts: F([
      ['Yeni bir iş fikrini hayata geçirip risk alan kişiye ne denir?', 'Girişimci', 'Yatırımcı', 'Müşteri', 'Çalışan'],
      ['Hedef kitleye ulaşmak için yapılan tanıtım faaliyetine ne denir?', 'Pazarlama', 'Muhasebe', 'Üretim', 'Depolama'],
      ['İş planının ilk bölümlerinden biri hangisidir?', 'Yönetici özeti', 'Vergi levhası', 'Kira sözleşmesi', 'Bordro'],
      ['Girişimciliğin temel özelliği hangisidir?', 'Risk almak', 'Riskten kaçmak', 'Sadece maaşla çalışmak', 'Rekabetten korkmak'],
      ['Yenilikçi ürün geliştirmeye ne denir?', 'İnovasyon', 'Enflasyon', 'İhracat', 'İthalat'],
    ]),
  },
  {
    id: 'saglik-bilgisi', subject: 'Sağlık Bilgisi', name: 'Sağlıklı Yaşam', difficulty: 'easy',
    facts: F([
      ['Vücut sıcaklığını ölçen araç hangisidir?', 'Termometre', 'Tansiyon aleti', 'Stetoskop', 'Tartı'],
      ['Sağlıklı bir yetişkinde nabız dakikada yaklaşık kaçtır?', '60-80', '20-30', '120-150', '200-250'],
      ['Bulaşıcı hastalıklardan korunmada etkili yollardan biri hangisidir?', 'Aşı olmak', 'Paylaşımı artırmak', 'Uyumamak', 'Az su içmek'],
      ['Karbonhidratlar vücutta hangi amaçla kullanılır?', 'Enerji sağlamak', 'Kemik sertleştirmek', 'Görme sağlamak', 'Kan pıhtılaştırmak'],
      ['Okul çağı çocukları için günde kaç saat uyku önerilir?', '9-11', '2-3', '4-5', '15-16'],
    ]),
  },
  {
    id: 'trafik-guvenligi', subject: 'Trafik ve İlk Yardım', name: 'Trafik Kuralları ve Güvenlik', difficulty: 'easy',
    facts: F([
      ['Yayaların karşıdan karşıya geçtiği boyalı alana ne denir?', 'Yaya geçidi', 'Şerit', 'Kavşak', 'Otoban'],
      ['Araçta ön koltukta oturan kişi ne takmalıdır?', 'Emniyet kemeri', 'Kask', 'Gözlük', 'Eldiven'],
      ['Kırmızı ışıkta sürücü ne yapmalıdır?', 'Durmalıdır', 'Hızlanmalıdır', 'Yavaşça geçmelidir', 'Korna çalmalıdır'],
      ['Okul önlerinde hangi hız sınırı uygulanır?', 'Düşük hız', 'En yüksek hız', 'Hız sınırı yoktur', 'Yalnızca gece sınırı'],
      ['Trafikte bisiklet kullananlar için başlıca koruyucu ekipman hangisidir?', 'Kask', 'Şemsiye', 'Gözlük', 'Kemer'],
    ]),
  },
  { id: 'ilk-yardim', subject: 'Trafik ve İlk Yardım', name: 'İlk Yardım', difficulty: 'medium', sources: ['afet-bilinci-ilk-yardim', 'beden-egitimi-ilk-yardim-spor'] },
  { id: 'astronomi', subject: 'Astronomi', name: 'Astronomi ve Uzay Bilimleri', difficulty: 'medium', sources: ['astronomi-*'] },
  { id: 'cevre', subject: 'Çevre ve Afet', name: 'Çevre ve Geri Dönüşüm', difficulty: 'easy', sources: ['cevre-*'] },
  { id: 'afet', subject: 'Çevre ve Afet', name: 'Afet Bilinci ve Güvenlik', difficulty: 'easy', sources: ['afet-*'] },
  { id: 'oyunlar', subject: 'Oyunlar', name: 'Oyun Kültürü', difficulty: 'easy', sources: ['oyunlar-*'] },
  { id: 'anime-death-note', subject: 'Anime', name: 'Death Note', difficulty: 'medium', sources: ['anime-death-note'] },
  { id: 'anime-jujutsu-kaisen', subject: 'Anime', name: 'Jujutsu Kaisen', difficulty: 'medium', sources: ['anime-jujutsu-kaisen'] },
  { id: 'anime-attack-on-titan', subject: 'Anime', name: 'Attack on Titan', difficulty: 'medium', sources: ['anime-attack-on-titan'] },
  { id: 'yazilim-dilleri', subject: 'Yazılım Dilleri', name: 'Programlama Dilleri', difficulty: 'medium', sources: ['yazilim-dilleri-*'] },
  { id: 'genel-kultur', subject: 'Genel Kültür', name: 'Genel Kültür', difficulty: 'easy', sources: ['genel-kultur-*'] },
  { id: 'bilim-tarihi', subject: 'Genel Kültür', name: 'Bilim ve Teknoloji Tarihi', difficulty: 'medium', sources: ['astronomi-uzay-tarihi', 'tarih-sanayi-devrimi', 'teknoloji-uzay-teknolojisi'] },
  { id: 'sanat-tarihi', subject: 'Görsel Sanatlar', name: 'Sanat Tarihi', difficulty: 'medium', sources: ['gorsel-sanatlar-sanat-tarihi', 'gorsel-sanatlar-akimlar'] },
  { id: 'medya-okuryazarligi', subject: 'Medya', name: 'Medya Okuryazarlığı', difficulty: 'medium', sources: ['demokrasi-medya', 'bilisim-dijital-okuryazarlik', 'gorsel-beceriler-reklam'] },
  { id: 'dijital-vatandaslik', subject: 'Demokrasi', name: 'Dijital Vatandaşlık', difficulty: 'medium', sources: ['bilisim-dijital-okuryazarlik', 'bilisim-siber-guvenlik', 'demokrasi-insan-haklari'] },
  { id: 'kariyer-planlama', subject: 'Kariyer', name: 'Kariyer ve Meslek Seçimi', difficulty: 'easy', sources: ['hayat-bilgisi-meslekler', 'sosyal-bilgiler-vatandaslik'] },
  { id: 'kulturel-miras', subject: 'Sosyal Bilgiler', name: 'Kültürel Miras ve Değerler', difficulty: 'easy', sources: ['sosyal-bilgiler-kultur', 'sosyal-bilgiler-tarih-miras'] },
  { id: 'turizm', subject: 'Coğrafya', name: 'Turizm ve Kültür Coğrafyası', difficulty: 'medium', sources: ['cografya-turkiye-bolgeler', 'cografya-ekonomi', 'gorsel-sanatlar-muze'] },
  { id: 'enerji-kaynaklari', subject: 'Fen Bilimleri', name: 'Enerji Kaynakları', difficulty: 'medium', sources: ['teknoloji-enerji-teknolojileri', 'teknoloji-cevre-teknoloji', 'fizik-enerji-donusumu'] },
  { id: 'iklim-degisikligi', subject: 'Çevre ve Afet', name: 'İklim Değişikliği', difficulty: 'medium', sources: ['cevre-iklim-degisikligi', 'cevre-sifir-atik'] },
  { id: 'geri-donusum', subject: 'Çevre ve Afet', name: 'Geri Dönüşüm ve Atık Yönetimi', difficulty: 'easy', sources: ['cevre-geri-donusum', 'cevre-hava-kirliligi', 'cevre-su-kirliligi'] },
  { id: 'gorsel-beceriler', subject: 'Görsel Beceriler', name: 'Görsel Beceriler', difficulty: 'easy', sources: ['gorsel-beceriler-*'] },
  { id: 'astronomi-buyuk-patlama', subject: 'Astronomi', name: 'Evrenin Oluşumu ve Büyük Patlama', difficulty: 'medium', sources: ['astronomi-buyuk-patlama'] },
  { id: 'cografya-dunya-daglari', subject: 'Coğrafya', name: 'Dünya Dağları ve Zirveleri', difficulty: 'medium', sources: ['cografya-dunya-daglari'] },
  { id: 'teknoloji-elektrikli-araclar', subject: 'Teknoloji', name: 'Elektrikli Araçlar ve Şarj', difficulty: 'medium', sources: ['teknoloji-elektrikli-araclar'] },
  { id: 'bilisim-veritabani', subject: 'Bilişim', name: 'Veritabanı Temelleri', difficulty: 'medium', sources: ['bilisim-veritabani'] },
  { id: 'turkce-atasozleri', subject: 'Türkçe', name: 'Atasözleri ve Anlamları', difficulty: 'easy', sources: ['turkce-atasozleri'] },
  { id: 'fizik-elektromanyetik-dalgalar', subject: 'Fizik', name: 'Elektromanyetik Dalgalar', difficulty: 'medium', sources: ['fizik-elektromanyetik-dalgalar'] },
  { id: 'kimya-organik-bilesikler', subject: 'Kimya', name: 'Organik Bileşikler', difficulty: 'medium', sources: ['kimya-organik-bilesikler'] },
  { id: 'cografya-dunya-nehirleri', subject: 'Coğrafya', name: 'Dünya Nehirleri', difficulty: 'medium', sources: ['cografya-dunya-nehirleri'] },
  { id: 'bilisim-isletim-sistemleri', subject: 'Bilişim', name: 'İşletim Sistemleri', difficulty: 'medium', sources: ['bilisim-isletim-sistemleri'] },
  { id: 'edebiyat-destanlar', subject: 'Edebiyat', name: 'Destanlar ve Mitolojik Hikâyeler', difficulty: 'easy', sources: ['edebiyat-destanlar'] },
  { id: 'cografya-dunya-colleri', subject: 'Coğrafya', name: 'Dünya Çölleri', difficulty: 'medium', sources: ['cografya-dunya-colleri'] },
  { id: 'tarih-anadolu-uygarliklari', subject: 'Tarih', name: 'Anadolu Uygarlıkları', difficulty: 'medium', sources: ['tarih-anadolu-uygarliklari'] },
  { id: 'fizik-isik-renkler', subject: 'Fizik', name: 'Işık ve Renkler', difficulty: 'medium', sources: ['fizik-isik-renkler'] },
  { id: 'ingilizce-duzensiz-fiiller', subject: 'İngilizce', name: 'Düzensiz Fiiller', difficulty: 'easy', sources: ['ingilizce-duzensiz-fiiller'] },
  { id: 'basit-hayvanlar-kuslar-baliklar', subject: 'Basit Bilgi', name: 'Hayvanlar: Kuşlar ve Balıklar', difficulty: 'easy', sources: ['basit-hayvanlar-kuslar-baliklar'] },

  /* --------------------------- Lise konuları -------------------------- */
  {
    id: 'lise-matematik-turev', subject: 'Lise Matematik', name: 'Türev ve İntegral', difficulty: 'hard',
    sources: ['lise-matematik-turev'],
    facts: F([
      ['f(x) = x² fonksiyonunun türevi hangisidir?', '2x', 'x', '2', 'x²'],
      ['f(x) = 3x + 5 fonksiyonunun türevi kaçtır?', '3', '5', '3x', '8'],
      ['Sabit bir sayının türevi kaçtır?', '0', '1', 'Sayının kendisi', 'Sonsuz'],
      ['f(x) = e^x fonksiyonunun türevi hangisidir?', 'e^x', 'x·e^x', 'e^(x-1)', '1/e^x'],
      ['f(x) = sin x fonksiyonunun türevi hangisidir?', 'cos x', '−cos x', '−sin x', 'tan x'],
      ['f(x) = ln x fonksiyonunun türevi hangisidir?', '1/x', 'ln x / x', 'x', '1/x²'],
      ['∫ 2x dx integralinin sonucu hangisidir?', 'x² + C', '2x² + C', '2 + C', 'x + C'],
      ['Türevin sıfıra eşit olduğu noktalar için hangisi söylenebilir?', 'Kritik nokta olabilir', 'Her zaman tanımsızdır', 'Her zaman süreksizdir', 'Fonksiyonun değeri sıfırdır'],
      ['Belirli integral ile eğri altında kalan alan arasındaki ilişki hangisidir?', 'Belirli integral eğri altındaki alanı verir', 'Belirli integral her zaman sıfırdır', 'Belirli integral alanla ilgisizdir', 'Belirli integral yalnızca hacim verir'],
      ['f(x) = x³ fonksiyonunun türevi hangisidir?', '3x²', 'x²', '3x', 'x³/3'],
    ]),
  },
  {
    id: 'lise-fizik-elektrik', subject: 'Lise Fizik', name: 'Elektrik ve Manyetizma', difficulty: 'hard',
    sources: ['lise-fizik-elektrik'],
    facts: F([
      ['Ohm yasasına göre gerilim hangi ifadeyle hesaplanır?', 'V = I · R', 'V = I / R', 'V = R / I', 'V = I · t'],
      ['Elektrik direncinin birimi hangisidir?', 'Ohm', 'Amper', 'Volt', 'Watt'],
      ['2 Ω ve 3 Ω’luk iki direnç seri bağlanırsa eşdeğer direnç kaç ohm olur?', '5', '1', '1,2', '6'],
      ['6 Ω ve 3 Ω’luk iki direnç paralel bağlanırsa eşdeğer direnç kaç ohm olur?', '2', '9', '4,5', '3'],
      ['220 V gerilim altında 2 A akım çeken bir cihazın gücü kaç watt’tır?', '440', '110', '242', '220'],
      ['Ampermetre devreye nasıl bağlanır?', 'Seri', 'Paralel', 'Ters yönde', 'Bağlanmaz'],
      ['Manyetik alan şiddetinin birimi hangisidir?', 'Tesla', 'Weber', 'Henry', 'Farad'],
      ['Elektrik akımının birimi hangisidir?', 'Amper', 'Coulomb', 'Volt', 'Ohm'],
      ['Bir metal iletkenin direnci hangi durumda artar?', 'İletkenin boyu uzadığında', 'Kesiti büyüdüğünde', 'Kısa olduğunda', 'Sıcaklığı düştüğünde'],
      ['Direnci sabit tutulan bir devrede gerilim artarsa akım nasıl değişir?', 'Artar', 'Azalır', 'Değişmez', 'Sıfır olur'],
    ]),
  },
  {
    id: 'lise-kimya-organik', subject: 'Lise Kimya', name: 'Organik Kimya', difficulty: 'medium',
    facts: F([
      ['Metan gazının kimyasal formülü hangisidir?', 'CH₄', 'C₂H₆', 'C₂H₄', 'CH₃OH'],
      ['Karboksilik asit grubunun yapısı hangisidir?', '−COOH', '−OH', '−CHO', '−NH₂'],
      ['Alkol grubunun yapısı hangisidir?', '−OH', '−COOH', '−CO−', '−C≡N'],
      ['Etilen (eten) molekülünde karbonlar arasında hangi bağ bulunur?', 'İkili bağ', 'Tekli bağ', 'Üçlü bağ', 'İyonik bağ'],
      ['Asetilen (etin) molekülünde karbonlar arasında hangi bağ bulunur?', 'Üçlü bağ', 'İkili bağ', 'Tekli bağ', 'Hidrojen bağı'],
      ['Yalnızca karbon ve hidrojen atomlarından oluşan bileşiklere ne denir?', 'Hidrokarbon', 'Karbonhidrat', 'Alkol', 'Karboksilik asit'],
      ['Glikozun formülü hangisidir?', 'C₆H₁₂O₆', 'C₁₂H₂₂O₁₁', 'C₂H₅OH', 'CH₃COOH'],
      ['Aynı kapalı formüle sahip, farklı yapıda olan bileşiklere ne denir?', 'İzomer', 'İzotop', 'Polimer', 'Allotrop'],
      ['Aseton hangi fonksiyonel grubu içerir?', 'Karbonil (keton)', 'Karboksil', 'Hidroksil', 'Amin'],
      ['Çok sayıda küçük birimin birleşmesiyle oluşan büyük moleküllere ne denir?', 'Polimer', 'İzomer', 'Monomer', 'Alkan'],
    ]),
  },
  {
    id: 'lise-biyoloji-genetik', subject: 'Lise Biyoloji', name: 'Genetik ve Kalıtım', difficulty: 'medium',
    facts: F([
      ['DNA’da adeninin karşısına hangi baz gelir?', 'Timin', 'Guanin', 'Sitozin', 'Urasil'],
      ['RNA’da timinin yerini hangi baz alır?', 'Urasil', 'Guanin', 'Sitozin', 'Adenin'],
      ['Sağlıklı bir insan somatik hücresinde kaç kromozom bulunur?', '46', '23', '44', '48'],
      ['Kalıtımın temel birimi hangisidir?', 'Gen', 'Kromozom', 'Nükleotit', 'Hücre'],
      ['Mendel’in kalıtım deneylerinde kullandığı canlı hangisidir?', 'Bezelye', 'Sinek', 'Mısır', 'Fare'],
      ['Protein sentezi hücrede hangi yapıda gerçekleşir?', 'Ribozom', 'Lizozom', 'Golgi aygıtı', 'Mitokondri'],
      ['Bir kodon kaç bazdan oluşur?', '3', '2', '4', '1'],
      ['DNA’daki kalıtsal bilginin RNA’ya aktarılmasına ne denir?', 'Transkripsiyon', 'Translasyon', 'Replikasyon', 'Mutasyon'],
      ['DNA molekülünün yapı birimi hangisidir?', 'Nükleotit', 'Amino asit', 'Yağ asidi', 'Glikoz'],
      ['Genlerde meydana gelen kalıcı değişikliklere ne denir?', 'Mutasyon', 'Modifikasyon', 'Adaptasyon', 'Sindirim'],
    ]),
  },
  {
    id: 'lise-edebiyat', subject: 'Lise Türk Dili ve Edebiyatı', name: 'Türk Dili ve Edebiyatı', difficulty: 'medium',
    facts: F([
      ['Divan edebiyatında aşk, doğa ve ayrılık temalarını işleyen kısa lirik şiir türü hangisidir?', 'Gazel', 'Mesnevi', 'Kaside', 'Rubai'],
      ['Divan edebiyatında her beyti kendi arasında uyaklı olan uzun şiir türü hangisidir?', 'Mesnevi', 'Gazel', 'Koşma', 'Tuyuğ'],
      ['Türk edebiyatında ilk romanlardan biri sayılan Taaşşuk-ı Talat ve Fitnat’ın yazarı kimdir?', 'Şemsettin Sami', 'Namık Kemal', 'Ahmet Mithat Efendi', 'Halit Ziya Uşaklıgil'],
      ['Servet-i Fünun döneminin önde gelen şairi hangisidir?', 'Tevfik Fikret', 'Yunus Emre', 'Karacaoğlan', 'Aşık Veysel'],
      ['İnce Memed romanının yazarı kimdir?', 'Yaşar Kemal', 'Orhan Kemal', 'Halide Edip Adıvar', 'Reşat Nuri Güntekin'],
      ['Tasavvufi halk edebiyatının en tanınmış şairlerinden biri hangisidir?', 'Yunus Emre', 'Tevfik Fikret', 'Namık Kemal', 'Şinasi'],
      ['Göktürklerden kalan, Türk edebiyatının ilk yazılı belgeleri sayılan eser hangisidir?', 'Orhun Yazıtları', 'Dede Korkut Hikâyeleri', 'Kutadgu Bilig', 'Divanü Lügati’t-Türk'],
      ['Aşık edebiyatı geleneğinde şiirlerini saz eşliğinde söyleyen şairlere ne denir?', 'Aşık', 'Divan şairi', 'Mutasavvıf', 'Müellif'],
      ['Olayların merkezde olduğu, merak unsurunun öne çıktığı hikâye türüne ne denir?', 'Olay hikâyesi', 'Durum hikâyesi', 'Deneme', 'Makale'],
      ['Tanzimat edebiyatının ilk döneminde sade dil kullanılmasını savunan sanatçılardan biri hangisidir?', 'Şinasi', 'Tevfik Fikret', 'Cenap Şahabettin', 'Ahmet Haşim'],
    ]),
  },
  {
    id: 'lise-tarih', subject: 'Lise Tarih', name: 'Osmanlı ve Türk Tarihi', difficulty: 'medium',
    facts: F([
      ['İstanbul hangi yılda fethedilmiştir?', '1453', '1071', '1517', '1299'],
      ['Malazgirt Savaşı hangi yılda yapılmıştır?', '1071', '1176', '1243', '1402'],
      ['Türkiye Cumhuriyeti hangi tarihte ilan edilmiştir?', '29 Ekim 1923', '23 Nisan 1920', '19 Mayıs 1919', '24 Temmuz 1923'],
      ['Tanzimat Fermanı hangi yılda ilan edilmiştir?', '1839', '1876', '1908', '1856'],
      ['Kanun-i Esasi hangi yılda kabul edilmiştir?', '1876', '1839', '1878', '1909'],
      ['Lozan Barış Antlaşması hangi yılda imzalanmıştır?', '1923', '1920', '1922', '1918'],
      ['Karlofça Antlaşması hangi yılda imzalanmıştır?', '1699', '1571', '1683', '1718'],
      ['TBMM hangi tarihte açılmıştır?', '23 Nisan 1920', '19 Mayıs 1919', '29 Ekim 1923', '1 Temmuz 1920'],
      ['Soyadı Kanunu hangi yılda kabul edilmiştir?', '1934', '1926', '1928', '1940'],
      ['Anadolu’ya ilk büyük Türk akınları hangi devlet döneminde yapılmıştır?', 'Büyük Selçuklu', 'Osmanlı', 'Göktürk', 'Uygur'],
    ]),
  },
  {
    id: 'lise-cografya', subject: 'Lise Coğrafya', name: 'Doğal ve Beşerî Coğrafya', difficulty: 'medium',
    facts: F([
      ['Türkiye’nin en uzun akarsuyu hangisidir?', 'Kızılırmak', 'Fırat', 'Sakarya', 'Yeşilırmak'],
      ['Türkiye’nin en büyük gölü hangisidir?', 'Van Gölü', 'Tuz Gölü', 'Beyşehir Gölü', 'İznik Gölü'],
      ['Türkiye’nin en yüksek dağı hangisidir?', 'Ağrı Dağı', 'Erciyes Dağı', 'Kaçkar Dağı', 'Süphan Dağı'],
      ['Ekvator’un kuzeyinde ve güneyinde 23°27′ uzaklıkta bulunan enlemlere ne denir?', 'Dönence', 'Kutup dairesi', 'Başlangıç meridyeni', 'Çizgisel hız'],
      ['Dünyanın en kalabalık kıtası hangisidir?', 'Asya', 'Afrika', 'Avrupa', 'Amerika'],
      ['Türkiye’nin bulunduğu yarım küre çifti hangisidir?', 'Kuzey ve Doğu', 'Güney ve Batı', 'Kuzey ve Batı', 'Güney ve Doğu'],
      ['Karasal iklimin en belirgin özelliği hangisidir?', 'Kışların soğuk, yazların sıcak ve kurak geçmesi', 'Her mevsim yağışlı olması', 'Yazların serin geçmesi', 'Kışların ılık geçmesi'],
      ['Türkiye’de en fazla yağış alan kıyı kesimi hangisidir?', 'Doğu Karadeniz', 'Ege kıyıları', 'Akdeniz’in batısı', 'Güney Marmara'],
      ['Türkiye’nin en az yağış alan bölümü hangisidir?', 'Konya-Karapınar çevresi', 'Rize çevresi', 'Bolu çevresi', 'Hatay çevresi'],
      ['Mevsimlik sıcaklık farkının en belirgin olduğu bölge hangisidir?', 'Doğu Anadolu', 'Akdeniz', 'Marmara', 'Ege'],
    ]),
  },
  {
    id: 'lise-felsefe', subject: 'Lise Felsefe', name: 'Felsefeye Giriş ve Bilgi Kuramı', difficulty: 'medium',
    facts: F([
      ['Felsefede bilginin kaynağını, sınırlarını ve doğruluğunu inceleyen disiplin hangisidir?', 'Epistemoloji', 'Ontoloji', 'Aksiyoloji', 'Estetik'],
      ['Varlığın ne olduğunu inceleyen felsefe dalı hangisidir?', 'Ontoloji', 'Epistemoloji', 'Etik', 'Mantık'],
      ['“Düşünüyorum, öyleyse varım” sözü hangi filozofa aittir?', 'Descartes', 'Platon', 'Aristoteles', 'Kant'],
      ['“Sorgulanmamış hayat yaşanmaya değmez” sözü hangi filozofa aittir?', 'Sokrates', 'Descartes', 'Kant', 'Nietzsche'],
      ['İdealar kuramını ortaya atan filozof hangisidir?', 'Platon', 'Aristoteles', 'Sokrates', 'Kant'],
      ['Bilginin deney ve gözlemden geldiğini savunan görüş hangisidir?', 'Empirizm', 'Rasyonalizm', 'Septisizm', 'Dogmatizm'],
      ['Bilginin akıl yoluyla elde edilebileceğini savunan görüş hangisidir?', 'Rasyonalizm', 'Empirizm', 'Şüphecilik', 'Faydacılık'],
      ['Ahlaki değerleri inceleyen felsefe dalı hangisidir?', 'Etik', 'Estetik', 'Ontoloji', 'Epistemoloji'],
      ['Doğru düşünmenin biçimsel kurallarını inceleyen disiplin hangisidir?', 'Mantık', 'Etik', 'Politika', 'Retorik'],
      ['“Bilgiyi seven” anlamına gelen filozof kelimesini ilk kullanan düşünür kimdir?', 'Pythagoras', 'Sokrates', 'Aristoteles', 'Thales'],
    ]),
  },
  {
    id: 'lise-ingilizce', subject: 'Lise İngilizce', name: 'İngilizce Dil Bilgisi', difficulty: 'medium',
    facts: F([
      ["What is the past form of 'go'?", 'went', 'goed', 'gone', 'going'],
      ["What is the comparative form of 'good'?", 'better', 'gooder', 'best', 'more good'],
      ['Which sentence is in the present perfect tense?', 'I have finished my homework.', 'I finished my homework yesterday.', 'I am finishing my homework.', 'I will finish my homework.'],
      ["Choose the correct passive form of 'They built the house.'", 'The house was built.', 'The house is building.', 'The house built them.', 'The house has build.'],
      ["What is the past form of 'buy'?", 'bought', 'buyed', 'buied', 'buying'],
      ['____ he like coffee? Choose the correct auxiliary verb.', 'Does', 'Do', 'Is', 'Are'],
      ['If it ____ tomorrow, we will stay at home.', 'rains', 'rained', 'will rain', 'raining'],
      ["What is the plural form of 'child'?", 'children', 'childs', 'childes', 'childrens'],
      ['Which word is an adverb?', 'quickly', 'quick', 'quickness', 'quicken'],
      ['I ____ in Ankara since 2015.', 'have lived', 'lived', 'am living', 'will live'],
    ]),
  },
  {
    id: 'lise-bilisim', subject: 'Lise Bilgisayar', name: 'Programlama ve Algoritma', difficulty: 'medium',
    facts: F([
      ['Bir problemin çözümü için izlenen sınırlı ve kesin adımlar dizisine ne denir?', 'Algoritma', 'Derleyici', 'İşletim sistemi', 'Veritabanı'],
      ['Bir işlemin belirli bir koşul sağlanana kadar tekrarlanmasını sağlayan yapı hangisidir?', 'Döngü', 'Koşul', 'Fonksiyon', 'Sabit'],
      ['İkili sayı sistemindeki 101 sayısı onluk sistemde kaçtır?', '5', '6', '4', '7'],
      ['Python programlama dilinde ekrana yazı yazdırmak için hangi komut kullanılır?', 'print', 'echo', 'display', 'write'],
      ['Bilgisayar kapanınca içeriği silinen geçici bellek hangisidir?', 'RAM', 'ROM', 'SSD', 'HDD'],
      ['Web sayfalarının yapısını tanımlamak için kullanılan işaretleme dili hangisidir?', 'HTML', 'SQL', 'Python', 'HTTP'],
      ['Veritabanından veri çekmek ve sorgulamak için kullanılan dil hangisidir?', 'SQL', 'HTML', 'CSS', 'JSON'],
      ['Programdaki hataları bulup düzeltme sürecine ne denir?', 'Hata ayıklama', 'Derleme', 'Yorumlama', 'Kaydetme'],
      ['Kaynak kodu makine diline çevirmeden satır satır çalıştıran program hangisidir?', 'Yorumlayıcı', 'Derleyici', 'Bağlayıcı', 'Düzenleyici'],
      ['İnternete bağlı her cihaza atanan ve ağda benzersiz olan sayısal adres hangisidir?', 'IP adresi', 'DNS', 'HTML', 'FTP'],
    ]),
  },

  /* ------------------------- Üniversite konuları ---------------------- */
  {
    id: 'universite-matematik-lineer-cebir', subject: 'Üniversite Matematik', name: 'Lineer Cebir', difficulty: 'hard',
    sources: ['universite-matematik-lineer-cebir'],
    facts: F([
      ['[[a, b], [c, d]] biçimindeki 2×2 bir matrisin determinantı hangisidir?', 'ad − bc', 'ab − cd', 'ac − bd', 'a + d − b − c'],
      ['Bir kare matrisin tersinin olabilmesi için determinantı nasıl olmalıdır?', 'Sıfırdan farklı', 'Sıfıra eşit', 'Negatif', 'Tam sayı'],
      ['Birim matrisin köşegen dışındaki elemanları kaçtır?', '0', '1', '−1', 'Tanımsız'],
      ['İç çarpımları sıfır olan iki vektör için hangisi söylenir?', 'Birbirine diktir', 'Paraleldir', 'Aynıdır', 'Zıt yönlüdür'],
      ['A·v = λ·v eşitliğini sağlayan sıfırdan farklı λ değerine ne denir?', 'Özdeğer', 'Özvektör', 'Rank', 'İz'],
      ['Bir matrisin transpozu (devriği) nasıl elde edilir?', 'Satırlar ve sütunlar yer değiştirilir', 'Tüm elemanların işareti değişir', 'Her elemanın karesi alınır', 'Köşegen elemanlar toplanır'],
      ['Satır ve sütun sayısı eşit olan matrise ne denir?', 'Kare matris', 'Sıfır matris', 'Birim matris', 'Dikdörtgen matris'],
      ['Determinantı sıfır olan kare matrise ne denir?', 'Tekil (singüler) matris', 'Birim matris', 'Ortogonal matris', 'Simetrik matris'],
      ['Bir matrisin rankı hangisini ifade eder?', 'Doğrusal bağımsız satır veya sütun sayısını', 'Elemanlarının toplamını', 'Köşegen elemanlarının çarpımını', 'Satır sayısının iki katını'],
      ['İki vektörün iç çarpımı hangi ifadeyle bulunur?', 'a₁b₁ + a₂b₂ + ...', 'a₁b₂ + a₂b₁', 'a₁ − b₁ + a₂ − b₂', 'a₁a₂ + b₁b₂'],
    ]),
  },
  {
    id: 'universite-fizik-kuantum', subject: 'Üniversite Fizik', name: 'Kuantum Fiziği', difficulty: 'hard',
    sources: ['universite-fizik-kuantum'],
    facts: F([
      ['Bir fotonun enerjisini veren ifade hangisidir?', 'E = h·f', 'E = m·c²', 'E = ½·m·v²', 'E = m·g·h'],
      ['Planck sabitinin yaklaşık değeri hangisidir?', '6,63 × 10⁻³⁴ J·s', '3 × 10⁸ m/s', '1,6 × 10⁻¹⁹ C', '9,11 × 10⁻³¹ kg'],
      ['Bir parçacığın konumu ve momentumunun aynı anda kesin olarak bilinemeyeceğini söyleyen ilke hangisidir?', 'Heisenberg belirsizlik ilkesi', 'Pauli dışarlama ilkesi', 'Newton’un eylemsizlik ilkesi', 'Hund kuralı'],
      ['Bir yörüngede en fazla iki elektronun zıt spinli bulunabileceğini söyleyen ilke hangisidir?', 'Pauli dışarlama ilkesi', 'Heisenberg belirsizlik ilkesi', 'Kütle korunumu', 'Kopenhag yorumu'],
      ['Dalga fonksiyonunun mutlak karesi neyi verir?', 'Parçacığın bir yerde bulunma olasılığını', 'Parçacığın kütlesini', 'Parçacığın hızını', 'Parçacığın yükünü'],
      ['Fotoelektrik etkiyi kuantum düşüncesiyle açıklayan fizikçi kimdir?', 'Einstein', 'Newton', 'Maxwell', 'Galileo'],
      ['Bir elektronun spini hangi değerleri alabilir?', '+1/2 ve −1/2', '+1 ve −1', '0 ve 1', '+2 ve −2'],
      ['Schrödinger denklemi neyi tanımlar?', 'Kuantum sisteminin dalga fonksiyonunun zamanla değişimini', 'Gezegenlerin yörüngesini', 'İdeal gazın basıncını', 'Elektrik devresindeki akımı'],
      ['Fotonun momentumu hangi ifadeyle verilir?', 'p = h/λ', 'p = m·g·h', 'p = ½·m·v²', 'p = q·E'],
      ['Işığın kuantumlu enerji paketlerine ne denir?', 'Foton', 'Elektron', 'Fonon', 'Nötron'],
    ]),
  },
  {
    id: 'universite-kimya-termodinamik', subject: 'Üniversite Kimya', name: 'Kimyasal Termodinamik', difficulty: 'hard',
    facts: F([
      ['Bir tepkimenin kendiliğinden gerçekleştiğini gösteren Gibbs serbest enerjisi koşulu hangisidir?', 'ΔG < 0', 'ΔG > 0', 'ΔG = 0', 'ΔH > 0'],
      ['Gibbs serbest enerjisi hangi ifadeyle hesaplanır?', 'ΔG = ΔH − TΔS', 'ΔG = ΔH + TΔS', 'ΔG = TΔS − ΔH', 'ΔG = ΔH · TΔS'],
      ['İdeal gaz denklemi hangisidir?', 'P·V = n·R·T', 'P = n·V', 'P·V = n·T', 'P + V = n·R'],
      ['Düzensizliğin ölçüsü olan termodinamik büyüklük hangisidir?', 'Entropi', 'Entalpi', 'İç enerji', 'Isı kapasitesi'],
      ['Ekzotermik bir tepkimede entalpi değişimi (ΔH) nasıldır?', 'Negatif', 'Pozitif', 'Sıfır', 'Değişmez'],
      ['Bir molde kaç tane tanecik (Avogadro sayısı) bulunur?', '6,02 × 10²³', '3,14 × 10¹⁵', '1,6 × 10⁻¹⁹', '9,8 × 10²'],
      ['Tepkimenin başlaması için aşılması gereken enerji engeline ne denir?', 'Aktivasyon enerjisi', 'Bağ enerjisi', 'İyonlaşma enerjisi', 'Entropi'],
      ['Katalizörün tepkime hızına etkisi nasıldır?', 'Aktivasyon enerjisini düşürerek hızlandırır', 'Tepkimeyi yavaşlatır', 'Ürün miktarını artırır', 'Tepkimede harcanır'],
      ['Le Chatelier ilkesine göre dengedeki bir sisteme ürün eklenirse denge hangi yöne kayar?', 'Girenler yönüne', 'Ürünler yönüne', 'Kaymaz', 'Tepkime durur'],
      ['Sabit basınçta sistemin aldığı ya da verdiği ısı hangi büyüklüğe eşittir?', 'Entalpi değişimi (ΔH)', 'Entropi değişimi (ΔS)', 'İç enerji', 'İş'],
    ]),
  },
  {
    id: 'universite-biyoloji-molekuler', subject: 'Üniversite Biyoloji', name: 'Moleküler Biyoloji', difficulty: 'hard',
    facts: F([
      ['DNA replikasyonu hangi şekilde gerçekleşir?', 'Yarı korunumlu', 'Tam korunumlu', 'Dağılımlı', 'Korunumsuz'],
      ['DNA’daki genetik bilginin mRNA’ya aktarılmasına ne denir?', 'Transkripsiyon', 'Translasyon', 'Replikasyon', 'Splicing'],
      ['mRNA’daki bilgiyle protein sentezlenmesine ne denir?', 'Translasyon', 'Transkripsiyon', 'Replikasyon', 'Mayoz'],
      ['Protein sentezinde amino asitleri ribozoma taşıyan molekül hangisidir?', 'tRNA', 'rRNA', 'DNA', 'ATP'],
      ['PCR kısaltması hangi tekniği ifade eder?', 'Polimeraz Zincir Reaksiyonu', 'Protein Yapı Tayini', 'Plazmid Kopyalama Reaksiyonu', 'Polisakkarit Zincir Reaksiyonu'],
      ['Gen düzenlemede kullanılan, bakterilerde bağışıklık sistemi olarak keşfedilen sistem hangisidir?', 'CRISPR-Cas9', 'PCR', 'Gel elektroforezi', 'Western blot'],
      ['Hücrede enerji taşıyıcı olarak görev yapan molekül hangisidir?', 'ATP', 'DNA', 'Glikoz', 'Kolesterol'],
      ['Hücrenin enerji üretiminden sorumlu organeli hangisidir?', 'Mitokondri', 'Ribozom', 'Lizozom', 'Golgi aygıtı'],
      ['Biyolojik katalizör olan moleküller hangisidir?', 'Enzimler', 'Vitaminler', 'Hormonlar', 'Mineraller'],
      ['Su moleküllerinin derişiminin yüksek olduğu ortamdan düşük olduğu ortama geçişine ne denir?', 'Osmoz', 'Aktif taşıma', 'Endositoz', 'Fagositoz'],
    ]),
  },
  {
    id: 'universite-hukuk-anayasa', subject: 'Üniversite Hukuk', name: 'Anayasa Hukuku', difficulty: 'medium',
    sources: ['universite-hukuk-anayasa'],
    facts: F([
      ['Türkiye’de hâlen yürürlükte olan anayasa hangi yılda kabul edilmiştir?', '1982', '1961', '1924', '1921'],
      ['Türkiye Cumhuriyeti’nde yasama yetkisi hangi organa aittir?', 'Türkiye Büyük Millet Meclisi', 'Cumhurbaşkanlığı', 'Anayasa Mahkemesi', 'Danıştay'],
      ['Cumhurbaşkanlığı hükümet sisteminde yürütme yetkisi kime aittir?', 'Cumhurbaşkanına', 'Başbakana', 'Meclis Başkanına', 'Bakanlar Kuruluna'],
      ['Kanunların Anayasa’ya uygunluğunu denetleyen yüksek mahkeme hangisidir?', 'Anayasa Mahkemesi', 'Yargıtay', 'Danıştay', 'Sayıştay'],
      ['Devletin temel organlarının görevlerini ve bireylerin haklarını belirleyen en üst hukuk normu hangisidir?', 'Anayasa', 'Kanun', 'Yönetmelik', 'Genelge'],
      ['Anayasa’nın ilk üç maddesinde yer alan hükümler için hangisi doğrudur?', 'Değiştirilemez', 'Meclis çoğunluğuyla değiştirilir', 'Referandumla değiştirilir', 'Yönetmelikle değiştirilir'],
      ['Kuvvetler ayrılığı ilkesine göre devletin hangi üç gücü ayrı organlara verilir?', 'Yasama, yürütme ve yargı', 'Merkez, taşra ve yerel', 'Kamu, özel ve sivil', 'Yürütme, denetleme ve planlama'],
      ['Hukuk devleti ilkesi neyi ifade eder?', 'Devletin bütün işlemlerinin hukuk kurallarına bağlı olmasını', 'Devlet memurlarının ayrıcalıklı olmasını', 'Kanunların yalnızca mahkemeleri bağlamasını', 'Yargının yürütmeye bağlı olmasını'],
      ['Anayasa’nın üstünlüğü ilkesine göre hangisi doğrudur?', 'Anayasa, kanunlardan ve diğer hukuk kurallarından üstündür', 'Kanunlar anayasadan üstündür', 'Anayasa yalnızca mahkemeleri bağlar', 'Anayasa ile kanun eşit güçtedir'],
      ['Anayasa’ya göre herkesin kanun önünde eşit olmasına ne denir?', 'Eşitlik ilkesi', 'Masumiyet karinesi', 'Hukuki güvenlik', 'Ölçülülük ilkesi'],
    ]),
  },
  {
    id: 'universite-ekonomi-mikro', subject: 'Üniversite Ekonomi', name: 'Mikroekonomi', difficulty: 'medium',
    facts: F([
      ['Bir seçimden vazgeçilen en iyi alternatifin değerine ne denir?', 'Fırsat maliyeti', 'Toplam maliyet', 'Marjinal maliyet', 'Sabit maliyet'],
      ['Bir malın fiyatı arttığında, diğer koşullar sabitken talep miktarı genellikle nasıl değişir?', 'Azalır', 'Artar', 'Değişmez', 'İki katına çıkar'],
      ['Talep yasasına göre fiyat ile talep miktarı arasındaki ilişki nasıldır?', 'Ters yönlü', 'Doğru yönlü', 'İlişkisiz', 'Her zaman sabit'],
      ['Piyasada tek bir satıcının bulunduğu piyasa yapısı hangisidir?', 'Tekel', 'Tam rekabet', 'Oligopol', 'Monopson'],
      ['Arz ve talebin kesiştiği noktada oluşan fiyata ne denir?', 'Denge fiyatı', 'Tavan fiyat', 'Taban fiyat', 'Maliyet fiyatı'],
      ['Bir malın fiyatındaki değişime talebin duyarlılığını ölçen kavram hangisidir?', 'Talebin fiyat esnekliği', 'Arz miktarı', 'Toplam fayda', 'Piyasa payı'],
      ['Tüketicinin bir maldan bir birim daha tüketmesiyle sağladığı ek faydaya ne denir?', 'Marjinal fayda', 'Toplam maliyet', 'Ortalama hasılat', 'Fırsat maliyeti'],
      ['Çok sayıda satıcı ve alıcının bulunduğu, ürünlerin birbirine benzer olduğu piyasa yapısı hangisidir?', 'Tam rekabet', 'Tekel', 'Oligopol', 'Monopson'],
      ['Az sayıda büyük firmanın piyasaya hâkim olduğu piyasa yapısı hangisidir?', 'Oligopol', 'Tam rekabet', 'Tekel', 'Serbest piyasa'],
      ['Üretimde kullanılan doğal kaynaklara ne denir?', 'Doğal kaynak (toprak)', 'Emek', 'Sermaye', 'Girişimcilik'],
    ]),
  },
  {
    id: 'universite-psikoloji', subject: 'Üniversite Psikoloji', name: 'Psikolojiye Giriş', difficulty: 'medium',
    facts: F([
      ['Psikolojinin bilimsel bir disiplin olarak kurulmasında 1879’da ilk laboratuvarı kuran kişi kimdir?', 'Wilhelm Wundt', 'Sigmund Freud', 'B. F. Skinner', 'Jean Piaget'],
      ['Köpeklerde salya koşullanması deneyini yapan araştırmacı kimdir?', 'Ivan Pavlov', 'John Watson', 'Sigmund Freud', 'Carl Rogers'],
      ['Bilinçdışı süreçlerin davranışı yönettiğini savunan psikanalitik yaklaşımın kurucusu kimdir?', 'Sigmund Freud', 'B. F. Skinner', 'Wilhelm Wundt', 'Abraham Maslow'],
      ['Maslow’un ihtiyaçlar hiyerarşisinde en üst basamakta hangi ihtiyaç yer alır?', 'Kendini gerçekleştirme', 'Fizyolojik ihtiyaçlar', 'Güvenlik', 'Ait olma'],
      ['Çocukların bilişsel gelişimini aşamalar halinde inceleyen kuramcı kimdir?', 'Jean Piaget', 'Ivan Pavlov', 'Sigmund Freud', 'Albert Bandura'],
      ['Öğrenmenin uyarıcı ile tepki arasında bağ kurularak oluştuğunu savunan yaklaşım hangisidir?', 'Davranışçılık', 'Psikanaliz', 'Hümanistik yaklaşım', 'Gestalt'],
      ['Duyusal bellekteki bilginin dikkat edildiğinde aktarıldığı, sınırlı kapasiteli bellek hangisidir?', 'Kısa süreli bellek', 'Uzun süreli bellek', 'Prosedürel bellek', 'Epizodik bellek'],
      ['Olumlu pekiştirme nedir?', 'İstenen davranıştan sonra olumlu bir uyarıcı verilmesi', 'İstenmeyen davranıştan sonra ceza verilmesi', 'Uyarıcının ortadan kaldırılması', 'Davranışın görmezden gelinmesi'],
      ['Davranışların yalnızca gözlenebilir ve ölçülebilir yönlerini incelemeyi savunan yaklaşım hangisidir?', 'Davranışçılık', 'Psikanaliz', 'Bilişsel psikoloji', 'Hümanistik psikoloji'],
      ['İnsanın potansiyelini geliştirmesini ve özgür seçimlerini vurgulayan yaklaşım hangisidir?', 'Hümanistik psikoloji', 'Davranışçılık', 'Psikanaliz', 'Biyolojik yaklaşım'],
    ]),
  },
  {
    id: 'universite-muhendislik', subject: 'Üniversite Mühendislik', name: 'Mühendislik Temelleri ve Malzeme', difficulty: 'hard',
    facts: F([
      ['Bir malzemenin birim alanına düşen çekme kuvvetine ne denir?', 'Gerilme', 'Birim uzama', 'Kesme kuvveti', 'Eğilme momenti'],
      ['Gerilmenin SI birimi hangisidir?', 'Paskal (N/m²)', 'Newton', 'Joule', 'Watt'],
      ['Bir malzemenin gerilmeye karşı direncini gösteren orantı sabiti hangisidir?', 'Elastisite (Young) modülü', 'Poisson oranı', 'Isıl iletkenlik', 'Sürtünme katsayısı'],
      ['Newton’un ikinci yasası hangisidir?', 'F = m·a', 'F = m·v', 'E = m·c²', 'P = F·v'],
      ['Bir akışkanın birim zamanda belirli bir kesitten geçen hacmine ne denir?', 'Debi', 'Basınç', 'Viskozite', 'Özkütle'],
      ['Bir makineden alınan faydalı işin verilen enerjiye oranına ne denir?', 'Verim', 'Güç', 'Momentum', 'Kararlılık'],
      ['Termodinamiğin birinci yasası hangisini ifade eder?', 'Enerjinin korunumunu', 'Entropinin sürekli arttığını', 'Kütle çekimini', 'Mıknatıslanmayı'],
      ['Sıvıya batırılan bir cisme etki eden kaldırma kuvveti hangi ilkeyle açıklanır?', 'Arşimet ilkesi', 'Pascal ilkesi', 'Bernoulli ilkesi', 'Hooke yasası'],
      ['Katı bir malzemenin kırılmadan önce ne kadar uzayabildiğini gösteren özellik hangisidir?', 'Süneklik', 'Sertlik', 'Geçirgenlik', 'Isı kapasitesi'],
      ['1 kilowatt kaç watt’a eşittir?', '1000', '100', '10', '10000'],
    ]),
  },
  {
    id: 'universite-tip', subject: 'Üniversite Tıp', name: 'Tıp ve Anatomi Temelleri', difficulty: 'hard',
    facts: F([
      ['Yetişkin bir insan kalbi kaç odacıklıdır?', '4', '2', '3', '6'],
      ['Vücudun en büyük organı hangisidir?', 'Deri', 'Karaciğer', 'Akciğer', 'Kalp'],
      ['Sinir sisteminin yapı ve işlev birimi hangisidir?', 'Nöron', 'Nefron', 'Alveol', 'Hepatosit'],
      ['Böbreğin yapı ve işlev birimi hangisidir?', 'Nefron', 'Nöron', 'Alveol', 'Osteon'],
      ['Solunum gazı alışverişi akciğerlerde hangi yapılarda gerçekleşir?', 'Alveoller', 'Bronşlar', 'Trake', 'Plevra'],
      ['Kan şekerini düşüren hormon hangisidir?', 'İnsülin', 'Glukagon', 'Adrenalin', 'Tiroksin'],
      ['İnsülin hangi organdan salgılanır?', 'Pankreas', 'Karaciğer', 'Böbrek', 'Mide'],
      ['Sağlıklı bir yetişkinde büyük tansiyon için normal kabul edilen değer yaklaşık kaçtır?', '120 mmHg', '60 mmHg', '200 mmHg', '20 mmHg'],
      ['Kandaki oksijeni taşıyan hücreler hangisidir?', 'Alyuvarlar', 'Akyuvarlar', 'Trombositler', 'Plazma hücreleri'],
      ['Vücudun iç dengesini sabit tutmasına ne denir?', 'Homeostaz', 'Metabolizma', 'Fagositoz', 'Antijen sunumu'],
    ]),
  },
  {
    id: 'universite-bilgisayar', subject: 'Üniversite Bilgisayar', name: 'Veri Yapıları ve Algoritmalar', difficulty: 'hard',
    facts: F([
      ['Son giren ilk çıkar (LIFO) mantığıyla çalışan veri yapısı hangisidir?', 'Yığın (stack)', 'Kuyruk (queue)', 'Bağlı liste', 'Ağaç'],
      ['İlk giren ilk çıkar (FIFO) mantığıyla çalışan veri yapısı hangisidir?', 'Kuyruk (queue)', 'Yığın (stack)', 'Karma tablo', 'Küme'],
      ['Bir diziyi karşılaştırmalı yöntemle en iyi durumda O(n log n) zamanda sıralayan algoritma hangisidir?', 'Birleştirme sıralaması (merge sort)', 'Kabarcık sıralaması', 'Seçmeli sıralama', 'Doğrusal arama'],
      ['İkili arama (binary search) hangi koşulda uygulanabilir?', 'Dizi sıralı olmalıdır', 'Dizi boş olmalıdır', 'Dizide yalnızca bir eleman olmalıdır', 'Dizi tek sayıda eleman içermelidir'],
      ['Bir grafiği başlangıç düğümünden katman katman gezen algoritma hangisidir?', 'Genişlik öncelikli arama (BFS)', 'Derinlik öncelikli arama (DFS)', 'İkili arama', 'Kruskal algoritması'],
      ['Kendisini doğrudan veya dolaylı olarak çağıran fonksiyon yapısına ne denir?', 'Özyineleme', 'Kapsülleme', 'Kalıtım', 'Çok biçimlilik'],
      ['Anahtar-değer çiftlerini ortalama O(1) zamanda aramayı sağlayan veri yapısı hangisidir?', 'Karma tablo (hash table)', 'Yığın', 'Bağlı liste', 'Kuyruk'],
      ['n elemanlı bir dizide doğrusal arama en kötü durumda kaç karşılaştırma yapar?', 'n', 'log₂n', '1', 'n²'],
      ['Yüksekliği h olan tam ikili ağaçta en fazla kaç düğüm bulunur?', '2^(h+1) − 1', '2^h', 'h²', '2h'],
      ['Bir algoritmanın en kötü durum çalışma süresini ifade etmek için kullanılan gösterim hangisidir?', 'Büyük O (Big-O) gösterimi', 'ASCII', 'İkili gösterim', 'Baud oranı'],
    ]),
  },

  /* --------------------------- Basit sorular -------------------------- */
  {
    id: 'basit-hayvanlar-memeliler', subject: 'Basit Bilgi', name: 'Hayvanlar: Memeliler', difficulty: 'easy',
    sources: ['basit-hayvanlar-memeliler'],
    facts: F([
      ['Aşağıdaki hayvanlardan hangisi memelidir?', 'Yunus', 'Köpekbalığı', 'Timsah', 'Kartal'],
      ['Aşağıdaki hayvanlardan hangisi memelidir?', 'Yarasa', 'Penguen', 'Kaplumbağa', 'Kurbağa'],
      ['Memeliler yavrularını nasıl besler?', 'Sütle', 'Otla', 'Balıkla', 'Böcekle'],
      ['Aşağıdaki hayvanlardan hangisi memeli değildir?', 'Timsah', 'Balina', 'İnek', 'Yarasa'],
      ['Aşağıdaki hayvanlardan hangisi uçabilen bir memelidir?', 'Yarasa', 'Kartal', 'Penguen', 'Arı'],
      ['Aşağıdaki hayvanlardan hangisi memelidir?', 'Balina', 'Ton balığı', 'Ahtapot', 'Yengeç'],
      ['Memeliler solunumu nasıl yapar?', 'Akciğerlerle', 'Solungaçlarla', 'Deriyle', 'Trake ile'],
      ['Aşağıdaki hayvanlardan hangisi yavrusunu emzirir?', 'Kedi', 'Tavuk', 'Balık', 'Yılan'],
      ['Vücudu kıllarla kaplı olan hayvan grubu hangisidir?', 'Memeliler', 'Kuşlar', 'Sürüngenler', 'Balıklar'],
      ['Aşağıdaki hayvanlardan hangisi memeli değildir?', 'Kartal', 'Kedi', 'At', 'Fil'],
    ]),
  },
  {
    id: 'basit-meyveler-sebzeler', subject: 'Basit Bilgi', name: 'Meyveler ve Sebzeler', difficulty: 'easy',
    sources: ['basit-meyveler-sebzeler'],
    facts: F([
      ['Aşağıdakilerden hangisi bir meyvedir?', 'Elma', 'Havuç', 'Patates', 'Ispanak'],
      ['Aşağıdakilerden hangisi bir sebzedir?', 'Havuç', 'Çilek', 'Muz', 'Kiraz'],
      ['Sarı renkli, uzun ve maymunların çok sevdiği meyve hangisidir?', 'Muz', 'Elma', 'Üzüm', 'Karpuz'],
      ['Kırmızı renkli, içi sulu ve çekirdekli yaz meyvesi hangisidir?', 'Karpuz', 'Patates', 'Soğan', 'Kabak'],
      ['Aşağıdakilerden hangisi turunçgil değildir?', 'Çilek', 'Portakal', 'Limon', 'Mandalina'],
      ['Aşağıdakilerden hangisi yeşil yapraklı bir sebzedir?', 'Ispanak', 'Muz', 'Kiraz', 'Şeftali'],
      ['Sarımsak ve soğan hangi grupta yer alır?', 'Sebzeler', 'Meyveler', 'Kuruyemişler', 'Tahıllar'],
      ['Kabuğu sert olan ve kuruyemiş olarak tüketilen besin hangisidir?', 'Ceviz', 'Domates', 'Salatalık', 'Marul'],
      ['Aşağıdakilerden hangisi meyvedir?', 'Üzüm', 'Biber', 'Patlıcan', 'Marul'],
      ['Kabukları soyularak yenen, dilimli turuncu meyve hangisidir?', 'Mandalina', 'Karpuz', 'Kavun', 'Çilek'],
    ]),
  },
  {
    id: 'basit-renkler-sekiller', subject: 'Basit Bilgi', name: 'Renkler ve Şekiller', difficulty: 'easy',
    sources: ['basit-renkler-sekiller'],
    facts: F([
      ['Gökyüzü açık havada genellikle hangi renktir?', 'Mavi', 'Kırmızı', 'Sarı', 'Siyah'],
      ['Kar hangi renktir?', 'Beyaz', 'Mavi', 'Yeşil', 'Kahverengi'],
      ['Üç kenarı olan şekil hangisidir?', 'Üçgen', 'Kare', 'Daire', 'Dikdörtgen'],
      ['Dört kenarı eşit uzunlukta olan şekil hangisidir?', 'Kare', 'Üçgen', 'Daire', 'Beşgen'],
      ['Kenarı olmayan yuvarlak şekil hangisidir?', 'Daire', 'Kare', 'Üçgen', 'Dikdörtgen'],
      ['Çimen ve yapraklar genellikle hangi renktir?', 'Yeşil', 'Mor', 'Pembe', 'Gri'],
      ['Muz hangi renktedir?', 'Sarı', 'Mavi', 'Mor', 'Siyah'],
      ['Trafikte “dur” anlamına gelen ışık hangi renktir?', 'Kırmızı', 'Yeşil', 'Mavi', 'Beyaz'],
      ['Altı kenarı olan şekil hangisidir?', 'Altıgen', 'Beşgen', 'Yedigen', 'Sekizgen'],
      ['Kanın rengi hangisidir?', 'Kırmızı', 'Mavi', 'Yeşil', 'Sarı'],
    ]),
  },
  {
    id: 'basit-tasitlar-meslekler', subject: 'Basit Bilgi', name: 'Taşıtlar ve Meslekler', difficulty: 'easy',
    sources: ['basit-tasitlar-meslekler'],
    facts: F([
      ['Uçak nerede uçar?', 'Gökyüzünde', 'Denizde', 'Ray üzerinde', 'Toprak altında'],
      ['Hastaları muayene eden ve tedavi eden kişi kimdir?', 'Doktor', 'Öğretmen', 'Fırıncı', 'Şoför'],
      ['Okulda ders anlatan kişi kimdir?', 'Öğretmen', 'Doktor', 'İtfaiyeci', 'Terzi'],
      ['Yangınları söndüren meslek grubu hangisidir?', 'İtfaiyeciler', 'Polisler', 'Doktorlar', 'Aşçılar'],
      ['Denizde yolcu ve yük taşıyan taşıt hangisidir?', 'Gemi', 'Uçak', 'Tren', 'Bisiklet'],
      ['Ray üzerinde hareket eden taşıt hangisidir?', 'Tren', 'Otobüs', 'Uçak', 'Gemi'],
      ['Ekmeği fırında pişiren kişi kimdir?', 'Fırıncı', 'Terzi', 'Marangoz', 'Berber'],
      ['Saç kesen ve saç şekillendiren kişi kimdir?', 'Berber', 'Aşçı', 'Şoför', 'Öğretmen'],
      ['İki tekerlekli, pedal çevirerek gidilen taşıt hangisidir?', 'Bisiklet', 'Tren', 'Gemi', 'Uçak'],
      ['Yemek pişiren kişiye ne denir?', 'Aşçı', 'Şoför', 'Bahçıvan', 'Doktor'],
    ]),
  },
  {
    id: 'basit-gunluk-yasam', subject: 'Basit Bilgi', name: 'Günlük Yaşam ve Vücudumuz', difficulty: 'easy',
    sources: ['basit-gunluk-yasam'],
    facts: F([
      ['Gözlerimizle ne yaparız?', 'Görürüz', 'Duyarız', 'Tadarız', 'Koklarız'],
      ['Kulaklarımızla ne yaparız?', 'Duyarız', 'Görürüz', 'Koklarız', 'Tadarız'],
      ['Burnumuzla ne yaparız?', 'Koklarız', 'Duyarız', 'Görürüz', 'Yürürüz'],
      ['Dişlerimizi günde en az kaç kez fırçalamalıyız?', '2', '0', '1 ayda bir', 'Hiç'],
      ['Ellerimizi ne zaman yıkamalıyız?', 'Yemekten önce ve sonra', 'Sadece yılda bir', 'Hiçbir zaman', 'Yalnızca banyoda'],
      ['Bir yılda kaç mevsim vardır?', '4', '2', '3', '12'],
      ['Bir haftada kaç gün vardır?', '7', '5', '10', '12'],
      ['Bir yılda kaç ay vardır?', '12', '7', '10', '24'],
      ['Güneş ne zaman doğar?', 'Sabah', 'Gece yarısı', 'Akşam', 'Hiçbir zaman'],
      ['Sabah uyandıktan sonra dişlerimizi neyle fırçalarız?', 'Diş fırçası ve macunla', 'Kaşıkla', 'Tarakla', 'Havluyla'],
    ]),
  },
];
