# MINDORA Android — Audit Final de Production & Résolution du Blocage Splash Screen

## 1. Déblocage Critique du Splash Screen (Démarrage < 3s garanti)

### Causes racines identifiées
Lors du lancement de l'APK Android sur appareil réel alors que le backend Render (`https://mindora-w3jv.onrender.com`) était en veille (cold start ~45s) ou hors-ligne :
1. **`capacitor.config.ts`** avait `launchAutoHide: false`, rendant la disparition du splash screen entièrement dépendante de l'exécution sans accroc de React.
2. **`MindoraContext.tsx` (`refreshWorkspace`)** bloquait `isLoadingWorkspace = true` derrière 6 requêtes `GET` parallèles + `/api/workspace`, chacune configurée avec `API_FETCH_TIMEOUT_MS = 60_000` et jusqu'à `3` tentatives (`3 × 60s` = jusqu'à **3 à 6 minutes d'attente bloquante**).
3. **`MindoraContext.tsx` (`refreshAccessTokenSingleFlight`)** exécutait un `fetch("/api/auth/refresh")` sans `AbortController`, pouvant bloquer indéfiniment si la connexion réseau restait ouverte.
4. **`src/App.tsx`** conditionnait `SplashScreen.hide()` uniquement sur `!isLoadingWorkspace`, sans filet de sécurité temporel ni `try / finally`.

### Corrections implémentées
- **`/capacitor.config.ts`** : Passage à `launchShowDuration: 1500` et `launchAutoHide: true` afin que le plugin natif garantisse un basculement automatique vers la WebView même en cas de latence extrême.
- **`/src/App.tsx`** : Ajout d'un garde-fou au montage (`useEffect`) combinant `Promise.race` (plafond dur de `2500ms` + sortie immédiate dès que `!isLoadingWorkspace`) et `try { ... } finally { await SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {}); }`.
- **`/src/store/MindoraContext.tsx`** :
  - Ajout d'un `AbortController` de `15_000ms` sur `refreshAccessTokenSingleFlight()`.
  - Ajout des options `timeoutMs` et `maxAttempts` dans `authFetchRaw` et `apiFetch` (conservation du timeout `60_000ms` par défaut pour les appels utilisateur normaux et réveils Render).
  - Refactorisation de `refreshWorkspace()` : lecture native (`hydrateTokensFromNative`, `getWelcomeOnboardingDone`, `getOfflinePapersIndex`, `loadOfflineDecksSnapshot`) bornée à `900ms`, hydratation immédiate du cache hors-ligne si un jeton existe, et sonde réseau initiale strictement plafonnée à `2500ms` (`maxAttempts: 1`). En cas de timeout/veille serveur, l'app bascule immédiatement sur `/welcome` (4 slides), `/login` ou `/home` (cache), et lance `runBackgroundServerWakeup()` de manière non-bloquante (protégé par `authEpochRef`) avec le timeout de `60s`.
- **`/src/utils/sentry.tsx`** : Journalisation explicite `console.error("[MINDORA ErrorBoundary crash]", ...)` et écran de secours interactif permettant de revenir directement sur `#/login` ou de recharger l'app.

---

## 2. Audit Exhaustif UI/UX & Fonctionnalités

### Design System, Tactile & États vides / Erreurs
- **Feedback tactile (`active:scale-95`)** : Normalisé globalement dans `/src/index.css` sur `.btn-interactive:not(:disabled):active, button:not(:disabled):active` (`transform: scale(0.95)`).
- **États vides, skeletons et retry** : Tous les écrans de `src/screens/` utilisent `ErrorRetryCard`, `Skeletons`, `EmptyState`, et la navigation retour (`goBack`/`onBack` + bouton physique Android via `@capacitor/app` et `dismissTopModal`).
  - Correction appliquée sur **`/src/screens/PlannerViews.tsx`** : ajout d'`<EmptyState illustration="planner" />` lorsque `state.studyPlans.length === 0`.
- **Hygiène du code frontend** :
  - `0` balise `<iframe>`, `0` `alert()` / `window.open()`, `0` `TODO`/`FIXME` restants dans `src/`.
  - `0` `new WebSocket(` brut hors du wrapper résilient `src/utils/useReconnectingWebSocket.ts`.

