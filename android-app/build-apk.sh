#!/usr/bin/env bash
set -euo pipefail

echo "============================================"
echo "  ITACHI WORLD - One-Click APK Builder"
echo "============================================"

if [ -x "./gradlew" ]; then
  ./gradlew assembleDebug
elif command -v gradle >/dev/null 2>&1; then
  gradle assembleDebug
else
  echo "[ERROR] Gradle not found. Open this folder in Android Studio"
  echo "        and click Build -> Build Bundle(s) / APK(s) -> Build APK(s)."
  exit 1
fi

APK_PATH="app/build/outputs/apk/debug/MyApplication.apk"
if [ -f "$APK_PATH" ]; then
  cp "$APK_PATH" "./MyApplication.apk"
  echo "[SUCCESS] APK ready: $(pwd)/MyApplication.apk"
else
  echo "[ERROR] APK build failed."
  exit 1
fi
