---
name: expo-android-apk-release
description: Build and publish standalone Android APKs for Expo and React Native apps via GitHub Actions without EAS Build. Covers Expo Prebuild, Gradle 9 foojay-resolver and Maven Central 429 mirror workarounds, optional PKCS12 keystore signing with apksigner verification, SHA-256 checksums, and Latest GitHub Releases. Use when setting up CI APK builds, fixing Gradle 9 or Maven Central 429 build failures, or automating Android GitHub Releases. Do not use for iOS App Store/TestFlight uploads or EAS Build pipelines.
license: MIT
compatibility: Requires Node.js 20+, Expo SDK 52-56, GitHub Actions ubuntu-latest, Java 21.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: mobile-ci
---

# Expo Android APK Release (Zero-EAS GitHub Actions)

Build, sign, verify, and publish standalone Android APKs directly from GitHub Actions using `expo prebuild` and Gradle `assembleRelease`—with zero paid build minutes or EAS lock-in.

## When to Use vs. Skip

- **Use** when distributing sideloadable Android APKs via GitHub Releases, internal QA channels, or F-Droid/direct download sites.
- **Skip** if you need Google Play `.aab` submission via EAS Submit or iOS TestFlight builds (use EAS Build/Submit instead).

## Step-by-Step Workflow

### 1. Pre-flight Project Verification

Before writing or modifying CI workflows, inspect `app.json` (or `app.config.ts`):

1. Confirm `expo.android.package` is set (reverse-DNS format, e.g. `com.org.appname`). Without it, `expo prebuild --platform android` fails in non-interactive CI.
2. Confirm `expo.version` follows semver and increment `expo.android.versionCode` for in-place Android upgrades.
3. Confirm `/android` and `*.keystore` / `*.jks` are listed in `.gitignore` so prebuild artifacts and signing keys are never committed.

Run the bundled auditor against the target repository:

```bash
node scripts/check-release-workflow.mjs <path-to-expo-repo>
```

### 2. Required Workflow Architecture

Structure `.github/workflows/android-release.yml` in this exact order so failures happen fast (under 1 minute) before paying the 8–12 minute Gradle cost:

1. **Triggers**:
   - `push.tags: ['v*']` for automatic tagged releases (`v1.0.0` → Latest; `v1.1.0-rc.1` → pre-release).
   - `workflow_dispatch` with `release_tag` (optional string), `prerelease` (default `false` boolean), and `architectures` (`arm64-v8a,armeabi-v7a` default; avoids shipping bulky x86 emulator ABIs to phones).
2. **Permissions & Concurrency**:
   - `permissions: { contents: write }` (never grant unnecessary scopes).
   - `concurrency: { group: android-release-${{ github.ref }}, cancel-in-progress: true }`.
3. **Fast Quality Gates (before Prebuild)**:
   - `actions/setup-node@v4` (Node 22, `cache: 'npm'`), `actions/setup-java@v4` (Temurin 21), `gradle/actions/setup-gradle@v4`.
   - `npm ci`
   - Typecheck (`npm run typecheck` or `npx tsc --noEmit`)
   - Unit/component tests (`npm test -- --watchAll=false --ci`)
4. **Native Generation & Gradle Resilience**:
   - `CI=1 npx expo prebuild --platform android --clean`
   - Generate a Gradle init script (`/tmp/gradle-ci.init.gradle`) before running `./gradlew assembleRelease` to solve two frequent CI breakages:
     - **Maven Central Cloudflare HTTP 429** on GitHub runners → rewrite `repo.maven.apache.org` / `repo1.maven.org` to Google's official Maven Central mirror (`https://maven-central.storage-download.googleapis.com/maven2/`).
     - **Gradle 9.x + React Native Gradle Plugin `foojay-resolver-convention` failure** → pin `org.gradle.toolchains.foojay-resolver-convention` to `1.0.0`.
   - Read [references/gradle9-maven-mirror.md](references/gradle9-maven-mirror.md) for the exact drop-in init script and Gradle invocation flags.
5. **Signing, Verification & Checksums**:
   - Support optional custom keystore signing via GitHub Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, optional `ANDROID_KEY_PASSWORD`), falling back cleanly to the debug test keystore for initial testing.
   - Always run `$APKSIGNER verify --verbose "$OUT_APK"` and generate `<apk>.sha256`.
   - Always `rm -f` the decoded temporary keystore immediately after `apksigner sign`.
   - Read [references/keystore-signing.md](references/keystore-signing.md) for keystore generation and signing step details.
6. **Artifact Upload + GitHub Release Publishing**:
   - Always upload the APK and `.sha256` via `actions/upload-artifact@v4` (`retention-days: 30`) even on artifact-only `workflow_dispatch` runs.
   - When `should_release == 'true'`, publish with `gh release create` (or `gh release upload --clobber` + `gh release edit` if the tag release already exists).

## Critical Pitfalls to Avoid

| Pitfall | Failure Mode | Required Fix |
| :--- | :--- | :--- |
| `prerelease: true` default on `workflow_dispatch` | Releases never get GitHub's **Latest** badge | Default `prerelease` to `false` and pass `--latest` for stable tags |
| `xargs` to trim multiline Markdown release body | Crashes on unmatched quotes (`'`, `"`) in notes | Use `tr -d '[:space:]'` for empty-string checks |
| Missing `target` ABI filtering | Bloated 90+ MB universal APK | Pass `-PreactNativeArchitectures="arm64-v8a,armeabi-v7a"` (~45–50 MB) |
| Uploading APK via `gh release create` from restricted proxy VMs | `uploads.github.com` blocked / 401 | Always build & publish inside GitHub Actions with `secrets.GITHUB_TOKEN` |
| Committing `.keystore` or leaving `/tmp/release.keystore` | Credential leak | Add `*.keystore` & `*.jks` to `.gitignore`; delete temp file right after signing |

## Verification Gate

Before marking work complete, verify all 4 checks:

1. `node scripts/check-release-workflow.mjs <repo-root>` exits `0`.
2. Workflow YAML parses cleanly and every `run:` block passes `bash -n`.
3. `app.json` defines `expo.android.package` and a valid `expo.version`.
4. Project typecheck and tests pass locally before pushing the workflow or release tag.
