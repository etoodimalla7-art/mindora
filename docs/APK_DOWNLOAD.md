# MINDORA — Téléchargement & Build APK Android

## 1. Diagnostic du bug initial (*"Le fichier a un problème"*)

Lors des tests sur Android, le téléchargement de l'APK échouait à l'installation avec l'erreur système **"Le fichier a un problème"** / package invalide :

1. **Contenu factice de 282 octets** : la route `GET /app-release.apk` dans `server.ts` générait dynamiquement une archive ZIP minimale ne contenant qu'un seul fichier texte (`META-INF/mindora-manifest.txt` — 126 octets). Il manquait :
   - `AndroidManifest.xml` (compilé en format binaire AXML)
   - `classes.dex` (bytecode Dalvik/ART)
   - Les ressources compilées (`resources.arsc`) et bibliothèques natives (`lib/arm64-v8a/libapp.so`, `libflutter.so`)
   - La signature cryptographique Android (`v1 JAR`, `v2 APK Signature Scheme` / `v3`)
2. **Route `/app-debug.apk` défectueuse** : aucune route serveur n'existait pour `/app-debug.apk`, qui renvoyait l'HTML du SPA (`Content-Type: text/html`, `200 OK`) au lieu d'un binaire APK.

---

## 2. Correctifs appliqués (Phase U)

- **Suppression définitive de l'archive factice** dans `server.ts`.
- **Inspection structurelle stricte (`inspectVerifiedApk`)** avant de servir un fichier `.apk` :
  - Emplacements scannés dans l'ordre :
    1. `frontend/flutter_app/build/app/outputs/flutter-apk/app-release.apk`
    2. `.build-outputs/app-release.apk`
    3. `public/app-release.apk`
    4. `app-release.apk`
  - Validation : en-tête ZIP `PK`, présence d'`AndroidManifest.xml` et `classes.dex`, et présence d'une signature Android (`META-INF/*.RSA|DSA|EC` v1 ou bloc magique `APK Sig Block 42` v2/v3).
- **En-têtes HTTP de distribution** lorsque un vrai APK signé est présent :
  - `Content-Type: application/vnd.android.package-archive`
  - `Content-Disposition: attachment; filename="mindora-app-release.apk"`
  - `X-Content-Type-Options: nosniff`
  - `Accept-Ranges: bytes` et `Content-Length` exact
- **Redirections canoniques** :
  - `GET /app-debug.apk` → `302` vers `/app-release.apk`
  - `GET /app.apk` → `302` vers `/app-release.apk`
- **Protection côté site public (`U3`)** :
  - Tous les boutons et QR codes pointent exclusivement vers `/app-release.apk`.
  - L'endpoint public `/api/subscriptions/plans/public` expose `hasNativeBinary: boolean`.
  - Tant qu'aucun binaire APK réel n'est présent (`hasNativeBinary === false`), le serveur retourne `503 Service Unavailable` sur `/app-release.apk` (aucun fichier corrompu téléchargé) et le site web affiche une modale explicative invitant à utiliser la **Web App MINDORA**.

---

## 3. État actuel du binaire & Prérequis de build

> **BLOQUÉ PAR** : `Flutter SDK`, `Java JDK (keytool)` et `Android SDK (apksigner, zipalign, aapt2)` ne sont pas installés dans ce conteneur Linux, et le dépôt ne contient pas encore l'arborescence Android Gradle de `frontend/flutter_app/android/`.

Pour compiler et signer un véritable APK distribuable sur un poste développeur ou runner CI/CD équipé de Flutter + Android SDK :

### Étape 1 — Créer le keystore de release (à ne faire qu'une fois)

```bash
keytool -genkey -v -keystore android/mindora-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias mindora-release
```

Configurer `android/key.properties` (non versionné) et vérifier dans `android/app/build.gradle` :
- `minSdkVersion 24` (Android 7.0+)
- `targetSdkVersion 34`

### Étape 2 — Compiler l'APK release

```bash
cd frontend/flutter_app
flutter pub get
flutter build apk --release \
  --dart-define=API_BASE_URL=https://mindora.dev
```

### Étape 3 — Vérifier la signature & placer le binaire

```bash
apksigner verify --verbose frontend/flutter_app/build/app/outputs/flutter-apk/app-release.apk
ls -lh frontend/flutter_app/build/app/outputs/flutter-apk/app-release.apk
```

Dès que `app-release.apk` est présent à l'un des 4 emplacements surveillés par `server.ts`, `GET /api/subscriptions/plans/public` passe automatiquement à `"hasNativeBinary": true` et `/app-release.apk` sert le binaire signé en `200 OK`.

---

## 4. Guide d'installation sur téléphone Android (une fois le binaire publié)

1. Ouvrir **https://mindora.dev/app-release.apk** sur Chrome Android (ou scanner le QR code de la page d'accueil).
2. Confirmer le téléchargement du fichier `mindora-app-release.apk`.
3. Toucher la notification de fin de téléchargement → **Paramètres** → autoriser **"Sources inconnues"** pour Chrome / Mes Fichiers.
4. Appuyer sur **Installer**, puis ouvrir **MINDORA** et se connecter avec ses identifiants (ou `demo@mindora.dev`).
