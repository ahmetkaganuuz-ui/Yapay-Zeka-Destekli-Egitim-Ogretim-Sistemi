# Yörünge — 3D Güneş Sistemi Bilgi Yarışması

Öğretmenlerin yapay zekâ ile Soru ürettiği, öğrencilerin 6 haneli PIN ile lobiye girip
Blooket tarzı karakterlerle **3D Kule Tırmanışı / Uzay Yarışı / Kale Savunması** modlarında
yarıştığı web platformu. Puanlama tamamen **bilgi + hız + seri** odaklıdır; şans faktörü yoktur.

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
supabase/schema.sql             Tablolar, RLS, Realtime, Storage bucket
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

### 1. Supabase (proje: Tübitak)

1. Supabase panelinde `Tübitak` projesini aç, **Database → Settings → Database password**
   alanına `tübitak2627` yaz (mevcut şifreyi değiştir veya sıfırla).
2. **SQL Editor** içinde `supabase/schema.sql` dosyasının tamamını çalıştır. Bu betik:
   - `users`, `quizzes`, `questions`, `game_sessions`, `players` tablolarını,
   - RLS politikalarını (anon yalnızca lobi/skor okur ve cevap gönderemez — puanlama sunucuda),
   - `players` + `game_sessions` için Realtime yayınını,
   - `quiz-assets` Storage bucket'ını (10 MB, public okuma) oluşturur.
3. **Project Settings → API** ekranından `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` değerlerini `.env` dosyasına yaz.
4. Doğrudan bağlantı için `.env` içindeki `DATABASE_URL` satırındaki `<project-ref>`
   kısmını proje referansınla değiştir. Şifre Türkçe karakter içerdiği için bağlantı
   dizelerinde yüzde-kodlanmış hâli (`t%C3%BCbitak2627`) kullanılır.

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

Yanlış cevap seriyi sıfırlar; rastgele sandık, puan çalma veya yer değiştirme yoktur.

## Dışarıdan erişim (genel URL)

Tek komut sunucuyu (üretim modu) ve Cloudflare tünelini ayağa kaldırır, genel adresi yazar:

```bash
bun run public
```

```
════════════════════════════════════════════════════════════
  GENEL URL : https://<rastgele-ad>.trycloudflare.com
  Yerel     : http://127.0.0.1:3000
  Süreçler  : sunucu PID …  •  tünel PID …
════════════════════════════════════════════════════════════
```

Bu adresi giren herkes (telefon, başka bilgisayar) aynı PIN ile lobiye katılıp oynayabilir.

| Komut | Ne yapar |
| --- | --- |
| `bun run public` | Gerekirse derler; sunucu + tünel açar. Zaten çalışıyorsa yeniden kullanır, aynı URL'yi yazar. |
| `bun run public -- --rebuild` | Kodu değiştirdikten sonra: çalışan sunucuyu durdurur, yeniden derler, aynı URL'de yayına alır (tünel kapanmaz, adres değişmez). |
| `bun run public -- stop` | Scriptin başlattığı sunucu ve tüneli durdurur. |
| `APP_PORT=3001 bun run public` | Farklı portta çalıştırır. |
| `bun scripts/e2e-public.mjs <URL>` | Genel URL üzerinden iki istemcili uçtan uca oyun testi (katılma → cevap → sıralama). |
| `bun run pages` | GitHub Pages iniş sayfasını güncel genel adrese yönlendirecek şekilde `gh-pages` dalına yazar. `public` bunu kendisi de dener. |

GitHub Pages adresi (ayarlarda Source = `gh-pages` / root seçiliyken):
`https://ahmetkaganuuz-ui.github.io/Yapay-Zeka-Destekli-Egitim-Ogretim-Sistemi/`

Notlar:
- `PORT` ortam değişkeni bilerek yok sayılır (bazı geliştirme araçları onu kendisi için ayarlıyor); port `APP_PORT` ile seçilir.
- İlk çalıştırmada `cloudflared.exe` yoksa `.tools/` içine indirilir; ikili ve günlükler depoya eklenmez.
- Hızlı tünel ücretsizdir ve **her yeniden başlatmada adres değişir**; kalıcı adres için Cloudflare
  hesabıyla adlandırılmış tünel veya bir sunucu gerekir.
- Site yalnızca bu bilgisayar açıkken ve süreçler çalışırken erişilebilir.
- Günlükler: `.tools/server.log`, `.tools/tunnel.log`, `.tools/build.log`.

### Kalıcı adres — ngrok (alan adı gerektirmez)

Cloudflare hesabında alan adı yoksa ücretsiz ngrok statik alan adı kullanılabilir:

1. <https://dashboard.ngrok.com/signup> ile ücretsiz hesap aç.
2. **Your Authtoken** sayfasındaki token'ı `.tools/ngrok-token` dosyasına yaz (chat'e/repoya koyma).
3. **Domains → New Domain** ile ücretsiz statik adresi al (örn. `ad-soyad-tr.ngrok-free.app`).
4. Bağla ve başlat:

```bash
bun run public -- setup-ngrok ad-soyad-tr.ngrok-free.app
bun run public          # → KALICI URL : https://ad-soyad-tr.ngrok-free.app
```

Ücretsiz planda tarayıcıda bir kez "Visit Site" uyarı sayfası çıkar ve aylık trafik sınırı vardır;
uygulamanın kendi API çağrıları çerez alındıktan sonra bu sayfaya takılmaz.
Seçimi bırakmak için `.tools/ngrok.json` dosyasını sil — hızlı tünele döner.

### Kalıcı adres (Cloudflare adlandırılmış tünel, alan adı gerekir)

Hızlı tünel adresi her başlatmada değişir. Sabit bir alan adı için bir kez Cloudflare hesabı bağlanır:

```bash
bun run public -- login                        # tarayıcıda hesabı yetkilendir (tek sefer)
bun run public -- setup oyun.alanadin.com      # tünel + DNS kaydı oluşturur
bun run public                                 # artık KALICI URL yazılır
```

- Alan adı Cloudflare hesabında bir **zone** olarak ekli olmalı (nameserver'lar Cloudflare'e yönlendirilmiş).
- `setup`, `tubitak` adlı tüneli oluşturur, `oyun.alanadin.com` için CNAME kaydı ekler ve
  seçimi `.tools/named-tunnel.json` dosyasına yazar (gitignore'da, kimlik bilgisi içermez).
- Cloudflare giriş sertifikası `%USERPROFILE%\.cloudflared\cert.pem` altında durur; depoya girmez.
- Sabit adresi bırakmak için: `rm .tools/named-tunnel.json` → tekrar hızlı tünel kullanılır.
- Aynı tüneli başka bir makinede kullanmak için `cloudflared tunnel token tubitak` çıktısını
  `TUNNEL_TOKEN` ortam değişkeni olarak vermek yeterlidir.
