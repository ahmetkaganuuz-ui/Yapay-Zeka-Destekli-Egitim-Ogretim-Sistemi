import type { Difficulty } from '@/lib/types';

/**
 * Yerel oyun kütüphanesi.
 *
 * Jüri sunumu için AI sağlayıcısına ihtiyaç duymayan hazır testler.
 * İçerik testleri elle yazılmıştır; matematik/mantık testleri kodla
 * üretildiği için doğru cevaplar hesaplanır (uydurma bilgi yoktur).
 */

export interface CatalogQuestion {
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  timeLimit: number;
}

export interface CatalogQuiz {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  questions: CatalogQuestion[];
}

export interface CatalogSummary {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  questionCount: number;
}

/* -------------------------------------------------------------------------- */
/*  Deterministik yardımcılar                                                 */
/* -------------------------------------------------------------------------- */

/** Aynı tohum her zaman aynı sırayı üretir (sunucu/istemci tutarlılığı). */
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

/** Doğru cevap + üç çeldiriciyi karıştırıp soruyu kurar. */
function question(
  text: string,
  correct: string,
  wrong: [string, string, string],
  seed: string,
): CatalogQuestion {
  const options = shuffled([correct, ...wrong], seed);
  return {
    questionText: text,
    options,
    correctOptionIndex: options.indexOf(correct),
    timeLimit: 20,
  };
}

/** Sayısal soru: çeldiriciler doğru cevabın yakınında üretilir. */
function numericQuestion(
  text: string,
  answer: number,
  spread: number,
  seed: string,
): CatalogQuestion {
  const rand = seeded(seed);
  const distractors = new Set<number>();
  let guard = 0;
  while (distractors.size < 3 && guard < 200) {
    guard += 1;
    const delta = 1 + Math.floor(rand() * Math.max(2, spread));
    const candidate = answer + (rand() < 0.5 ? -delta : delta);
    if (candidate !== answer) distractors.add(candidate);
  }
  let extra = 1;
  while (distractors.size < 3) {
    distractors.add(answer + extra);
    extra += 1;
  }
  const options = shuffled([...distractors].map(String), seed).slice(0, 3);
  const all = [...options];
  const index = Math.floor(rand() * 4);
  all.splice(index, 0, String(answer));
  return {
    questionText: text,
    options: all,
    correctOptionIndex: index,
    timeLimit: 20,
  };
}

type CuratedRow = [text: string, correct: string, w1: string, w2: string, w3: string];

