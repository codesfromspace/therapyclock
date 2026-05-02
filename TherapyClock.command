#!/bin/zsh
cd "$(dirname "$0")" || exit 1

scripts/therapy-clock-start.zsh
scripts/therapy-clock-open.zsh

echo ""
echo "Therapy Clock is running."
echo "You can close this window."
