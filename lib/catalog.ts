import type { Difficulty } from '@/lib/types';
import { loadFileQuizzes } from '@/lib/catalogFiles';
import { findMaarifQuizForQuery, getMaarifQuiz } from '@/lib/maarifCatalog';
import { analyzeQuestionTime } from '@/lib/questionTime';
import { visualForQuestion } from '@/lib/questionVisuals';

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
  /** Görselli sorular için herkese açık yol (ör. /soru-gorselleri/…). */
  imageUrl?: string;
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
  _timeLimit = 20,
): CatalogQuiz {
  return {
    id,
    title,
    subject,
    difficulty,
    questions: rows.map(([text, correct, w1, w2, w3], index) => {
      const built = question(text, correct, [w1, w2, w3], `${id}-${index}`);
      return {
        ...built,
        timeLimit: analyzeQuestionTime({ text, options: built.options, difficulty, subject }),
      };
    }),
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
    ['Besinlerin mideye taşındığı organ hangisidir?', 'Yemek borusu', 'İnce bağırsak', 'Kalın bağırsak', 'Safra kesesi'],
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
    ['Nil Nehri hangi kıtadadır?', 'Afrika', 'Asya', 'Güney Amerika', 'Avrupa'],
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
    ['Roma İmparatorluğu’nun kurulduğu şehir hangisidir?', 'Roma', 'Atina', 'İskenderiye', 'Paris'],
  ]),
  curated('turkce-dil', 'Türkçe Dil Bilgisi', 'Türkçe', 'easy', [
    ['Türk alfabesinde kaç harf vardır?', '29', '26', '28', '32'],
    ['Türkçede kaç sesli (ünlü) harf vardır?', '8', '6', '10', '12'],
    ['“Kitap” kelimesinin çoğulu hangisidir?', 'Kitaplar', 'Kitablar', 'Kitapçık', 'Kitaplık'],
    ['Özel adlar cümle içinde nasıl yazılır?', 'Büyük harfle başlar', 'Tamamen küçük yazılır', 'Tamamen büyük yazılır', 'Kural yoktur'],
    ['Türkçede kaç ünsüz (sessiz) harf vardır?', '21', '8', '29', '19'],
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
/*  Ders bankaları — Fen, Sosyal, Tarih                                      */
/* -------------------------------------------------------------------------- */

const EXTRA_CURATED_A: CatalogQuiz[] = [
  curated('ses-isik', 'Ses ve Işık', 'Fen Bilimleri', 'easy', [
    ['Ses hangi ortamda yayılmaz?', 'Boşlukta', 'Katıda', 'Sıvıda', 'Gazda'],
    ['Işığın boşluktaki hızı yaklaşık kaç km/s’dir?', '300.000', '3.000', '30.000', '3.000.000'],
    ['Ses en hızlı hangi ortamda yayılır?', 'Katı', 'Sıvı', 'Gaz', 'Boşluk'],
    ['Ayna görüntüyü hangi olayla oluşturur?', 'Yansıma', 'Kırılma', 'Soğurma', 'Dağılma'],
    ['Beyaz ışığı renklerine ayıran araç hangisidir?', 'Prizma', 'Mercek', 'Ayna', 'Dürbün'],
  ]),
  curated('yenilenebilir-enerji', 'Yenilenebilir Enerji', 'Fen Bilimleri', 'medium', [
    ['Aşağıdakilerden hangisi yenilenebilir enerji kaynağı değildir?', 'Kömür', 'Güneş', 'Rüzgâr', 'Jeotermal'],
    ['Güneş panelleri hangi enerjiyi elektrik enerjisine çevirir?', 'Güneş enerjisi', 'Nükleer enerji', 'Kimyasal enerji', 'Ses enerjisi'],
    ['Rüzgâr türbinleri hareket enerjisini neye çevirir?', 'Elektrik enerjisine', 'Isı enerjisine', 'Ses enerjisine', 'Kimyasal enerjiye'],
    ['Hidroelektrik santrallerde hangi kaynak kullanılır?', 'Su', 'Kömür', 'Petrol', 'Doğal gaz'],
    ['Jeotermal enerji hangi kaynaktan elde edilir?', 'Yer altı sıcak suyu ve buharı', 'Deniz dalgaları', 'Güneş ışığı', 'Rüzgâr'],
  ]),
  curated('miknatislar', 'Mıknatıslar', 'Fen Bilimleri', 'easy', [
    ['Mıknatıs aşağıdakilerden hangisini çeker?', 'Demir', 'Plastik', 'Cam', 'Tahta'],
    ['Aynı kutuplar birbirine yaklaştırıldığında ne olur?', 'Birbirini iter', 'Birbirini çeker', 'Hiç etkilenmez', 'Yapışır'],
    ['Zıt kutuplar birbirine yaklaştırıldığında ne olur?', 'Birbirini çeker', 'Birbirini iter', 'Hiç etkilenmez', 'Erir'],
    ['Pusula hangi kutbu göstererek yön bulmamızı sağlar?', 'Manyetik kuzey', 'Manyetik güney', 'Doğu', 'Batı'],
    ['Mıknatısın çekim gücünün en fazla olduğu yer neresidir?', 'Kutupları', 'Ortası', 'Her yeri aynı', 'Yüzeyi'],
  ]),
  curated('basinc-kaldirma', 'Basınç ve Kaldırma Kuvveti', 'Fen Bilimleri', 'medium', [
    ['Basıncın SI birimi nedir?', 'Pascal', 'Newton', 'Joule', 'Watt'],
    ['Suyun kaldırma kuvvetini açıklayan bilim insanı kimdir?', 'Arşimet', 'Newton', 'Einstein', 'Galileo'],
    ['Aynı kuvvet daha küçük yüzeye uygulanırsa basınç ne olur?', 'Artar', 'Azalır', 'Değişmez', 'Sıfırlanır'],
    ['Gemilerin suda batmamasını sağlayan kuvvet hangisidir?', 'Kaldırma kuvveti', 'Sürtünme kuvveti', 'Manyetik kuvvet', 'İtme kuvveti'],
    ['Deniz seviyesinden yükseldikçe açık hava basıncı ne olur?', 'Azalır', 'Artar', 'Değişmez', 'İki katına çıkar'],
  ]),
  curated('karisimlar', 'Karışımlar ve Çözeltiler', 'Fen Bilimleri', 'easy', [
    ['Tuzlu su nasıl bir karışımdır?', 'Homojen karışım', 'Heterojen karışım', 'Saf madde', 'Bileşik'],
    ['Suyun içine tuz atıldığında tuz ne olur?', 'Çözünür', 'Buharlaşır', 'Donar', 'Yanar'],
    ['Kum ve suyu ayırmak için hangi yöntem kullanılır?', 'Süzme', 'Buharlaştırma', 'Mıknatısla ayırma', 'Yakma'],
    ['Aşağıdakilerden hangisi heterojen karışımdır?', 'Zeytinyağı ve su', 'Tuzlu su', 'Şekerli su', 'Hava'],
    ['Şekerli suda çözünen madde hangisidir?', 'Şeker', 'Su', 'Tuz', 'Un'],
  ]),
  curated('asit-baz', 'Asitler ve Bazlar', 'Fen Bilimleri', 'medium', [
    ['Limon suyu asit mi baz mıdır?', 'Asittir', 'Bazdır', 'Nötrdür', 'Tuzdur'],
    ['Sabun suda hangi özellik gösterir?', 'Bazik', 'Asidik', 'Nötr', 'Tuzlu'],
    ['Turnusol kâğıdı asitli ortamda hangi renge döner?', 'Kırmızı', 'Mavi', 'Yeşil', 'Sarı'],
    ['pH değeri 7 olan madde hangisidir?', 'Saf su', 'Limon suyu', 'Sabun', 'Sirke'],
    ['Mide özsuyu hangi özelliktedir?', 'Asidik', 'Bazik', 'Nötr', 'Tuzlu'],
  ]),
  curated('hucre-organeller', 'Hücre ve Organeller', 'Fen Bilimleri', 'medium', [
    ['Hücrenin enerji üretiminden sorumlu organel hangisidir?', 'Mitokondri', 'Ribozom', 'Koful', 'Çekirdek'],
    ['Bitki hücresinde bulunup hayvan hücresinde bulunmayan yapı hangisidir?', 'Kloroplast', 'Mitokondri', 'Çekirdek', 'Hücre zarı'],
    ['Hücrenin kalıtım bilgisini taşıyan yapı hangisidir?', 'Çekirdek', 'Koful', 'Ribozom', 'Hücre duvarı'],
    ['Hücre zarının temel görevi nedir?', 'Madde giriş çıkışını kontrol etmek', 'Enerji üretmek', 'Protein sentezlemek', 'Su depolamak'],
    ['Protein sentezinden sorumlu organel hangisidir?', 'Ribozom', 'Mitokondri', 'Kloroplast', 'Koful'],
  ]),
  curated('dolasim-sistemi', 'Dolaşım Sistemi', 'Fen Bilimleri', 'easy', [
    ['Kanı vücuda pompalayan organ hangisidir?', 'Kalp', 'Akciğer', 'Böbrek', 'Karaciğer'],
    ['Oksijen taşıyan kan hücresi hangisidir?', 'Alyuvar', 'Akyuvar', 'Trombosit', 'Plazma'],
    ['Kanın sıvı kısmına ne denir?', 'Plazma', 'Alyuvar', 'Akyuvar', 'Trombosit'],
    ['Kalpten kanı vücuda götüren en büyük atardamar hangisidir?', 'Aort', 'Toplardamar', 'Kılcal damar', 'Akciğer atardamarı'],
    ['Kanın pıhtılaşmasını sağlayan hücreler hangileridir?', 'Trombositler', 'Alyuvarlar', 'Akyuvarlar', 'Plazma'],
  ]),
  curated('sindirim-sistemi', 'Sindirim Sistemi', 'Fen Bilimleri', 'easy', [
    ['Besinlerin kana geçtiği organ hangisidir?', 'İnce bağırsak', 'Mide', 'Yemek borusu', 'Kalın bağırsak'],
    ['Karaciğerin sindirime yardımcı salgısı hangisidir?', 'Safra', 'Mide özsuyu', 'Tükürük', 'Pankreas özsuyu'],
    ['Suyun geri emildiği organ hangisidir?', 'Kalın bağırsak', 'İnce bağırsak', 'Mide', 'Yemek borusu'],
    ['Dişlerin sindirimdeki görevi nedir?', 'Besinleri öğütmek', 'Besinleri emmek', 'Enzim salgılamak', 'Suyu emmek'],
    ['Sindirim kanalının ilk bölümü neresidir?', 'Ağız', 'Mide', 'Yemek borusu', 'İnce bağırsak'],
  ]),
  curated('solunum-sistemi', 'Solunum Sistemi', 'Fen Bilimleri', 'easy', [
    ['Akciğerlerde gaz alışverişinin yapıldığı yapılar hangileridir?', 'Alveoller', 'Bronşlar', 'Soluk borusu', 'Gırtlak'],
    ['Soluk borusunun diğer adı nedir?', 'Trakea', 'Bronş', 'Alveol', 'Diyafram'],
    ['Nefes alırken göğüs boşluğunda ne olur?', 'Genişler', 'Daralır', 'Değişmez', 'Kapanır'],
    ['Karbondioksit vücuttan nasıl atılır?', 'Soluk vermeyle', 'Terlemeyle', 'İdrarla', 'Sindirimle'],
    ['Sigara en çok hangi organı olumsuz etkiler?', 'Akciğer', 'Mide', 'Böbrek', 'Deri'],
  ]),
  curated('ekosistem', 'Ekosistem ve Besin Zinciri', 'Fen Bilimleri', 'easy', [
    ['Besin zincirinin üreticisi hangisidir?', 'Bitkiler', 'Tavşan', 'Kartal', 'Mantar'],
    ['Otçul bir canlı hangisidir?', 'Tavşan', 'Kartal', 'Yılan', 'Aslan'],
    ['Ölü canlıların kalıntılarını ayrıştıranlar hangileridir?', 'Mantar ve bakteriler', 'Bitkiler', 'Otçullar', 'Etçiller'],
    ['Fotosentez yapan canlılar hangileridir?', 'Bitkiler', 'Hayvanlar', 'Mantarlar', 'Bakteriler'],
    ['Etçil bir canlı hangisidir?', 'Kartal', 'İnek', 'Koyun', 'Keçi'],
  ]),
  curated('hava-iklim', 'Hava Durumu ve İklim', 'Fen Bilimleri', 'easy', [
    ['Hava durumu ne kadar süreyi kapsar?', 'Kısa süreyi (günlük)', 'Yüz yıllık süreyi', 'On yıllık süreyi', 'Bin yıllık süreyi'],
    ['İklim neyi ifade eder?', 'Uzun yılların ortalama hava koşullarını', 'Bir günün havasını', 'Bir saatin sıcaklığını', 'Rüzgârın yönünü'],
    ['Yağış miktarını ölçen araç hangisidir?', 'Yağış ölçer', 'Termometre', 'Barometre', 'Anemometre'],
    ['Rüzgârın hızını ölçen araç hangisidir?', 'Anemometre', 'Termometre', 'Higrometre', 'Barometre'],
    ['Sıcaklığı ölçen araç hangisidir?', 'Termometre', 'Barometre', 'Anemometre', 'Higrometre'],
  ]),
  curated('su-dongusu', 'Su Döngüsü', 'Fen Bilimleri', 'easy', [
    ['Suyun buharlaşmasını sağlayan temel enerji kaynağı hangisidir?', 'Güneş', 'Rüzgâr', 'Ay', 'Toprak'],
    ['Su buharının buluta dönüşmesine ne denir?', 'Yoğuşma', 'Buharlaşma', 'Donma', 'Erime'],
    ['Bulutlardaki suyun yeryüzüne inmesine ne denir?', 'Yağış', 'Buharlaşma', 'Yoğuşma', 'Sızma'],
    ['Yer altına sızan sulara ne denir?', 'Yer altı suyu', 'Yer üstü suyu', 'Bulut suyu', 'Deniz suyu'],
    ['Su döngüsünün gerçekleşmesi için gereken enerji nereden gelir?', 'Güneş’ten', 'Ay’dan', 'Yer çekiminden', 'Rüzgârdan'],
  ]),
  curated('deprem-volkan', 'Deprem ve Volkanlar', 'Fen Bilimleri', 'medium', [
    ['Depremleri kaydeden alete ne denir?', 'Sismograf', 'Barometre', 'Termometre', 'Teleskop'],
    ['Deprem sırasında yapılması gereken doğru davranış hangisidir?', 'Çök, kapan, tutun', 'Asansöre binmek', 'Pencereden atlamak', 'Koşarak dışarı çıkmak'],
    ['Volkanik patlamada yeryüzüne çıkan erimiş kayaçlara ne denir?', 'Lav', 'Magma odası', 'Kül', 'Obsidyen'],
    ['Yer kabuğundaki kırıklara ne denir?', 'Fay', 'Delta', 'Vadi', 'Plato'],
    ['Türkiye’deki en uzun fay hattı hangisidir?', 'Kuzey Anadolu Fay Hattı', 'Doğu Anadolu Fay Hattı', 'Batı Anadolu Fay Hattı', 'Ege Fay Hattı'],
  ]),
  curated('uzay-araclari', 'Uzay Araçları ve Roketler', 'Fen Bilimleri', 'medium', [
    ['Dünya’nın ilk yapay uydusu hangisidir?', 'Sputnik 1', 'Explorer 1', 'Vostok 1', 'Apollo 11'],
    ['Ay’a ilk ayak basan insan kimdir?', 'Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'Michael Collins'],
    ['Türkiye’nin ilk astronotu kimdir?', 'Alper Gezeravcı', 'Tuva Cihangir Atasever', 'Cemil Topuzlu', 'Umut Yıldız'],
    ['Uluslararası Uzay İstasyonunun kısaltması nedir?', 'ISS', 'NASA', 'ESA', 'TUA'],
    ['Roketler hangi fizik kuralına göre hareket eder?', 'Etki-tepki', 'Fotosentez', 'Yoğuşma', 'Kaynama'],
  ]),
  curated('icatlar-mucitler', 'İcatlar ve Mucitler', 'Fen Bilimleri', 'easy', [
    ['Ampulü ticari olarak geliştiren kişi kimdir?', 'Thomas Edison', 'Nikola Tesla', 'Alexander Bell', 'James Watt'],
    ['Telefonu geliştirip patentleyen kişi kimdir?', 'Alexander Graham Bell', 'Thomas Edison', 'Wright Kardeşler', 'Guglielmo Marconi'],
    ['İlk motorlu uçağı uçuranlar kimlerdir?', 'Wright Kardeşler', 'Edison ve Tesla', 'Bell ve Watson', 'Curie’ler'],
    ['Matbaayı Avrupa’da geliştiren kişi kimdir?', 'Johannes Gutenberg', 'Leonardo da Vinci', 'Galileo Galilei', 'Isaac Newton'],
    ['Penisilini keşfeden bilim insanı kimdir?', 'Alexander Fleming', 'Louis Pasteur', 'Marie Curie', 'Robert Koch'],
  ]),
  curated('basit-makineler', 'Basit Makineler', 'Fen Bilimleri', 'medium', [
    ['Makas hangi basit makineye örnektir?', 'Kaldıraç', 'Eğik düzlem', 'Makara', 'Vida'],
    ['Rampa hangi basit makinedir?', 'Eğik düzlem', 'Kaldıraç', 'Çıkrık', 'Kama'],
    ['Sabit makara ne işe yarar?', 'Kuvvetin yönünü değiştirir', 'Kuvvetten kazanç sağlar', 'Yolu kısaltır', 'Enerji üretir'],
    ['Vida hangi basit makinenin uygulamasıdır?', 'Eğik düzlem', 'Kaldıraç', 'Makara', 'Dişli'],
    ['Kaldıraçta destek noktasına ne denir?', 'Dayanak', 'Kol', 'Yük', 'Kuvvet'],
  ]),
  curated('isi-yalitim', 'Isı ve Yalıtım', 'Fen Bilimleri', 'easy', [
    ['Aşağıdakilerden hangisi ısıyı iyi iletir?', 'Bakır', 'Tahta', 'Plastik', 'Cam yünü'],
    ['Binalarda ısı yalıtımı için hangi malzeme kullanılır?', 'Cam yünü', 'Bakır levha', 'Demir çubuk', 'Alüminyum folyo'],
    ['Termosun temel görevi nedir?', 'Isı alışverişini azaltmak', 'Suyu ısıtmak', 'Suyu soğutmak', 'Buhar üretmek'],
    ['Isının SI birimi nedir?', 'Joule', 'Newton', 'Pascal', 'Amper'],
    ['Aşağıdakilerden hangisi ısı yalıtkanıdır?', 'Strafor', 'Demir', 'Bakır', 'Çelik'],
  ]),
  curated('elektrik-guvenligi', 'Elektrik Güvenliği', 'Fen Bilimleri', 'easy', [
    ['Prize hangi cisim sokulmamalıdır?', 'Metal cisim', 'Plastik kapak', 'Tahta çubuk', 'Cam çubuk'],
    ['Elektrik çarpan kişiye ilk olarak ne yapılmalıdır?', 'Elektrik kaynağını kesmek', 'Su dökmek', 'Kendisi de dokunmak', 'Metal çubukla çekmek'],
    ['Islak elle prize dokunmak neden tehlikelidir?', 'Su elektriği iletir', 'Su elektriği yalıtır', 'Su prize zarar verir', 'Su buharlaşır'],
    ['Topraklama neyi önler?', 'Elektrik kaçağı kaynaklı tehlikeleri', 'Elektrik faturasını', 'Ampulün patlamasını', 'Kabloların ısınmasını'],
    ['Hasarlı elektrik kablosu için ne yapılmalıdır?', 'Kullanılmamalı ve değiştirilmeli', 'Bantla sarılıp kullanılmalı', 'Suyla yıkanmalı', 'Prizde bırakılmalı'],
  ]),
  curated('ilk-yardim', 'İlk Yardım', 'Fen Bilimleri', 'medium', [
    ['Acil durumlarda aranması gereken numara nedir?', '112', '110', '155', '156'],
    ['Kanaması olan birine ilk olarak ne yapılır?', 'Temiz bezle baskı uygulamak', 'Bol su içirmek', 'Yürütmek', 'Yarasını ovalamak'],
    ['Yanıkta yapılmaması gereken şey hangisidir?', 'Diş macunu sürmek', 'Soğuk su tutmak', 'Temiz bezle örtmek', '112’yi aramak'],
    ['Kırık şüphesi olan kişiye ne yapılmalıdır?', 'Hareket ettirmeden sabitlemek', 'Kemikleri yerine oturtmak', 'Masaj yapmak', 'Yürümesini sağlamak'],
    ['Nefes borusu tıkanan kişiye hangi manevra uygulanır?', 'Heimlich manevrası', 'Sunî solunum', 'Kalp masajı', 'Turnike'],
  ]),
  curated('turkiye-bolgeleri', 'Türkiye’nin Bölgeleri', 'Sosyal Bilgiler', 'easy', [
    ['Türkiye’de kaç coğrafi bölge vardır?', '7', '5', '6', '8'],
    ['Türkiye’nin en kalabalık bölgesi hangisidir?', 'Marmara', 'Ege', 'İç Anadolu', 'Karadeniz'],
    ['Yüzölçümü en büyük bölge hangisidir?', 'Doğu Anadolu', 'İç Anadolu', 'Karadeniz', 'Akdeniz'],
    ['En fazla yağış alan bölge hangisidir?', 'Karadeniz', 'Akdeniz', 'Ege', 'Güneydoğu Anadolu'],
    ['Türkiye’nin en küçük bölgesi hangisidir?', 'Güneydoğu Anadolu', 'Marmara', 'Ege', 'Akdeniz'],
  ]),
  curated('turkiye-plakalar', 'Türkiye’nin Plaka Kodları', 'Sosyal Bilgiler', 'easy', [
    ['Ankara’nın plaka kodu kaçtır?', '06', '01', '34', '35'],
    ['İstanbul’un plaka kodu kaçtır?', '34', '06', '35', '16'],
    ['İzmir’in plaka kodu kaçtır?', '35', '34', '06', '07'],
    ['Adana’nın plaka kodu kaçtır?', '01', '02', '07', '21'],
    ['Antalya’nın plaka kodu kaçtır?', '07', '01', '20', '35'],
  ]),
  curated('turkiye-komsulari', 'Türkiye’nin Komşuları', 'Sosyal Bilgiler', 'easy', [
    ['Türkiye’nin kuzeybatıdaki komşusu hangisidir?', 'Bulgaristan', 'Yunanistan', 'Gürcistan', 'Suriye'],
    ['Türkiye’nin doğudaki komşusu hangisidir?', 'İran', 'Bulgaristan', 'Suriye', 'Yunanistan'],
    ['Türkiye’nin güneybatıdaki komşusu hangisidir?', 'Yunanistan', 'Irak', 'Ermenistan', 'Gürcistan'],
    ['Türkiye’nin kuzeydoğudaki komşusu hangisidir?', 'Gürcistan', 'Suriye', 'Irak', 'İran'],
    ['Türkiye’nin güneydoğudaki komşusu hangisidir?', 'Irak', 'Bulgaristan', 'Yunanistan', 'Gürcistan'],
  ]),
  curated('harita-bilgisi', 'Harita Bilgisi', 'Sosyal Bilgiler', 'medium', [
    ['Haritada yönleri gösteren araç hangisidir?', 'Pusula gülü (yön oku)', 'Ölçek çubuğu', 'Lejant', 'İzohips'],
    ['Haritadaki küçültme oranına ne denir?', 'Ölçek', 'Lejant', 'İzohips', 'Profil'],
    ['Aynı yükseltideki noktaları birleştiren eğrilere ne denir?', 'İzohips (eş yükselti eğrisi)', 'Meridyen', 'Paralel', 'Fay'],
    ['Haritadaki sembollerin anlamını gösteren bölüm hangisidir?', 'Lejant', 'Ölçek', 'Başlık', 'Kerteriz'],
    ['Bir haritada ölçek büyüdükçe gösterilen alan nasıl değişir?', 'Küçülür, ayrıntı artar', 'Büyür, ayrıntı azalır', 'Değişmez', 'Sadece yön değişir'],
  ]),
  curated('nufus-goc', 'Nüfus ve Göç', 'Sosyal Bilgiler', 'medium', [
    ['Türkiye’de nüfus sayımlarını yapan kurum hangisidir?', 'TÜİK', 'MEB', 'TSE', 'MGM'],
    ['İnsanların yaşadıkları yerden başka bir yere taşınmasına ne denir?', 'Göç', 'Seyahat', 'Turizm', 'Nüfus artışı'],
    ['Ülke içindeki göçe ne denir?', 'İç göç', 'Dış göç', 'Beyin göçü', 'Mevsimlik göç'],
    ['Kırdan kente göçün başlıca nedeni hangisidir?', 'İş imkânları', 'Hava durumu', 'Spor', 'Eğitim dönemi'],
    ['Nüfus yoğunluğu nasıl hesaplanır?', 'Nüfus / yüzölçümü', 'Yüzölçümü / nüfus', 'Nüfus × yüzölçümü', 'Nüfus + yüzölçümü'],
  ]),
  curated('uluslararasi-kuruluslar', 'Uluslararası Kuruluşlar', 'Sosyal Bilgiler', 'medium', [
    ['Birleşmiş Milletler hangi yıl kurulmuştur?', '1945', '1919', '1950', '1939'],
    ['Birleşmiş Milletlerin merkezi hangi şehirdedir?', 'New York', 'Cenevre', 'Paris', 'Londra'],
    ['Çocuk hakları ve refahıyla ilgilenen BM kuruluşu hangisidir?', 'UNICEF', 'WHO', 'UNESCO', 'FAO'],
    ['Dünya Sağlık Örgütünün kısaltması nedir?', 'WHO', 'UNICEF', 'UNESCO', 'NATO'],
    ['Eğitim, bilim ve kültür alanında çalışan BM kuruluşu hangisidir?', 'UNESCO', 'WHO', 'UNICEF', 'FAO'],
  ]),
  curated('demokrasi-haklar', 'Demokrasi ve Haklar', 'Sosyal Bilgiler', 'medium', [
    ['Türkiye’de seçme hakkı kaç yaşında kazanılır?', '18', '16', '20', '21'],
    ['Ülkenin en üstün hukuk kuralı hangisidir?', 'Anayasa', 'Kanun', 'Yönetmelik', 'Genelge'],
    ['TBMM’de görev yapan milletvekili sayısı kaçtır?', '600', '550', '500', '650'],
    ['Yargının temel özelliği ne olmalıdır?', 'Bağımsız ve tarafsız olmak', 'Hükümete bağlı olmak', 'Gizli olmak', 'Seçimle belirlenmek'],
    ['Temel hak ve özgürlükler hangi belgede güvence altına alınmıştır?', 'Anayasa', 'Tüzük', 'Kararname', 'Genelge'],
  ]),
  curated('unesco-turkiye', 'UNESCO ve Türkiye', 'Sosyal Bilgiler', 'medium', [
    ['“Dünyanın ilk tapınağı” olarak bilinen ve UNESCO listesinde yer alan yer hangisidir?', 'Göbeklitepe', 'Efes', 'Nemrut', 'Truva'],
    ['Pamukkale hangi özelliğiyle UNESCO listesindedir?', 'Travertenleri', 'Kalesi', 'Kumsalı', 'Mağaraları'],
    ['Kapadokya hangi oluşumlarıyla ünlüdür?', 'Peribacaları', 'Travertenler', 'Buzullar', 'Volkanik göller'],
    ['Safranbolu hangi yapılarıyla UNESCO listesindedir?', 'Geleneksel evleri', 'Roma tiyatrosu', 'Selçuklu kervansarayı', 'Bizans kiliseleri'],
    ['İstanbul’un UNESCO listesindeki alanı hangisidir?', 'Tarihi yarımada', 'Adalar', 'Boğaz köprüleri', 'Levent'],
  ]),
  curated('ilk-turk-devletleri', 'İlk Türk Devletleri', 'Tarih', 'medium', [
    ['Türk adını ilk kez devlet adı olarak kullanan devlet hangisidir?', 'Göktürkler', 'Hunlar', 'Uygurlar', 'Karahanlılar'],
    ['Orhun Yazıtları hangi devletten kalmıştır?', 'Göktürkler', 'Uygurlar', 'Hunlar', 'Selçuklular'],
    ['Yerleşik yaşama geçen ilk Türk devleti hangisidir?', 'Uygurlar', 'Göktürkler', 'Hunlar', 'Avar'],
    ['İlk Türk-İslam devleti hangisidir?', 'Karahanlılar', 'Gazneliler', 'Selçuklular', 'Uygurlar'],
    ['Büyük Hun Devleti’nin en ünlü hükümdarı kimdir?', 'Mete Han', 'Bumin Kağan', 'Bilge Kağan', 'Kül Tigin'],
  ]),
  curated('osmanli-kurulus', 'Osmanlı Kuruluş Dönemi', 'Tarih', 'medium', [
    ['Osmanlı Beyliği hangi yıl kurulmuştur?', '1299', '1071', '1453', '1402'],
    ['Osmanlı Beyliği’nin ilk merkezi hangi şehirdir?', 'Söğüt', 'Bursa', 'Edirne', 'İstanbul'],
    ['Bursa’yı başkent yapan padişah kimdir?', 'Orhan Bey', 'Osman Bey', 'I. Murat', 'Yıldırım Bayezid'],
    ['Ankara Savaşı hangi yıl yapılmıştır?', '1402', '1389', '1453', '1517'],
    ['İstanbul’u fetheden padişah kimdir?', 'Fatih Sultan Mehmet', 'Yavuz Sultan Selim', 'Kanuni Sultan Süleyman', 'Yıldırım Bayezid'],
  ]),
  curated('osmanli-yukselme', 'Osmanlı Yükselme Dönemi', 'Tarih', 'medium', [
    ['Mısır’ı Osmanlı topraklarına katan padişah kimdir?', 'Yavuz Sultan Selim', 'Fatih Sultan Mehmet', 'Kanuni Sultan Süleyman', 'II. Bayezid'],
    ['Preveze Deniz Savaşı’nda Osmanlı donanmasının başındaki kişi kimdir?', 'Barbaros Hayrettin Paşa', 'Turgut Reis', 'Piri Reis', 'Kılıç Ali Paşa'],
    ['Osmanlı Devleti en geniş sınırlarına hangi padişah döneminde ulaşmıştır?', 'Kanuni Sultan Süleyman', 'Yavuz Sultan Selim', 'Fatih Sultan Mehmet', 'II. Selim'],
    ['Mohaç Savaşı hangi yıl yapılmıştır?', '1526', '1514', '1538', '1453'],
    ['Osmanlı’da denizcilik alanında ünlü harita çizen kişi kimdir?', 'Piri Reis', 'Seydi Ali Reis', 'Barbaros Hayrettin Paşa', 'Katip Çelebi'],
  ]),
  curated('kurtulus-savasi', 'Kurtuluş Savaşı', 'Tarih', 'medium', [
    ['Mustafa Kemal 19 Mayıs 1919’da hangi şehre çıkmıştır?', 'Samsun', 'Sivas', 'Erzurum', 'Ankara'],
    ['Amasya Genelgesi hangi yıl yayımlanmıştır?', '1919', '1918', '1920', '1921'],
    ['Sakarya Savaşı hangi yıl kazanılmıştır?', '1921', '1920', '1922', '1923'],
    ['Büyük Taarruz hangi tarihte başlamıştır?', '26 Ağustos 1922', '19 Mayıs 1919', '23 Nisan 1920', '30 Ekim 1918'],
    ['Mudanya Ateşkes Antlaşması hangi yıl imzalanmıştır?', '1922', '1920', '1921', '1923'],
  ]),
  curated('inkilaplar', 'Atatürk İnkılapları', 'Tarih', 'medium', [
    ['Saltanat hangi yıl kaldırılmıştır?', '1922', '1923', '1924', '1928'],
    ['Halifelik hangi yıl kaldırılmıştır?', '1924', '1922', '1923', '1928'],
    ['Tevhid-i Tedrisat Kanunu neyi düzenlemiştir?', 'Eğitim ve öğretimin birleştirilmesini', 'Soyadların kullanılmasını', 'Harf değişikliğini', 'Kadınlara seçme hakkını'],
    ['Yeni Türk harfleri hangi yıl kabul edilmiştir?', '1928', '1924', '1934', '1926'],
    ['Türk kadınlarına milletvekili seçme ve seçilme hakkı hangi yıl verilmiştir?', '1934', '1930', '1926', '1928'],
  ]),
  curated('antik-uygarliklar', 'Antik Uygarlıklar', 'Tarih', 'medium', [
    ['Yazıyı ilk kullanan uygarlık hangisidir?', 'Sümerler', 'Mısırlılar', 'Romalılar', 'Yunanlılar'],
    ['Piramitleri inşa eden uygarlık hangisidir?', 'Mısırlılar', 'Sümerler', 'Hititler', 'Persler'],
    ['Hammurabi Kanunları hangi uygarlığa aittir?', 'Babil', 'Mısır', 'Yunan', 'Roma'],
    ['Demokrasinin ilk uygulandığı şehir devleti hangisidir?', 'Atina', 'Sparta', 'Roma', 'Babil'],
    ['Roma İmparatorluğu’nun başkenti hangi şehirdi?', 'Roma', 'Atina', 'İskenderiye', 'Kartaca'],
  ]),
  curated('sanayi-devrimi', 'Sanayi Devrimi', 'Tarih', 'medium', [
    ['Sanayi Devrimi ilk hangi ülkede başlamıştır?', 'İngiltere', 'Fransa', 'Almanya', 'ABD'],
    ['Buhar makinesini geliştiren kişi kimdir?', 'James Watt', 'Thomas Edison', 'Alexander Bell', 'Wright Kardeşler'],
    ['Sanayi Devrimi hangi yüzyılda başlamıştır?', '18. yüzyıl', '16. yüzyıl', '20. yüzyıl', '14. yüzyıl'],
    ['Sanayi Devrimi’nin temel sonucu hangisidir?', 'Fabrika üretiminin yaygınlaşması', 'Yazının bulunması', 'Matbaanın icadı', 'Coğrafi keşifler'],
    ['Sanayi Devrimi’nde en çok hangi enerji kaynağı kullanılmıştır?', 'Kömür', 'Güneş', 'Rüzgâr', 'Jeotermal'],
  ]),
  curated('soguk-savas', 'Soğuk Savaş ve Yakın Tarih', 'Tarih', 'hard', [
    ['Soğuk Savaş hangi iki blok arasında yaşanmıştır?', 'ABD ve SSCB', 'Almanya ve Fransa', 'Çin ve Japonya', 'İngiltere ve ABD'],
    ['Berlin Duvarı hangi yıl yıkılmıştır?', '1989', '1961', '1991', '1979'],
    ['NATO hangi yıl kurulmuştur?', '1949', '1955', '1945', '1961'],
    ['SSCB hangi yıl dağılmıştır?', '1991', '1989', '1990', '1993'],
    ['Küba Füze Krizi hangi yıl yaşanmıştır?', '1962', '1956', '1968', '1972'],
  ]),
];

/* -------------------------------------------------------------------------- */
/*  Ders bankaları — Türkçe, Matematik, İngilizce, Bilişim, Kültür            */
/* -------------------------------------------------------------------------- */

const EXTRA_CURATED_B: CatalogQuiz[] = [
  curated('yazim-kurallari', 'Yazım Kuralları', 'Türkçe', 'easy', [
    ['“de/da” bağlacı cümlede nasıl yazılır?', 'Her zaman ayrı', 'Her zaman bitişik', 'Sadece büyük harfle', 'Kural yoktur'],
    ['“ki” bağlacı cümlede nasıl yazılır?', 'Ayrı', 'Bitişik', 'Tireyle', 'Kesme işaretiyle'],
    ['Özel adlar cümle içinde nasıl yazılır?', 'Büyük harfle başlar', 'Tamamen küçük', 'Tamamen büyük', 'Kural yoktur'],
    ['Soru eki “mi” nasıl yazılır?', 'Ayrı', 'Bitişik', 'Tireyle', 'Kesme işaretiyle'],
    ['Kısaltmalara gelen çekim ekleri nasıl yazılır?', 'Kesme işaretiyle ayrılır', 'Bitişik yazılır', 'Ayrı yazılır', 'Tireyle ayrılır'],
  ]),
  curated('noktalama', 'Noktalama İşaretleri', 'Türkçe', 'easy', [
    ['Tamamlanmış cümlelerin sonuna hangi işaret konur?', 'Nokta', 'Virgül', 'İki nokta', 'Tırnak'],
    ['Soru cümlelerinin sonuna hangi işaret konur?', 'Soru işareti', 'Ünlem', 'Nokta', 'Virgül'],
    ['Eş görevli sözcükleri ayırmak için hangi işaret kullanılır?', 'Virgül', 'Nokta', 'Tırnak', 'Ünlem'],
    ['Bir sözcüğün alıntı olduğunu göstermek için hangi işaret kullanılır?', 'Tırnak', 'Parantez', 'Virgül', 'Noktalı virgül'],
    ['Açıklama yapılacak cümlelerde hangi işaret kullanılır?', 'İki nokta', 'Virgül', 'Nokta', 'Soru işareti'],
  ]),
  curated('sozcuk-turleri', 'Sözcük Türleri', 'Türkçe', 'medium', [
    ['“Kırmızı” sözcüğü cümlede hangi türde kullanılabilir?', 'Sıfat', 'Edat', 'Bağlaç', 'Ünlem'],
    ['“Ben” sözcüğü hangi sözcük türüdür?', 'Zamir', 'Sıfat', 'Zarf', 'Edat'],
    ['“Hızlı” sözcüğü “hızlı koştu” cümlesinde hangi türdedir?', 'Zarf', 'İsim', 'Zamir', 'Edat'],
    ['“Gibi” sözcüğü hangi türdedir?', 'Edat', 'Zamir', 'Sıfat', 'Fiil'],
    ['“Çünkü” sözcüğü hangi türdedir?', 'Bağlaç', 'Edat', 'Zamir', 'Zarf'],
  ]),
  curated('deyimler', 'Deyimler', 'Türkçe', 'easy', [
    ['“Göz atmak” deyiminin anlamı nedir?', 'Kısaca bakmak', 'Gözüne bir şey kaçmak', 'Uzun süre izlemek', 'Gözlerini kapatmak'],
    ['“Ağzı kulaklarında” deyimi neyi anlatır?', 'Çok sevinçli olmayı', 'Çok kızgın olmayı', 'Çok yorgun olmayı', 'Çok aç olmayı'],
    ['“Pabucu dama atılmak” deyimi neyi anlatır?', 'Gözden düşmek', 'Terfi etmek', 'Evden ayrılmak', 'Çok sevinmek'],
    ['“Dili çözülmek” deyimi neyi anlatır?', 'Konuşmaya başlamak', 'Sesi kısılmak', 'Unutmak', 'Şaşırmak'],
    ['“Eli kulağında” deyimi neyi anlatır?', 'Çok yakında olacak', 'Çok uzakta olacak', 'Duymamak', 'Beklemek'],
  ]),
  curated('atasozleri', 'Atasözleri', 'Türkçe', 'easy', [
    ['“Damlaya damlaya göl olur” atasözü neyi anlatır?', 'Birikimin önemini', 'Yağmurun bereketini', 'Göllerin oluşumunu', 'Sabrın sonunu'],
    ['“Ayağını yorganına göre uzat” atasözü neyi öğütler?', 'Gelire göre harcamayı', 'Spor yapmayı', 'Erken kalkmayı', 'Yolculuğu'],
    ['“Bir elin nesi var, iki elin sesi var” atasözü neyi anlatır?', 'İş birliğinin gücünü', 'Sesin yüksekliğini', 'El becerisini', 'Yalnızlığı'],
    ['“Sütten ağzı yanan yoğurdu üfleyerek yer” atasözü neyi anlatır?', 'Yaşanan kötü deneyimden ders almayı', 'Süt içmeyi', 'Yoğurt yapmayı', 'Acele etmeyi'],
    ['“Gülü seven dikenine katlanır” atasözü neyi anlatır?', 'Sevginin zorluklarına katlanmayı', 'Bahçıvanlığı', 'Çiçek toplamayı', 'Sabrı'],
  ]),
  curated('ses-olaylari', 'Ses Olayları', 'Türkçe', 'medium', [
    ['“Kitap” sözcüğüne “-ı” eki gelince hangi ses olayı olur?', 'Ünsüz yumuşaması', 'Ünlü düşmesi', 'Kaynaştırma', 'Ulama'],
    ['“Ağız” sözcüğü “ağzı” olurken hangi ses olayı görülür?', 'Ünlü düşmesi', 'Ünsüz yumuşaması', 'Ünsüz benzeşmesi', 'Ulama'],
    ['“Kitapta” sözcüğünde hangi ses olayı vardır?', 'Ünsüz benzeşmesi', 'Ünlü düşmesi', 'Ünlü türemesi', 'Kaynaştırma'],
    ['“Sokak” sözcüğü “sokağa” olurken hangi olay görülür?', 'Ünsüz yumuşaması', 'Ünlü düşmesi', 'Ulama', 'Kaynaştırma'],
    ['“Su” sözcüğüne “-u” eki gelince araya “y” girmesi hangi olaydır?', 'Kaynaştırma', 'Ulama', 'Ünlü düşmesi', 'Ünsüz yumuşaması'],
  ]),
  curated('masal-destan', 'Masal ve Destan', 'Türkçe', 'easy', [
    ['Keloğlan hangi türün kahramanıdır?', 'Masal', 'Destan', 'Roman', 'Tiyatro'],
    ['Dede Korkut Hikâyeleri hangi türdendir?', 'Destan', 'Masal', 'Roman', 'Şiir'],
    ['“Manas” hangi milletin destanıdır?', 'Kırgız', 'Türk', 'Moğol', 'Azeri'],
    ['Oğuz Kağan Destanı hangi millete aittir?', 'Türk', 'Kırgız', 'Arap', 'Fars'],
    ['Köroğlu hangi türün kahramanıdır?', 'Destan', 'Masal', 'Roman', 'Öykü'],
  ]),
  curated('turk-yazarlari', 'Türk Yazarları', 'Edebiyat', 'medium', [
    ['Nobel Edebiyat Ödülü’nü kazanan Türk yazar kimdir?', 'Orhan Pamuk', 'Yaşar Kemal', 'Sabahattin Ali', 'Ahmet Hamdi Tanpınar'],
    ['“İnce Memed” romanının yazarı kimdir?', 'Yaşar Kemal', 'Sabahattin Ali', 'Orhan Kemal', 'Kemal Tahir'],
    ['“Kürk Mantolu Madonna” romanının yazarı kimdir?', 'Sabahattin Ali', 'Reşat Nuri Güntekin', 'Peyami Safa', 'Ahmet Hamdi Tanpınar'],
    ['“Saatleri Ayarlama Enstitüsü” romanının yazarı kimdir?', 'Ahmet Hamdi Tanpınar', 'Yaşar Kemal', 'Orhan Pamuk', 'Hüseyin Rahmi Gürpınar'],
    ['“Memleketimden İnsan Manzaraları” kimin eseridir?', 'Nazım Hikmet', 'Orhan Veli', 'Cahit Külebi', 'Fazıl Hüsnü Dağlarca'],
  ]),
  curated('dunya-yazarlari', 'Dünya Yazarları', 'Edebiyat', 'medium', [
    ['“Romeo ve Juliet” kimin eseridir?', 'William Shakespeare', 'Victor Hugo', 'Charles Dickens', 'Molière'],
    ['“Don Kişot” romanının yazarı kimdir?', 'Miguel de Cervantes', 'Dante Alighieri', 'Franz Kafka', 'Leo Tolstoy'],
    ['“Sefiller” romanının yazarı kimdir?', 'Victor Hugo', 'Emile Zola', 'Honoré de Balzac', 'Gustave Flaubert'],
    ['“Savaş ve Barış” romanının yazarı kimdir?', 'Lev Tolstoy', 'Dostoyevski', 'Çehov', 'Gorki'],
    ['“Küçük Prens” kimin eseridir?', 'Antoine de Saint-Exupéry', 'Jules Verne', 'Alexandre Dumas', 'Albert Camus'],
  ]),
  curated('zaman-olculeri', 'Zaman Ölçüleri', 'Matematik', 'easy', [
    ['1 saat kaç dakikadır?', '60', '100', '24', '30'],
    ['1 gün kaç saattir?', '24', '12', '60', '48'],
    ['1 dakika kaç saniyedir?', '60', '100', '24', '30'],
    ['1 yıl kaç aydır?', '12', '10', '24', '52'],
    ['1 yüzyıl kaç yıldır?', '100', '10', '50', '1000'],
  ]),
  curated('acilar', 'Açılar', 'Matematik', 'easy', [
    ['Dik açı kaç derecedir?', '90', '180', '360', '45'],
    ['Doğru açı kaç derecedir?', '180', '90', '360', '270'],
    ['Tam açı kaç derecedir?', '360', '180', '90', '270'],
    ['Ölçüsü 90 dereceden küçük açıya ne denir?', 'Dar açı', 'Geniş açı', 'Dik açı', 'Doğru açı'],
    ['Ölçüsü 90 ile 180 arasında olan açıya ne denir?', 'Geniş açı', 'Dar açı', 'Dik açı', 'Tam açı'],
  ]),
  curated('simetri', 'Simetri', 'Matematik', 'medium', [
    ['Karenin kaç simetri ekseni vardır?', '4', '2', '1', '8'],
    ['Eşkenar üçgenin kaç simetri ekseni vardır?', '3', '1', '2', '4'],
    ['Dikdörtgenin kaç simetri ekseni vardır?', '2', '4', '1', '3'],
    ['Dairenin kaç simetri ekseni vardır?', 'Sonsuz', '1', '2', '4'],
    ['Simetri ekseni neyi gösterir?', 'Şeklin iki eş parçaya ayrılabildiği doğruyu', 'Şeklin alanını', 'Şeklin çevresini', 'Şeklin köşe sayısını'],
  ]),
  curated('bolunebilme-kurallari', 'Bölünebilme Kuralları', 'Matematik', 'medium', [
    ['Bir sayının 2’ye tam bölünmesi için ne gerekir?', 'Son rakamının çift olması', 'Rakamları toplamının 2 olması', 'Son rakamının 0 olması', 'Rakam sayısının çift olması'],
    ['Bir sayının 3’e tam bölünmesi için ne gerekir?', 'Rakamları toplamının 3’ün katı olması', 'Son rakamının 3 olması', 'Rakamları toplamının 3 olması', 'Son rakamının tek olması'],
    ['Bir sayının 5’e tam bölünmesi için ne gerekir?', 'Son rakamının 0 veya 5 olması', 'Son rakamının 5 olması', 'Rakamları toplamının 5 olması', 'Son rakamının çift olması'],
    ['Bir sayının 9’a tam bölünmesi için ne gerekir?', 'Rakamları toplamının 9’un katı olması', 'Son rakamının 9 olması', 'Rakamları toplamının 9 olması', 'Rakam sayısının 9 olması'],
    ['Bir sayının 10’a tam bölünmesi için ne gerekir?', 'Son rakamının 0 olması', 'Son rakamının 1 olması', 'Rakamları toplamının 10 olması', 'Çift olması'],
  ]),
  curated('geometrik-cisimler', 'Geometrik Cisimler', 'Matematik', 'medium', [
    ['Küpün kaç ayrıtı vardır?', '12', '6', '8', '4'],
    ['Küpün kaç köşesi vardır?', '8', '6', '12', '4'],
    ['Kürenin kaç köşesi vardır?', '0', '1', '2', '4'],
    ['Kare prizmanın tabanı hangi şekildir?', 'Kare', 'Üçgen', 'Daire', 'Dikdörtgen'],
    ['Silindirin tabanları hangi şekildir?', 'Daire', 'Kare', 'Üçgen', 'Dikdörtgen'],
  ]),
  curated('fibonacci-altin-oran', 'Fibonacci ve Altın Oran', 'Matematik', 'medium', [
    ['1, 1, 2, 3, 5, 8 dizisinde sıradaki sayı kaçtır?', '13', '11', '12', '10'],
    ['Fibonacci dizisinde her sayı nasıl bulunur?', 'Kendinden önceki iki sayının toplamıyla', 'Kendinden önceki sayının iki katıyla', 'Sıra numarasının karesiyle', 'Önceki sayıya 3 ekleyerek'],
    ['Fibonacci dizisinin ilk iki terimi kaçtır?', '1 ve 1', '0 ve 1', '1 ve 2', '2 ve 3'],
    ['Altın oranın yaklaşık değeri kaçtır?', '1,618', '3,14', '2,718', '0,577'],
    ['Altın oran hangi harfle gösterilir?', 'φ (fi)', 'π (pi)', 'e', 'α (alfa)'],
  ]),
  curated('asal-carpanlar', 'Asal Çarpanlar', 'Matematik', 'hard', [
    ['12 sayısının asal çarpanlara ayrılışı hangisidir?', '2² × 3', '2 × 6', '3² × 2', '2³'],
    ['18 sayısının asal çarpanlara ayrılışı hangisidir?', '2 × 3²', '2² × 3', '3 × 6', '2 × 9'],
    ['20 sayısının asal çarpanlara ayrılışı hangisidir?', '2² × 5', '2 × 10', '4 × 5', '2 × 5²'],
    ['30 sayısının asal çarpanlara ayrılışı hangisidir?', '2 × 3 × 5', '2² × 3 × 5', '3 × 10', '2 × 15'],
    ['36 sayısının asal çarpanlara ayrılışı hangisidir?', '2² × 3²', '2 × 18', '4 × 9', '2³ × 3'],
  ]),
  curated('ingilizce-renkler', 'İngilizce Renkler', 'İngilizce', 'easy', [
    ['“Red” hangi renktir?', 'Kırmızı', 'Mavi', 'Yeşil', 'Sarı'],
    ['“Blue” hangi renktir?', 'Mavi', 'Kırmızı', 'Siyah', 'Beyaz'],
    ['“Green” hangi renktir?', 'Yeşil', 'Mor', 'Turuncu', 'Gri'],
    ['“Yellow” hangi renktir?', 'Sarı', 'Kahverengi', 'Pembe', 'Mavi'],
    ['“Black” hangi renktir?', 'Siyah', 'Beyaz', 'Gri', 'Mor'],
  ]),
  curated('ingilizce-sayilar', 'İngilizce Sayılar', 'İngilizce', 'easy', [
    ['“Five” hangi sayıdır?', '5', '4', '6', '9'],
    ['“Ten” hangi sayıdır?', '10', '2', '8', '12'],
    ['“Twenty” hangi sayıdır?', '20', '12', '30', '40'],
    ['“Hundred” hangi sayıdır?', '100', '10', '1000', '50'],
    ['“Twelve” hangi sayıdır?', '12', '20', '2', '22'],
  ]),
  curated('ingilizce-hayvanlar', 'İngilizce Hayvanlar', 'İngilizce', 'easy', [
    ['“Cat” hangi hayvandır?', 'Kedi', 'Köpek', 'Kuş', 'Balık'],
    ['“Dog” hangi hayvandır?', 'Köpek', 'Kedi', 'At', 'İnek'],
    ['“Bird” hangi hayvandır?', 'Kuş', 'Balık', 'Tavşan', 'Yılan'],
    ['“Fish” hangi hayvandır?', 'Balık', 'Kuş', 'Kedi', 'Köpek'],
    ['“Horse” hangi hayvandır?', 'At', 'Eşek', 'İnek', 'Koyun'],
  ]),
  curated('ingilizce-aile', 'İngilizce Aile', 'İngilizce', 'easy', [
    ['“Mother” hangi aile üyesidir?', 'Anne', 'Baba', 'Kardeş', 'Teyze'],
    ['“Father” hangi aile üyesidir?', 'Baba', 'Anne', 'Dede', 'Amca'],
    ['“Sister” hangi aile üyesidir?', 'Kız kardeş', 'Erkek kardeş', 'Anne', 'Hala'],
    ['“Brother” hangi aile üyesidir?', 'Erkek kardeş', 'Kız kardeş', 'Baba', 'Dayı'],
    ['“Grandmother” hangi aile üyesidir?', 'Büyükanne', 'Büyükbaba', 'Teyze', 'Kuzen'],
  ]),
  curated('ingilizce-yiyecek', 'İngilizce Yiyecekler', 'İngilizce', 'easy', [
    ['“Bread” hangi yiyecektir?', 'Ekmek', 'Peynir', 'Süt', 'Yumurta'],
    ['“Cheese” hangi yiyecektir?', 'Peynir', 'Ekmek', 'Tereyağı', 'Yoğurt'],
    ['“Milk” hangi içecektir?', 'Süt', 'Su', 'Çay', 'Kahve'],
    ['“Egg” hangi yiyecektir?', 'Yumurta', 'Et', 'Balık', 'Tavuk'],
    ['“Rice” hangi yiyecektir?', 'Pirinç', 'Bulgur', 'Makarna', 'Un'],
  ]),
  curated('ingilizce-meslekler', 'İngilizce Meslekler', 'İngilizce', 'easy', [
    ['“Teacher” hangi meslektir?', 'Öğretmen', 'Doktor', 'Mühendis', 'Avukat'],
    ['“Doctor” hangi meslektir?', 'Doktor', 'Öğretmen', 'Hemşire', 'Eczacı'],
    ['“Engineer” hangi meslektir?', 'Mühendis', 'Mimar', 'Teknisyen', 'Pilot'],
    ['“Lawyer” hangi meslektir?', 'Avukat', 'Hâkim', 'Polis', 'Asker'],
    ['“Farmer” hangi meslektir?', 'Çiftçi', 'Balıkçı', 'Bahçıvan', 'Veteriner'],
  ]),
  curated('ingilizce-gunler', 'İngilizce Günler', 'İngilizce', 'easy', [
    ['“Monday” hangi gündür?', 'Pazartesi', 'Salı', 'Pazar', 'Cuma'],
    ['“Wednesday” hangi gündür?', 'Çarşamba', 'Perşembe', 'Salı', 'Cuma'],
    ['“Friday” hangi gündür?', 'Cuma', 'Cumartesi', 'Pazar', 'Perşembe'],
    ['“Sunday” hangi gündür?', 'Pazar', 'Cumartesi', 'Pazartesi', 'Cuma'],
    ['“Saturday” hangi gündür?', 'Cumartesi', 'Pazar', 'Cuma', 'Perşembe'],
  ]),
  curated('ingilizce-fiiller', 'İngilizce Fiiller', 'İngilizce', 'easy', [
    ['“Go” ne demektir?', 'Gitmek', 'Gelmek', 'Kalmak', 'Koşmak'],
    ['“Come” ne demektir?', 'Gelmek', 'Gitmek', 'Uyumak', 'Yemek'],
    ['“Eat” ne demektir?', 'Yemek', 'İçmek', 'Pişirmek', 'Oturmak'],
    ['“Drink” ne demektir?', 'İçmek', 'Yemek', 'Konuşmak', 'Yürümek'],
    ['“Sleep” ne demektir?', 'Uyumak', 'Uyanmak', 'Oturmak', 'Kalkmak'],
  ]),
  curated('ingilizce-edatlar', 'İngilizce Yer Edatları', 'İngilizce', 'medium', [
    ['“In” edatı ne anlatır?', 'İçinde', 'Üzerinde', 'Altında', 'Yanında'],
    ['“On” edatı ne anlatır?', 'Üzerinde', 'İçinde', 'Altında', 'Arkasında'],
    ['“Under” edatı ne anlatır?', 'Altında', 'Üzerinde', 'İçinde', 'Yanında'],
    ['“Behind” edatı ne anlatır?', 'Arkasında', 'Önünde', 'İçinde', 'Üzerinde'],
    ['“Between” edatı ne anlatır?', 'Arasında', 'Yanında', 'Karşısında', 'Üzerinde'],
  ]),
  curated('internet-guvenligi', 'İnternet Güvenliği', 'Bilişim', 'medium', [
    ['Güçlü bir şifre nasıl olmalıdır?', 'Uzun, karmaşık ve kişisel bilgi içermeyen', 'Ad ve doğum yılından oluşan', 'Sadece rakamlardan oluşan', 'Her yerde aynı olan'],
    ['Kişisel bilgileri çalmaya yönelik sahte e-postalara ne denir?', 'Oltalama (phishing)', 'Spam', 'Firewall', 'Backup'],
    ['İki faktörlü doğrulama (2FA) ne sağlar?', 'Hesabı ek bir güvenlik katmanıyla korur', 'İnterneti hızlandırır', 'Şifreyi otomatik değiştirir', 'E-postaları siler'],
    ['Yabancılarla hangi bilgi paylaşılmamalıdır?', 'Kişisel ve finansal bilgiler', 'Hava durumu', 'Film yorumları', 'Spor sonuçları'],
    ['Cihazları güncel tutmak neden önemlidir?', 'Güvenlik açıklarını kapatır', 'Pil süresini artırır', 'İnterneti hızlandırır', 'Depolamayı artırır'],
  ]),
  curated('dosya-uzantilari', 'Dosya Uzantıları', 'Bilişim', 'medium', [
    ['“.pdf” uzantılı dosya ne tür bir dosyadır?', 'Taşınabilir belge', 'Resim', 'Ses', 'Video'],
    ['“.jpg” uzantılı dosya ne tür bir dosyadır?', 'Resim', 'Belge', 'Ses', 'Program'],
    ['“.mp3” uzantılı dosya ne tür bir dosyadır?', 'Ses', 'Resim', 'Belge', 'Tablo'],
    ['“.docx” uzantılı dosya hangi programla açılır?', 'Kelime işlemci', 'Medya oynatıcı', 'Resim düzenleyici', 'Tarayıcı'],
    ['“.exe” uzantılı dosya ne tür bir dosyadır?', 'Çalıştırılabilir program', 'Belge', 'Resim', 'Ses'],
  ]),
  curated('klavye-kisayollari', 'Klavye Kısayolları', 'Bilişim', 'easy', [
    ['Ctrl + C hangi işlemi yapar?', 'Kopyalar', 'Yapıştırır', 'Keser', 'Kaydeder'],
    ['Ctrl + V hangi işlemi yapar?', 'Yapıştırır', 'Kopyalar', 'Geri alır', 'Seçer'],
    ['Ctrl + Z hangi işlemi yapar?', 'Geri alır', 'İleri alır', 'Kaydeder', 'Yazdırır'],
    ['Ctrl + S hangi işlemi yapar?', 'Kaydeder', 'Yazdırır', 'Kapatır', 'Açar'],
    ['Ctrl + A hangi işlemi yapar?', 'Tümünü seçer', 'Tümünü siler', 'Tümünü kaydeder', 'Tümünü yazdırır'],
  ]),
  curated('programlama-kavramlari', 'Programlama Kavramları', 'Bilişim', 'medium', [
    ['Bir değeri saklamak için kullanılan yapıya ne denir?', 'Değişken', 'Döngü', 'Koşul', 'Fonksiyon'],
    ['Aynı işi tekrar tekrar yapmayı sağlayan yapı hangisidir?', 'Döngü', 'Değişken', 'Dizi', 'Sınıf'],
    ['Belirli bir koşula göre karar vermeyi sağlayan yapı hangisidir?', 'Koşul ifadesi', 'Döngü', 'Değişken', 'Yorum'],
    ['Belirli bir işi yapan kod bloğuna ne denir?', 'Fonksiyon', 'Değişken', 'Döngü', 'Dizi'],
    ['Birden çok değeri sırayla tutan yapıya ne denir?', 'Dizi', 'Fonksiyon', 'Koşul', 'Sabit'],
  ]),
  curated('yapay-zeka', 'Yapay Zekâ', 'Bilişim', 'medium', [
    ['Yapay zekânın veriden öğrenmesine ne denir?', 'Makine öğrenmesi', 'Veri madenciliği', 'Siber güvenlik', 'Bulut bilişim'],
    ['Yapay zekâ modellerini eğitmek için ne gerekir?', 'Veri', 'Yazıcı', 'Klavye', 'Monitör'],
    ['Yapay zekânın yanlış bilgi üretmesine ne denir?', 'Halüsinasyon', 'Senkronizasyon', 'Optimizasyon', 'Simülasyon'],
    ['Sesli asistanlar hangi teknolojiden yararlanır?', 'Konuşma tanıma', 'Kriptografi', 'Sıkıştırma', 'Yönlendirme'],
    ['Yapay zekâ ile üretilen görsellere ne denir?', 'Üretken görsel', 'Ekran görüntüsü', 'Vektör grafik', 'Animasyon'],
  ]),
  curated('ag-turleri', 'Bilgisayar Ağları', 'Bilişim', 'medium', [
    ['Aynı bina içindeki bilgisayarların oluşturduğu ağa ne denir?', 'LAN', 'WAN', 'MAN', 'VPN'],
    ['Ülkeler arası geniş ağlara ne denir?', 'WAN', 'LAN', 'PAN', 'WLAN'],
    ['İnternette cihazları tanımlayan adrese ne denir?', 'IP adresi', 'MAC adresi', 'DNS adı', 'Port numarası'],
    ['Kablosuz internet bağlantısına ne denir?', 'Wi-Fi', 'Ethernet', 'Bluetooth', 'USB'],
    ['Web sitelerinin adlarını IP adreslerine çeviren sistem hangisidir?', 'DNS', 'DHCP', 'FTP', 'SMTP'],
  ]),
  curated('baskentler', 'Dünya Başkentleri', 'Genel Kültür', 'easy', [
    ['Fransa’nın başkenti hangisidir?', 'Paris', 'Lyon', 'Marsilya', 'Nice'],
    ['Japonya’nın başkenti hangisidir?', 'Tokyo', 'Kyoto', 'Osaka', 'Nagoya'],
    ['İtalya’nın başkenti hangisidir?', 'Roma', 'Milano', 'Napoli', 'Torino'],
    ['Almanya’nın başkenti hangisidir?', 'Berlin', 'Münih', 'Hamburg', 'Köln'],
    ['İspanya’nın başkenti hangisidir?', 'Madrid', 'Barselona', 'Valensiya', 'Sevilla'],
  ]),
  curated('para-birimleri', 'Dünya Para Birimleri', 'Genel Kültür', 'medium', [
    ['Japonya’nın para birimi nedir?', 'Yen', 'Won', 'Yuan', 'Ringgit'],
    ['İngiltere’nin para birimi nedir?', 'Sterlin', 'Euro', 'Dolar', 'Frank'],
    ['ABD’nin para birimi nedir?', 'Dolar', 'Euro', 'Sterlin', 'Peso'],
    ['Almanya’nın para birimi nedir?', 'Euro', 'Mark', 'Frank', 'Sterlin'],
    ['İsviçre’nin para birimi nedir?', 'Frank', 'Euro', 'Krone', 'Zloti'],
  ]),
  curated('dunya-harikalari', 'Dünyanın Ünlü Yapıları', 'Genel Kültür', 'easy', [
    ['Eyfel Kulesi hangi şehirdedir?', 'Paris', 'Londra', 'Roma', 'Berlin'],
    ['Tac Mahal hangi ülkededir?', 'Hindistan', 'Pakistan', 'İran', 'Mısır'],
    ['Çin Seddi hangi ülkededir?', 'Çin', 'Japonya', 'Kore', 'Moğolistan'],
    ['Giza Piramitleri hangi ülkededir?', 'Mısır', 'Sudan', 'Libya', 'Irak'],
    ['Pisa Kulesi hangi ülkededir?', 'İtalya', 'Yunanistan', 'İspanya', 'Fransa'],
  ]),
  curated('mutfaklar', 'Dünya Mutfakları', 'Genel Kültür', 'easy', [
    ['Suşi hangi ülkenin mutfağına aittir?', 'Japonya', 'Çin', 'Kore', 'Tayland'],
    ['Pizza hangi ülkenin mutfağına aittir?', 'İtalya', 'Fransa', 'Yunanistan', 'İspanya'],
    ['Tako hangi ülkenin mutfağına aittir?', 'Meksika', 'İspanya', 'Brezilya', 'Arjantin'],
    ['Köri hangi ülkenin mutfağıyla özdeşleşmiştir?', 'Hindistan', 'Çin', 'Japonya', 'Vietnam'],
    ['Kebap hangi ülkenin mutfağıyla özdeşleşmiştir?', 'Türkiye', 'Yunanistan', 'Lübnan', 'İran'],
  ]),
  curated('sporlar', 'Spor ve Olimpiyatlar', 'Genel Kültür', 'easy', [
    ['Futbol takımında sahada kaç oyuncu bulunur?', '11', '10', '12', '9'],
    ['Basketbol takımında sahada kaç oyuncu bulunur?', '5', '6', '7', '4'],
    ['Voleybol takımında sahada kaç oyuncu bulunur?', '6', '5', '7', '8'],
    ['Olimpiyat Oyunları kaç yılda bir yapılır?', '4', '2', '3', '5'],
    ['Tenis maçında topa hangi araçla vurulur?', 'Raket', 'Sopa', 'Masa', 'Kasket'],
  ]),
  curated('muzik-aletleri', 'Müzik Aletleri', 'Genel Kültür', 'easy', [
    ['Keman hangi tür müzik aletidir?', 'Yaylı', 'Üflemeli', 'Vurmalı', 'Tuşlu'],
    ['Flüt hangi tür müzik aletidir?', 'Üflemeli', 'Yaylı', 'Vurmalı', 'Telli'],
    ['Gitar hangi tür müzik aletidir?', 'Telli', 'Üflemeli', 'Vurmalı', 'Yaylı'],
    ['Davul hangi tür müzik aletidir?', 'Vurmalı', 'Yaylı', 'Üflemeli', 'Tuşlu'],
    ['Piyano hangi tür müzik aletidir?', 'Tuşlu', 'Yaylı', 'Üflemeli', 'Vurmalı'],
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
  questions: questions.map((item) => ({
    ...item,
    timeLimit: analyzeQuestionTime({
      text: item.questionText,
      options: item.options,
      difficulty,
      subject: 'Matematik',
    }),
  })),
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
/*  Üretilen ek testler: sayı, kesir, ölçü, problem                           */
/* -------------------------------------------------------------------------- */

function multipleQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 10 }, (_, i) => {
    const k = i + 3;
    return math(
      `katlar-${k}`,
      `${k}'in Katları`,
      [2, 3, 4, 5, 6].map((n) =>
        question(
          `Aşağıdaki sayılardan hangisi ${k}'in katıdır?`,
          String(k * n),
          [String(k * n + 1), String(k * n - 1), String(k * n + k + 1)],
          `katlar-${k}-${n}`,
        ),
      ),
    );
  });
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b);
}

function lcmQuizzes(): CatalogQuiz[] {
  const pairs: Array<[number, number]> = [
    [4, 6],
    [6, 8],
    [5, 10],
    [8, 12],
    [9, 12],
    [10, 15],
    [12, 18],
    [14, 21],
  ];
  return pairs.map(([a, b]) =>
    math(
      `ekok-${a}-${b}`,
      `EKOK · ${a} ve ${b}`,
      [1, 2, 3, 4, 5].map((scale) => {
        const answer = lcm(a, b) * scale;
        return numericQuestion(
          `EKOK(${a * scale}, ${b * scale}) kaçtır?`,
          answer,
          Math.max(6, Math.round(answer * 0.25)),
          `ekok-${a}-${b}-${scale}`,
        );
      }),
      'hard',
    ),
  );
}

function isMultipleOf(value: number, m: number): boolean {
  return value % m === 0;
}

function divisibilityQuizzes(): CatalogQuiz[] {
  return [2, 3, 4, 5, 9, 10].map((m) =>
    math(
      `tam-bolunme-${m}`,
      `${m} ile Tam Bölünme`,
      [0, 1, 2, 3, 4].map((q) => {
        const base = 40 + q * 13 + m;
        const correct = Math.ceil(base / m) * m;
        const wrong: string[] = [];
        let candidate = correct + 1;
        while (wrong.length < 3) {
          if (!isMultipleOf(candidate, m)) wrong.push(String(candidate));
          candidate += 1;
        }
        return question(
          `Aşağıdaki sayılardan hangisi ${m} ile tam bölünür?`,
          String(correct),
          [wrong[0], wrong[1], wrong[2]],
          `tam-bolunme-${m}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

function averageQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 8 }, (_, i) => {
    const base = 10 + i * 4;
    return math(
      `ortalama-${i + 1}`,
      `Aritmetik Ortalama · ${i + 1}`,
      [0, 1, 2, 3, 4].map((q) => {
        const shift = base + q * 2;
        const values = [shift, shift + 3, shift + 7, shift + 10];
        const answer = shift + 5;
        return numericQuestion(
          `${values.join(', ')} sayılarının aritmetik ortalaması kaçtır?`,
          answer,
          6,
          `ortalama-${i}-${q}`,
        );
      }),
    );
  });
}

function rectangleQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 8 }, (_, i) => {
    const a = 6 + i * 2;
    const b = 4 + i;
    return math(
      `dikdortgen-${i + 1}`,
      `Dikdörtgen · Çevre ve Alan (${a} × ${b})`,
      [0, 1, 2, 3, 4].map((q) => {
        const w = a + q;
        if (q % 2 === 0) {
          return numericQuestion(
            `Kısa kenarı ${b} cm, uzun kenarı ${w} cm olan dikdörtgenin alanı kaç cm²'dir?`,
            b * w,
            12,
            `dikdortgen-${i}-${q}`,
          );
        }
        return numericQuestion(
          `Kısa kenarı ${b} cm, uzun kenarı ${w} cm olan dikdörtgenin çevresi kaç cm'dir?`,
          2 * (b + w),
          12,
          `dikdortgen-${i}-${q}`,
        );
      }),
    );
  });
}

function volumeQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 5 }, (_, i) => {
    const a = 2 + i;
    const b = 3 + i;
    const c = 4 + (i % 3);
    return math(
      `hacim-${i + 1}`,
      `Hacim · ${a} × ${b} × ${c}`,
      [1, 2, 3, 4, 5].map((k) => {
        const x = a * k;
        return numericQuestion(
          `Ayrıt uzunlukları ${x} cm, ${b} cm ve ${c} cm olan dikdörtgenler prizmasının hacmi kaç cm³'tür?`,
          x * b * c,
          20,
          `hacim-${i}-${k}`,
        );
      }),
      'medium',
    );
  });
}

function triangleAngleQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = 40 + i * 5;
    const b = 50 + i * 3;
    return math(
      `ucgen-aci-${i + 1}`,
      `Üçgende Eksik Açı · ${i + 1}`,
      [0, 1, 2, 3, 4].map((q) => {
        const x = a + q;
        const y = b + q * 2;
        return numericQuestion(
          `Bir üçgende iki açı ${x}° ve ${y}° ise üçüncü açı kaç derecedir?`,
          180 - x - y,
          10,
          `ucgen-aci-${i}-${q}`,
        );
      }),
      'medium',
    );
  });
}

function shoppingQuizzes(): CatalogQuiz[] {
  const plans: Array<{ item: string; price: number }> = [
    { item: 'kalem', price: 12 },
    { item: 'defter', price: 25 },
    { item: 'silgi', price: 8 },
    { item: 'kitap', price: 45 },
    { item: 'boyalar', price: 30 },
    { item: 'çanta', price: 120 },
  ];
  return plans.map((plan, i) =>
    math(
      `alisveris-${i + 1}`,
      `Para Problemleri · ${plan.item}`,
      [1, 2, 3, 4, 5].map((qty) =>
        numericQuestion(
          `Tanesi ${plan.price} TL olan ${plan.item}dan ${qty} tane alan biri kaç TL öder?`,
          plan.price * qty,
          Math.max(5, Math.round(plan.price / 3)),
          `alisveris-${i}-${qty}`,
        ),
      ),
    ),
  );
}

function sequenceQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 8 }, (_, i) => {
    const start = 3 + i * 2;
    const step = i + 2;
    return math(
      `oruntu-${i + 1}`,
      `Sayı Örüntüsü · ${i + 1}`,
      [0, 1, 2, 3, 4].map((q) => {
        const first = start + q * 3;
        const terms = [0, 1, 2, 3, 4].map((k) => first + k * step);
        return numericQuestion(
          `${terms.join(', ')}, ? örüntüsünde soru işareti yerine hangi sayı gelir?`,
          first + 5 * step,
          step + 3,
          `oruntu-${i}-${q}`,
        );
      }),
    );
  });
}

function parityQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 5 }, (_, i) => {
    const base = 100 + i * 17;
    return math(
      `cift-tek-${i + 1}`,
      `Çift ve Tek Sayılar · ${i + 1}`,
      [0, 1, 2, 3, 4].map((q) => {
        const even = base + q * 4;
        if (q % 2 === 0) {
          return question(
            'Aşağıdaki sayılardan hangisi çift sayıdır?',
            String(even),
            [String(even + 1), String(even - 3), String(even + 5)],
            `cift-tek-${i}-${q}`,
          );
        }
        const odd = even + 1;
        return question(
          'Aşağıdaki sayılardan hangisi tek sayıdır?',
          String(odd),
          [String(odd - 1), String(odd + 3), String(odd + 5)],
          `cift-tek-${i}-${q}`,
        );
      }),
    );
  });
}

function placeValueQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 6 }, (_, i) => {
    const n = 1234 + i * 271;
    return math(
      `basamak-${i + 1}`,
      `Basamak Değeri · ${n}`,
      [0, 1, 2, 3, 4].map((q) => {
        const value = n + q * 6;
        const digits = String(value).split('').map(Number);
        const pick = q % digits.length;
        const digit = digits[pick];
        const place = 10 ** (digits.length - 1 - pick);
        return numericQuestion(
          `${value} sayısındaki ${digit} rakamının basamak değeri kaçtır?`,
          digit * place,
          Math.max(5, Math.round(place / 2)),
          `basamak-${i}-${q}`,
        );
      }),
      'medium',
    );
  });
}

function squareRootQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 6 }, (_, i) => {
    const base = 5 + i * 4;
    return math(
      `karekok-${i + 1}`,
      `Karekök · ${base}-${base + 4}`,
      [0, 1, 2, 3, 4].map((offset) => {
        const n = base + offset;
        return numericQuestion(`√${n * n} kaçtır?`, n, 4, `karekok-${i}-${offset}`);
      }),
      'medium',
    );
  });
}

function factorialQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 5 }, (_, i) => {
    const n = 4 + i;
    return math(
      `faktoriyel-${n}`,
      `Faktöriyel · ${n}!`,
      [n, n + 1, n + 2, n + 3].map((k) => {
        let value = 1;
        for (let m = 2; m <= k; m += 1) value *= m;
        return numericQuestion(`${k}! kaçtır?`, value, Math.max(6, Math.round(value / 3)), `faktoriyel-${n}-${k}`);
      }),
      'hard',
    );
  });
}