function curated(
  id: string,
  title: string,
  subject: string,
  difficulty: Difficulty,
  rows: CuratedRow[],
  timeLimit = 20,
): CatalogQuiz {
  return {
    id,
    title,
    subject,
    difficulty,
    questions: rows.map(([text, correct, w1, w2, w3], index) => ({
      ...question(text, correct, [w1, w2, w3], `${id}-${index}`),
      timeLimit,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/*  Elle yazılmış testler                                                     */
/* -------------------------------------------------------------------------- */

const SOLAR_SYSTEM: CatalogQuiz = curated(
  'gunes-sistemi',
  'Güneş Sistemi Bilgi Yarışması',
  'Fen Bilimleri',
  'medium',
  [
    ['Güneş’e en yakın gezegen hangisidir?', 'Merkür', 'Venüs', 'Dünya', 'Mars'],
    ['Güneş Sistemi’ndeki en büyük gezegen hangisidir?', 'Jüpiter', 'Satürn', 'Neptün', 'Dünya'],
    ['“Kızıl Gezegen” olarak bilinen gezegen hangisidir?', 'Mars', 'Merkür', 'Jüpiter', 'Venüs'],
    ['Halkalarıyla ünlü gaz devi hangisidir?', 'Satürn', 'Mars', 'Venüs', 'Merkür'],
    ['Dünya’nın tek doğal uydusu hangisidir?', 'Ay', 'Phobos', 'Europa', 'Titan'],
    ['Güneş Sistemi’nin merkezindeki yıldız hangisidir?', 'Güneş', 'Sirius', 'Polaris', 'Vega'],
    ['Yüzey sıcaklığı en yüksek gezegen hangisidir?', 'Venüs', 'Merkür', 'Mars', 'Jüpiter'],
    ['Güneş’ten en uzak gezegen hangisidir?', 'Neptün', 'Uranüs', 'Satürn', 'Jüpiter'],
    ['Plüton günümüzde hangi sınıfta yer alır?', 'Cüce gezegen', 'Gaz devi', 'Yıldız', 'Uydu'],
    ['Bir yıldızın etrafında dolanan büyük gök cismine ne denir?', 'Gezegen', 'Kuyruklu yıldız', 'Meteor', 'Asteroit'],
  ],
  25,
);

const CURATED: CatalogQuiz[] = [
  SOLAR_SYSTEM,
  curated('uzay-gezegenler', 'Uzay ve Gezegenler', 'Fen Bilimleri', 'medium', [
    ['İçinde bulunduğumuz galaksinin adı nedir?', 'Samanyolu', 'Andromeda', 'Triangulum', 'Sombrero'],
    ['Işık yılı neyin birimidir?', 'Uzaklık', 'Zaman', 'Hız', 'Kütle'],
    ['Dünya’nın Güneş etrafındaki bir turu yaklaşık ne kadar sürer?', '365 gün', '24 saat', '30 gün', '100 gün'],
    ['Ay tutulması hangi durumda gerçekleşir?', 'Dünya, Güneş ile Ay arasına girdiğinde', 'Ay, Güneş ile Dünya arasına girdiğinde', 'Güneş söndüğünde', 'Dünya kendi ekseninde dönerken'],
    ['Uzay boşluğunda ses yayılır mı?', 'Hayır, iletecek madde yoktur', 'Evet, her yönde yayılır', 'Yalnızca geceleri', 'Yalnızca gezegenlerde'],
  ]),
  curated('dunya-ay', 'Dünya ve Ay', 'Fen Bilimleri', 'easy', [
    ['Dünya kendi ekseni etrafındaki dönüşünü yaklaşık ne kadar sürede tamamlar?', '24 saat', '12 saat', '365 gün', '30 gün'],
    ['Mevsimlerin oluşmasının temel nedeni nedir?', 'Dünya’nın eksen eğikliği', 'Dünya’nın Güneş’e uzaklığı', 'Ay’ın evreleri', 'Güneş’in dönüşü'],
    ['Ay’ın evreleri yaklaşık kaç günde bir tekrarlanır?', '29,5 gün', '7 gün', '365 gün', '24 saat'],
    ['Gece ve gündüzün oluşma nedeni nedir?', 'Dünya’nın kendi ekseni etrafında dönmesi', 'Ay’ın dönmesi', 'Dünya’nın Güneş etrafında dolanması', 'Güneş’in sönmesi'],
    ['Dünya’nın en dış katmanı hangisidir?', 'Yer kabuğu', 'Manto', 'Dış çekirdek', 'İç çekirdek'],
  ]),
  curated('insan-vucudu', 'İnsan Vücudu', 'Fen Bilimleri', 'easy', [
    ['Kanı vücuda pompalayan organ hangisidir?', 'Kalp', 'Akciğer', 'Mide', 'Böbrek'],
    ['Solunum organımız hangisidir?', 'Akciğer', 'Karaciğer', 'Kalp', 'Böbrek'],
    ['Vücudumuzun en büyük organı hangisidir?', 'Deri', 'Karaciğer', 'Beyin', 'Akciğer'],
    ['Sindirimde besinlerin parçalandığı organ hangisidir?', 'Mide', 'Kalp', 'Akciğer', 'Beyin'],
    ['İskeleti oluşturan yapılar hangileridir?', 'Kemikler', 'Kaslar', 'Sinirler', 'Damarlar'],
  ]),
  curated('bitkiler', 'Bitkiler ve Fotosentez', 'Fen Bilimleri', 'medium', [
    ['Fotosentezde bitkiler hangi gazı kullanır?', 'Karbondioksit', 'Oksijen', 'Azot', 'Hidrojen'],
    ['Fotosentez sonucunda hangi gaz açığa çıkar?', 'Oksijen', 'Karbondioksit', 'Azot', 'Metan'],
    ['Bitkilere yeşil rengini veren pigment hangisidir?', 'Klorofil', 'Hemoglobin', 'Keratin', 'Melanin'],
    ['Su ve mineralleri bitki hangi organıyla alır?', 'Kök', 'Yaprak', 'Çiçek', 'Meyve'],
    ['Fotosentez için gerekli enerji kaynağı nedir?', 'Güneş ışığı', 'Rüzgâr', 'Toprak ısısı', 'Ses'],
  ]),
  curated('kuvvet-hareket', 'Kuvvet ve Hareket', 'Fen Bilimleri', 'medium', [
    ['Kuvvetin SI birimi nedir?', 'Newton', 'Joule', 'Watt', 'Pascal'],
    ['Cisimleri Dünya’ya doğru çeken kuvvet hangisidir?', 'Yerçekimi', 'Sürtünme', 'Manyetik kuvvet', 'İtme kuvveti'],
    ['Hareketi zorlaştıran kuvvet hangisidir?', 'Sürtünme', 'Yerçekimi', 'İtme', 'Çekme'],
    ['Hız nasıl hesaplanır?', 'Yol / zaman', 'Zaman / yol', 'Kütle × hız', 'Kuvvet / alan'],
    ['Kütlenin SI birimi nedir?', 'Kilogram', 'Newton', 'Joule', 'Saniye'],
  ]),
  curated('madde-isi', 'Madde ve Isı', 'Fen Bilimleri', 'easy', [
    ['Su deniz seviyesinde kaç °C’de donar?', '0 °C', '100 °C', '32 °C', '-10 °C'],
    ['Su deniz seviyesinde kaç °C’de kaynar?', '100 °C', '0 °C', '50 °C', '212 °C'],
    ['Maddenin hâlleri hangileridir?', 'Katı, sıvı, gaz', 'Sıcak, soğuk, ılık', 'Ağır, hafif, orta', 'Parlak, mat, saydam'],
    ['Isının SI birimi nedir?', 'Joule', 'Newton', 'Amper', 'Volt'],
    ['Isıtılan maddelerin hacmi genellikle ne olur?', 'Artar', 'Azalır', 'Değişmez', 'Sıfırlanır'],
  ]),
  curated('elektrik', 'Elektrik Devreleri', 'Fen Bilimleri', 'medium', [
    ['Elektrik akımının birimi nedir?', 'Amper', 'Volt', 'Ohm', 'Watt'],
    ['Basit bir elektrik devresinde enerji kaynağı nedir?', 'Pil', 'Anahtar', 'Ampul', 'Kablo'],
    ['Aşağıdakilerden hangisi elektriği iletir?', 'Bakır tel', 'Cam', 'Plastik', 'Kauçuk'],
    ['Aşağıdakilerden hangisi yalıtkandır?', 'Plastik', 'Demir', 'Bakır', 'Alüminyum'],
    ['Devrede ışık veren eleman hangisidir?', 'Ampul', 'Direnç', 'Anahtar', 'Pil'],
  ]),
  curated('turkiye-cografya', 'Türkiye Coğrafyası', 'Sosyal Bilgiler', 'easy', [
    ['Türkiye’nin başkenti hangi ildir?', 'Ankara', 'İstanbul', 'İzmir', 'Bursa'],
    ['Türkiye’nin en uzun nehri hangisidir?', 'Kızılırmak', 'Fırat', 'Dicle', 'Sakarya'],
    ['Türkiye’nin en büyük gölü hangisidir?', 'Van Gölü', 'Tuz Gölü', 'Beyşehir Gölü', 'Eğirdir Gölü'],
    ['Türkiye’nin en yüksek dağı hangisidir?', 'Ağrı Dağı', 'Erciyes', 'Uludağ', 'Kaçkar'],
    ['Türkiye’nin üç tarafı neyle çevrilidir?', 'Denizlerle', 'Çöllerle', 'Buzullarla', 'Ormanlarla'],
  ]),
  curated('dunya-cografya', 'Dünya Coğrafyası', 'Sosyal Bilgiler', 'medium', [
    ['Dünyanın en büyük okyanusu hangisidir?', 'Pasifik', 'Atlas', 'Hint', 'Arktik'],
    ['Dünyanın en uzun nehri hangisidir?', 'Nil', 'Amazon', 'Mississippi', 'Tuna'],
    ['Dünyanın en büyük sıcak çölü hangisidir?', 'Sahara', 'Gobi', 'Kalahari', 'Atacama'],
    ['Dünyanın en yüksek dağı hangisidir?', 'Everest', 'K2', 'Kilimanjaro', 'Mont Blanc'],
    ['Yüzölçümü en büyük kıta hangisidir?', 'Asya', 'Afrika', 'Avrupa', 'Kuzey Amerika'],
  ]),
  curated('turkiye-tarihi', 'Türkiye Tarihi', 'Tarih', 'medium', [
    ['Cumhuriyet hangi yıl ilan edilmiştir?', '1923', '1920', '1919', '1938'],
    ['İstanbul hangi yıl fethedilmiştir?', '1453', '1071', '1299', '1517'],
    ['Malazgirt Savaşı hangi yıl yapılmıştır?', '1071', '1453', '1299', '1402'],
    ['Türkiye Büyük Millet Meclisi hangi yıl açılmıştır?', '1920', '1923', '1919', '1930'],
    ['Lozan Barış Antlaşması hangi yıl imzalanmıştır?', '1923', '1920', '1918', '1939'],
  ]),
  curated('dunya-tarihi', 'Dünya Tarihi', 'Tarih', 'medium', [
    ['İkinci Dünya Savaşı hangi yıllar arasında yaşanmıştır?', '1939-1945', '1914-1918', '1929-1935', '1945-1950'],
    ['Fransız Devrimi hangi yıl başlamıştır?', '1789', '1815', '1648', '1917'],
    ['Birinci Dünya Savaşı hangi yıllar arasında sürmüştür?', '1914-1918', '1939-1945', '1900-1905', '1920-1924'],
    ['Matbaayı Avrupa’da yaygınlaştıran kişi kimdir?', 'Johannes Gutenberg', 'Leonardo da Vinci', 'Isaac Newton', 'Galileo Galilei'],
    ['Roma İmparatorluğu’nun başkenti hangi şehirdi?', 'Roma', 'Atina', 'İskenderiye', 'Paris'],
  ]),
  curated('turkce-dil', 'Türkçe Dil Bilgisi', 'Türkçe', 'easy', [
    ['Türk alfabesinde kaç harf vardır?', '29', '26', '28', '32'],
    ['Türkçede kaç sesli (ünlü) harf vardır?', '8', '6', '10', '12'],
    ['“Kitap” kelimesinin çoğulu hangisidir?', 'Kitaplar', 'Kitablar', 'Kitapçık', 'Kitaplık'],
    ['Özel adlar cümle içinde nasıl yazılır?', 'Büyük harfle başlar', 'Tamamen küçük yazılır', 'Tamamen büyük yazılır', 'Kural yoktur'],
    ['Cümlede yüklemi bulmak için hangi soru sorulur?', 'Ne, kim, nasıl', 'Nerede, ne zaman', 'Neden, niçin', 'Kaç, kaçıncı'],
  ]),
  curated('turk-edebiyat', 'Türk Edebiyatı', 'Edebiyat', 'medium', [
    ['İstiklal Marşı’nın yazarı kimdir?', 'Mehmet Akif Ersoy', 'Yahya Kemal Beyatlı', 'Orhan Veli', 'Nazım Hikmet'],
    ['“Çalıkuşu” romanının yazarı kimdir?', 'Reşat Nuri Güntekin', 'Halit Ziya Uşaklıgil', 'Yakup Kadri', 'Peyami Safa'],
    ['“İnce Memed” romanının yazarı kimdir?', 'Yaşar Kemal', 'Sabahattin Ali', 'Orhan Kemal', 'Kemal Tahir'],
    ['“Kuyucaklı Yusuf” romanının yazarı kimdir?', 'Sabahattin Ali', 'Yaşar Kemal', 'Reşat Nuri Güntekin', 'Ahmet Hamdi Tanpınar'],
    ['Halk şiirinde en çok kullanılan nazım birimi hangisidir?', 'Dörtlük', 'Sone', 'Terza rima', 'Serbest şiir'],
  ]),
  curated('ataturk', 'Atatürk ve Cumhuriyet', 'Tarih', 'easy', [
    ['Atatürk nerede doğmuştur?', 'Selanik', 'Ankara', 'İstanbul', 'İzmir'],
    ['Atatürk 19 Mayıs 1919’da hangi şehre çıkmıştır?', 'Samsun', 'Trabzon', 'Sivas', 'Erzurum'],
    ['Soyadı Kanunu hangi yıl çıkarılmıştır?', '1934', '1923', '1928', '1938'],
    ['TBMM hangi tarihte açılmıştır?', '23 Nisan 1920', '29 Ekim 1923', '19 Mayıs 1919', '30 Ağustos 1922'],
    ['Atatürk hangi tarihte vefat etmiştir?', '10 Kasım 1938', '10 Kasım 1939', '29 Ekim 1938', '19 Mayıs 1938'],
  ]),
  curated('genel-kultur', 'Genel Kültür', 'Genel Kültür', 'easy', [
    ['Türkiye’nin para birimi nedir?', 'Türk lirası', 'Euro', 'Dolar', 'Dinar'],
    ['Bir yılda kaç ay vardır?', '12', '10', '11', '13'],
    ['Bir haftada kaç gün vardır?', '7', '5', '6', '8'],
    ['Türkiye’nin uluslararası telefon kodu nedir?', '+90', '+1', '+44', '+49'],
    ['Olimpiyat Oyunları kaç yılda bir yapılır?', '4', '2', '3', '5'],
  ]),
  curated('matematik-temel', 'Matematik Temel', 'Matematik', 'easy', [
    ['7 × 8 kaçtır?', '56', '54', '64', '48'],
    ['144’ün karekökü kaçtır?', '12', '14', '16', '11'],
    ['Bir üçgenin iç açıları toplamı kaç derecedir?', '180', '360', '90', '270'],
    ['0 çift bir sayı mıdır?', 'Evet', 'Hayır', 'Sadece pozitifken', 'Tanımsızdır'],
    ['1 asal sayı mıdır?', 'Hayır', 'Evet', 'Sadece tek asal', 'Bazen'],
  ]),
  curated('geometri', 'Geometri', 'Matematik', 'medium', [
    ['Üçgenin kaç kenarı vardır?', '3', '4', '5', '6'],
    ['Kenar uzunluğu a olan karenin alanı nedir?', 'a²', '4a', '2a', 'a³'],
    ['Yarıçapı r olan dairenin çevresi nedir?', '2πr', 'πr²', 'πr', '4πr'],
    ['Dikdörtgenin alanı nasıl bulunur?', 'Kısa kenar × uzun kenar', 'Tüm kenarların toplamı', 'Kenar × 2', 'Köşegen × 2'],
    ['Küpün kaç yüzü vardır?', '6', '4', '8', '12'],
  ]),
  curated('ingilizce-kelime', 'İngilizce Kelime', 'İngilizce', 'easy', [
    ['“Apple” kelimesinin Türkçe karşılığı nedir?', 'Elma', 'Armut', 'Muz', 'Kiraz'],
    ['“Book” kelimesinin Türkçe karşılığı nedir?', 'Kitap', 'Defter', 'Kalem', 'Silgi'],
    ['“Water” kelimesinin Türkçe karşılığı nedir?', 'Su', 'Süt', 'Çay', 'Meyve suyu'],
    ['“School” kelimesinin Türkçe karşılığı nedir?', 'Okul', 'Hastane', 'Market', 'Park'],
    ['“Friend” kelimesinin Türkçe karşılığı nedir?', 'Arkadaş', 'Öğretmen', 'Kardeş', 'Komşu'],
  ]),
  curated('bilgisayar', 'Bilgisayar ve Teknoloji', 'Bilişim', 'medium', [
    ['CPU’nun Türkçe karşılığı nedir?', 'Merkezi işlem birimi', 'Ekran kartı', 'Sabit disk', 'Güç kaynağı'],
    ['RAM ne tür bir bellektir?', 'Geçici (uçucu) bellek', 'Kalıcı bellek', 'Manyetik disk', 'Optik disk'],
    ['“HTTP” neyin kısaltmasıdır?', 'HyperText Transfer Protocol', 'High Tech Transfer Program', 'Home Tool Transfer Process', 'Host Text Terminal Protocol'],
    ['Klavye hangi tür bir donanımdır?', 'Giriş birimi', 'Çıkış birimi', 'Depolama birimi', 'İşlem birimi'],
    ['Bilgisayar programlarına genel olarak ne denir?', 'Yazılım', 'Donanım', 'Ağ', 'Veri tabanı'],
  ]),
  curated('saglik-beslenme', 'Sağlık ve Beslenme', 'Fen Bilimleri', 'easy', [
    ['C vitamini en çok hangi besinlerde bulunur?', 'Turunçgiller', 'Ekmek', 'Pirinç', 'Zeytinyağı'],
    ['Kemik gelişimi için hangi mineral önemlidir?', 'Kalsiyum', 'Demir', 'Sodyum', 'Potasyum'],
    ['D vitamini en çok hangi yolla alınır?', 'Güneş ışığı', 'Sadece sudan', 'Sadece ekmekten', 'Uykudan'],
    ['Kan yapımında önemli olan mineral hangisidir?', 'Demir', 'Kalsiyum', 'Magnezyum', 'İyot'],
    ['Vücudumuzun en temel ihtiyacı olan sıvı hangisidir?', 'Su', 'Meyve suyu', 'Süt', 'Çay'],
  ]),
];

/* -------------------------------------------------------------------------- */
/*  Üretilen matematik / mantık testleri                                      */
/* -------------------------------------------------------------------------- */

const math = (id: string, title: string, questions: CatalogQuestion[], difficulty: Difficulty = 'easy'): CatalogQuiz => ({
  id,
  title,
  subject: 'Matematik',
  difficulty,
  questions,
});

function multiplicationQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 11 }, (_, i) => {
    const table = i + 2;
    return math(
      `carpim-${table}`,
      `${table}'ler Çarpım Tablosu`,
      [3, 4, 5, 6, 7].map((factor, q) =>
        numericQuestion(`${table} × ${factor} = ?`, table * factor, table + 4, `carpim-${table}-${q}`),
      ),
    );
  });
}

function divisionQuizzes(): CatalogQuiz[] {
  return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((divisor, i) =>
    math(
      `bolme-${divisor}`,
      `Bölme İşlemi · ${divisor}'ye Bölme`,
      [4, 6, 8, 9, 12].map((quotient, q) =>
        numericQuestion(
          `${divisor * quotient} ÷ ${divisor} = ?`,
          quotient,
          3,
          `bolme-${divisor}-${q}`,
        ),
      ),
    ),
  );
}

function additionQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 8 }, (_, i) => {
    const a = 1200 + i * 317;
    const b = 480 + i * 149;
    return math(
      `toplama-${i + 1}`,
      `Toplama İşlemi · ${a} + ${b}`,
      [0, 11, 27, 48, 76].map((offset, q) =>
        numericQuestion(`${a + offset} + ${b + offset * 2} = ?`, a + b + offset * 3, 40, `toplama-${i}-${q}`),
      ),
    );
  });
}

function subtractionQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 8 }, (_, i) => {
    const a = 9000 - i * 101;
    const b = 1234 + i * 57;
    return math(
      `cikarma-${i + 1}`,
      `Çıkarma İşlemi · ${a} - ${b}`,
      [0, 13, 29, 44, 61].map((offset, q) =>
        numericQuestion(`${a + offset} - ${b} = ?`, a + offset - b, 35, `cikarma-${i}-${q}`),
      ),
    );
  });
}

function squareQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 10 }, (_, i) => {
    const base = 11 + i * 5;
    return math(
      `kareler-${base}`,
      `Kareler · ${base}-${base + 4}`,
      [0, 1, 2, 3, 4].map((offset) => {
        const n = base + offset;
        return numericQuestion(`${n}² = ?`, n * n, Math.max(10, Math.round(n * 1.5)), `kareler-${base}-${offset}`);
      }),
      'medium',
    );
  });
}

function powerQuizzes(): CatalogQuiz[] {
  return [2, 3, 4, 5, 6, 7, 8, 10].map((base) =>
    math(
      `uslu-${base}`,
      `${base} Sayısının Kuvvetleri`,
      [2, 3, 4, 5, 6].map((exp, q) =>
        numericQuestion(
          `${base}^${exp} = ?`,
          base ** exp,
          Math.max(8, Math.round(base ** exp * 0.25)),
          `uslu-${base}-${q}`,
        ),
      ),
      'medium',
    ),
  );
}

