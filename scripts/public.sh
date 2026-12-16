#!/usr/bin/env bash
# Tek komut: üretim sunucusunu ve Cloudflare hızlı tünelini ayağa kaldırır,
# herkesin girebileceği genel URL'yi ekrana yazar.
#
#   bun run public                    # derler, sunucu + tünel başlatır, adresi yazar
#   bun run public -- --rebuild       # her durumda yeniden derle
#   bun run public -- stop            # bu scriptin başlattığı süreçleri durdur
#   bun run public -- login           # Cloudflare hesabına giriş (tek sefer)
#   bun run public -- setup <alan>    # kalıcı adres: Cloudflare adlandırılmış tünel + DNS
#   bun run public -- setup-ngrok <alan>  # kalıcı adres: ngrok statik alan adı
#
# Port seçmek için: APP_PORT=3001 bun run public
# (PORT değişkeni bilerek yok sayılır: bazı geliştirme araçları onu kendisi için ayarlıyor.)
#
# `.tools/named-tunnel.json` varsa kalıcı adres kullanılır; yoksa geçici hızlı tünel açılır.

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

case "${APP_PORT:-}" in ''|0|*[!0-9]*) APP_PORT=3000 ;; esac
PORT="$APP_PORT"
HOSTIP="127.0.0.1"
TOOLS="$ROOT/.tools"
LOG_SERVER="$TOOLS/server.log"
LOG_TUNNEL="$TOOLS/tunnel.log"
LOG_BUILD="$TOOLS/build.log"
PID_SERVER="$TOOLS/server.pid"
PID_TUNNEL="$TOOLS/tunnel.pid"
CF="$TOOLS/cloudflared.exe"
NAMED_CFG="$TOOLS/named-tunnel.json"
LOGIN_CERT="${USERPROFILE:-$HOME}/.cloudflared/cert.pem"
NGROK_CFG="$TOOLS/ngrok.json"
NGROK="$TOOLS/ngrok.exe"
NGROK_TOKEN_FILE="$TOOLS/ngrok-token"

CB=$'\033[1;36m'; OK=$'\033[1;32m'; WARN=$'\033[1;33m'; ERR=$'\033[1;31m'; DIM=$'\033[2m'; RST=$'\033[0m'
say()  { printf "${CB}▸${RST} %s\n" "$*"; }
ok()   { printf "${OK}✓${RST} %s\n" "$*"; }
warn() { printf "${WARN}!${RST} %s\n" "$*"; }
die()  { printf "${ERR}✖${RST} %s\n" "$*" >&2; exit 1; }

mkdir -p "$TOOLS"

# --- yardımcılar (Windows PID'leri ile çalışır) -----------------------------

bun_bin() {
  if [ -n "${FREEBUFF_BUN:-}" ] && [ -x "${FREEBUFF_BUN}" ]; then printf '%s' "$FREEBUFF_BUN"
  elif command -v bun >/dev/null 2>&1; then command -v bun
  else die "bun bulunamadı (FREEBUFF_BUN ayarlı değil ve PATH'te yok)"
  fi
}

