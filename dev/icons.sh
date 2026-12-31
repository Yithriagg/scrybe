#!/usr/bin/env bash
# Regenerates every app icon from src-tauri/icons/scrybe.svg (needs ImageMagick, in WSL).
# Keeps the desktop sizes and the Windows Store logos; the mobile ones are not used.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
convert -background none -density 300 src-tauri/icons/scrybe.svg -resize 1024x1024 "$tmp/scrybe.png"
npx tauri icon "$tmp/scrybe.png" -o "$tmp/out" >/dev/null
cp "$tmp"/out/{32x32,64x64,128x128,128x128@2x}.png "$tmp"/out/icon.{png,ico} \
  "$tmp"/out/Square*Logo.png "$tmp"/out/StoreLogo.png src-tauri/icons/
convert -background none -density 300 src-tauri/icons/scrybe.svg -resize 64x64 public/favicon.png
echo "Icons written to src-tauri/icons and public/favicon.png"
