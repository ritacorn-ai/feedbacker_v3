#!/usr/bin/env bash
# Restore project files from this etalon snapshot.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ETALON="$(cd "$(dirname "$0")" && pwd)"

echo "Restoring etalon → $ROOT"
echo "From: $ETALON"
echo

cp -R "$ETALON/src/." "$ROOT/src/"
cp -R "$ETALON/public/." "$ROOT/public/"

cp "$ETALON/index.html" \
  "$ETALON/package.json" \
  "$ETALON/package-lock.json" \
  "$ETALON/vite.config.js" \
  "$ETALON/vite.tilda.config.js" \
  "$ETALON/netlify.toml" \
  "$ROOT/"

mkdir -p "$ROOT/tilda" "$ROOT/tilda-export"
cp -R "$ETALON/tilda/." "$ROOT/tilda/"
cp -R "$ETALON/tilda-export/." "$ROOT/tilda-export/"

if [ -d "$ETALON/google-apps-script" ]; then
  mkdir -p "$ROOT/google-apps-script"
  cp -R "$ETALON/google-apps-script/." "$ROOT/google-apps-script/"
fi

echo "Done. Run: npm install && npm run dev"
echo "Snapshot info:"
cat "$ETALON/SNAPSHOT.txt"
