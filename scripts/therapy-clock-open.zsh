#!/bin/zsh
set -u

PORT="${THERAPY_CLOCK_PORT:-8123}"
URL_HOST="${THERAPY_CLOCK_URL_HOST:-127.0.0.1}"
URL="http://${URL_HOST}:${PORT}/"
CHROME_APP="/Applications/Google Chrome.app"

if [[ -d "$CHROME_APP" ]]; then
  open -na "$CHROME_APP" --args --app="$URL"
  exit 0
fi

open "$URL"