function percentQuizzes(): CatalogQuiz[] {
  const bases = [200, 400, 500, 800, 1200];
  return Array.from({ length: 10 }, (_, i) => {
    const percent = (i + 1) * 10;
    return math(
      `yuzde-${percent}`,
      `Yüzde Hesapları · %${percent}`,
      bases.map((base, q) =>
        numericQuestion(
          `${base} sayısının %${percent}'si kaçtır?`,
          (base * percent) / 100,
          Math.max(5, Math.round((base * percent) / 400)),
          `yuzde-${percent}-${q}`,
        ),
      ),
      'medium',
    );
  });
}

function toRoman(value: number): string {
  const pairs: Array<[number, string]> = [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let remaining = value;
  let result = '';
  for (const [amount, symbol] of pairs) {
    while (remaining >= amount) {
      result += symbol;
      remaining -= amount;
    }
  }
  return result;
}

function romanQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 10 }, (_, i) => {
    const start = i * 10 + 1;
    return math(
      `roma-${start}`,
      `Roma Rakamları · ${start}-${start + 4}`,
      [0, 1, 2, 3, 4].map((offset) => {
        const value = start + offset;
        return question(
          `${value} sayısının Roma rakamıyla yazılışı hangisidir?`,
          toRoman(value),
          [toRoman(value + 1), toRoman(value + 2), toRoman(value + 10)],
          `roma-${start}-${offset}`,
        );
      }),
      'medium',
    );
  });
}