# Windows PID canlı mı?
alive() { [ -n "${1:-}" ] && tasklist //FI "PID eq $1" //NH //FO CSV 2>/dev/null | grep -q "\"$1\","; }

# Kabuk işinin ($!) Windows PID'i.
winpid_of() { ps -W 2>/dev/null | awk -v p="$1" '$1==p {print $4; exit}'; }

kill_pid() { taskkill //PID "$1" //F >/dev/null 2>&1; }

download_cf() {
  [ -f "$CF" ] && return 0
  say "cloudflared indiriliyor…"
  curl -fL --retry 2 --max-time 180 -o "$CF" \
    https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe \
    || die "cloudflared indirilemedi; elle koyabilirsin: .tools/cloudflared.exe"
  ok "cloudflared hazır"
}

# JSON ayarından alan oku: named_get tunnel | named_get hostname
get_json() { sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" "$2" 2>/dev/null | head -1; }
named_get() { get_json "$1" "$NAMED_CFG"; }

download_ngrok() {
  [ -f "$NGROK" ] && return 0
  say "ngrok indiriliyor…"
  local zip="$TOOLS/ngrok.zip"
  curl -fL --retry 2 --max-time 180 -o "$zip" https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip \
    || die "ngrok indirilemedi; elle koyabilirsin: .tools/ngrok.exe"
  powershell -NoProfile -Command "Expand-Archive -LiteralPath '$zip' -DestinationPath '$TOOLS' -Force" >/dev/null 2>&1 \
    || die "ngrok arşivi açılamadı ($zip)"
  rm -f "$zip"
  [ -f "$NGROK" ] || die "ngrok.exe bulunamadı; .tools/ klasörünü kontrol et"
  ok "ngrok hazır"
}

do_setup_ngrok() {
  local domain="$1"
  case "$domain" in *.*) ;; *) die "Geçersiz adres: $domain (örnek: ad-soyad-tr.ngrok-free.app)" ;; esac
  domain="$(printf '%s' "$domain" | tr 'A-Z' 'a-z' | sed 's#^https\?://##; s#/$##')"
  download_ngrok
  [ -s "$NGROK_TOKEN_FILE" ] || die "Authtoken yok. dashboard.ngrok.com → Your Authtoken'dan kopyalayıp .tools/ngrok-token dosyasına yapıştır (bana gönderme)."
  printf '{ "domain": "%s" }\n' "$domain" > "$NGROK_CFG"
  ok "Statik adres kaydedildi: https://$domain"
  ok "Şimdi çalıştır: bun run public"
}

do_login() {
  download_cf
  say "Tarayıcıda açılan Cloudflare sayfasında hesabını seç ve 'Authorize' de."
  say "Yetkilendirme bitince script devam eder; sonra: bun run public -- setup oyun.alanadin.com"
  "$CF" tunnel login
}

do_setup() {
  local host="$1" name="tubitak"
  download_cf
  case "$host" in *.*) ;; *) die "Geçersiz adres: $host (örnek: oyun.alanadin.com)" ;; esac
  host="$(printf '%s' "$host" | tr 'A-Z' 'a-z')"
  [ -f "$LOGIN_CERT" ] || die "Önce Cloudflare hesabına giriş yap: bun run public -- login"

  say "Adlandırılmış tünel '$name' oluşturuluyor…"
  if ! "$CF" tunnel create "$name" >/dev/null 2>&1; then
    "$CF" tunnel list 2>/dev/null | grep -q " $name " \
      && warn "'$name' tüneli zaten var; o kullanılacak." \
      || die "Tünel oluşturulamadı. Önce 'bun run public -- login' çalıştır."
  fi

  say "DNS kaydı ekleniyor: $host → $name"
  "$CF" tunnel route dns "$name" "$host" 2>&1 | tail -n 3

  printf '{ "tunnel": "%s", "hostname": "%s" }\n' "$name" "$host" > "$NAMED_CFG"
  ok "Kalıcı adres kaydedildi: https://$host"
  ok "Şimdi çalıştır: bun run public"
}

# Portu dinleyen sürecin Windows PID'i.
port_pid() {
  netstat -ano 2>/dev/null \
    | awk -v p=":$PORT\$" '$1=="TCP" && /LISTENING/ && $2 ~ p {print $NF; exit}'
}

# URL 200 dönene kadar bekle. wait_http <url> <saniye>
wait_http() {
  local url="$1" limit="${2:-60}" i=0 code
  while [ "$i" -lt "$limit" ]; do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" 2>/dev/null)"
    [ "$code" = "200" ] && return 0
    sleep 1; i=$((i + 1))
  done
  return 1
}

# Portun bizim uygulama olduğunu doğrula (başka bir araç portu tutmasın).
is_our_app() { curl -s --max-time 8 "$1" 2>/dev/null | grep -qi 'bitak'; }

