#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/antigravity/taksi-simulator"
WEB_DIR="$ROOT/web"
ANDROID_DIR="$ROOT/android"
ASSETS_WWW="$ANDROID_DIR/app/src/main/assets/www"
KEYSTORE_DIR="$ANDROID_DIR/keystore"
KEYSTORE_FILE="$KEYSTORE_DIR/release.jks"
RELEASE_DIR="$ROOT/releases"
APK_OUT="$RELEASE_DIR/taksici-sari-hat-v1.3.apk"
BUILD_TOOLS="/opt/android-sdk/build-tools/35.0.0"

echo "==> [1/6] Generating Android launcher icons..."
node "$ROOT/scripts/generate-icon.mjs"

echo "==> [2/6] Running unit tests and building production web bundle..."
npm --prefix "$WEB_DIR" run test
npm --prefix "$WEB_DIR" run build

echo "==> [3/6] Syncing web/dist into Android assets/www..."
rm -rf "$ASSETS_WWW"
mkdir -p "$ASSETS_WWW"
cp -r "$WEB_DIR/dist/"* "$ASSETS_WWW/"

echo "==> [4/6] Ensuring release keystore exists..."
mkdir -p "$KEYSTORE_DIR"
if [ ! -f "$KEYSTORE_FILE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE_FILE" \
    -alias "${KEY_ALIAS:-taksici}" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -storepass "${KEYSTORE_PASS:-sarihat2026}" \
    -keypass "${KEY_PASS:-sarihat2026}" \
    -dname "CN=Taksici Sari Hat, OU=Indie, O=SariHat, L=Istanbul, S=Istanbul, C=TR"
fi

echo "==> [5/6] Building signed release APK with Gradle 8.8..."
gradle -p "$ANDROID_DIR" --no-daemon assembleRelease

mkdir -p "$RELEASE_DIR"
cp "$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk" "$APK_OUT"

echo "==> [6/6] Verifying APK signature and metadata..."
"$BUILD_TOOLS/apksigner" verify --verbose "$APK_OUT"
"$BUILD_TOOLS/aapt2" dump badging "$APK_OUT" | grep -E '^(package:|minSdkVersion:|targetSdkVersion:|uses-permission:|application-label:|application:|launchable-activity:)'
echo "==> Embedded web assets:"
unzip -l "$APK_OUT" | grep "assets/www/"
echo "==> APK ready: $APK_OUT ($(du -h "$APK_OUT" | cut -f1))"