const PRIMES = [
  [2, 3, 5, 7, 11],
  [13, 17, 19, 23, 29],
  [31, 37, 41, 43, 47],
  [53, 59, 61, 67, 71],
  [73, 79, 83, 89, 97],
  [101, 103, 107, 109, 113],
];

const COMPOSITES = [
  [9, 15, 21, 25, 27],
  [33, 35, 39, 45, 49],
  [51, 55, 57, 63, 65],
  [69, 75, 77, 81, 85],
  [87, 91, 93, 95, 99],
  [105, 111, 115, 117, 119],
];

function primeQuizzes(): CatalogQuiz[] {
  const prompts = [
    'Aşağıdaki sayılardan hangisi asal sayıdır?',
    'Aşağıdakilerden hangisi asal sayı değildir?',
    'Aşağıdaki sayılardan hangisinin yalnızca iki böleni vardır?',
    'Aşağıdakilerden hangisi bileşik sayıdır?',
    'Aşağıdaki sayılardan hangisinin tam olarak iki çarpanı vardır?',
  ];
  return PRIMES.map((primes, i) =>
    math(
      `asal-${i + 1}`,
      `Asal Sayılar · ${primes[0]}-${primes[primes.length - 1]}`,
      primes.map((prime, q) => {
        const composites = COMPOSITES[i];
        const wantsComposite = q === 1 || q === 3;
        if (wantsComposite) {
          return question(
            prompts[q],
            String(composites[q]),
            [
              String(primes[(q + 1) % 5]),
              String(primes[(q + 2) % 5]),
              String(primes[(q + 3) % 5]),
            ],
            `asal-${i}-${q}`,
          );
        }
        return question(
          prompts[q],
          String(prime),
          [
            String(composites[q % 5]),
            String(composites[(q + 1) % 5]),
            String(composites[(q + 2) % 5]),
          ],
          `asal-${i}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function gcdQuizzes(): CatalogQuiz[] {
  const pairs: Array<[number, number]> = [
    [12, 18],
    [24, 36],
    [15, 25],
    [45, 60],
    [8, 20],
    [14, 21],
    [30, 42],
    [48, 72],
  ];
  return pairs.map(([a, b], i) =>
    math(
      `ebob-${a}-${b}`,
      `EBOB · ${a} ve ${b}`,
      [1, 2, 3, 4, 5].map((scale) =>
        numericQuestion(
          `EBOB(${a * scale}, ${b * scale}) kaçtır?`,
          gcd(a, b) * scale,
          6,
          `ebob-${i}-${scale}`,
        ),
      ),
      'hard',
    ),
  );
}

function fractionQuizzes(): CatalogQuiz[] {
  const denominators = [4, 5, 8, 10, 20, 25, 50, 100];
  return denominators.map((denominator) =>
    math(
      `kesir-${denominator}`,
      `Kesirler · 1/${denominator} ve Ondalık`,
      [1, 3, 5, 7, 9].map((numerator, q) => {
        const value = numerator / denominator;
        const text = `${numerator}/${denominator} kesrinin ondalık karşılığı nedir?`;
        const fmt = (n: number) => String(Number(n.toFixed(3)));
        return question(
          text,
          fmt(value),
          [fmt(value + 0.05), fmt(value * 10), fmt(value / 10)],
          `kesir-${denominator}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

function roundingQuizzes(): CatalogQuiz[] {
  const plans: Array<{ label: string; place: string; unit: number; values: number[]; seed: string }> = [
    { label: 'Onluk', place: 'onluğa', unit: 10, values: [1234, 4567, 7891, 2345, 6789], seed: 'onluk' },
    { label: 'Yüzlük', place: 'yüzlüğe', unit: 100, values: [1234, 4567, 7891, 2345, 6789], seed: 'yuzluk' },
    { label: 'Binlik', place: 'binliğe', unit: 1000, values: [12340, 45670, 78910, 23450, 67890], seed: 'binlik' },
  ];
  return plans.flatMap((plan) =>
    [1, 2].map((part) => {
      const values = plan.values.map((value) => value + (part - 1) * 137);
      return math(
        `yuvarlama-${plan.seed}-${part}`,
        `Yuvarlama · En Yakın ${plan.label} (${part})`,
        values.map((value, q) => {
          const answer = Math.round(value / plan.unit) * plan.unit;
          return numericQuestion(
            `${value} sayısı en yakın ${plan.place} yuvarlanınca kaç olur?`,
            answer,
            plan.unit,
            `yuvarlama-${plan.seed}-${part}-${q}`,
          );
        }),
      );
    }),
  );
}

function unitQuizzes(): CatalogQuiz[] {
  const pairs: Array<[string, string, number]> = [
    ['kilometre', 'metre', 1000],
    ['kilogram', 'gram', 1000],
    ['saat', 'dakika', 60],
    ['litre', 'mililitre', 1000],
    ['metre', 'santimetre', 100],
    ['gram', 'miligram', 1000],
    ['ton', 'kilogram', 1000],
    ['dakika', 'saniye', 60],
    ['metre', 'milimetre', 1000],
    ['gün', 'saat', 24],
  ];
  return pairs.map(([from, to, factor], i) =>
    math(
      `birim-${i + 1}`,
      `Birim Çevirme · ${from} → ${to}`,
      [1, 2, 3, 5, 7].map((value, q) =>
        numericQuestion(
          `${value} ${from} kaç ${to} eder?`,
          value * factor,
          Math.max(5, Math.round(factor / 4)),
          `birim-${i}-${q}`,
        ),
      ),
    ),
  );
}

function mixedQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = 6 + i;
    const b = 3 + (i % 4);
    const c = 2 + (i % 3);
    return math(
      `karisik-${i + 1}`,
      `İşlem Önceliği · ${i + 1}`,
      [
        { text: `${a} + ${b} × ${c} = ?`, answer: a + b * c },
        { text: `(${a} + ${b}) × ${c} = ?`, answer: (a + b) * c },
        { text: `${a} × ${b} − ${c} = ?`, answer: a * b - c },
        { text: `${a * b} ÷ ${b} + ${c} = ?`, answer: a + c },
        { text: `${a} × ${b} + ${a} = ?`, answer: a * b + a },
      ].map((item, q) =>
        numericQuestion(item.text, item.answer, Math.max(4, Math.round(item.answer * 0.2)), `karisik-${i}-${q}`),
      ),
      'medium',
    );
  });
}

function orderingQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 8 }, (_, i) => {
    const base = 100 + i * 37;
    return math(
      `siralama-${i + 1}`,
      `Sayıları Karşılaştırma · ${i + 1}`,
      [0, 1, 2, 3, 4].map((q) => {
        const values = [base + q * 5, base + q * 5 + 6, base + q * 5 + 17, base + q * 5 + 29]
          .map(String)
          .sort((a, b) => Number(b) - Number(a));
        const askLargest = q % 2 === 0;
        return askLargest
          ? question(
              'Aşağıdaki sayılardan en büyüğü hangisidir?',
              values[0],
              [values[1], values[2], values[3]],
              `siralama-${i}-${q}`,
            )
          : question(
              'Aşağıdaki sayılardan en küçüğü hangisidir?',
              values[3],
              [values[0], values[1], values[2]],
              `siralama-${i}-${q}`,
            );
      }),
    );
  });
}

