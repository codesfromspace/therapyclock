#!/bin/zsh
cd "$(dirname "$0")" || exit 1

scripts/therapy-clock-stop.zsh

echo ""
echo "Therapy Clock stopped. You can close this window."
