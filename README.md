# Yörünge — 3D Güneş Sistemi Bilgi Yarışması

## 🚀 Siteyi kullan: <https://yorunge-mu.vercel.app>

Site herkese açıktır. Öğretmen paneli: <https://yorunge-mu.vercel.app/teacher> · Öğrenci katılımı: <https://yorunge-mu.vercel.app/play>

Öğretmenlerin yapay zekâ ile Soru ürettiği, öğrencilerin 6 haneli PIN ile lobiye girip
Blooket tarzı karakterlerle **3D Kule Tırmanışı / Uzay Yarışı / Kale Savunması** modlarında
yarıştığı web platformu. Puanlama tamamen **bilgi + hız + seri** odaklıdır; şans faktörü yoktur. İlerleme yalnızca doğru cevapla olur: hızlı doğru cevap daha çok basamak kazandırır, yanlış cevap basamak kaybettirmez.

## Klasör yapısı

```
app/
  page.tsx                      Ana sayfa
  teacher/page.tsx              Öğretmen paneli (AI soru üretici + soru editörü)
  host/[pin]/page.tsx           Ev sahibi ekranı (lobi, soru kontrolü, podyum)
  play/page.tsx                 PIN + takma ad + skin seçimi
  play/[pin]/page.tsx           Öğrenci oyun ekranı
  api/ai/questions/route.ts     LLM ile soru üretimi (OpenAI uyumlu)
  api/ai/image/route.ts         Pro: AI görsel üretimi (yetki kontrolü sunucuda)
  api/quizzes/route.ts          Test kaydı + 6 haneli PIN ile oturum açma
  api/games/[pin]/route.ts      Durum (GET) + join/start/next/finish/answer (POST)
components/
  three/                        R3F sahneleri (Lobby, Tower, Race, Defense, Podium)
  host/HostRoom.tsx             Ev sahibi arayüzü
  play/JoinForm.tsx, PlayerRoom.tsx
lib/
  types.ts skins.ts scoring.ts  Tipler, karakter havuzu, puanlama
  store.ts                      Supabase / bellek içi demo deposu
  game.ts useGameState.ts       Durum üretimi ve canlı yenileme
  ai.ts extractText.ts          AI istemcisi, PDF/DOCX/TXT metin çıkarma
supabase/schema.sql             Tablolar, RLS, Realtime, Storage bucket\nsupabase/accounts.sql           Hesaplar ve kazanılan oyunlar tablosu\nsupabase/custom-games.sql       Özel HTML oyunları tablosu\nsupabase/cleanup.sql            Eski oyun verilerini silme fonksiyonu (30 gün saklama)\ntests/core.test.ts              Puanlama, oyun kuralları, takım ve rapor testleri\nscripts/load-test.mjs           Kalabalık oyun yük testi (ort. 40 oyuncu)\nscripts/e2e-public.mjs          Uçtan uca oyun testi (telefon + bilgisayar)
.env.example                    Ortam değişkenleri şablonu
```

## Kurulum

```bash
bun install
cp .env.example .env      # Windows: copy .env.example .env
bun run dev               # http://localhost:3000
```

`.env` doldurulmazsa uygulama **demo modunda** (bellek içi depo) tamamen çalışır; sunucu
yeniden başlayınca oyun verileri sıfırlanır. Veritabanı dolu olsa bile demo için
`.env` içine `DATA_BACKEND=memory` yazmak yeterlidir (bağlantı hiç denenmez).

### 1. Supabase

