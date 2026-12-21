# Production Android Keystore Signing in GitHub Actions

## 1. Generate a Persistent PKCS12 Keystore Locally

```bash
keytool -genkeypair \
  -v \
  -storetype PKCS12 \
  -keystore app-release.keystore \
  -alias app-release \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

> **Warning**: Back up `app-release.keystore` and its passwords in a password manager. Never commit `.keystore` or `.jks` files to Git.

## 2. Base64-Encode for GitHub Secrets

- **Linux**: `base64 -w 0 app-release.keystore`
- **macOS**: `base64 -i app-release.keystore | tr -d '\n'`
- **Windows (PowerShell)**: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("app-release.keystore")) | Set-Clipboard`

## 3. Configure GitHub Repository Secrets

| Secret | Required | Purpose |
| :--- | :--- | :--- |
| `ANDROID_KEYSTORE_BASE64` | Yes | Base64-encoded PKCS12/JKS keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Yes | Keystore password |
| `ANDROID_KEY_ALIAS` | Yes | Key alias inside the keystore |
| `ANDROID_KEY_PASSWORD` | Optional | Key password (falls back to `ANDROID_KEYSTORE_PASSWORD` if omitted) |

## 4. CI Signing, Verification & Checksum Step

```bash
SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
BUILD_TOOLS_DIR="$(ls -d "${SDK_DIR}/build-tools"/* | sort -V | tail -n 1)"
APKSIGNER="${BUILD_TOOLS_DIR}/apksigner"

if [ -n "$ANDROID_KEYSTORE_BASE64" ] && [ -n "$ANDROID_KEYSTORE_PASSWORD" ] && [ -n "$ANDROID_KEY_ALIAS" ]; then
  KEYSTORE_PATH="/tmp/release.keystore"
  trap 'rm -f "$KEYSTORE_PATH"' EXIT
  printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$KEYSTORE_PATH"
  KEY_PASS_ENV="ANDROID_KEYSTORE_PASSWORD"
  if [ -n "$ANDROID_KEY_PASSWORD" ]; then
    KEY_PASS_ENV="ANDROID_KEY_PASSWORD"
  fi
  "$APKSIGNER" sign \
    --ks "$KEYSTORE_PATH" \
    --ks-key-alias "$ANDROID_KEY_ALIAS" \
    --ks-pass "env:ANDROID_KEYSTORE_PASSWORD" \
    --key-pass "env:${KEY_PASS_ENV}" \
    "$OUT_APK"
  rm -f "$KEYSTORE_PATH"
  SIGNING_MODE="Custom release keystore"
else
  SIGNING_MODE="Default debug test keystore (sideloading/testing)"
fi

"$APKSIGNER" verify --verbose "$OUT_APK"
(cd dist-apk && sha256sum "$APK_NAME" > "${APK_NAME}.sha256")
```

## Upgrade Behavior Note

Switching from a debug-signed APK to a custom-signed APK changes the signing certificate. Users must uninstall the debug-signed build once before installing the first custom-signed APK; every subsequent custom-signed release with an equal or higher `versionCode` upgrades cleanly in-place.
