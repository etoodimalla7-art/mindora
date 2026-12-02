# Dépannage Build GitHub Actions

## Le build échoue au démarrage

**Erreur :** `"Workflow file not found"` ou workflow invisible dans **Actions**
- Vérifier que `.github/workflows/android-release.yml` existe bien sur la branche `main`
- Vérifier le dernier commit poussé (`git log --oneline -1` et `git push origin main`)
- Vérifier dans GitHub **Settings → Actions → General** que GitHub Actions est activé pour le dépôt

## Le build échoue à "Check signing secrets & project structure"

**Erreur :** `"Android source not found: expected frontend/flutter_app/pubspec.yaml + frontend/flutter_app/android/ or android/gradlew on branch main."`
- Le workflow vérifie la présence d'un projet Flutter Android (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/`) ou d'un projet Gradle/Capacitor (`android/gradlew`)
- Poussez le module Android complet sur `main` avant de relancer le workflow (le dépôt web seul ne contient que `frontend/flutter_app/ios/`)

## Le build échoue à "Set up Flutter 3.50.1"

**Erreur :** `"Flutter not found"` ou échec de téléchargement SDK
- Vérifier dans `.github/workflows/android-release.yml` l'action `subosito/flutter-action@v2` (`flutter-version: "3.50.1"`, `channel: stable`)
- Vérifier la présence de `frontend/flutter_app/pubspec.yaml`

## Le build échoue à "Build Flutter APK & AAB"

**Erreur :** `"Gradle build failed"` ou erreur Dart/Kotlin
- Cliquer sur l'étape rouge **Build Flutter APK & AAB** dans GitHub Actions pour lire l'erreur exacte
- Vérifier que `flutter pub get` passe sans conflit de dépendances
- Vérifier la compatibilité Java 17 (`actions/setup-java@v4`, `java-version: "17"`) avec `android/app/build.gradle` (`compileSdk` / `targetSdk` / Gradle wrapper)

## Le build échoue à "Decode Android release keystore" ou "Sign & verify artifacts"

**Erreur :** `"Keystore was tampered with, or password was incorrect"` ou `"Invalid base64"`
- Régénérer `keystore.b64` sans sauts de ligne (`base64 -w 0 ~/mindora-release.jks`) et mettre à jour `KEYSTORE_BASE64`
- Vérifier que `KEYSTORE_PASSWORD`, `KEY_PASSWORD` et `KEY_ALIAS` (`mindora`) correspondent exactement au keystore créé avec `keytool`
- Vérifier qu'aucun espace superflus n'a été collé en début/fin de secret

## Le build est vert mais pas d'APK dans Artifacts

**Erreur :** `"No artifacts found"` ou artifact absent
- Vérifier les étapes `Upload APK artifact (mindora-android-release)` et `Upload AAB artifact (mindora-aab-release)` (`actions/upload-artifact@v4`)
- Vérifier que le build copie bien vers `dist-apk/app-release.apk` et `dist-aab/app-release.aab` (depuis `frontend/flutter_app/build/app/outputs/flutter-apk/app-release.apk` en mode Flutter ou `android/app/build/outputs/apk/release/app-release.apk` en mode Gradle)
- Vérifier que les artifacts ne sont pas expirés (`retention-days: 30`)

## L'APK ne s'installe pas sur le téléphone

**Erreur :** `"Le fichier a un problème"`, `"Parse error"` ou `"Application non installée"`
- Vérifier que le téléphone tourne sous **Android 7.0+ (Nougat, API 24+)**
- Désinstaller toute version précédente de MINDORA signée avec un autre certificat (ex: build debug local vs release keystore)
- Vérifier la signature de l'APK : `apksigner verify --verbose app-release.apk`
- Autoriser **"Sources inconnues"** / **"Autoriser depuis cette source"** dans les paramètres Android pour votre navigateur ou gestionnaire de fichiers

## L'app crash au démarrage

**Erreur :** `"MINDORA s'est arrêté"` / `"App has stopped"`
- Vérifier les permissions dans `AndroidManifest.xml` (`INTERNET`, `RECORD_AUDIO`, stockage) et `minSdkVersion >= 24`
- Vérifier que `--dart-define=API_BASE_URL=...` pointe vers une URL HTTPS active et joignable depuis le téléphone (jamais `localhost` ni `127.0.0.1`)
- Capturer les logs sur PC via câble USB (`adb logcat | grep -iE "mindora|flutter|fatal|chromium"`) et les transmettre via `/help` ou `admin@mindora.dev`