tunnel_url() { grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG_TUNNEL" 2>/dev/null | grep -v '//api\.' | tail -1; }

# Sunucuyu durdurur (tünel açık kalır).
stop_server() {
  local s op i=0
  s="$(cat "$PID_SERVER" 2>/dev/null)"
  # Kayıtlı süreç ağacı: bun → next.exe → node zinciri.
  if alive "$s"; then taskkill //PID "$s" //T //F >/dev/null 2>&1; fi
  while [ "$i" -lt 8 ]; do
    op="$(port_pid)"
    [ -z "$op" ] && break
    if is_our_app "http://$HOSTIP:$PORT/"; then kill_pid "$op"; sleep 1; i=$((i + 1)); else break; fi
  done
  rm -f "$PID_SERVER"
}

stop_all() {
  local t
  t="$(cat "$PID_TUNNEL" 2>/dev/null)"
  stop_server
  if [ -z "$(port_pid)" ]; then ok "Sunucu durduruldu (port $PORT boş)"; else warn "Sunucu hâlâ $PORT portunda çalışıyor."; fi
  if alive "$t"; then kill_pid "$t" && ok "Tünel durduruldu (PID $t)"; else warn "Çalışan tünel kaydı yok."; fi
  rm -f "$PID_TUNNEL"
  ok "Hazır. Tekrar açmak için: bun run public"
}

# --- argümanlar -------------------------------------------------------------

REBUILD=0
ACTION=run
SETUP_HOST=""
while [ $# -gt 0 ]; do
  case "$1" in
    stop|--stop) stop_all; exit 0 ;;
    --rebuild|-r) REBUILD=1 ;;
    login|--login) ACTION=login ;;
    setup|--setup)
      ACTION=setup
      if [ $# -ge 2 ]; then SETUP_HOST="$2"; shift; fi
      ;;
    setup-ngrok|--setup-ngrok)
      ACTION=setup_ngrok
      if [ $# -ge 2 ]; then SETUP_HOST="$2"; shift; fi
      ;;
    -h|--help) sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) die "Bilinmeyen argüman: $1 (kullanım: bun run public [--rebuild|stop|login|setup <alan>|setup-ngrok <alan>])" ;;
  esac
  shift
done

case "$ACTION" in
  login) do_login; exit 0 ;;
  setup) [ -n "$SETUP_HOST" ] || die "Kullanım: bun run public -- setup oyun.alanadin.com"; do_setup "$SETUP_HOST"; exit 0 ;;
  setup_ngrok) [ -n "$SETUP_HOST" ] || die "Kullanım: bun run public -- setup-ngrok ad.ngrok-free.app"; do_setup_ngrok "$SETUP_HOST"; exit 0 ;;
esac

BUN="$(bun_bin)"
say "Proje: $ROOT  •  port: $PORT"

# --rebuild: çalışan sunucu varsa önce durdur (tünel açık kalır, URL değişmez).
if [ "$REBUILD" = "1" ] && [ -n "$(port_pid)" ]; then
  say "Yeniden derleme için sunucu durduruluyor (tünel açık kalıyor)…"
  stop_server
fi

# --- 1) sunucu --------------------------------------------------------------

SERVER_PID="$(cat "$PID_SERVER" 2>/dev/null)"
if [ -n "$(port_pid)" ] && is_our_app "http://$HOSTIP:$PORT/"; then
  [ -n "$SERVER_PID" ] || { SERVER_PID="$(port_pid)"; echo "$SERVER_PID" > "$PID_SERVER"; }
  ok "Sunucu zaten çalışıyor (PID $SERVER_PID, port $PORT)"
