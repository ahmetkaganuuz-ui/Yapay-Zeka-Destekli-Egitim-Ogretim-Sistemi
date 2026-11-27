# Proje notları

TÜBİTAK Güneş Sistemi Bilgi Yarışması: Next.js 14 (App Router) + TypeScript + Tailwind.
Oyun durumu Supabase Postgres (`DATABASE_URL`) üzerinde tutulur; değişken yoksa bellek deposu devreye girer.

## Komutlar

- `bun run dev` — geliştirme sunucusu
- `bun run typecheck` — TypeScript denetimi
- `bun run build` — üretim derlemesi
- `bun run validate:quizzes` — `data/quizler/*.json` soru dosyalarını doğrular
- `bun run public` / `bun run public -- --rebuild` — üretim sunucusu + genel URL (çalışan sunucuyu yeniler, URL değişmez)

## Kayıt kuralı (önemli)

Kullanıcı "kaydet" demese de **her değişiklikten sonra** değişiklikleri commit'le ve yayına gönder:

```bash
git add -A
git commit -m "<Türkçe: ne değişti + neden>"
git push bee main
```

- Remote `bee` = public GitHub yayını (`ahmetkaganuuz-ui/Yapay-Zeka-Destekli-Egitim-Ogretim-Sistemi`), dal `main`.
- Yayın adresi değişmesin: yeni repo/remote oluşturma, yalnızca `bee main`'e push et.
- Commit mesajları Türkçe ve açıklayıcı olsun; gövdede maddeler kullanılabilir.
- `.env` ve `.tools/` sürüm kontrolüne girmez; anahtar/parola commit etme.

## Doğrulama

Değişikliğe uygun en küçük kontrolü çalıştır: kod değişikliğinde `bun run typecheck`,
soru dosyalarında `bun run validate:quizzes`, yayın öncesi `bun run build`.
