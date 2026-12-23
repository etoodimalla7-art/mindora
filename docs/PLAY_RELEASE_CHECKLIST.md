# MINDORA — Checklist de soumission Google Play Store (WS7)

> Guide opérationnel pour préparer, tester et publier l'application Android **MINDORA** (`com.mindora.app`, `targetSdk 36`) sur Google Play Console.

---

## 1. Build binaire signé (AAB)

- [ ] Vérifier que les secrets GitHub Actions sont configurés pour `.github/workflows/android-release.yml` :
  - Keystore de production (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) ou Play App Signing activé.
  - `VITE_API_BASE_URL` pointant vers l'API HTTPS de production (`https://mindora-w3jv.onrender.com`).
  - `VITE_SENTRY_DSN` renseigné si le suivi des crashs Sentry est activé.
- [ ] Vérifier le `versionCode` (incrémenté à chaque envoi) et le `versionName` dans `android/app/build.gradle`.
- [ ] Lancer le workflow `.github/workflows/android-release.yml` et récupérer l'artefact **Android App Bundle (`.aab`)** signé.
- [ ] Vérifier localement la signature et le manifeste (`targetSdk 36`, aucune permission `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE` ou `WRITE_EXTERNAL_STORAGE`).
- [ ] S'assurer que le dossier `.build-outputs/` n'est **pas** suivi dans Git (les binaires sont distribués via artifacts CI / disque persistant serveur).

## 2. Prérequis tests & QA (WS0 / WS6)

- [ ] Clôturer les tickets appareil réel en attente :
  - **T0-A** : absence de crash fatal au démarrage / navigation sur Android physique.
  - **T0-B** : persistance du flag `has_seen_onboarding` (l'écran d'accueil ne se réaffiche pas après le premier passage).
- [ ] Vérifier la présence des comptes seedés en production (`npx tsx scripts/seed_admin_demo.ts`), notamment `demo@mindora.dev` (crédits IA disponibles pour les reviewers) et `admin@mindora.dev` (2FA activé).
- [ ] Vérifier les scripts automatisés avant release : `node scripts/run_security_v4.mjs` (**9/9 PASS**) et `node scripts/run_e2e_v2.mjs` (**6/6 PASS**).

## 3. Déploiement progressif (Play Console Tracks)

- [ ] **Internal Testing** : importer l'`.aab`, inviter l'équipe interne, valider :
  - inscription / connexion / déconnexion ;
  - modale de consentement IA (`AiConsentModal`) avant le premier appel `/api/ai/*` ;
  - flashcards SM-2, quiz, examens blancs, carnet d'erreurs et mode hors-ligne ;
  - export fiche/carnet + notifications de rappel locales ;
  - signalement et blocage utilisateur dans les groupes/DM ;
  - suppression de compte (`Paramètres → Supprimer mon compte`, `DELETE /api/users/me`).
- [ ] **Closed Testing** (si requis pour le compte développeur, ex. 12–20 testeurs sur 14 jours) : collecter les retours via `/admin/feedback` et surveiller les crashs / ANR dans **Android vitals**.
- [ ] **Production** : déploiement progressif (ex. 10 % → 50 % → 100 %) après validation des métriques de stabilité.

## 4. Conformité & fiches Play Console (`App content`)

- [ ] **Data safety** : remplir le formulaire exactement selon [`docs/PLAY_DATA_SAFETY.md`](./PLAY_DATA_SAFETY.md) :
  - Collecte de données : **Yes** · Chiffrement en transit : **Yes** · Suppression utilisateur : **Yes**.
  - Partage tiers : **Google Gemini API** (prompts/pièces jointes IA uniquement après consentement explicite) et **FCM** (jeton push si activé).
  - Aucun SDK publicitaire (`Zero Advertising SDKs`).
- [ ] **Privacy policy URL** : `https://mindora.dev/privacy` (également accessible dans l'app hors-ligne).
- [ ] **Account deletion URL** : `https://mindora.dev/privacy` + suppression directe in-app (`Paramètres → Supprimer mon compte`) ou par e-mail (`support@mindora.dev`).
- [ ] **Content rating (IARC)** : remplir le questionnaire (application éducative avec UGC modéré : groupes d'étude et DM avec signalement/blocage).
- [ ] **App access** : fournir le compte de test étudiant (`demo@mindora.dev` / `DemoPass123!`, sans OTP/2FA bloquant). Ne **jamais** fournir `admin@mindora.dev`.
- [ ] **Ads** : déclarer **No, my app does not contain ads**.
- [ ] **Target audience & content** : renseigner la tranche d'âge cible (lycéens / étudiants) et vérifier l'adéquation de la politique familiale.

## 5. Store Listing (Fiche Google Play)

- [ ] Titre, description courte et description complète (FR + EN) cohérents avec la vitrine publique.
- [ ] Icône haute résolution (`512x512` PNG) et bannière Feature Graphic (`1024x500`).
- [ ] Captures d'écran téléphone (minimum 4, issues de l'app réelle, sans maquettes artificielles ni données personnelles).
- [ ] Adresse e-mail de support (`support@mindora.dev`) et site web (`https://mindora.dev`).

## 6. Activation du lien live après publication

- [ ] Une fois l'URL publique Play Store active, renseigner :
  - la variable d'environnement serveur `PLAY_STORE_URL` (utilisée par `GET /api/app/version`), **et/ou**
  - le champ **Play Store URL** dans `/admin/showcase/settings` (`showcaseSettings.playStoreUrl`).
- [ ] Vérifier que le lien apparaît bien en direct sur :
  - la Home publique (`/` — section Téléchargement),
  - le Footer de toutes les pages publiques,
  - la page `/download`.
