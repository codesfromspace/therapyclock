#!/bin/zsh
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${THERAPY_CLOCK_PORT:-8123}"
BIND_HOST="${THERAPY_CLOCK_HOST:-127.0.0.1}"
URL_HOST="${THERAPY_CLOCK_URL_HOST:-127.0.0.1}"
URL="http://${URL_HOST}:${PORT}/"
PID_FILE="$ROOT/.therapy-clock.pid"
LOG_FILE="$ROOT/.therapy-clock.log"

cd "$ROOT" || exit 1

if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
  echo "Therapy Clock already running: $URL"
  exit 0
fi

if [[ -f "$PID_FILE" ]]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -n "$OLD_PID" ]]; then
    kill "$OLD_PID" >/dev/null 2>&1 || true
  fi
  rm -f "$PID_FILE"
fi

echo "Starting Therapy Clock on $URL"
echo "Log: $LOG_FILE"
python3 -m http.server "$PORT" --bind "$BIND_HOST" >> "$LOG_FILE" 2>&1 &!
echo $! > "$PID_FILE"

for _ in {1..20}; do
  if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
    echo "Therapy Clock is running: $URL"
    exit 0
  fi
  sleep 1
done

echo "Therapy Clock did not become ready. Last log lines:"
tail -40 "$LOG_FILE" 2>/dev/null || true
exit 1
