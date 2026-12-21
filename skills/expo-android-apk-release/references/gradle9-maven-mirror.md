# Gradle 9 & Maven Central Mirror Init Script

GitHub Actions runners frequently hit two deterministic Android build failures on Expo SDK 55–56 / React Native 0.84+:

1. **Maven Central Cloudflare `HTTP 429`**: `repo.maven.apache.org` rate-limits shared GitHub Actions runner IP pools during dependency resolution.
2. **Gradle 9 `foojay-resolver-convention` resolution error**: `@react-native/gradle-plugin` may reference an older or unresolved `org.gradle.toolchains.foojay-resolver-convention` plugin version incompatible with Gradle 9.x.

## Drop-in CI Step

Add this step immediately after `npx expo prebuild --platform android --clean` and before `./gradlew assembleRelease`:

```yaml
- name: Prepare Gradle 9 & Maven Central mirror init script
  run: |
    cat <<'EOF' > /tmp/gradle-ci.init.gradle
    def MIRROR_URL = 'https://maven-central.storage-download.googleapis.com/maven2/'

    def rewriteRepo = { repo ->
      if (repo instanceof MavenArtifactRepository && repo.url != null) {
        def url = repo.url.toString()
        if (url.contains('repo.maven.apache.org') || url.contains('repo1.maven.org')) {
          repo.setUrl(MIRROR_URL)
        }
      }
    }

    gradle.beforeSettings { settings ->
      settings.pluginManagement.repositories.all(rewriteRepo)
      settings.pluginManagement.repositories {
        maven {
          name = 'GoogleMavenCentralMirror'
          url = uri(MIRROR_URL)
        }
        google()
        gradlePluginPortal()
      }
      settings.buildscript.repositories.all(rewriteRepo)
      settings.buildscript.repositories {
        maven {
          name = 'GoogleMavenCentralMirror'
          url = uri(MIRROR_URL)
        }
        google()
      }
      settings.dependencyResolutionManagement.repositories.all(rewriteRepo)
      settings.pluginManagement.resolutionStrategy.eachPlugin { details ->
        if (details.requested.id.id == 'org.gradle.toolchains.foojay-resolver-convention') {
          details.useVersion('1.0.0')
        }
      }
    }

    allprojects {
      buildscript {
        repositories.all(rewriteRepo)
      }
      repositories.all(rewriteRepo)
    }
    EOF
```

## Gradle Build Invocation

Pass the init script, constrained ABI list, explicit JVM memory ceiling, and `--no-daemon`:

```yaml
- name: Build release APK
  working-directory: android
  env:
    NODE_ENV: production
    TARGET_ABIS: ${{ steps.meta.outputs.abis }}
  run: |
    ./gradlew assembleRelease \
      --init-script /tmp/gradle-ci.init.gradle \
      -PreactNativeArchitectures="$TARGET_ABIS" \
      -Dorg.gradle.jvmargs="-Xmx4096m -XX:MaxMetaspaceSize=1024m" \
      --no-daemon \
      --stacktrace
```

## Why Each Flag Matters

- `--init-script /tmp/gradle-ci.init.gradle`: Injects repository rewrites and plugin version overrides into both root and included builds (including `node_modules/@react-native/gradle-plugin`).
- `-PreactNativeArchitectures="arm64-v8a,armeabi-v7a"`: Cuts native `.so` build time and APK size roughly in half while supporting virtually all physical Android devices.
- `-Dorg.gradle.jvmargs="-Xmx4096m -XX:MaxMetaspaceSize=1024m"`: Prevents Metaspace OOM during Hermes bytecode compilation and R8/Dexing on 7 GB GitHub runners.
- `--no-daemon`: Frees memory cleanly at step completion and avoids stale daemon state.