else
  OWNER="$(port_pid)"
  if [ -n "$OWNER" ]; then
    if is_our_app "http://$HOSTIP:$PORT/"; then
      ok "Port $PORT'ta çalışan uygulama bulundu (PID $OWNER), yeniden kullanılıyor"
      SERVER_PID="$OWNER"; echo "$OWNER" > "$PID_SERVER"
    else
      die "Port $PORT başka bir uygulama tarafından kullanılıyor (PID $OWNER). Kapat ya da APP_PORT=3001 kullan."
    fi
  else
    if [ "$REBUILD" = "1" ] || [ ! -f "$ROOT/.next/BUILD_ID" ]; then
      say "Üretim derlemesi yapılıyor… ${DIM}(log: .tools/build.log)${RST}"
      if ! "$BUN" run build > "$LOG_BUILD" 2>&1; then
        tail -n 25 "$LOG_BUILD" >&2
        die "Derleme başarısız (tam log: .tools/build.log)"
      fi
      ok "Derleme tamam"
    else
      ok "Mevcut derleme kullanılıyor ${DIM}(yenilemek için --rebuild)${RST}"
    fi

    say "Sunucu başlatılıyor…"
    nohup "$BUN" run start -- -p "$PORT" -H "$HOSTIP" > "$LOG_SERVER" 2>&1 &
    SERVER_PID="$(winpid_of "$!")"; [ -n "$SERVER_PID" ] || SERVER_PID="$!"
    echo "$SERVER_PID" > "$PID_SERVER"
    if ! wait_http "http://$HOSTIP:$PORT/" 60; then
      tail -n 20 "$LOG_SERVER" >&2
      die "Sunucu 60 sn içinde yanıt vermedi (log: .tools/server.log)"
    fi
    ok "Sunucu hazır (PID $SERVER_PID) → http://$HOSTIP:$PORT"
  fi
fi

# --- 2) tünel ---------------------------------------------------------------

TUNNEL_PID="$(cat "$PID_TUNNEL" 2>/dev/null)"
TUNNEL_NAME="$(named_get tunnel)"
TUNNEL_HOST="$(named_get hostname)"
NGROK_DOMAIN="$(get_json domain "$NGROK_CFG")"
KALICI=0

if [ -n "$NGROK_DOMAIN" ]; then
  # --- ngrok statik alan adı: adres hep aynı ---------------------------------
  KALICI=1
  URL="https://$NGROK_DOMAIN"
  download_ngrok
  [ -s "$NGROK_TOKEN_FILE" ] || die "Authtoken bulunamadı: .tools/ngrok-token (dashboard.ngrok.com → Your Authtoken)"
  if alive "$TUNNEL_PID" && wait_http "$URL/" 8; then
    ok "ngrok tüneli zaten çalışıyor (PID $TUNNEL_PID)"
  else
    say "ngrok tüneli açılıyor ($NGROK_DOMAIN)…"
    : > "$LOG_TUNNEL"
    NGROK_AUTHTOKEN="$(tr -d '\r\n' < "$NGROK_TOKEN_FILE")" \
      nohup "$NGROK" http "http://$HOSTIP:$PORT" --url "https://$NGROK_DOMAIN" --log stdout > "$LOG_TUNNEL" 2>&1 &
    TUNNEL_PID="$(winpid_of "$!")"; [ -n "$TUNNEL_PID" ] || TUNNEL_PID="$!"
    echo "$TUNNEL_PID" > "$PID_TUNNEL"
    for _ in $(seq 1 40); do
      wait_http "$URL/" 1 && break
      alive "$TUNNEL_PID" || { tail -n 15 "$LOG_TUNNEL" >&2; die "ngrok kapandı (log: .tools/tunnel.log)"; }
      sleep 1
    done
    ok "ngrok tüneli açıldı (PID $TUNNEL_PID)"
  fi
elif [ -n "$TUNNEL_HOST" ]; then
  # --- Adlandırılmış tünel: adres hep aynı -----------------------------------
  KALICI=1
  URL="https://$TUNNEL_HOST"
  download_cf
  if alive "$TUNNEL_PID" && wait_http "$URL/" 8; then
    ok "Adlandırılmış tünel zaten çalışıyor (PID $TUNNEL_PID)"
  else
    say "Adlandırılmış tünel başlatılıyor ($TUNNEL_NAME → $TUNNEL_HOST)…"
    : > "$LOG_TUNNEL"
    nohup "$CF" tunnel --no-autoupdate run --url "http://$HOSTIP:$PORT" "$TUNNEL_NAME" > "$LOG_TUNNEL" 2>&1 &
    TUNNEL_PID="$(winpid_of "$!")"; [ -n "$TUNNEL_PID" ] || TUNNEL_PID="$!"
    echo "$TUNNEL_PID" > "$PID_TUNNEL"
    for _ in $(seq 1 60); do
      grep -q 'Registered tunnel connection' "$LOG_TUNNEL" 2>/dev/null && break
      alive "$TUNNEL_PID" || {
        tail -n 20 "$LOG_TUNNEL" >&2
        die "Tünel kapandı. Giriş yenilenmesi gerekebilir: bun run public -- login (log: .tools/tunnel.log)"
      }
      sleep 1
    done
    ok "Tünel açıldı (PID $TUNNEL_PID)"
  fi
