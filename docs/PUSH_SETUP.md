# MINDORA — Configuration des notifications Push (FCM & APNs)

L'app prend déjà en charge les **rappels locaux hors-ligne** (`@capacitor/local-notifications`) et la logique d'envoi **FCM HTTP v1** côté serveur (`server.ts`). Ce guide décrit les étapes manuelles restantes pour activer les push temps réel sur Android et iOS.

## 1. Android — Firebase Cloud Messaging (FCM)

1. Créer ou ouvrir le projet Firebase dans la **console Firebase**.
2. Ajouter une application Android avec le **package name** du projet Capacitor (`android/app/build.gradle`).
3. Télécharger le fichier `google-services.json`.
4. Encoder le fichier en base64 :
   ```bash
   base64 -w 0 google-services.json
   ```
5. Ajouter le secret GitHub Actions :
   - `GOOGLE_SERVICES_JSON_BASE64` — déjà décodé automatiquement par `.github/workflows/android-release.yml` (lignes 58–66) lors du build et nettoyé en fin de job (`if: always()`).
6. Générer une clé privée de compte de service Firebase (**Paramètres du projet → Comptes de service → Générer une nouvelle clé privée**).
7. Renseigner `FCM_SERVICE_ACCOUNT_JSON` dans **Render → Environment** pour activer `fcmV1Enabled: true` sur `/api/health`.

## 2. iOS — Apple Push Notification service (APNs)

1. Dans **Apple Developer Portal → Certificates, Identifiers & Profiles** :
   - Activer la capability **Push Notifications** sur l'App ID MINDORA.
   - Créer une **APNs Auth Key** (`.p8`) et noter `Key ID` et `Team ID`.
2. Importer la clé `.p8` dans **Firebase Console → Paramètres du projet → Cloud Messaging → Configuration de l'app Apple** (permet un envoi unifié Android + iOS via FCM HTTP v1).
3. Dans **Xcode** (ou via le profil de provisioning CI `.mobileprovision`) :
   - Vérifier l'entitlement `aps-environment` (`production` pour TestFlight / App Store).
   - `UIBackgroundModes: ["remote-notification"]` est désormais injecté automatiquement dans `Info.plist` par `.github/workflows/ios-release.yml`.
4. Vérifier les secrets GitHub Actions iOS : `IOS_CERTIFICATE_BASE64`, `IOS_CERTIFICATE_PASSWORD`, `IOS_PROVISIONING_PROFILE_BASE64`, `APPLE_TEAM_ID`.

## 3. Permissions refusées & tests réels

- Si l'utilisateur refuse les notifications (Android 13+ / iOS), l'UI affiche un message clair avec guidage vers les paramètres système sans redemander en boucle (`src/utils/localReminders.ts`).
- Les tests bout-en-bout d'envoi FCM/APNs et de réveil en arrière-plan nécessitent un **appareil physique** (non disponibles dans cette sandbox).
