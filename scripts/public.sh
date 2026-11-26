#!/usr/bin/env bash
# Tek komut: üretim sunucusunu ve Cloudflare hızlı tünelini ayağa kaldırır,
# herkesin girebileceği genel URL'yi ekrana yazar.
#
#   bun run public                # gerekirse derler, sunucu + tünel başlatır
#   bun run public -- --rebuild   # her durumda yeniden derle
#   bun run public -- stop        # bu scriptin başlattığı süreçleri durdur
#
# Port seçmek için: APP_PORT=3001 bun run public
# (PORT değişkeni bilerek yok sayılır: bazı geliştirme araçları onu kendisi için ayarlıyor.)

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

tunnel_url() { grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG_TUNNEL" 2>/dev/null | tail -1; }

stop_all() {
  local s t op i=0
  s="$(cat "$PID_SERVER" 2>/dev/null)"
  t="$(cat "$PID_TUNNEL" 2>/dev/null)"

  # Sunucu: kayıtlı süreç ağacı + portu tutan süreç (bun → next → node zinciri).
  if alive "$s"; then taskkill //PID "$s" //T //F >/dev/null 2>&1; fi
  while [ "$i" -lt 8 ]; do
    op="$(port_pid)"
    [ -z "$op" ] && break
    if is_our_app "http://$HOSTIP:$PORT/"; then kill_pid "$op"; sleep 1; i=$((i + 1)); else
      warn "Port $PORT'u başka bir uygulama tutuyor (PID $op); dokunulmadı."; break
    fi
  done
  if [ -z "$(port_pid)" ]; then ok "Sunucu durduruldu (port $PORT boş)"; else warn "Sunucu hâlâ $PORT portunda çalışıyor."; fi

  if alive "$t"; then kill_pid "$t" && ok "Tünel durduruldu (PID $t)"; else warn "Çalışan tünel kaydı yok."; fi
  rm -f "$PID_SERVER" "$PID_TUNNEL"
  ok "Hazır. Tekrar açmak için: bun run public"
}

# --- argümanlar -------------------------------------------------------------

REBUILD=0
for arg in "$@"; do
  case "$arg" in
    stop|--stop) stop_all; exit 0 ;;
    --rebuild|-r) REBUILD=1 ;;
    -h|--help) sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) die "Bilinmeyen argüman: $arg (kullanım: bun run public [--rebuild|stop])" ;;
  esac
done

BUN="$(bun_bin)"
say "Proje: $ROOT  •  port: $PORT"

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
URL="$(tunnel_url)"
if alive "$TUNNEL_PID" && [ -n "$URL" ] && wait_http "$URL/" 10; then
  ok "Tünel zaten çalışıyor (PID $TUNNEL_PID)"
else
  [ -f "$CF" ] || {
    say "cloudflared indiriliyor…"
    curl -fL --retry 2 --max-time 180 -o "$CF" \
      https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe \
      || die "cloudflared indirilemedi; elle koyabilirsin: .tools/cloudflared.exe"
    ok "cloudflared hazır"
  }

  say "Tünel açılıyor…"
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

printf "\n${DIM}Genel adres DNS'te yayılana kadar birkaç saniye bekleyebilir…${RST}\n"
if ! wait_http "$URL/" 90; then
  warn "Adres henüz 200 dönmedi (log: .tools/tunnel.log). Birkaç saniye sonra tekrar dene."
fi

# --- 3) özet (URL'yi tek satırda tekrar yaz: betikten okumak için) -----------

LINE="════════════════════════════════════════════════════════════"
printf "\n${OK}%s${RST}\n" "$LINE"
printf "${OK}  GENEL URL : ${RST}${CB}%s${RST}\n" "$URL"
printf "${OK}  Yerel     : ${RST}http://%s:%s\n" "$HOSTIP" "$PORT"
printf "${OK}  Süreçler  : ${RST}sunucu PID %s  •  tünel PID %s\n" "$SERVER_PID" "$TUNNEL_PID"
printf "${OK}%s${RST}\n" "$LINE"
printf "  Telefon ve bilgisayar aynı adrese girip aynı PIN ile oynayabilir.\n"
printf "  Durdurmak için: ${CB}bun run public -- stop${RST}\n\n"
