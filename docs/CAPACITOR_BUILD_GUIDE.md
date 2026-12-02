# MINDORA — Build APK via Capacitor

## Qu'est-ce que Capacitor ?

Capacitor est un outil officiel Ionic qui transforme la Web App React existante en application Android native, permettant de générer un APK et un AAB installables sans réécrire le code React.

## Architecture

```text
Web App React (code existant dans src/)
  ↓ (npm run build)
dist/ (HTML + JS + CSS)
  ↓ (npx cap sync android)
android/app/src/main/assets/public/ (copié automatiquement)
  ↓ (./gradlew assembleRelease / assembleDebug)
app-release.apk / app-debug.apk (installable sur Android 7.0+)
```

---

## Build local (sur votre machine)

### Prérequis
- **Node.js 22+** (ou 20+)
- **Java 17 (JDK)**
- **Android Studio** (ou Android SDK avec `ANDROID_HOME` configuré)

### Étapes

```bash
# 1. Cloner le dépôt
git clone https://github.com/etoodimalla7-art/mindora.git
cd mindora

# 2. Installer les dépendances
npm install

# 3. Builder la Web App
npm run build

# 4. Synchroniser Capacitor
npx cap sync android

# 5. Builder l'APK (debug pour test rapide, ou release)
cd android
chmod +x gradlew
./gradlew assembleDebug
# ou : ./gradlew assembleRelease

# 6. Emplacement des APK générés :
# Debug (signé automatiquement pour test) :
#   android/app/build/outputs/apk/debug/app-debug.apk
# Release non signé :
#   android/app/build/outputs/apk/release/app-release-unsigned.apk
```

> Raccourci npm disponible à la racine : `npm run android:build`

---

## Build via GitHub Actions (recommandé)

### Étape 1 — Push les changements sur `main`
```bash
git add -A
git commit -m "feat: capacitor android setup"
git push origin main
```

### Étape 2 — Déclencher le build
1. Ouvrez `https://github.com/etoodimalla7-art/mindora/actions`
2. Cliquez sur **Android Release (Capacitor)** dans la liste à gauche
3. Cliquez sur **Run workflow** → sélectionnez `main` → cliquez sur **Run workflow**

### Étape 3 — Télécharger l'APK
1. Attendez 5 à 10 minutes que le build passe au vert.
2. Ouvrez l'exécution terminée et descendez jusqu'à **Artifacts** :
   - **`mindora-apk`** : contient `app-debug.apk` (installable immédiatement sans keystore), `app-release-unsigned.apk`, et `app-release.apk` (si les 4 secrets keystore sont configurés).
   - **`mindora-aab`** : contient `app-release.aab` (pour Google Play Console).
3. Cliquez sur **`mindora-apk`** pour télécharger le ZIP, puis décompressez-le.

### Étape 4 — Installer sur votre téléphone Android
1. Transférez `app-debug.apk` (ou `app-release.apk` si signé) sur votre téléphone (e-mail, Google Drive ou câble USB).
2. Ouvrez le fichier depuis **Téléchargements** / **Files**.
3. Si demandé, autorisez **"Sources inconnues"** / **"Autoriser depuis cette source"**.
4. Appuyez sur **Installer**, puis ouvrez **MINDORA**.

---

## Signer l'APK et l'AAB (pour Google Play Store)

1. Générez un keystore sur votre machine locale :
   ```bash
   keytool -genkey -v \
     -keystore ~/mindora-release.jks \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -alias mindora
   ```
2. Ajoutez les 4 secrets dans `https://github.com/etoodimalla7-art/mindora/settings/secrets/actions` :
   - `KEYSTORE_BASE64` (`base64 -w 0 ~/mindora-release.jks`)
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS` (`mindora`)
   - `KEY_PASSWORD`
3. Relancez le workflow **Android Release (Capacitor)** : `apksigner` et `jarsigner` signeront automatiquement `app-release.apk` et `app-release.aab`.

---

## Dépannage

| Problème | Solution |
|---|---|
| `capacitor not found` | Exécutez `npm install @capacitor/core@^6.2.0 @capacitor/cli@^6.2.0 @capacitor/android@^6.2.0` |
| `The Capacitor CLI requires NodeJS >=24.0.0` | Utilisez Capacitor v6 (`^6.2.0`) compatible Node 20/22 (déjà configuré dans `package.json`) |
| `android folder not found` | Exécutez `npx cap add android` |
| `gradlew: Permission denied` | Exécutez `chmod +x android/gradlew` |
| APK ne s'installe pas | Utilisez `app-debug.apk` (ou `app-release.apk` signé) sur Android 7.0+ (API 24+) et autorisez les sources inconnues |
