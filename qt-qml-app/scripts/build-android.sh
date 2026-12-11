#!/usr/bin/env bash
set -euo pipefail

ABI="${1:-arm64-v8a}"
BUILD_DIR="build-android-${ABI}"
BUILD_TOOLS_DIR="${ANDROID_HOME}/build-tools/35.0.1"

cmake -S . -B "${BUILD_DIR}" -G Ninja \
  -DCMAKE_MAKE_PROGRAM="$(command -v ninja)" \
  -DCMAKE_TOOLCHAIN_FILE="${ANDROID_NDK_ROOT}/build/cmake/android.toolchain.cmake" \
  -DCMAKE_PREFIX_PATH="${QT_ANDROID_PATH}" \
  -DQT_HOST_PATH="${QT_HOST_PATH}" \
  -DANDROID_ABI="${ABI}" \
  -DANDROID_PLATFORM=android-26 \
  -DANDROID_SDK_ROOT="${ANDROID_HOME}" \
  -DQT_ANDROID_BUILD_ALL_ABIS=OFF \
  -DCMAKE_BUILD_TYPE=Release

cmake --build "${BUILD_DIR}" --target apk --parallel

RAW_APK="$(find "${BUILD_DIR}/android-build/build/outputs/apk" -name '*.apk' | head -n 1)"
ALIGNED_APK="${BUILD_DIR}/meridian-clock-aligned-${ABI}.apk"
SIGNED_APK="${BUILD_DIR}/meridian-clock-android-${ABI}.apk"

"${BUILD_TOOLS_DIR}/zipalign" -P 16 -f 4 "${RAW_APK}" "${ALIGNED_APK}"

KEYSTORE_PATH="${BUILD_DIR}/release.keystore"
if [ -n "${ANDROID_KEYSTORE_BASE64:-}" ]; then
  echo "${ANDROID_KEYSTORE_BASE64}" | base64 --decode > "${KEYSTORE_PATH}"
  KS_PASS="${ANDROID_KEYSTORE_PASSWORD}"
  KEY_ALIAS="${ANDROID_KEY_ALIAS}"
  KEY_PASS="${ANDROID_KEY_PASSWORD}"
else
  KS_PASS="meridian-ephemeral"
  KEY_ALIAS="meridian"
  KEY_PASS="meridian-ephemeral"
  rm -f "${KEYSTORE_PATH}"
  keytool -genkeypair -v \
    -keystore "${KEYSTORE_PATH}" \
    -storepass "${KS_PASS}" \
    -alias "${KEY_ALIAS}" \
    -keypass "${KEY_PASS}" \
    -keyalg RSA -keysize 2048 -validity 3650 \
    -dname "CN=Meridian Clock, O=Meridian, L=Local, C=US"
fi

"${BUILD_TOOLS_DIR}/apksigner" sign \
  --ks "${KEYSTORE_PATH}" \
  --ks-pass "pass:${KS_PASS}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --key-pass "pass:${KEY_PASS}" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "${SIGNED_APK}" \
  "${ALIGNED_APK}"

"${BUILD_TOOLS_DIR}/apksigner" verify --verbose "${SIGNED_APK}"
"${BUILD_TOOLS_DIR}/aapt2" dump badging "${SIGNED_APK}" | head -n 25
echo "Built signed 16KB-aligned APK: ${SIGNED_APK}"
