#!/bin/zsh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${THERAPY_CLOCK_PORT:-8123}"
BIND_HOST="${THERAPY_CLOCK_HOST:-127.0.0.1}"
URL_HOST="${THERAPY_CLOCK_URL_HOST:-127.0.0.1}"
URL="http://${URL_HOST}:${PORT}/"
LOG_FILE="$ROOT/.therapy-clock-desktop.log"
PID_FILE="$ROOT/.therapy-clock.pid"

cd "$ROOT" || exit 1

if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
  if [[ "${THERAPY_CLOCK_SKIP_OPEN:-0}" != "1" ]]; then
    "$ROOT/scripts/therapy-clock-open.zsh"
  fi
  exit 0
fi

(
  for _ in {1..40}; do
    if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
      if [[ "${THERAPY_CLOCK_SKIP_OPEN:-0}" != "1" ]]; then
        "$ROOT/scripts/therapy-clock-open.zsh"
      fi
      exit 0
    fi
    sleep 1
  done
  exit 0
) &

echo $$ > "$PID_FILE"
exec python3 -m http.server "$PORT" --bind "$BIND_HOST" >> "$LOG_FILE" 2>&1
