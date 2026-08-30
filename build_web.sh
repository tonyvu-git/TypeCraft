#!/usr/bin/env bash
set -e

echo "============================================================"
echo "          TYPECRAFT — BUILD WEB PRODUCTION (Linux/macOS)    "
echo "============================================================"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND="$ROOT/frontend"
BACKEND_API="$ROOT/backend/src/TypeCraft.API"
OUTPUT="$ROOT/publish_web"
WWWROOT="$BACKEND_API/wwwroot"

echo "[1/4] Checking tools..."
command -v node >/dev/null 2>&1 || { echo "Node.js is required."; exit 1; }
command -v dotnet >/dev/null 2>&1 || { echo ".NET 8 SDK is required."; exit 1; }

echo "[2/4] Building Frontend..."
cd "$FRONTEND"
[ -d "node_modules" ] || npm install
npm run build

echo "[3/4] Copying build to wwwroot..."
rm -rf "$WWWROOT"
mkdir -p "$WWWROOT"
cp -r "$FRONTEND/dist/"* "$WWWROOT/"

echo "[4/4] Publishing Backend..."
cd "$BACKEND_API"
rm -rf "$OUTPUT"
dotnet publish -c Release -o "$OUTPUT"

echo "Build successful! Output directory: $OUTPUT"
echo "Run with: dotnet $OUTPUT/TypeCraft.API.dll"