function fractionAddQuizzes(): CatalogQuiz[] {
  return [4, 5, 6, 8, 10, 12].map((d) =>
    math(
      `kesir-toplama-${d}`,
      `Paydaları Eşit Kesirlerde Toplama · ${d}`,
      [1, 2, 3, 4, 5].map((q) => {
        const a = q;
        const b = q + 1;
        return question(
          `${a}/${d} + ${b}/${d} işleminin sonucu hangisidir?`,
          `${a + b}/${d}`,
          [`${a + b - 1}/${d}`, `${a + b}/${d + 1}`, `${a + b + 2}/${d + 1}`],
          `kesir-toplama-${d}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

function fractionCompareQuizzes(): CatalogQuiz[] {
  return [5, 7, 9, 11, 13, 16].map((d) =>
    math(
      `kesir-karsilastirma-${d}`,
      `Kesirleri Karşılaştırma · ${d}'lik Payda`,
      [0, 1, 2, 3, 4].map((q) => {
        const big = q + 4;
        // Üç çeldirici de doğru cevaptan ve birbirinden farklı olmalı.
        return question(
          'Aşağıdaki kesirlerden hangisi en büyüktür?',
          `${big}/${d}`,
          [`${big - 1}/${d}`, `${big - 2}/${d}`, `${big - 3}/${d}`],
          `kesir-karsilastirma-${d}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

function decimalCompareQuizzes(): CatalogQuiz[] {
  const sets: number[][] = [
    [0.5, 0.45, 0.405, 0.55],
    [0.7, 0.72, 0.69, 0.8],
    [1.2, 1.19, 1.25, 1.05],
    [2.05, 2.5, 2.005, 2.15],
    [0.125, 0.13, 0.099, 0.2],
  ];
  return sets.map((values, i) =>
    math(
      `ondalik-${i + 1}`,
      `Ondalık Sayıları Karşılaştırma · ${i + 1}`,
      [0, 1, 2, 3].map((q) => {
        const shifted = values.map((v) => Number((v + q * 0.01).toFixed(3)));
        const sorted = [...shifted].sort((a, b) => b - a);
        return question(
          'Aşağıdaki ondalık sayılardan en büyüğü hangisidir?',
          String(sorted[0]),
          [String(sorted[1]), String(sorted[2]), String(sorted[3])],
          `ondalik-${i}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

function missingFactorQuizzes(): CatalogQuiz[] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = 3 + i;
    return math(
      `eksik-carpan-${a}`,
      `Eksik Çarpan · ${a} ile Çarpma`,
      [2, 3, 4, 5, 6].map((b) =>
        numericQuestion(
          `${a} × ? = ${a * b} ise soru işareti yerine hangi sayı gelir?`,
          b,
          3,
          `eksik-carpan-${a}-${b}`,
        ),
      ),
    );
  });
}

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function elapsedTimeQuizzes(): CatalogQuiz[] {
  const plans = [
    { start: '09:15', minutes: 40 },
    { start: '10:50', minutes: 35 },
    { start: '13:05', minutes: 50 },
    { start: '16:40', minutes: 25 },
    { start: '19:30', minutes: 45 },
  ];
  return plans.map((plan, i) =>
    math(
      `gecen-sure-${i + 1}`,
      `Saat Problemleri · ${i + 1}`,
      [0, 1, 2, 3, 4].map((q) => {
        const minutes = plan.minutes + q * 5;
        return question(
          `${plan.start}'te başlayan bir etkinlik ${minutes} dakika sürerse saat kaçta biter?`,
          addMinutes(plan.start, minutes),
          [
            addMinutes(plan.start, minutes + 10),
            addMinutes(plan.start, minutes + 30),
            addMinutes(plan.start, minutes - 10),
          ],
          `gecen-sure-${i}-${q}`,
        );
      }),
      'medium',
    ),
  );
}

/* -------------------------------------------------------------------------- */
/*  Kütüphane                                                                 */
/* -------------------------------------------------------------------------- */

/** Açık görseli olmayan soruların yaklaşık %45'ine konuya uygun görsel ekler. */
function attachVisuals(quiz: CatalogQuiz): CatalogQuiz {
  let changed = false;
  const questions = quiz.questions.map((question, index) => {
    if (question.imageUrl) return question;
    const visual = visualForQuestion(`${quiz.id}-${index}`, question.questionText, quiz.subject);
    if (!visual) return question;
    changed = true;
    return {
      ...question,
      imageUrl: visual,
      timeLimit: analyzeQuestionTime({
        text: question.questionText,
        options: question.options,
        difficulty: quiz.difficulty,
        subject: quiz.subject,
        imageUrl: visual,
      }),
    };
  });
  return changed ? { ...quiz, questions } : quiz;
}

const RAW_CATALOG: CatalogQuiz[] = [
  // data/quizler/*.json — elle yazılmış dosya tabanlı soru bankası.
  ...loadFileQuizzes(),
  ...CURATED,
  ...EXTRA_CURATED_A,
  ...EXTRA_CURATED_B,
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
  ...multipleQuizzes(),
  ...lcmQuizzes(),
  ...divisibilityQuizzes(),
  ...averageQuizzes(),
  ...rectangleQuizzes(),
  ...volumeQuizzes(),
  ...triangleAngleQuizzes(),
  ...shoppingQuizzes(),
  ...sequenceQuizzes(),
  ...parityQuizzes(),
  ...placeValueQuizzes(),
  ...squareRootQuizzes(),
  ...factorialQuizzes(),
  ...fractionAddQuizzes(),
  ...fractionCompareQuizzes(),
  ...decimalCompareQuizzes(),
  ...missingFactorQuizzes(),
  ...elapsedTimeQuizzes(),
];

// Tüm kütüphanede (dosya + kodla üretilen testler) soruların %45'i görsellidir.
export const CATALOG: CatalogQuiz[] = RAW_CATALOG.map(attachVisuals);

const BY_ID = new Map(CATALOG.map((quiz) => [quiz.id, quiz]));

export function getCatalogQuiz(id: string): CatalogQuiz | null {
  return BY_ID.get(id) ?? getMaarifQuiz(id);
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
 * Sorgu başına tüm kütüphaneyi yeniden normalize etmemek için arama alanları
 * modül yüklenirken bir kez hazırlanır (kütüphane büyüdükçe fark açılır).
 */
interface SearchEntry {
  quiz: CatalogQuiz;
  title: string;
  haystack: string;
  tokens: string[];
  numbers: string[];
}

const SEARCH_INDEX: SearchEntry[] = CATALOG.map((quiz) => {
  const tokens = keywords(quiz.title);
  return {
    quiz,
    title: normalizeText(quiz.title),
    haystack: normalizeText(`${quiz.title} ${quiz.subject}`),
    tokens,
    numbers: tokens.filter((token) => /^\d+$/.test(token)),
  };
});

/**
 * Serbest metinle kütüphaneden test bulur.
 * "Güneş Sistemi Bilgi Yarışması" → Güneş Sistemi testi.
 */
export function findCatalogQuiz(query: string): CatalogQuiz | null {
  const wanted = keywords(query);
  if (wanted.length === 0) return null;

  let best: CatalogQuiz | null = null;
  let bestScore = 0;
  let bestExact = false;
  const normalizedQuery = normalizeText(query);
  const wantedNumbers = wanted.filter((word) => /^\d+$/.test(word));

  for (const entry of SEARCH_INDEX) {
    const { tokens } = entry;
    if (tokens.length === 0) continue;
    // Sorguda sayı varsa (ör. "7'ler") yalnızca o sayıyı içeren testler eşleşir.
    if (wantedNumbers.some((number) => !entry.numbers.includes(number))) continue;
    const hits = wanted.filter((word) =>
      tokens.some((token) => token === word || token.startsWith(word) || word.startsWith(token)),
    ).length;
    const score = hits / wanted.length;
    const exact = entry.title === normalizedQuery;
    // Eşit puanda tam başlık eşleşmesi kazanır; aksi hâlde ilk bulunan kalır.
    if (score > bestScore + 1e-9 || (Math.abs(score - bestScore) < 1e-9 && exact && !bestExact)) {
      best = entry.quiz;
      bestScore = score;
      bestExact = exact;
    }
  }

  const threshold = wanted.length === 1 ? 1 : 0.6;
  if (bestScore >= threshold && best) return best;
  // Base katalogda yoksa Maarif Modeli sanal kataloğunda ara.
  return findMaarifQuizForQuery(query);
}

export function searchCatalog(query: string): CatalogSummary[] {
  const normalized = normalizeText(query);
  const rows = normalized
    ? SEARCH_INDEX.filter((entry) => entry.haystack.includes(normalized))
    : SEARCH_INDEX;
  return rows.map((entry) => summarize(entry.quiz));
}