1. Supabase panelinde projeyi aç; **Project Settings → API Keys** ekranından
   `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable), `SUPABASE_SERVICE_ROLE_KEY` (secret)
   değerlerini `.env` dosyasına yaz.
2. **Connect** ekranından **Transaction pooler** (port `6543`) bağlantı dizesini kopyalayıp
   şifrenizi ekleyerek `.env` içindeki `DATABASE_URL` satırına yaz. Şifredeki özel karakterler
   (virgül, `/`, `@` gibi) yüzde-kodlanmalıdır (`%2C`, `%2F`, `%40`).
3. **SQL Editor** içinde sırayla `supabase/schema.sql`, `supabase/accounts.sql`,
   `supabase/custom-games.sql` dosyalarının tamamını çalıştır. `schema.sql` şunları oluşturur:
   - `users`, `quizzes`, `questions`, `game_sessions`, `players` tablolarını,
   - RLS politikalarını (anon yalnızca lobi/skor okur ve cevap gönderemez — puanlama sunucuda),
   - `players` + `game_sessions` için Realtime yayınını,
   - `quiz-assets` Storage bucket'ını (10 MB, public okuma).

### 2. Yapay zekâ

`.env` içinde `AI_API_KEY`, `AI_BASE_URL` ve `AI_TEXT_MODEL` ayarla. OpenAI uyumlu her
sağlayıcı çalışır (OpenAI, Gemini OpenAI-compat uç noktası, Z.ai/GLM, OpenRouter).
`AI_IMAGE_MODEL` yalnızca Pro görsel üretimi için gerekir.

### 3. Akış

1. `/teacher` → konu veya PDF/DOCX/TXT yükle → **Soruları Üret** → düzenle → **Oyunu Başlat**.
2. Ekranda çıkan 6 haneli PIN'i öğrencilere ver; onlar `/play` adresinden katılır.
3. Lobide karakterler görünür → **Oyunu Başlat** → her sorudan sonra **Sonraki Soru**.
4. Son sorudan sonra ilk 3, 3D podyumda konfetiyle gösterilir.

## Puanlama

| Bileşen | Puan |
| --- | --- |
| Doğru cevap | 100 |
| Hız bonusu | 0–100 (kalan süre oranı) |
| Seri bonusu | Her ardışık doğru için +20 (en fazla 5 seri) |
| Kule basamağı | Doğru cevap: hıza göre +6 ile +12 basamak; yanlış cevap: değişmez |

Yanlış cevap seriyi sıfırlar; rastgele sandık, puan çalma veya yer değiştirme yoktur.

## Testler ve kalabalık prova

```bash
bun run test          # puanlama, oyun kuralları, takım modu ve öğretmen raporu testleri
bun run typecheck

# Kalabalık prova (bellek deposuyla yerel sunucu)
DATA_BACKEND=memory PORT=3234 bun run start
bun run test:load http://127.0.0.1:3234 40     # 40 öğrenciyle eşzamanlı katılım + 3 soru