else
  # --- Hızlı tünel (ücretsiz, adres her başlatmada değişir) ------------------
  URL="$(tunnel_url)"
  if alive "$TUNNEL_PID" && [ -n "$URL" ] && wait_http "$URL/" 10; then
    ok "Tünel zaten çalışıyor (PID $TUNNEL_PID)"
  else
    download_cf
    say "Hızlı tünel açılıyor…"
    : > "$LOG_TUNNEL"
    nohup "$CF" tunnel --url "http://$HOSTIP:$PORT" --no-autoupdate > "$LOG_TUNNEL" 2>&1 &
    TUNNEL_PID="$(winpid_of "$!")"; [ -n "$TUNNEL_PID" ] || TUNNEL_PID="$!"
    echo "$TUNNEL_PID" > "$PID_TUNNEL"

    URL=""
    for _ in $(seq 1 60); do
      URL="$(tunnel_url)"
      [ -n "$URL" ] && break
      alive "$TUNNEL_PID" || { tail -n 20 "$LOG_TUNNEL" >&2; die "Tünel kapandı (log: .tools/tunnel.log)"; }
      sleep 1
    done
    [ -n "$URL" ] || die "Tünel adresi alınamadı (log: .tools/tunnel.log)"
    ok "Tünel açıldı (PID $TUNNEL_PID)"
  fi
fi

printf "\n${DIM}Adres yanıt verene kadar bekleniyor…${RST}\n"
if ! wait_http "$URL/" 90; then
  warn "Adres henüz 200 dönmedi (log: .tools/tunnel.log). Birkaç saniye sonra tekrar dene."
fi

# --- 2b) GitHub Pages iniş sayfası (adres değiştiyse orayı da güncelle) ----
if [ -f "$ROOT/scripts/pages.sh" ]; then
  if bash "$ROOT/scripts/pages.sh" "$URL" >/dev/null 2>&1; then
    ok "GitHub Pages sayfası güncellendi ($URL)"
  else
    warn "GitHub Pages sayfası güncellenemedi (internet/izin yoksa önemsiz; tekrar: bun run pages)"
  fi
fi

# --- 3) özet (URL'yi tek satırda tekrar yaz: betikten okumak için) -----------

LINE="════════════════════════════════════════════════════════════"
printf "\n${OK}%s${RST}\n" "$LINE"
printf "${OK}  %s : ${RST}${CB}%s${RST}\n" "$([ "$KALICI" = 1 ] && echo 'KALICI URL' || echo 'GENEL URL ')" "$URL"
printf "${OK}  Yerel     : ${RST}http://%s:%s\n" "$HOSTIP" "$PORT"
printf "${OK}  Süreçler  : ${RST}sunucu PID %s  •  tünel PID %s\n" "$SERVER_PID" "$TUNNEL_PID"
printf "${OK}%s${RST}\n" "$LINE"
printf "  Telefon ve bilgisayar aynı adrese girip aynı PIN ile oynayabilir.\n"
if [ "$KALICI" = 1 ]; then
  printf "  Bu adres kalıcıdır; yeniden başlatmalarda değişmez.\n"
else
  printf "  ${WARN}!${RST} Adres geçici ve her başlatmada değişir. Kalıcı adres için:\n"
  printf "    ngrok (alan adı gerekmez): .tools/ngrok-token + ${CB}bun run public -- setup-ngrok ad.ngrok-free.app${RST}\n"
  printf "    Cloudflare (alan adı gerekir): ${CB}bun run public -- login${RST} → ${CB}setup oyun.alanadin.com${RST}\n"
fi
printf "  Durdurmak için: ${CB}bun run public -- stop${RST}\n\n"
