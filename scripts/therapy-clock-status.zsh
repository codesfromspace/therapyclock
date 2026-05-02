#!/bin/zsh
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${THERAPY_CLOCK_PORT:-8123}"
URL_HOST="${THERAPY_CLOCK_URL_HOST:-127.0.0.1}"
URL="http://${URL_HOST}:${PORT}/"
PID_FILE="$ROOT/.therapy-clock.pid"

if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
  echo "Therapy Clock is running: $URL"
  if [[ -f "$PID_FILE" ]]; then
    PID="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "$PID" ]] && kill -0 "$PID" >/dev/null 2>&1; then
      echo "PID: $PID"
    fi
  fi
  exit 0
fi

echo "Therapy Clock is not running: $URL"
exit 1