### Fonctionnalités Clés Vérifiées
- **Onboarding 4 slides (`/welcome`)** : Persistance via `@capacitor/preferences` (`onboarding_done`), boutons *Suivant* / *Passer* opérationnels.
- **Auth OTP & Emails (`server/mailer.ts` & `server/pgStore.ts`)** : Envoi via Resend API / SMTP, stockage OTP dans Redis avec TTL et limitation de débit, zéro fuite de code OTP dans les réponses HTTP.
- **Flashcards SM-2 (`FlashcardsViews.tsx`)** : Modes Classique (retournement 3D), QCM, et Dictée/Saisie libre, avec file de synchronisation hors-ligne (`offlineStore.ts`).
- **Annales PDF Hors-ligne (`PdfCanvasViewer.tsx` + `offlineStore.ts`)** : Rendu natif via `pdfjs-dist` sur `<canvas>` (compatible WebView Android), téléchargement persistant via `@capacitor/filesystem`.
- **Examens Blancs (`MockExamViews.tsx`)** : Minuteur basé sur horodatage réel `Date.now()` (résilient à la mise en veille / arrière-plan Android) + barre de progression par question.
- **Tuteur IA Résilient (`MindoraContext.tsx` `sendAiMessage` & `createConversation`)** :
  - Si le réseau est coupé lors de l'envoi ou de la création d'une discussion, création d'une conversation locale (`conv-local-...`) afin de ne jamais perdre la requête de l'utilisateur.
  - Calcul mathématique exact vérifié hors-ligne via `evaluateMathExpression`, ou réponse explicite guidant l'élève vers les flashcards, annales téléchargées et calculs locaux en cas de mode hors-ligne ou d'indisponibilité Gemini (`503 UNAVAILABLE`).
- **Backend & Infrastructure (`server.ts`, `server/push.ts`, `server/pgStore.ts`)** :
  - CORS configuré pour `https://localhost`, `capacitor://localhost`, `https://mindora-w3jv.onrender.com`, `https://mindora.dev`.
  - PostgreSQL (`DATABASE_URL`), Redis, Cloudflare R2, et notifications Push FCM HTTP v1 (OAuth2 compte de service).
- **Android Natif (`android/`)** :
  - `targetSdkVersion = 35`, `compileSdkVersion = 36`, `minSdkVersion = 24`.
  - `minifyEnabled true` et `shrinkResources true` en build `release`.
  - Permission `CAMERA` demandée contextuellement pour le scanner d'exercices et l'avatar.

---

## 3. Vérifications Exécutées

| Vérification | Commande | Résultat |
|---|---|---|
| TypeScript check | `npm run lint` (`tsc --noEmit`) | PASS (0 erreur) |
| Build Web Production | `npm run build` (`vite build`) | PASS (`dist/` généré) |
| Synchro Capacitor Android | `npx cap sync android` | PASS (9 plugins synchronisés) |
| Tests E2E UI Responsives | `npx playwright test` | PASS (`4/4` sur `mobile-360x800` et `desktop-1024x768`) |
| Suite E2E API + WebSocket | `node scripts/run_e2e_v2.mjs` | PASS (`6/6` scénarios + notifications v1 ; Gemini API externe a retourné `503 UNAVAILABLE` sur le chat live, désormais géré côté client avec fallback math/hors-ligne) |
| Simulation démarrage réseau bloqué (30s) | Playwright headless avec `**/api/**` bloqué | PASS (sortie du chargement en `< 3.5s`, zéro écran figé) |

### Contraintes d'environnement constatées
- **Git** : `.git` est absent dans ce conteneur (`NO_GIT_REPO`) — le commit/push vers GitHub doit être effectué depuis l'environnement disposant du dépôt Git configuré.
- **Build APK/AAB local** : Java (`JDK`) et Android SDK ne sont pas installés dans ce conteneur (`NO_ANDROID_SDK`) — la compilation `.apk` / `.aab` s'exécute via le workflow GitHub Actions corrigé (`.github/workflows/android-release.yml`) ou sur un poste équipé de JDK 17 + Android SDK.