function ratioQuizzes(): CatalogQuiz[] {
  const items = ['kalem', 'silgi', 'kitap', 'defter', 'bilye', 'kart', 'şeker', 'çikolata'];
  return items.map((item, i) =>
    math(
      `oran-${i + 1}`,
      `Paylaştırma Problemleri · ${i + 1}`,
      [3, 4, 5, 6, 8].map((students, q) => {
        const perStudent = q + 3 + i;
        return numericQuestion(
          `${perStudent * students} ${item} ${students} öğrenciye eşit paylaştırılırsa her biri kaç ${item} alır?`,
          perStudent,
          5,
          `oran-${i}-${q}`,
        );
      }),
    ),
  );
}

/* -------------------------------------------------------------------------- */
/*  Kütüphane                                                                 */
/* -------------------------------------------------------------------------- */

export const CATALOG: CatalogQuiz[] = [
  ...CURATED,
  ...multiplicationQuizzes(),
  ...divisionQuizzes(),
  ...additionQuizzes(),
  ...subtractionQuizzes(),
  ...squareQuizzes(),
  ...powerQuizzes(),
  ...percentQuizzes(),
  ...romanQuizzes(),
  ...primeQuizzes(),
  ...gcdQuizzes(),
  ...fractionQuizzes(),
  ...roundingQuizzes(),
  ...unitQuizzes(),
  ...mixedQuizzes(),
  ...orderingQuizzes(),
  ...ratioQuizzes(),
];