# Uçtan uca test (canlı ya da yerel adres)
bun run test:e2e https://yorunge-mu.vercel.app
```

`test:load` gecikme (p95) ve hata sayısını raporlar. Gerçek cihazlarla sınıf provası
ayrıca yapılmalıdır; kapasite sınırı 150 oyuncudur.

## Dayanıklılık ve öğretmen araçları

- **Oyuna geri dönüş:** Öğrenci oturumu sekme kapanınca da saklanır. Aynı PIN, takma ad ve
  gerçek adla tekrar giren öğrenci (oyun başlamış ya da bitmiş olsa bile) kendi hesabına bağlanır.
- **Sunucu saati:** Kalan süre sunucudan gelen saate göre hesaplanır; cihaz saati yanlış olsa da süre doğru işler.
- **Cevap tekrarı:** Ağ koparsa cevap birkaç kez gönderilir. Aynı cevap ikinci kez geldiğinde puan tekrar eklenmez.
- **Bağlantı göstergesi:** İnternet ya da sunucu kesilince ekranda uyarı çıkar; bağlantı dönünce oyun kendini yeniler.
- **Hafif mod:** Ayarlar → Performans (FPS) modu. Zayıf cihazlarda otomatik açılır; düşük çözünürlük, kenar yumuşatma ve parçacıklar kapanır.
- **Gerçek PDF:** Öğretmen raporundaki “PDF olarak indir” tarayıcının yazdırma penceresini açar;
  dosya adı `Yorunge-Rapor-<PIN>-<tarih>` olur. Raporun tamamı yazdırma medyasında görünür.
- **Rapor arşivi:** Bu tarayıcıda bitirilen oyunlar `/teacher` sayfasındaki “Rapor arşivi” listesinde görünür.
- **Takım modu özeti:** Uzay İstasyonu oyununda rapor takım başına üye, modül, puan ve doğruluk gösterir.
- **Hata izleme:** Tarayıcı hataları `/api/client-error` üzerinden sunucu günlüğüne yazılır;
  Vercel Functions loglarında `[client-error]` ile aranır.

## Hız sınırı ve veri saklama

- Aynı IP'den dakikada en fazla 300 katılım, 20 yarışma isteği ve 60 hata raporu kabul edilir.
  Okul ağında tüm sınıf aynı IP'yi kullandığı için cevap sınırı oyuncu başına dakikada 30'dur.
- Eski verileri temizlemek için `supabase/cleanup.sql` dosyasındaki fonksiyonu çalıştır:
  `select public.purge_old_game_data(30);` Biten oyunlar 30 gün sonra, hiç başlamamış lobiler 1 gün sonra silinir.
  Bu işlem geri alınamaz; önce yedek alınmalıdır.

## Yayın — Vercel + Supabase (bilgisayar kapalıyken de çalışır)

Canlı adres: <https://yorunge-mu.vercel.app> — GitHub Pages adresi buraya yönlendirir.
Site GitHub deposuna bağlı **Vercel** üzerinde çalışır; her `main` push'unda otomatik yeniden yayınlanır.
Oyun verileri **Supabase Postgres**'te tutulur (bellek deposu sunucusuz ortamda kalıcı değildir).

### 1. Supabase (yeni proje)

1. <https://supabase.com/dashboard> → **New project** (ücretsiz plan yeterli).
2. **SQL Editor** içinde sırayla `supabase/schema.sql`, `supabase/accounts.sql` ve
   `supabase/custom-games.sql` dosyalarının tamamını çalıştır.
3. **Connect** (veya Project Settings → Database) ekranından **Transaction pooler** bağlantı dizesini al
   (port `6543`, sunucusuz ortam için önerilir). **Project Settings → API** ekranından
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` değerlerini al.

### 2. Vercel

1. <https://vercel.com/signup> ile GitHub hesabıyla giriş yap.
2. **Add New → Project** → `ahmetkaganuuz-ui/Yapay-Zeka-Destekli-Egitim-Ogretim-Sistemi` deposunu içe aktar
   (Framework: Next.js, ek ayar gerekmez; `vercel.json` bölgeyi `fra1` yapar).
3. **Environment Variables** bölümüne şunları ekle:

| Değişken | Değer |
| --- | --- |
| `DATABASE_URL` | Supabase Transaction pooler bağlantı dizesi (port 6543) |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | anon anahtar |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role anahtarı (gizli) |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon anahtar |
| `SUPABASE_STORAGE_BUCKET` | `quiz-assets` |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_TEXT_MODEL` | isteğe bağlı (AI soru üretimi) |

`DATA_BACKEND` değişkenini Vercel'e ekleme; eklenirse veritabanı yerine geçici bellek kullanılır.
4. **Deploy** → yayın adresi `https://<proje>.vercel.app` olur.
5. GitHub Pages adresi bu adrese yönlensin diye bir kez:

```bash
bash scripts/pages.sh https://<proje>.vercel.app
```

Notlar:
- Vercel'de bir istek geldiğinde sunucu fonksiyonu çalışır; senin bilgisayarın açık olması gerekmez.
- Ücretsiz Vercel planı kişisel kullanım ve demo için yeterlidir; Supabase ücretsiz projesi bir süre
  kullanılmazsa duraklatılabilir, panelden **Restore** edilir.
- Yerel geliştirme: `.env` doldurulmadan da bellek deposu ile `bun run dev` çalışır.
