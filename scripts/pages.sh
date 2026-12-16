#!/usr/bin/env bash
# GitHub Pages iniş sayfası: gh-pages dalına küçük bir yönlendirme sayfası yazar.
# Sayfa açılınca güncel genel adrese (tünel URL'si) gider.
#
#   bash scripts/pages.sh                # adresi .tools/tunnel.log'dan okur
#   bash scripts/pages.sh <URL>          # adresi elle ver
#
# Not: GitHub'da Settings → Pages → Source "Deploy from a branch" → gh-pages / (root)
# bir kez seçilmelidir.

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

URL="${1:-}"
if [ -z "$URL" ]; then
  URL="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' .tools/tunnel.log 2>/dev/null | tail -1)"
fi
[ -n "$URL" ] || { echo "Genel adres bulunamadı; önce 'bun run public' çalıştır." >&2; exit 1; }
case "$URL" in https://*) ;; *) echo "Geçersiz adres: $URL" >&2; exit 1 ;; esac

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cat > "$TMP/index.html" <<HTML
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Yörünge — 3D Güneş Sistemi Bilgi Yarışması</title>
<meta http-equiv="refresh" content="0; url=$URL">
<style>
  body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
       background:radial-gradient(circle at 50% 30%,#1b2450,#070b1d 70%);color:#eef2ff;
       font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:24px}
  h1{font-size:42px;letter-spacing:.12em;margin:0}
  p{margin:0;color:#a9b4d6;max-width:520px;line-height:1.5}
  a{display:inline-block;padding:14px 28px;border-radius:12px;background:linear-gradient(135deg,#38e8ff,#a6ff4d);
    color:#070b1d;font-weight:800;text-decoration:none}
</style>
</head>
<body>
  <h1>YÖRÜNGE</h1>
  <p>TÜBİTAK 3D Güneş Sistemi Bilgi Yarışması</p>
  <a href="$URL">Oyuna gir →</a>
  <p style="font-size:12px;opacity:.6">Yönlendirilmiyorsan yukarıdaki düğmeye bas.</p>
  <script>location.replace("$URL");</script>
</body>
</html>
HTML

blob="$(git hash-object -w "$TMP/index.html")" || exit 1
tree="$(printf '100644 blob %s\tindex.html\n' "$blob" | git mktree)" || exit 1
commit="$(git commit-tree "$tree" -m "GitHub Pages iniş sayfası: Yörünge yayın adresi güncellendi ($URL)")" || exit 1
git push -f bee "$commit:refs/heads/gh-pages" || exit 1
echo "gh-pages güncellendi: https://ahmetkaganuuz-ui.github.io/Yapay-Zeka-Destekli-Egitim-Ogretim-Sistemi/ → $URL"