const BY_ID = new Map(CATALOG.map((quiz) => [quiz.id, quiz]));

export function getCatalogQuiz(id: string): CatalogQuiz | null {
  return BY_ID.get(id) ?? null;
}

export function summarize(quiz: CatalogQuiz): CatalogSummary {
  return {
    id: quiz.id,
    title: quiz.title,
    subject: quiz.subject,
    difficulty: quiz.difficulty,
    questionCount: quiz.questions.length,
  };
}

export function normalizeText(input: string): string {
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

const IGNORED_WORDS = new Set(['bilgi', 'yarismasi', 'quiz', 'test', 'oyun', 'oyunu', 'hazir']);

function keywords(text: string): string[] {
  return normalizeText(text)
    .split(' ')
    .filter((token) => (token.length > 2 || /^\d+$/.test(token)) && !IGNORED_WORDS.has(token));
}

/**
 * Serbest metinle kütüphaneden test bulur.
 * "Güneş Sistemi Bilgi Yarışması" → Güneş Sistemi testi.
 */
export function findCatalogQuiz(query: string): CatalogQuiz | null {
  const wanted = keywords(query);
  if (wanted.length === 0) return null;

  let best: CatalogQuiz | null = null;
  let bestScore = 0;

  for (const quiz of CATALOG) {
    const tokens = keywords(quiz.title);
    if (tokens.length === 0) continue;
    // Sorguda sayı varsa (ör. "7'ler") yalnızca o sayıyı içeren testler eşleşir.
    const wantedNumbers = wanted.filter((word) => /^\d+$/.test(word));
    if (wantedNumbers.some((number) => !tokens.includes(number))) continue;
    const hits = wanted.filter((word) =>
      tokens.some((token) => token === word || token.startsWith(word) || word.startsWith(token)),
    ).length;
    const score = hits / wanted.length;
    if (score > bestScore) {
      best = quiz;
      bestScore = score;
    }
  }

  const threshold = wanted.length === 1 ? 1 : 0.6;
  return bestScore >= threshold ? best : null;
}

export function searchCatalog(query: string): CatalogSummary[] {
  const normalized = normalizeText(query);
  const rows = normalized
    ? CATALOG.filter((quiz) => normalizeText(`${quiz.title} ${quiz.subject}`).includes(normalized))
    : CATALOG;
  return rows.map(summarize);
}
