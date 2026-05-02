#!/bin/zsh
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${THERAPY_CLOCK_PORT:-8123}"
PID_FILE="$ROOT/.therapy-clock.pid"

if [[ -f "$PID_FILE" ]]; then
  PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -n "$PID" ]]; then
    kill "$PID" >/dev/null 2>&1 || true
  fi
  rm -f "$PID_FILE"
fi

pkill -f "python3 -m http.server ${PORT}" >/dev/null 2>&1 || true
echo "Therapy Clock stopped."
