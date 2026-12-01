# Android Release Build & CI Guide (F1.3)

## 1. Applications Android dans le dépôt
- **Application active en production (`com.mindora.app`)** : Kotlin + Jetpack Compose à la racine (`/app/build.gradle.kts`, `compileSdk = 36`, `targetSdk = 36`, `minSdk = 24`).
- **Prototype archivé Flutter (`mindora/frontend/flutter_app/`)** : SDK Flutter `3.50.1` (`Dart 3.14.0`) installé sous `/opt/flutter` et migré vers `material_ui` + `cupertino_ui` + `RadioGroup` + `.withValues(...)` (**0 erreur, 0 warning, 0 info** sous `flutter analyze`).

---

## 2. Générer le keystore de production (une seule fois, hors dépôt)
Ne commite **jamais** un `.jks` ou `key.properties` dans Git.

```bash
keytool -genkey -v \
  -keystore ~/mindora-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias mindora
```

Encoder pour GitHub Actions Secrets :
```bash
base64 -w0 ~/mindora-release.jks
```

Secrets requis dans **GitHub Repository → Settings → Secrets and variables → Actions** :
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`mindora`)
- `ANDROID_KEY_PASSWORD`

---

## 3. Build Release AAB / APK via CI GitHub Actions
- Workflow principal Kotlin/Compose : **`.github/workflows/android-release.yml`**
  - Exécute `./gradlew test --no-daemon`
  - Décode `ANDROID_KEYSTORE_BASE64` vers `${{ runner.temp }}/mindora-release.jks`
  - Exécute `./gradlew assembleRelease bundleRelease --no-daemon -PMINDORA_API_URL="$MINDORA_API_URL"`
  - Publie les artifacts `mindora-debug-apk` et `mindora-release-bundles` (`.apk` + `.aab`)
- Workflow Flutter (pour `mindora/frontend/flutter_app/`) : **`.github/workflows/flutter-release.yml`**
  - Installe Flutter `3.50.1` + JDK 17
  - Exécute `flutter build appbundle --release --dart-define=API_BASE_URL=https://api.mindora.dev/api/v1`

---

## 4. Build Release local
### Kotlin / Compose (actif)
```bash
./gradlew assembleRelease bundleRelease --no-daemon \
  -PMINDORA_API_URL=https://api.mindora.dev/api/v1/ \
  -PMINDORA_KEYSTORE_PATH=~/mindora-release.jks \
  -PMINDORA_KEYSTORE_PASSWORD=... \
  -PMINDORA_KEY_ALIAS=mindora \
  -PMINDORA_KEY_PASSWORD=...
```
Sorties :
- `app/build/outputs/apk/release/app-release.apk`
- `app/build/outputs/bundle/release/app-release.aab`

### Flutter (`mindora/frontend/flutter_app`)
```bash
flutter build appbundle --release \
  --dart-define=API_BASE_URL=https://api.mindora.dev/api/v1
```
Sortie : `mindora/frontend/flutter_app/build/app/outputs/bundle/release/app-release.aab`
