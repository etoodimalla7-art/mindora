# Android Release Build & CI Guide (Phase G & H)

## Active Native Android Project (`com.mindora.app`)
The production Android application shipped in this repository is built with **Native Kotlin + Jetpack Compose** at the repository root (`/app/build.gradle.kts`, `compileSdk = 36`, `targetSdk = 36`, `minSdk = 24`).

*(Note: `/mindora/frontend/flutter_app/` holds the archival Flutter prototype; Flutter `3.50.1` + `Dart 3.14.0` is verified under `/opt/flutter` with `material_ui` + `cupertino_ui` yielding **0 issues** in `flutter analyze`, while JDK 17 + Gradle 9.3.1 + Android SDK 36 compile the primary native app.)*

## 1. Local & CI Verification Commands
```bash
# Run JVM unit & MockWebServer E2E tests
gradle test --no-daemon

# Build Debug APK (signed with debug.keystore, defaults to configured API_BASE_URL)
gradle assembleDebug --no-daemon

# Build minified Release APK & Google Play App Bundle (.aab)
gradle assembleRelease bundleRelease --no-daemon \
  -PMINDORA_API_URL=https://mindora-w3jv.onrender.com/api/v1/
```

## 2. Generating & Wiring the Production Upload Keystore (H.1)
Never commit `.jks` keystores or passwords to Git. Generate the release keystore locally once:
```bash
keytool -genkeypair -v \
  -keystore mindora-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias mindora
```

Then configure either:
- **Local Gradle / Environment**:
  - `MINDORA_KEYSTORE_PATH=/secure/path/mindora-release.jks`
  - `MINDORA_KEYSTORE_PASSWORD=...`
  - `MINDORA_KEY_ALIAS=mindora`
  - `MINDORA_KEY_PASSWORD=...`
- **GitHub Actions CI Secrets** (`.github/workflows/android-release.yml`):
  - `ANDROID_KEYSTORE_BASE64` (`base64 -w0 mindora-release.jks`)
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`
  - `ANDROID_KEY_PASSWORD`

`app/build.gradle.kts` automatically picks up `releaseConfig` when `MINDORA_KEYSTORE_PATH` resolves to an existing file and leaves `isMinifyEnabled = true` + `isShrinkResources = true` (ProGuard/R8) enabled.

## 3. Outputs
- Debug APK: `app/build/outputs/apk/debug/app-debug.apk` (also mirrored to `.build-outputs/app-debug.apk` for direct preview/site download)
- Release APK: `app/build/outputs/apk/release/app-release*.apk`
- Play Store AAB: `app/build/outputs/bundle/release/app-release.aab`

## 4. Device Sanity Checks (Blocked in Sandbox)
Physical device / ADB smoke verification (`adb install -r app-debug.apk`) is **`BLOQUÉ PAR : appareil Android physique / ADB`** inside the container environment (`adb devices` returns 0 devices). Execute on a physical Android device before Internal/Closed testing rollout.
