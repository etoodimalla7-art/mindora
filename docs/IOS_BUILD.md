# MINDORA — Guide de Build iOS & App Store (Capacitor)

Ce document décrit la procédure complète pour générer le projet Xcode natif `ios/`, compiler le binaire `.ipa` de **MINDORA** (`com.mindora.app`), le tester via **TestFlight** et le soumettre sur **App Store Connect**.

---

## 1. État actuel du dépôt & prérequis

- **Dossier `ios/` à la racine** : **Non présent dans le dépôt Linux** (seul un squelette hérité `frontend/flutter_app/ios/` existe et n'est pas utilisé par Capacitor).
- **Package Capacitor iOS** : `@capacitor/ios` (`^6.2.0`) est installé dans `package.json`.
- **Bundle Identifier** : `com.mindora.app` (aligné avec `capacitor.config.ts`).
- **Prérequis obligatoires pour générer `ios/` et compiler `.ipa`** :
  - Un **Mac** (macOS 14+ recommandé) avec **Xcode 15/16+**, **CocoaPods** (`brew install cocoapods`) et **Node.js 22**, **OU** le workflow GitHub Actions [`.github/workflows/ios-release.yml`](../.github/workflows/ios-release.yml) qui tourne sur `macos-latest`.
  - Un compte **Apple Developer Program** (99 USD / an) pour signer le `.ipa`, distribuer sur TestFlight et publier sur l'App Store.

---

## 2. Compatibilité iOS des 11 plugins Capacitor

Tous les plugins Capacitor installés dans `package.json` disposent d'une implémentation iOS native (`.podspec` + sources Swift/Obj-C vérifiés) :

| Plugin | Version | Support iOS | Clés `Info.plist` / Capacités requises |
|---|---|---|---|
| `@capacitor/app` | `^6.0.3` | Natif | Cycle de vie / deep links |
| `@capacitor/browser` | `^6.0.6` | Natif (`SFSafariViewController`) | Aucune |
| `@capacitor/filesystem` | `^6.0.4` | Natif | Stockage local / exports |
| `@capacitor/local-notifications` | `^6.1.2` | Natif (`UNUserNotificationCenter`) | Autorisation notifications |
| `@capacitor/network` | `^6.0.4` | Natif (`NWPathMonitor`) | Aucune |
| `@capacitor/preferences` | `^6.0.4` | Natif (`UserDefaults`) | Aucune |
| `@capacitor/push-notifications` | `^6.0.5` | Natif (`APNs`) | Capability **Push Notifications** + **Background Modes → Remote notifications** |
| `@capacitor/share` | `^6.0.3` | Natif (`UIActivityViewController`) | Aucune |
| `@capacitor/splash-screen` | `^6.0.0` | Natif | LaunchScreen configuré (`#030927`) |
| `@capacitor-community/speech-recognition` | `^6.0.1` | Natif (`SFSpeechRecognizer`) | `NSMicrophoneUsageDescription` + `NSSpeechRecognitionUsageDescription` |
| `@capacitor-community/text-to-speech` | `^5.1.0` | Natif (`AVSpeechSynthesizer`) | Aucune |

---

## 3. Commandes exactes à exécuter sur Mac (première initialisation)

```bash
# 1. Installer les dépendances JS (Node 22)
npm install

# 2. Générer le bundle web de production (pointer vers l'API prod)
VITE_API_BASE_URL="https://mindora-w3jv.onrender.com" npm run build

# 3. Créer le projet Xcode Capacitor iOS (génère ios/)
npx cap add ios

# 4. Synchroniser les assets web et les 11 plugins vers Xcode
npx cap sync ios

# 5. Installer les CocoaPods si besoin
cd ios/App && pod install && cd ../..

# 6. Ouvrir le workspace dans Xcode
npx cap open ios
```

### Configurations manuelles à vérifier dans Xcode (`ios/App/App.xcworkspace`)
1. **Signing & Capabilities** :
   - Sélectionner la **Team** Apple Developer.
   - Vérifier **Bundle Identifier** = `com.mindora.app`.
   - Ajouter la capability **Push Notifications**.
   - Ajouter la capability **Background Modes** → cocher **Remote notifications**.
2. **`ios/App/App/Info.plist`** (injecté automatiquement par le workflow CI, à vérifier en local sur Mac) :
   - `ITSAppUsesNonExemptEncryption` = `NO` (`false`)
   - `NSCameraUsageDescription` : *"MINDORA utilise la caméra pour photographier tes exercices et devoirs afin de les soumettre au Tuteur IA."*
   - `NSPhotoLibraryUsageDescription` : *"MINDORA accède à ta photothèque pour joindre des photos d'exercices et des documents d'étude."*
   - `NSMicrophoneUsageDescription` : *"MINDORA utilise le microphone pour la dictée vocale vers le Tuteur IA et les notes vocales dans les groupes d'étude."*
   - `NSSpeechRecognitionUsageDescription` : *"MINDORA utilise la reconnaissance vocale pour transcrire tes questions audio en texte."*
3. **Icônes iOS** :
   - Générer les icônes App Store (`1024×1024` sans transparence) dans `AppIcon.appiconset` via `npx @capacitor/assets generate --ios`.

---

## 4. Pipeline CI/CD GitHub Actions (`.github/workflows/ios-release.yml`)

Le workflow s'exécute sur **`macos-latest`** (déclenchement sur `push` vers `main` pour les fichiers frontend/iOS, ou manuellement via **Actions → iOS Release (Capacitor) → Run workflow**).

### Ce que fait le workflow automatiquement
1. Build web (`npm run build` avec `VITE_API_BASE_URL`).
2. Création automatique de `ios/` (`npx cap add ios`) s'il est absent, suivie de `npx cap sync ios`.
3. Injection des 5 clés `Info.plist` requises par Apple (`PlistBuddy`).
4. `pod install --repo-update` dans `ios/App`.
5. Si les secrets de signature Apple sont configurés :
   - Création d'un Keychain éphémère, import du certificat `.p12` et du profil `.mobileprovision`.
   - `xcodebuild archive` + `xcodebuild -exportArchive` → upload de l'artifact **`mindora-ios-ipa`** (`.ipa`).
   - Envoi optionnel vers **TestFlight** (`upload_testflight: true`).
6. Si les secrets Apple ne sont pas encore configurés :
   - Compilation de vérification sans signature (`CODE_SIGNING_ALLOWED=NO`) et upload de l'artifact `mindora-ios-xcarchive-unsigned` pour valider que le projet Swift/Capacitor compile sans erreur.

---

## 5. Secrets GitHub à configurer (`Settings → Secrets and variables → Actions`)

| Secret | Obligatoire pour `.ipa` signé | Description & comment l'obtenir |
|---|---|---|
| `APPLE_TEAM_ID` | Oui | Identifiant à 10 caractères sur [developer.apple.com/account](https://developer.apple.com/account) (ex. `A1B2C3D4E5`). |
| `IOS_CERTIFICATE_BASE64` | Oui | Certificat **Apple Distribution** exporté depuis Trousseau d'accès au format `.p12`, encodé en Base64 (`base64 -i dist.p12 \| tr -d '\n'`). |
| `IOS_CERTIFICATE_PASSWORD` | Oui | Mot de passe saisi lors de l'export du fichier `.p12`. |
| `IOS_PROVISIONING_PROFILE_BASE64` | Oui | Profil **App Store** (ou Ad-Hoc) pour `com.mindora.app` encodé en Base64 (`base64 -i mindora.mobileprovision \| tr -d '\n'`). |
| `APPLE_ID` | Recommandé (doc/metadata) | Adresse e-mail du compte Apple Developer propriétaire de l'app. |
| `APP_STORE_CONNECT_API_KEY` | Pour upload TestFlight auto | Contenu du fichier `.p8` généré dans **App Store Connect → Users and Access → Integrations → App Store Connect API**, encodé en Base64. |
| `APP_STORE_CONNECT_KEY_ID` | Pour upload TestFlight auto | Key ID à 10 caractères associé à la clé `.p8`. |
| `APP_STORE_CONNECT_ISSUER_ID` | Pour upload TestFlight auto | Issuer ID (UUID) affiché en haut de la page App Store Connect API. |
| `APPLE_EXPORT_METHOD` | Optionnel | Par défaut `app-store-connect` (autres valeurs : `release-testing`, `debugging`). |
| `VITE_API_BASE_URL` | Optionnel (input par défaut) | URL du backend API (`https://mindora-w3jv.onrender.com`). |
| `VITE_SENTRY_DSN` | Optionnel | DSN Sentry React pour le suivi des erreurs iOS. |

---

## 6. Note critique Apple Guideline 3.1.1 (Paiements / Abonnements iOS)

- Les paiements Mobile Money (MTN MoMo / Orange Money / Stripe Web) déjà présents dans MINDORA fonctionnent sur le **Web** et dans la version **Bêta/Android**.
- **Pour la soumission publique sur l'App Store iOS**, la **Guideline 3.1.1** impose que tout déblocage de fonctionnalités numériques ou abonnement payant dans l'app iOS utilise **Apple In-App Purchase (StoreKit 2)** (via RevenueCat / plugin StoreKit Capacitor) si l'achat est proposé dans l'application — **ou** que les forfaits payants soient gérés uniquement côté Web/institutionnel sans bouton d'achat externe cliquable dans l'app iOS (mode *Reader / Free-access* ou StoreKit 2).
- Avant soumission App Store finale, décider entre :
  1. **Option recommandée** : intégrer StoreKit 2 (ou RevenueCat Capacitor) sur l'écran `/subscriptions` quand `Capacitor.getPlatform() === 'ios'` + valider le reçu côté `server.ts`.
  2. **Option lancement Bêta gratuite** : activer le mode Bêta gratuit (`freeBetaMode = true` via Console Admin) pour la v1.0 App Store afin que 100 % des fonctionnalités soient accessibles sans flux de paiement externe.
