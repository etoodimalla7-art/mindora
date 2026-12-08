# AUDIT COMPLET & PLAN DE BATAILLE — MINDORA ANDROID (PRODUCTION PLAY STORE)

> **Date de l'audit** : 2026-12-07  
> **Périmètre analysé** : Intégralité du monorepo actif (`src/`, `server.ts`, `server/`, `android/`, `capacitor.config.ts`, `.github/workflows/`, `docs/`, `scripts/`, `tests/`) et dossier historique `mindora/`.  
> **Verdict global** : Le socle fonctionnel Web est riche (62 écrans/vues exportés, 166 routes REST + 3 WebSockets, zéro `TODO`/`FIXME` dans le code actif), **mais l'application Android (APK/AAB) n'est PAS prête pour la production ni pour le Google Play Store**. **10 bloqueurs critiques** empêchent la stabilité sur mobile, la connexion réelle au backend Render, la persistance des données, la navigation native Android et la conformité Play Store (`targetSdk 35`, Play Billing, FCM v1, Splash Android 12+).

---

## SYNTHÈSE EXÉCUTIVE & ARCHITECTURE RÉELLE DU PROJET

### 1. Clarification d'architecture (Monorepo Unifié vs Dossier Historique `mindora/`)

L'énoncé historique évoque un backend FastAPI (`server/`), un admin et un site séparés. L'inspection du dépôt montre deux réalités superposées :

| Couche | Réalité active dans le dépôt | Vestiges / Dossiers historiques |
|---|---|---|
| **Application Mobile + Web + Admin + Site Public** | **SPA React 19 + TypeScript + Vite 6** unifiée à la racine (`src/screens/`, `src/site/`, `src/screens/Admin*.tsx`) et empaquetée pour Android via **Capacitor 6.2.4** (`android/`). | Dossier `mindora/` contenant d'anciennes ébauches (`mindora/frontend/flutter_app`, `mindora/admin`, `mindora/site`). |
| **Backend API & Temps Réel** | **Serveur unique Node.js / Express 4 + `ws`** à la racine (`server.ts` — 6 270 lignes + 7 modules dans `server/`). | `mindora/backend/python_api/app/main.py` est **absent** (`api/v1/` est vide). |
| **Persistance** | Fichier JSON local `.data/mindora-db.json` (`server/db.ts` — 2 399 lignes) + fichiers locaux `.data/uploads/`. | Variables `DATABASE_URL`, `REDIS_URL`, `S3_*` présentes dans `.env.example` mais **non branchées** dans `server/`. |
| **Résidus de documentation/code** | `server.ts:366,5659`, `src/site/PublicLayout.tsx:43`, `docs/APK_DOWNLOAD.md` et `docs/PLAY_STORE_BUILD.md` mentionnent encore `Flutter SDK` / `frontend/flutter_app/build/...`. | `.github/workflows/android-release.yml` a bien été migré vers Capacitor. |

### 2. Chiffres clés vérifiés

- **Écrans & vues (`src/`)** : 16 fichiers dans `src/screens/` (**49 vues** app + admin), 4 fichiers dans `src/site/` (**8 pages publiques** + mockups), 7 modules dans `src/components/`.
- **API Backend (`server.ts`)** : **166 routes HTTP Express** + **3 endpoints WebSocket** (`/api/study-groups/:id/ws`, `/api/dm/:id/ws`, `/api/battles/:id/ws`).
- **Appels API Frontend (`src/`)** : **117 chemins `/api/...`** distincts.
- **Dette `TODO` / `FIXME` / `stub`** : **0 occurrence** dans `src/`, `server.ts`, `server/` et `android/app/src/main/java/`.
- **Tests E2E UI (`/tests/e2e/`)** : **Répertoire vide (`0` fichier Playwright)** malgré la mention de rapports E2E dans la documentation ; seuls `scripts/run_e2e_v2.mjs` (tests API HTTP/WS) et `tests/load/load.js` (k6) existent.
- **Binaires APK présents (`.build-outputs/`)** :
  - `.build-outputs/app-release.apk` (`2,2 Mo`) et `.build-outputs/app-debug.apk` (`19 Mo`) **ne contiennent pas `assets/public/index.html`** (artefacts Gradle obsolètes antérieurs au `npx cap sync android` du 07/12 qui a généré `android/app/src/main/assets/public/` avec `index-g-xhkvL5.js` de `3,2 Mo`).

### 3. Cause racine n°1 du dysfonctionnement APK ↔ Render en conditions réelles

L'audit de `server.ts` et `src/utils/apiBase.ts` révèle un **blocage fatal entre l'APK Android et le serveur Render (`https://mindora-w3jv.onrender.com`)** :

1. Dans `capacitor.config.ts:8`, l'APK tourne sous `androidScheme: "https"`, soit l'origine WebView `https://localhost`.
2. `src/utils/apiBase.ts:3,23` redirige tous les appels natifs vers `https://mindora-w3jv.onrender.com`.
3. **Or `server.ts` ne configure AUCUN middleware CORS (`Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials`, gestion `OPTIONS`)**.
4. Pire : `requireAuth` (`server.ts:283-302`) bloque explicitement toute requête `POST`, `PUT`, `PATCH` ou `DELETE` dont `req.headers.origin` diffère de `req.headers.host` en retournant **`403 Cross-origin request rejected.`**.
5. Résultat : depuis l'APK, les requêtes de mutation authentifiées et le preflight CORS échouent systématiquement sur Render, combiné à un timeout client de **`12 000 ms`** (`MindoraContext.tsx:410`) insuffisant face au cold start de Render Free (**30–60 s**).

---

## SECTION 1 — CARTOGRAPHIE COMPLÈTE DE L'APPLICATION

Légende :
- **APK** : Accessible depuis le flux mobile (`isCapacitorNative() === true`).
- **Offline** : Fonctionnement sans réseau (données en cache / queue de sync).
- **Design System** : Utilisation cohérente des tokens (`--bg-primary`, `#4F46E5`) et composants (`PageHeader`, `MindoraCard`, `ResponsiveModal`, `Skeletons`, `EmptyState`, `ErrorRetryCard`).

### 1.1 Flux Auth, Onboarding & Shell

| Écran / Composant | Fichier | Route | APK | Offline | Stabilité | Responsive `360–1024px` | Design System |
|---|---|---|---|---|---|---|---|
| `WelcomeScreen` | `src/screens/AuthAndOnboarding.tsx` | `/welcome` | **Partiel** : contourné au boot natif (`MindoraContext.tsx:280` redirige `/` vers `/login` au lieu de `/welcome`) | OK (statique) | Stable | Bon | Conforme |
| `LoginScreen` | `src/screens/AuthAndOnboarding.tsx` | `/login` | Oui (écran d'entrée réel actuel) | Bouton « Mode hors-ligne » présent mais ne charge qu'un workspace vide si aucun cache `localStorage` | Fragile : bloqué si Render cold start > 12s ou CORS 403 | Bon | Conforme |
| `RegisterScreen` | `src/screens/AuthAndOnboarding.tsx` | `/register` | Oui | Non (requiert API) | Validation mot de passe OK ; erreurs réseau peu explicites sur timeout | Bon | Conforme |
| `VerifyOtpScreen` | `src/screens/AuthAndOnboarding.tsx` | `/verify-otp` | Oui | Non | Stable si SMTP/Resend configuré ; sinon OTP invisible côté utilisateur en prod | Bon | Conforme |
| `OnboardingWizardScreen` | `src/screens/AuthAndOnboarding.tsx` | `/onboarding` (forcé si `!onboardingCompleted`) | Oui | **Cassé** : exige `PATCH /api/users/me` en ligne pour sortir du wizard | **Friction UX** : 11 écrans obligatoires (`step 0..9` + intro), aucun bouton *Passer / Skip* | Bon | Conforme |
| `MaintenanceScreen` | `src/screens/AuthAndOnboarding.tsx` | Auto si `state.maintenance.enabled` | Oui | OK | Stable | Bon | Conforme |
| `LayoutShell` | `src/components/LayoutShell.tsx` | Shell principal | Oui | Bannière offline présente | **Manque gestion bouton Retour Android** (`@capacitor/app` absent) ; header + bottom nav fixe (`z-40`) | Bon (`md:hidden` nav bas + sidebar desktop) | Conforme |
| `ResponsiveModal` / `ModalContainer` | `src/components/ResponsiveModal.tsx`, `MindoraComponents.tsx` | Modales transverses | Oui | OK | Écoute uniquement `Escape`, **jamais le Back button matériel Android** | Bon (bottom-sheet mobile -> modal desktop) | Conforme |

### 1.2 Écrans Étudiants Principaux (`src/screens/`)

| Écran | Fichier | Route | APK | Offline | Stabilité & Bugs observés | Responsive `360–1024px` | Design System |
|---|---|---|---|---|---|---|---|
| `HomeView` | `src/screens/HomeView.tsx` | `/home` | Oui | Lecture cache local uniquement (`localStorage`) | Stable ; affiche données vides si boot offline | Bon (grille responsive, `ReadinessRing`) | Conforme |
| `StudySessionFocusView` | `src/screens/StudySessionFocusView.tsx` | `/session/:id` | Oui | **Non** (`PATCH /api/sessions/:id` échoue sans queue) | Timer `setInterval` dérive quand l'app Android passe en arrière-plan (doze/pause WebView) ; pas de KeepAwake | Bon | Conforme |
| `AiTutorView` | `src/screens/AiTutorView.tsx` | `/ai` | Oui | **Non** (cache historique lecture seule, envoi impossible) | **Bugs mobiles** : Web Speech API (`SpeechRecognition`/`speechSynthesis`) instable/inopérante dans Android WebView ; partage génère URL `window.location.origin` (`https://localhost/...`) ; `MODEL_NAME = "gemini-4-hydrogen"` suspect | Bon (toolbar scrollable horizontalement) | Conforme (`ChatWidgets`, `ChatSkeleton`) |
| `SharedChatView` | `src/screens/AiTutorView.tsx` | `/shared/:shareId` | Oui (si route hash) | Non | Lien inutilisable si généré depuis APK (`https://localhost`) | Bon | Conforme |
| `PlannerListView` | `src/screens/PlannerViews.tsx` | `/planner` | Oui | Lecture cache uniquement ; suppression impossible | Stable | Bon | Conforme |
| `PlannerCreateView` | `src/screens/PlannerViews.tsx` | `/planner/create` | Oui | Non | Validation dates basique ; pas de sauvegarde brouillon | Bon | Conforme |
| `PlannerDetailView` | `src/screens/PlannerViews.tsx` | `/planner/detail/:id` | Oui | Lecture cache uniquement | Stable | Bon | Conforme |
| `LearnHubView` | `src/screens/LearnAndPapersViews.tsx` | `/learn` | Oui | Lecture partielle | Stable (hub de navigation vers Annales, Docs, Flashcards, Examens, Quiz) | Bon | Conforme |
| `PastPapersView` | `src/screens/LearnAndPapersViews.tsx` | `/past-papers` | Oui | **Faux offline** : le toggle offline appelle seulement l'API sans télécharger le PDF dans le filesystem natif (`@capacitor/filesystem` absent) | **Bug PDF APK** : prévisualisation `<iframe src={fileUrl}>` (`LearnAndPapersViews.tsx:915`) échoue fréquemment dans Android WebView | Bon | Conforme |
| `DocumentsView` | `src/screens/LearnAndPapersViews.tsx` | `/documents` | Oui | Non | Même problème d'`<iframe>` PDF (`LearnAndPapersViews.tsx:1201`) et `<input type="file">` sans plugin natif dédié | Bon | Conforme |
| `ContributeDocumentView` | `src/screens/LearnAndPapersViews.tsx` | `/contribute`, `/documents/contribute` | Oui | Non | Upload multipart 10 Mo ; pas de compresseur/scanner caméra natif | Bon | Conforme |
| `ContributionDetailView` | `src/screens/LearnAndPapersViews.tsx` | `/contribute/:docId` | Oui | Non | Prévisualisation PDF via `<iframe>` problématique sur Android | Bon | Conforme |
| `QuizGeneratorView` | `src/screens/LearnAndPapersViews.tsx` | `/quiz`, `/quiz/generate` | Oui | Non | Dépend du backend (`POST /api/quiz/generate`), pas de persistance locale d'historique de quiz rapide | Bon | Conforme |
| `FlashcardsListView` | `src/screens/FlashcardsViews.tsx` | `/flashcards` | Oui | Lecture cache uniquement (création deck échoue offline) | **Manques** : aucune suppression ni édition de deck existant ; pas d'import/export Anki/CSV | Bon | Conforme |
| `FlashcardReviewView` | `src/screens/FlashcardsViews.tsx` | `/flashcards/review/:deckId` | Oui | **Non** (notation SM-2 échoue offline sans queue) | **Bugs UI/UX** : faces `inset-0` en hauteur fixe `min-h-[280px]` coupent les textes longs ; aucun swipe tactile, pas de TTS, pas de mode écriture/QCM ; `addCard` ferme la modale sans `await` (`FlashcardsViews.tsx`) | Moyen (carte 3D serrée sur 360px) | Partiel (custom CSS flip) |
| `MockExamsListView` | `src/screens/MockExamViews.tsx` | `/mock-exams` | Oui | Lecture cache | Stable | Bon | Conforme |
| `CreateMockExamView` | `src/screens/MockExamViews.tsx` | `/mock-exams/create` | Oui | Non | Stable (moteur déterministe + option IA) | Bon | Conforme |
| `TakeMockExamView` | `src/screens/MockExamViews.tsx` | `/mock-exams/take/:id` | Oui | **Non** (chaque réponse appelle `PATCH`) | **Bug React critique (`MockExamViews.tsx:289-292`)** : appelle `submitMockExam` et `navigate` **à l'intérieur du callback updater `setSecondsLeft(...)`** (anti-pattern React 19 causant warnings/double soumission) ; timer figé en arrière-plan | Bon | Conforme |
| `MockExamResultsView` | `src/screens/MockExamViews.tsx` | `/mock-exams/results/:id` | Oui | Lecture cache | Stable | Bon | Conforme |

### 1.3 Écrans Sociaux, Gamification & Compte (`src/screens/`)

| Écran | Fichier | Route | APK | Offline | Stabilité & Bugs observés | Responsive `360–1024px` | Design System |
|---|---|---|---|---|---|---|---|
| `StudyGroupsView` | `src/screens/StudyGroupsViews.tsx` | `/groups` | Oui | Non | Liens d'invitation génèrent `window.location.origin` (`https://localhost/...`, l.`899`) ; `StudyGroupsViews.tsx:709` ouvre WS sans garde forte si `groupId` absent | Bon | Conforme |
| `GroupChatView` | `src/screens/StudyGroupsViews.tsx` | `/groups/:id` | Oui | Non | **Bugs mobiles** : WebSocket sans reconnexion auto ni backoff ; actions message cachées par `group-hover:opacity-100` (inaccessibles au toucher sur mobile) | Moyen (`group-hover` tactile) | Conforme |
| `GroupDetailInfoView` | `src/screens/StudyGroupsViews.tsx` | `/groups/:id/info` | Oui | Non | Stable | Bon | Conforme |
| `MessagesHubView` | `src/screens/MessagesViews.tsx` | `/messages` | Oui | Non | Stable | Bon | Conforme |
| `DmChatView` | `src/screens/MessagesViews.tsx` | `/messages/:id` | Oui | Non | Même manque de reconnexion WS automatique et actions au survol | Moyen | Conforme |
| `AchievementsView` | `src/screens/GamificationViews.tsx` | `/achievements` | Oui | Lecture cache | Stable | Bon | Conforme |
| `BattlesListView` | `src/screens/GamificationViews.tsx` | `/battles` | Oui | Non | Stable | Bon | Conforme |
| `BattleArenaView` | `src/screens/GamificationViews.tsx` | `/battles/:id` | Oui | Non | WS sans reconnexion auto si perte brève 3G/4G pendant un duel | Bon | Conforme |
| `LeaderboardView` | `src/screens/GamificationViews.tsx` | `/leaderboard` | Oui | Non | Stable | Bon | Conforme |
| `SubscriptionsView` | `src/screens/AccountFeatureViews.tsx` | `/subscriptions` | Oui | Non | **Bloquant Play Store** : utilise uniquement `/api/subscriptions/activate-demo` (pas de Google Play Billing Library pour achats in-app numériques sur APK) | Bon | Conforme |
| `NotificationsView` | `src/screens/AccountFeatureViews.tsx` | `/notifications` | Oui | Non | Horodatage des notifications limité au jour (`YYYY-MM-DD`) côté serveur ; pas de deep-link natif sur tap notification push | Bon | Conforme |
| `SupportView` & `TicketDetailView` | `src/screens/AccountFeatureViews.tsx` | `/support`, `/support/:id` | Oui | FAQ/Contacts en fallback | Liens externes (`wa.me`, `mailto:`, `tel:`) utilisent `<a>`/`target="_blank"` sans `@capacitor/browser` ni vérification `AppLauncher` | Bon | Conforme |
| `ProfileView` & `PublicProfileView` & `FollowersModal` | `src/screens/ProfileAndSettingsViews.tsx` | `/profile`, `/users/:id` | Oui | Cache profil uniquement | Stable | Bon | Conforme |
| `EditProfileView` | `src/screens/ProfileAndSettingsViews.tsx` | `/profile/edit` | Oui | Non | Upload avatar/cover via `<input type="file">` (pas de crop/compression ni `@capacitor/camera`) | Bon | Conforme |
| `SettingsView` | `src/screens/ProfileAndSettingsViews.tsx` | `/settings` | Oui | Partiel (thème/langue local) | Enregistrement push appelle `platform: "web"` (`MindoraContext.tsx:3546`) même sur APK Android | Bon | Conforme |
| `ProgressAnalyticsView` | `src/screens/ProfileAndSettingsViews.tsx` | `/progress` | Oui | Cache | Stable | Bon | Conforme |
| `AboutView` & `FeedbackView` | `src/screens/ProfileAndSettingsViews.tsx` | `/about`, `/profile/feedback` | Oui | `About` OK ; `Feedback` non | Liens sociaux `target="_blank"` | Bon | Conforme |

### 1.4 Écrans Administration (`src/screens/Admin*.tsx`)

| Écran | Fichier | Route | APK | Offline | Stabilité & Observations | Responsive | Design System |
|---|---|---|---|---|---|---|---|
| `AdminDashboardView`, `AdminSupportContactsView`, `AdminFaqView`, `AdminAboutView`, `AdminContributionsView`, `AdminContributionDetailView`, `AdminFeedbackView` | `src/screens/AdminPhaseRViews.tsx` | `/admin`, `/admin/support-contacts`, `/admin/faq`, `/admin/about`, `/admin/contributions*`, `/admin/feedback` | Oui (si rôle admin) | Non | `AdminContributionDetailView` (`l.2164`) utilise `<iframe>` pour prévisualiser les PDF (problématique en WebView Android) ; fichier massif (2 682 lignes) | Moyen (tableaux larges à scroller sur 360px) | Conforme |
| `AdminActivityView`, `AdminGroupsControlView`, `AdminMessagesModerationView`, `AdminReportsView`, `AdminUsersListView`, `AdminUserDetailView`, `AdminMetricsView` | `src/screens/AdminControlViews.tsx` | `/admin/activity`, `/admin/groups`, `/admin/messages`, `/admin/reports`, `/admin/users*`, `/admin/metrics` | Oui (si rôle admin) | Non | Stable ; actions rapides denses sur petit écran | Moyen (tableaux) | Conforme |
| `AdminStudyGroupsView` | `src/screens/StudyGroupsViews.tsx` | `/admin/study-groups` | Oui (si rôle admin) | Non | Doublon partiel avec `AdminGroupsControlView` (`/admin/groups` vs `/admin/study-groups`) | Moyen | Conforme |
| `AdminAnalyticsView`, `AdminAnalyticsEventsView` | `src/screens/AdminAnalyticsViews.tsx` | `/admin/analytics*` | Oui (si rôle admin) | Non | Export CSV via lien/download Web (non adapté au stockage scoped Android sans `@capacitor/filesystem`) | Moyen | Conforme |

### 1.5 Site Public Vitrine (`src/site/`)

| Page / Composant | Fichier | Route | APK | Offline | Stabilité & Observations | Responsive | Design System |
|---|---|---|---|---|---|---|---|
| `PublicHomeView` | `src/site/PublicHomeView.tsx` | `/` | **Masqué sur APK** (`renderPublicStandalone()` retourne `null` si `isNativeMobile`) | N/A | Pointe le bouton APK vers `${window.location.origin}/app-release.apk` (`l.76`) qui renvoie `503` tant qu'aucun APK valide n'est placé dans `.build-outputs/` | Bon | Conforme |
| `FeaturesPage`, `PricingPage`, `PublicHelpPage`, `PublicAboutPage`, `ContactPage`, `LegalPage`, `NotFoundPage` | `src/site/PublicPages.tsx` | `/features`, `/pricing`, `/help`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`, `/404` | Masqués sur APK (sauf `/help` & `/about` redirigés vers `SupportView` / `AboutView` une fois authentifié) | N/A | `PublicPages.tsx:933` utilise `window.print()` ; `PublicLayout.tsx:43` mentionne encore « Flutter SDK » dans `ApkUnavailableModal` | Bon | Conforme |

---

## SECTION 2 — CARTOGRAPHIE COMPLÈTE DES API

### 2.1 Bilan global de parité Frontend ↔ Backend

- **Routes définies dans `server.ts`** : **166 endpoints HTTP** + **3 endpoints WebSocket** (total **169**).
- **Routes appelées dans `src/`** : **117 chemins `/api/...`** uniques — **100 % des routes appelées par le frontend existent bien dans `server.ts`** (aucune 404 structurelle sur les appels actifs).
- **Backend FastAPI (`mindora/backend/python_api/`)** : **Inexistant/vide** (aucun `main.py`, aucun endpoint actif ; toute la logique tourne dans `server.ts`).
- **Transport client (`MindoraContext.tsx:390-510`)** :
  - `authFetchRaw` : timeout fixe **`12 000 ms`** via `AbortController`, envoie à la fois `credentials: "include"` (cookie `mindora_sid`) et `Authorization: Bearer <token>`, rafraîchit sur `401` via `refreshAccessTokenSingleFlight()` (`POST /api/auth/refresh`).
  - `apiFetch` : retry automatique sur `GET` uniquement (max 3 tentatives, backoff `250ms`, `500ms`) pour codes `>= 502` — **aucun retry sur timeout (`AbortError`) ni sur `POST`**.
  - `apiFormFetch` : utilisé pour les uploads multipart (`avatar`, `cover`, `media/upload`, `contribute/upload`) avec timeout `12s` également (trop court sur 3G camerounaise pour un PDF de 10 Mo !).

### 2.2 Matrice détaillée des API par domaine

| Domaine | Endpoints principaux (`server.ts`) | Parité Frontend | Mock / Offline | Gestion erreurs & timeouts | Documentation `docs/` |
|---|---|---|---|---|---|
| **Santé & Config** | `GET /api/health`, `/api/v1/health/ready`, `/api/settings/public`, `POST /api/analytics/events`, `GET /app-release.apk` (et 302 `/app.apk`, `/app-debug.apk`) | Oui | Cache `localStorage` partiel | `/app-release.apk` retourne `503` si binaire absent/invalide ; **texte d'erreur mentionne encore Flutter** (`l.5659`) | `APK_DOWNLOAD.md` (à mettre à jour pour Capacitor) |
| **Auth & 2FA** | `POST /api/auth/register`, `/send-otp`, `/verify-otp`, `/login`, `/refresh`, `/2fa/enable`, `/2fa/disable`, `/logout`, `GET /api/auth/me` | Oui | Fallback `enterOfflineMode()` uniquement si cache local présent (sinon workspace vide) | Rate limit login (5 essais / 15 min) en mémoire RAM (perdu au restart) ; **`requireAuth` bloque le cross-origin (`403`) depuis l'APK** | `SECURITY_AUDIT.md`, `E2E_TESTS.md` |
| **Profil & Utilisateurs** | `GET /api/workspace`, `/api/credits/balance`, `/api/progress/me`, `PATCH /api/users/me`, `GET /api/users/me/export`, `DELETE /api/users/me`, `POST /verify-email-change`, `/avatar`, `/cover`, `/custom-subjects*`, `GET /api/users/search`, `/follow` | Oui | Cache workspace en `localStorage` (aucune queue de mutations offline) | Validation magic bytes PNG/JPEG (`server.ts:394`) ; **upload stocké sur disque local éphémère** | Partielle (`E2E_TESTS.md`) |
| **Planner & Sessions** | `POST /api/plans`, `DELETE /api/plans/:id`, `PATCH /api/sessions/:id` | Oui | Lecture cache ; **échec total création/validation séance hors-ligne** | Pas d'édition granulaire d'un plan (`PATCH /api/plans/:id` absent) | `E2E_TESTS.md` |
| **Annales, Docs & Contribute** | `POST /api/past-papers/:id/toggle-download`, `/api/documents`, `/api/contribute/upload`, `GET /api/contribute/my-contributions`, `/api/contribute/:id`, `POST /api/media/upload`, `GET /api/uploads/:filename` | Oui | `toggle-download` est un flag DB distant, **ne met pas en cache le PDF sur le téléphone** | Timeout `12s` bloquant pour upload PDF 10 Mo sur réseau lent ; pas d'annotation page PDF offline | Partielle (`E2E_TESTS.md`) |
| **Flashcards & Quiz** | `POST /api/flashcards/decks`, `POST .../cards`, `DELETE .../cards/:cardId`, `POST .../review`, `POST /api/ai/flashcards`, `POST /api/quiz/generate` | Oui | Aucun cache de révision SM-2 offline ni synchronisation différée | **Routes manquantes** : `DELETE /api/flashcards/decks/:deckId` et `PATCH /api/flashcards/decks/:deckId` absentes ; pas d'historique de quiz persisté | Non documentée en détail |
| **Examens Blancs** | `POST /api/mock-exams`, `PATCH /api/mock-exams/:id/answers`, `POST /api/mock-exams/:id/submit` | Oui | Aucun mode examen hors-ligne | `useAi: false` fonctionne sans clé Gemini ; enregistrement réponse par réponse fragile si micro-coupure | `E2E_TESTS.md` |
| **Tuteur IA** | `POST /api/ai/conversations`, `DELETE .../:id`, `POST .../:id/share`, `DELETE /api/ai/shared/:shareId`, `POST .../import`, `GET /api/ai/shared/:shareId`, `POST /api/ai/chat` | Oui | Historique lu depuis cache ; zéro mode offline | `MODEL_NAME = "gemini-4-hydrogen"` (`server.ts:129`) — **à vérifier impérativement** (si alias interne AI Studio, retourne 500 sur Render) ; erreur `500` si `GEMINI_API_KEY` absente | `E2E_TESTS.md` |
| **Groupes, DM & Social (WS)** | `GET/POST/PATCH/DELETE /api/study-groups*`, `join-by-code`, `promote`, `ban`, `messages*`, `/api/dm/conversations*`, WS `/api/study-groups/:id/ws`, `/api/dm/:id/ws` | Oui | Aucun (messages non envoyés perdus hors-ligne) | **WS sans reconnexion ni heartbeat** ; auth WS passe par query `?token=` | `E2E_TESTS.md` |
| **Gamification & Battles** | `GET /api/achievements`, `/api/users/me/achievements`, `/api/leaderboard`, `GET/POST /api/battles*`, `accept`, `decline`, `submit-answer`, WS `/api/battles/:id/ws` | Oui | Lecture cache achievements | Reconnexion WS absente ; pas de timeout serveur automatique si adversaire abandonne | `E2E_TESTS.md` |
| **Notifications & Push** | `POST /api/notifications/register-device`, `GET/DELETE /api/notifications`, `mark-read`, `read-all`, `GET/PUT /api/notifications/preferences` (+ alias `/prefs`), `POST /dispatch-check` | Oui | Lecture cache | **Critique** : `server/push.ts:93` appelle l'API **FCM Legacy (`fcm.googleapis.com/fcm/send`) arrêtée par Google en juin 2024** ; le frontend enregistre `platform: "web"` sur APK ; `createdAt` au format date `YYYY-MM-DD` casse le tri intra-journalier | `E2E_TESTS.md` |
| **Support, Avis, Contact & Paiements** | `POST /api/support/tickets*`, `/api/subscriptions/activate-demo`, `GET /api/support/contacts`, `/faq`, `/api/about`, `/api/reviews*`, `/api/contact`, `/api/newsletter`, `GET /api/subscriptions/plans/public`, `GET/POST /api/feedback` | Oui | Contacts & FAQ seedés côté client en secours | **`activate-demo` uniquement** : aucun webhook Flutterwave ni vérification Google Play Billing réel | `LAUNCH_PLAYBOOK.md` |
| **Admin & Analytics** | 30+ routes `/api/admin/*` (`overview`, `activity/feed`, `groups*`, `messages*`, `reports*`, `users*`, `metrics`, `analytics/*`, `contributions*`, `support/contacts*`, `faq*`, `about`, `reviews*`, `contact-messages`, `audit-logs`, `feedback*`) | Oui | Aucun | Protégées par `requireAdmin` + journalisées en `auditLogs` ; stockées uniquement en JSON local | `ADMIN_CREDENTIALS.md`, `SECURITY_AUDIT.md` |

---

## SECTION 3 — CARTOGRAPHIE DES FONCTIONNALITÉS (MATRICE DE MATURITÉ)

| Fonctionnalité | Complétude fonctionnelle | Tests (Unit + E2E) | Fallback Hors-Ligne | Qualité UX (Loading / Empty / Error / Mobile) | Verdict |
|---|---|---|---|---|---|
| **Auth (Login / Register / OTP / 2FA)** | **90 %** (manque bouton *Mot de passe oublié* visible et Google Sign-In natif) | API OK (`run_e2e_v2.mjs`), **0 test Playwright UI** | Mode dégradé bloqué si aucun login réussi au préalable | Bonne UX (skeletons, erreurs inline), mais **403 CORS depuis APK sur Render** | **BLOQUÉ PROD** |
| **Onboarding** | **70 %** (complet sur la taxonomie MINESEC/MINESUP, mais rigide : 11 étapes obligatoires, aucun *Passer*) | API PATCH testé ; **0 E2E UI** | **Cassé** : impossible de terminer l'onboarding sans réseau | Animations soignées mais tunnel trop long pour un premier lancement mobile | **À REFONDRE** |
| **Dashboard (`HomeView`)** | **90 %** (readiness, streak, planning du jour, notifications) | **0 test UI** | Lecture dernier cache `localStorage` | `DashboardSkeleton` + `EmptyState` présents ; responsive propre | **BON** |
| **AI Tutor** | **80 %** (RAG documentaire, Socratic, Maths, partage, signalement ; mais `MODEL_NAME = "gemini-4-hydrogen"`, voix Web Speech cassée sur Android) | API testée (`500` sans clé) ; **0 test UI** | Lecture seule dernier cache ; zéro message en attente | `ChatSkeleton`, `ChatWidgets` soignés ; partage génère URL `localhost` sur APK | **MAJEUR** |
| **Planner** | **85 %** (génération auto, sessions focus, progression ; manque édition plan et rappels locaux natifs) | API OK ; **0 test UI** | Lecture cache ; validation séance bloquée offline | `PlannerSkeleton` + `EmptyState` OK ; timer focus figé en background | **MAJEUR** |
| **Flashcards** | **55 %** (SM-2 fonctionne, mais **pas de suppression/édition de deck**, **pas de swipe**, **pas de TTS**, **pas de mode QCM/écriture**, texte long coupé par `inset-0` sur `min-h-[280px]`, modal `addCard` sans `await`) | API basique ; **0 test unit SM-2 dédié / 0 UI** | **Non** (révisions SM-2 échouent sans réseau) | UX jugée « trop statique » et frustrante au toucher mobile | **CHANTIER PRIORITAIRE** |
| **Mock Exams** | **75 %** (création IA + déterministe, résultats détaillés ; mais **bug `setSecondsLeft` déclenchant `submitMockExam` + `navigate` dans l'updater** et timer non background-safe) | API OK ; **0 test UI** | **Non** (réponses envoyées question par question en réseau) | Bilan visuel propre mais instable en cas de coupure réseau ou changement d'app | **MAJEUR** |
| **Past Papers & Documents** | **65 %** (catalogue riche, filtres, contributions modérées ; mais **bouton offline factice** sans vrai téléchargement local et **`<iframe>` PDF cassé dans Android WebView**) | Contribute API OK ; **0 test UI** | **Factice** (métadonnées uniquement, zéro PDF hors-ligne) | `LearnSkeleton` + `EmptyState` OK, lecture PDF inutilisable sur beaucoup d'Android | **CRITIQUE MOBILE** |
| **Social (Groupes, DM, Follow, Battles)** | **75 %** (temps réel WS complet côté serveur, modération admin ; mais **zéro reconnexion WS**, liens `localhost`, actions messages cachées par `group-hover`, **push FCM cassé**) | API + WS testés (`run_e2e_v2.mjs`) ; **0 test UI** | **Non** | `GroupsSkeleton`, `DmSkeleton` présents ; mauvaise ergonomie tactile (`group-hover`) | **MAJEUR** |
| **Profil & Settings** | **85 %** (profil complet Instagram/LinkedIn-like, export RGPD, suppression compte, 2FA, avatars/covers ; manque caméra/crop natif) | API OK ; **0 test UI** | Préférences langue/thème OK ; reste online | Propre, lisible ; `register-device` envoie `platform: "web"` sur APK | **BON (ajustements)** |
| **Notifications** | **60 %** (centre de notifs + quiet hours + préférences riches ; mais **FCM legacy arrêté par Google**, pas de `@capacitor/push-notifications`, pas de deep-link, dates sans heure `YYYY-MM-DD`) | API + `dev-push.log` testés ; **0 push réel Android** | Lecture cache | Visuel clair mais **aucune notification push réelle n'arrivera sur Android** | **CRITIQUE MOBILE** |
| **Payments / Abonnements** | **25 %** (`activate-demo` uniquement ; **aucune intégration Google Play Billing ni Flutterwave réel**) | **0 test paiement réel** | Non | Interface de plans claire, mais **rejet Play Store garanti** si abonnement vendu sans Play Billing | **BLOQUANT PLAY STORE** |

---

## SECTION 4 — AUDIT MOBILE / CAPACITOR 6.2.4 / ANDROID PLAY STORE

### 4.1 Plugins Capacitor : Inventaire critique

Dans `package.json` et `android/app/src/main/assets/capacitor.plugins.json` :
- **Présents uniquement** : `@capacitor/core`, `@capacitor/android`, `@capacitor/cli`, `@capacitor/assets`, `@capacitor/splash-screen`.
- **Absents critiques** :
  1. `@capacitor/app` → **Aucun intercepteur `App.addListener('backButton', ...)`** (le bouton Retour Android ferme l'application ou ignore les modales ouvertes).
  2. `@capacitor/preferences` → `src/utils/authStorage.ts` tente d'y accéder via `window.Capacitor.Plugins.Preferences` mais le plugin **n'est pas installé** → fallback silencieux sur `localStorage` WebView (volatil si Android purge le cache WebView).
  3. `@capacitor/network` → Détection réseau repose uniquement sur `navigator.onLine` (souvent faux positif sous Wi-Fi captif / tunnel Android).
  4. `@capacitor/filesystem` & `@capacitor/share` → Nécessaires pour télécharger et ouvrir/partager les PDF d'annales hors-ligne sans `<iframe>`.
  5. `@capacitor/browser` → Indispensable pour ouvrir WhatsApp, FAQ externe, CGU ou liens de partage hors du WebView sans `target="_blank"`.
  6. `@capacitor/push-notifications` & `@capacitor/local-notifications` → Indispensables pour récupérer un vrai token FCM Android et planifier des rappels d'étude hors-ligne.
  7. `@capacitor/status-bar`, `@capacitor/keyboard`, `@capacitor/haptics` → Gestion propre des encoches/barres système, remontée du clavier dans les chats, et retours tactiles fiables.

### 4.2 Configuration native Android (`android/`)

| Fichier | Constat exact | Risque / Impact Play Store |
|---|---|---|
| `android/variables.gradle` | `minSdkVersion = 24`, **`compileSdkVersion = 34`**, **`targetSdkVersion = 34`** | **BLOQUANT PLAY STORE** : Google Play exige désormais **`targetSdkVersion >= 35` (Android 15)** pour toute nouvelle application ou mise à jour. |
| `android/app/build.gradle` | `versionCode 1`, `versionName "1.0.0"`, `minifyEnabled false`, **aucun bloc `signingConfigs { release { ... } }`** dans Gradle (la signature repose uniquement sur `apksigner` en CI), **`google-services.json` absent** (`logger.info("google-services.json not found...")`) | Impossibilité de build AAB signé en local directement via `./gradlew bundleRelease` ; push FCM inactif ; `minifyEnabled false` expose le bytecode et alourdit l'APK. |
| `android/app/src/main/res/values/styles.xml` | `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen"><item name="android:background">@drawable/splash</item></style>` | **Splash Screen cassé sur Android 12+ (API 31+)** : `Theme.SplashScreen` ignore `android:background` sur Android 12–15 et exige `windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon` et `postSplashScreenTheme`. Explique le « splash screen absent » signalé par l'utilisateur. |
| `src/App.tsx:391-397` | `setTimeout(() => SplashScreen.hide(), 1500)` aveugle | Masque le splash après 1,5 s même si le workspace charge encore, ou bloque inutilement 1,5 s quand le cache est déjà prêt. |
| `android/app/src/main/java/com/mindora/app/MainActivity.java` | Demande en rafale **4 permissions sensibles (`CAMERA`, `RECORD_AUDIO`, `POST_NOTIFICATIONS`, `READ_MEDIA_IMAGES`) dès `onCreate`** au tout premier lancement (`l.25-58`) | **Mauvaise pratique Google Play / UX** : provoque 4 popups système agressives avant même d'avoir vu l'écran de bienvenue, augmentant le taux de refus définitif et le risque de rejet Play Policy (permission contextuelle recommandée). |
| `android/app/src/main/AndroidManifest.xml` | Déclare `READ_MEDIA_IMAGES` (autorisé seulement si justifié, sinon Play Store demande un *Media Permissions Declaration Form* ou le Android Photo Picker), `launchMode="singleTask"`, `FileProvider` OK. **Aucun `intent-filter` Deep Link (`https://mindora.dev/...` / `mindora://`)**. | Risque de blocage Play Console sur `READ_MEDIA_IMAGES` ; liens partagés (`https://mindora.dev/shared/...`, `inviteCode`) n'ouvrent pas l'app native. |
| `android/app/src/main/res/` | Icônes adaptatives présentes (`36..192px`) + `drawable-port/land-(night)-splash` présents | Conformes visuellement mais non affichés correctement sous Android 12+ à cause de `styles.xml`. |
| `.build-outputs/` vs `android/app/src/main/assets/public/` | `.build-outputs/app-release.apk` (`2,2 Mo`) et `app-debug.apk` (`19 Mo`) **ne contiennent pas `assets/public/index.html`** ; `.github/workflows/android-release.yml` cible encore `android-34` | L'APK téléchargé depuis `.build-outputs/` est désynchronisé du build web Capacitor courant (`3,2 Mo`). |

### 4.3 Fuites de contexte Web dans l'APK

- **`window.location.origin` dans l'APK** vaut `https://localhost` :
  - `src/screens/StudyGroupsViews.tsx:899` génère des liens d'invitation `https://localhost/...` impossibles à ouvrir par un camarade.
  - `src/screens/AiTutorView.tsx:757` génère des liens de partage IA `https://localhost/#/shared/...`.
- **`<iframe>` PDF (`LearnAndPapersViews.tsx:915,1201`, `AdminPhaseRViews.tsx:2164`)** : l'Android System WebView ne dispose pas de visionneuse PDF intégrée par défaut (provoque cadre vide ou téléchargement silencieux).
- **`target="_blank"` / `window.open` / `window.print()`** (`PublicPages.tsx:933`, liens support/sociaux) : comportement erratique dans WebView sans `@capacitor/browser`.
- **Web Speech API (`AiTutorView.tsx`)** : `SpeechRecognition` et `speechSynthesis` échouent sur de nombreux terminaux Android en WebView.

---

## SECTION 5 — AUDIT ROBUSTESSE, SÉCURITÉ & PERFORMANCE

| Domaine | Constat vérifié | Criticité |
|---|---|---|
| **CORS & Contrôle Origin `server.ts`** | Aucun header `Access-Control-Allow-Origin` ni gestion `OPTIONS` dans `server.ts` ; `requireAuth` (`l.284-302`) rejette `https://localhost` → `https://mindora-w3jv.onrender.com` avec **`403 Cross-origin request rejected.`**. | **CRITIQUE** |
| **Base de données JSON sur Render (`server/db.ts`)** | Persistance écrite de façon synchrone (`fs.writeFileSync`) dans `.data/mindora-db.json`. Sur Render (système de fichiers éphémère en offre standard/free), **chaque redéploiement ou redémarrage de conteneur efface TOUS les utilisateurs, groupes, messages, examens et fichiers `.data/uploads/`**. De plus, risque de corruption sous charge concurrente. | **CRITIQUE** |
| **Cold Start Render Free (`30–60s`) vs Client (`12s`)** | `authFetchRaw` (`MindoraContext.tsx:410`) coupe toute requête après `12 000 ms`, sans *wake-up ping* au démarrage ni message UX explicite de réveil serveur, ni backoff sur `POST`. | **CRITIQUE** |
| **Notifications Push FCM (`server/push.ts:93`)** | Appelle `https://fcm.googleapis.com/fcm/send` (Legacy Server Key) **supprimé par Google depuis juin 2024**. Doit être migré vers **FCM HTTP v1** (`OAuth2 Service Account` + `FCM_PROJECT_ID`). | **CRITIQUE** |
| **Modèle IA `MODEL_NAME` (`server.ts:129`)** | `const MODEL_NAME = "gemini-4-hydrogen";` — si déployé hors proxy interne avec une clé Gemini API standard sur Render, le SDK `@google/genai` risque de renvoyer `404/400 Model not found` (prévoir variable env `AI_DEFAULT_MODEL` avec défaut `gemini-2.5-flash`). | **CRITIQUE** |
| **Sécurité Auth & Rate Limit** | JWT/sessions signés ou opaques persistés en DB JSON, cookies `HttpOnly; SameSite=None; Secure; Partitioned`, validation magic bytes uploads, rate-limit login (en RAM uniquement — contournable après redémarrage ou multi-instance). | **MAJEUR** |
| **WebSockets (`server.ts:6120+` & `src/screens/`)** | Passage du token en query string (`?token=...` — visible dans logs proxy Render). Côté client (`GroupChatView`, `DmChatView`, `BattleArenaView`), **zéro reconnexion automatique**, zéro heartbeat ping/pong, zéro resynchronisation des messages manqués. | **MAJEUR** |
| **Timers & Cycles de vie React** | `TakeMockExamView` (`MockExamViews.tsx:289-292`) appelle `submitMockExam()` et `navigate()` dans le state updater `setSecondsLeft(...)`. `StudySessionFocusView` et `TakeMockExamView` incrémentent/décrémentent par ticks de 1000 ms sans horodatage `Date.now()` → se figent si l'APK passe en arrière-plan. | **MAJEUR** |
| **ErrorBoundary & Observabilité** | `MindoraErrorBoundary` (`src/utils/sentry.tsx`) et `server/sentry.ts` sont bien branchés, mais inactifs tant que `VITE_SENTRY_DSN` et `SENTRY_DSN` sont vides ; aucun crash reporter natif Android (Firebase Crashlytics) pour les crashes natifs/WebView. | **MINEUR / INFRA** |
| **Couverture de Tests E2E** | `/tests/e2e/` est **vide** ; `scripts/run_e2e_v2.mjs` valide uniquement l'API Node en local, **aucun test automatisé ne vérifie le rendu UI mobile (`360px`), les écrans React ou l'APK Capacitor**. | **MAJEUR** |

---

## SECTION 6 — TABLEAU RÉCAPITULATIF DES PROBLÈMES

| ID | Gravité | Composant / Fichier | Description précise du problème |
|---|---|---|---|
| **AUD-C01** | **CRITIQUE** | `server.ts:283-302` | Absence totale de CORS + rejet CSRF `403 Cross-origin request rejected.` dès que l'APK (`https://localhost`) appelle l'API Render (`https://mindora-w3jv.onrender.com`). |
| **AUD-C02** | **CRITIQUE** | `server/db.ts`, `server.ts` | Stockage en fichier JSON local `.data/mindora-db.json` et uploads locaux : perte totale des données à chaque redéploiement Render + non-scalable. |
| **AUD-C03** | **CRITIQUE** | `package.json`, `LayoutShell.tsx`, `ResponsiveModal.tsx` | `@capacitor/app` absent : le bouton Retour matériel Android ferme l'app au lieu de fermer les modales ou remonter l'historique. |
| **AUD-C04** | **CRITIQUE** | `android/.../styles.xml`, `src/App.tsx:391` | Splash Screen Android 12+ (API 31+) cassé (`android:background` ignoré par `Theme.SplashScreen`) + masquage fixe à 1500 ms. |
| **AUD-C05** | **CRITIQUE** | `android/variables.gradle`, `android/app/build.gradle` | `targetSdkVersion = 34` (Play Store exige **35**), `minifyEnabled false`, aucune configuration Gradle de signature release, `versionCode 1` figé. |
| **AUD-C06** | **CRITIQUE** | `AccountFeatureViews.tsx`, `server.ts:4480` | Paiements uniquement en mode démo (`/api/subscriptions/activate-demo`) : rejet Play Store assuré pour vente de contenu numérique sans Google Play Billing. |
| **AUD-C07** | **CRITIQUE** | `server/push.ts:93`, `package.json`, `MindoraContext.tsx:3546` | Push FCM utilise l'API Legacy Google arrêtée (06/2024), `@capacitor/push-notifications` absent, `google-services.json` absent, frontend enregistre `platform: "web"`. |
| **AUD-C08** | **CRITIQUE** | `MindoraContext.tsx:410` | Timeout `12 000 ms` trop court pour le cold start Render Free (`30–60s`), sans *warm-up* ni feedback de réveil serveur. |
| **AUD-C09** | **CRITIQUE** | `server.ts:129` | `MODEL_NAME = "gemini-4-hydrogen"` non configurable par env ; risque d'erreur `500` sur Render avec une clé Gemini API publique standard. |
| **AUD-C10** | **CRITIQUE** | `LearnAndPapersViews.tsx:915,1201`, `AdminPhaseRViews.tsx:2164` | Visionneuse PDF via `<iframe>` inopérante sur Android WebView + bouton « hors-ligne » des annales factice (zéro téléchargement local `@capacitor/filesystem`). |
| **AUD-M01** | **MAJEUR** | `MindoraContext.tsx:279-281`, `AuthAndOnboarding.tsx` | Au premier lancement APK, `/` est redirigé vers `/login` (sautant `WelcomeScreen`) ; Onboarding de 11 étapes impossible à passer (`Skip`) et bloqué hors-ligne. |
| **AUD-M02** | **MAJEUR** | `FlashcardsViews.tsx`, `server.ts:2252-2360` | Flashcards trop statiques : pas de swipe tactile, texte long coupé par `inset-0` + `min-h-[280px]`, pas de TTS, pas de mode QCM/écriture, pas de suppression/édition de deck, `addCard` ferme sans `await`, zéro review SM-2 offline. |
| **AUD-M03** | **MAJEUR** | `MockExamViews.tsx:289-292`, `StudySessionFocusView.tsx` | `submitMockExam` + `navigate` appelés dans `setSecondsLeft` updater ; timers dérivent/s'arrêtent lorsque l'app Android passe en arrière-plan. |
| **AUD-M04** | **MAJEUR** | `StudyGroupsViews.tsx`, `MessagesViews.tsx`, `GamificationViews.tsx` | WebSockets sans reconnexion auto ni heartbeat ; `group-hover:opacity-100` masque les actions sur écran tactile ; `GroupChatView` connecte WS avant vérification complète. |
| **AUD-M05** | **MAJEUR** | `StudyGroupsViews.tsx:899`, `AiTutorView.tsx:757` | Liens partagés générés avec `window.location.origin` (`https://localhost/...` dans l'APK) au lieu de `https://mindora.dev`. |
| **AUD-M06** | **MAJEUR** | `MainActivity.java:25-58`, `AndroidManifest.xml` | Demande intrusive des 4 permissions dès `onCreate` ; déclaration `READ_MEDIA_IMAGES` risquée à la validation Play Console ; aucun Deep Link `intent-filter`. |
| **AUD-M07** | **MAJEUR** | `AiTutorView.tsx` | Reconnaissance/synthèse vocale basée sur Web Speech API (instable/absente sur WebView Android). |
| **AUD-M08** | **MAJEUR** | `src/utils/authStorage.ts`, `MindoraContext.tsx` | `@capacitor/preferences` et `@capacitor/network` non installés ; aucune file d'attente offline (Outbox) pour synchroniser révisions/séances à la reconnexion. |
| **AUD-M09** | **MAJEUR** | `.build-outputs/`, `server.ts:366,5659`, `PublicLayout.tsx:43` | `.build-outputs/*.apk` obsolètes sans bundle `assets/public/` ; messages serveur & modale site citent encore `Flutter SDK`. |
| **AUD-M10** | **MAJEUR** | `tests/e2e/` | Dossier Playwright vide (`0` test E2E UI mobile/desktop automatisé). |
| **AUD-m01** | **MINEUR** | `server.ts` (notifications) | `createdAt` stocké en `YYYY-MM-DD` (pas d'heure exacte pour trier ou afficher « il y a 5 min »). |
| **AUD-m02** | **MINEUR** | `PublicPages.tsx:933`, `SupportView` | Usage de `window.print()` et liens externes `target="_blank"` au lieu de `@capacitor/browser` / partage natif. |
| **AUD-m03** | **MINEUR** | `AdminControlViews.tsx`, `StudyGroupsViews.tsx` | Doublon partiel entre `/admin/groups` (`AdminGroupsControlView`) et `/admin/study-groups` (`AdminStudyGroupsView`). |
| **AUD-m04** | **MINEUR** | `AdminPhaseRViews.tsx` (2 682 L), `ProfileAndSettingsViews.tsx` (3 021 L), `MindoraContext.tsx` (4 873 L) | Fichiers monolithiques difficiles à maintenir et optimisables en découpage modulaire. |
| **AUD-Q01** | **MANQUANT** | Mobile natif | Écran *Mot de passe oublié*, Deep Linking (`mindora.dev` / App Links), Firebase Crashlytics, raccourcis clavier/swipe flashcards, vraie intégration Google Play Billing. |

---

## SECTION 7 — PLAN DE BATAILLE : CHANTIERS PRIORISÉS

### CHANTIER 1 — Déblocage Critique Backend Render, CORS/APK & Persistance
- **Priorité** : **P0 (Urgent — Bloque 100 % des tests APK réels)**
- **Effort estimé** : **3 à 5 jours**
- **Objectif** : Rendre le backend fiable en production Render depuis l'APK Capacitor (`https://localhost`), corriger la perte de données, le modèle Gemini et le cold start.
- **Fichiers impactés** :
  - `server.ts`, `server/db.ts`, `server/push.ts`, `.env.example`, `src/store/MindoraContext.tsx`, `src/utils/apiBase.ts`
- **Sous-tâches** :
  1. Ajouter un middleware CORS explicite dans `server.ts` autorisant `ALLOWED_ORIGINS` + `https://localhost`, `capacitor://localhost`, `http://localhost` (avec `Access-Control-Allow-Credentials: true`, headers `Authorization, Content-Type, X-Requested-With`, réponse `204` sur `OPTIONS`).
  2. Adapter le contrôle CSRF `requireAuth` (`server.ts:283-302`) pour autoriser les origines Capacitor (`https://localhost`, `capacitor://localhost`) lorsque le header `Authorization: Bearer` est présent.
  3. Migrer la persistance critique de `.data/mindora-db.json` vers **PostgreSQL** (ex: `DATABASE_URL` déjà prévu dans `.env.example`) ou disque persistant Render + stockage objet S3/R2 pour `.data/uploads/`.
  4. Paramétrer `MODEL_NAME` via `process.env.AI_DEFAULT_MODEL || "gemini-2.5-flash"` dans `server.ts:129`.
  5. Migrer `server/push.ts` de l'API FCM Legacy vers **FCM HTTP v1** (compte de service Google OAuth2).
  6. Augmenter le timeout de `authFetchRaw` (`MindoraContext.tsx:410`) pour supporter le réveil Render (ex: `25s` sur requêtes standards, `45s` sur uploads/IA, plus un ping `/api/health` non-bloquant au démarrage app avec bannière « Connexion au serveur en cours… »).
- **Critères de validation** : Depuis l'APK connecté à Render, inscription + login + création deck + upload PDF + IA chat + notification push HTTP v1 réussissent sans `403` ni timeout après redémarrage Render.

### CHANTIER 2 — Socle Natif Android Play Store & Capacitor (Back, Splash, SDK 35, Signing)
- **Priorité** : **P0 (Urgent — Requis par l'utilisateur et par Google Play)**
- **Effort estimé** : **2 à 3 jours**
- **Objectif** : Transformer la WebView encapsulée en véritable app Android conforme Play Store 2025/2026.
- **Fichiers impactés** :
  - `package.json`, `capacitor.config.ts`, `src/App.tsx`, `src/components/LayoutShell.tsx`, `src/components/ResponsiveModal.tsx`, `src/utils/authStorage.ts`
  - `android/variables.gradle`, `android/app/build.gradle`, `android/app/src/main/res/values/styles.xml`, `android/app/src/main/java/com/mindora/app/MainActivity.java`, `android/app/src/main/AndroidManifest.xml`, `.github/workflows/android-release.yml`
- **Sous-tâches** :
  1. Installer `@capacitor/app`, `@capacitor/preferences`, `@capacitor/network`, `@capacitor/status-bar`, `@capacitor/keyboard`, `@capacitor/browser`, `@capacitor/haptics`, `@capacitor/push-notifications`.
  2. Implémenter un gestionnaire centralisé du bouton **Retour matériel Android** (`App.addListener("backButton")`) : ferme la modale/drawer ouvert en priorité → revient dans l'historique interne → double-appui pour quitter uniquement sur `/home` ou `/login`.
  3. Corriger `styles.xml` (`AppTheme.NoActionBarLaunch`) avec `windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon`, `postSplashScreenTheme` pour **Android 12+** et déclencher `SplashScreen.hide()` uniquement une fois l'hydratation initiale terminée (`!isLoadingWorkspace`).
  4. Passer `compileSdkVersion = 35` et `targetSdkVersion = 35` dans `android/variables.gradle` et `.github/workflows/android-release.yml` (`platforms;android-35`, `build-tools;35.0.0`) ; activer `minifyEnabled true` + `shrinkResources true` avec règles Proguard vérifiées ; configurer `signingConfigs.release` par variables d'env + incrément automatique de `versionCode`.
  5. Supprimer la demande groupée des 4 permissions dans `MainActivity.java` ; demander `POST_NOTIFICATIONS` à la volée après l'onboarding et `CAMERA`/`AUDIO` au clic sur la fonctionnalité ; remplacer `READ_MEDIA_IMAGES` par le Photo Picker Android si possible.
  6. Brancher `@capacitor/push-notifications` dans `MindoraContext.tsx` pour enregistrer le vrai token FCM avec `platform: "android"`.
  7. Corriger `MindoraContext.tsx:280` pour ouvrir `/welcome` (`WelcomeScreen`) au premier lancement natif au lieu de `/login`.
- **Critères de validation** : Splash visible sur Android 12–15, bouton retour ferme modales et remonte les écrans, token stocké dans `Preferences`, `./gradlew bundleRelease` produit un AAB `targetSdk 35` signé sans erreur.

### CHANTIER 3 — Mode Hors-Ligne Réel, Lecture PDF Native & Flux Mobile
- **Priorité** : **P1 (Critique UX terrain)**
- **Effort estimé** : **3 à 4 jours**
- **Objectif** : Permettre aux étudiants à faible connectivité d'utiliser Annales, Flashcards, Planner et Onboarding sans coupure ni écran cassé.
- **Fichiers impactés** :
  - `src/store/MindoraContext.tsx`, `src/screens/LearnAndPapersViews.tsx`, `src/screens/AuthAndOnboarding.tsx`, `src/screens/StudyGroupsViews.tsx`, `src/screens/AiTutorView.tsx`, `src/site/PublicLayout.tsx`, `server.ts`
- **Sous-tâches** :
  1. Installer `@capacitor/filesystem` et `@capacitor/share` (ou `pdfjs-dist` côté client) : remplacer les `<iframe>` PDF par une visionneuse canvas (`pdfjs-dist`) + téléchargement réel dans le répertoire `Directory.Data` pour les annales marquées « Hors-ligne ».
  2. Implémenter une file de synchronisation offline (Outbox en `Preferences` / IndexedDB) pour les actions clés : validation de séance Planner, révision SM-2 Flashcards, brouillon d'examen ; sync automatique au retour réseau (`@capacitor/network`).
  3. Rendre `OnboardingWizardScreen` complétable avec bouton **Passer** sur étapes optionnelles et sauvegarde différée en mode offline.
  4. Créer un helper `getShareBaseUrl()` retournant `https://mindora.dev` quand `isCapacitorNative()` est vrai (fini les URLs `https://localhost/...` dans `StudyGroupsViews` et `AiTutorView`).
  5. Remplacer les liens externes `target="_blank"` et `ApkUnavailableModal` (« Flutter SDK » → « Capacitor Android ») et retirer/régénérer les `.build-outputs/*.apk` obsolètes.
- **Critères de validation** : En mode avion sur téléphone Android, l'étudiant ouvre une annale téléchargée, révise ses flashcards SM-2 et termine une séance ; au retour réseau, les stats se synchronisent.

### CHANTIER 4 — Refonte Interactive des Flashcards, Quiz & Examens Blancs
- **Priorité** : **P1 (Cœur pédagogique)**
- **Effort estimé** : **3 jours**
- **Objectif** : Transformer les flashcards « trop statiques » en expérience d'apprentissage tactile fluide et corriger le bug timer des examens blancs.
- **Fichiers impactés** :
  - `src/screens/FlashcardsViews.tsx`, `src/screens/MockExamViews.tsx`, `src/screens/StudySessionFocusView.tsx`, `src/screens/LearnAndPapersViews.tsx`, `server.ts`, `src/index.css`
- **Sous-tâches** :
  1. Ajouter `PATCH /api/flashcards/decks/:deckId`, `DELETE /api/flashcards/decks/:deckId` et `PATCH /api/flashcards/decks/:deckId/cards/:cardId` dans `server.ts`.
  2. Refondre `FlashcardReviewView` : hauteur auto scrollable sur les cartes (fini le clipping `inset-0`), gestes **swipe** droite/gauche (`framer-motion` drag), raccourcis audio TTS (fallback natif Android TTS), modes **Retourner / QCM rapide / Saisie active**, progression animée et `await` propre sur `addCard`.
  3. Corriger `TakeMockExamView` (`MockExamViews.tsx:289-292`) : déplacer `submitMockExam` + `navigate` dans un `useEffect` dédié hors du setter `setSecondsLeft`.
  4. Passer tous les timers (`TakeMockExamView`, `StudySessionFocusView`) sur un calcul basé sur horodatage (`endTimestamp - Date.now()`) afin qu'ils restent exacts après mise en veille ou changement d'application.
- **Critères de validation** : Deck éditable/supprimable, swipe fluide à 60 fps sur mobile 360px sans texte tronqué, timer examen exact après 30s d'arrière-plan.

### CHANTIER 5 — Stabilisation Temps Réel, Tuteur IA Mobile & Ergonomie Tactile
- **Priorité** : **P1**
- **Effort estimé** : **2 à 3 jours**
- **Objectif** : Fiabiliser les chats temps réel, les duels, l'accessibilité tactile et la saisie vocale sur mobile.
- **Fichiers impactés** :
  - `src/screens/StudyGroupsViews.tsx`, `src/screens/MessagesViews.tsx`, `src/screens/GamificationViews.tsx`, `src/screens/AiTutorView.tsx`, `server.ts`
- **Sous-tâches** :
  1. Créer un hook `useReconnectingWebSocket` avec backoff exponentiel (`1s → 15s`), heartbeat ping/pong, et resync REST automatique à la reconnexion pour Groupes, DM et Battles.
  2. Remplacer les contrôles `group-hover:opacity-100` (réponse/réaction/signalement dans les chats) par un menu tactile explicite (appui long ou icône permanente discrète).
  3. Détecter la disponibilité réelle de `SpeechRecognition` / `speechSynthesis` sur WebView Android et basculer gracieusement sur un enregistrement audio (`MediaRecorder` -> transcription Gemini côté serveur) ou masquer proprement le bouton non supporté.
  4. Ajouter un écran de **réinitialisation de mot de passe** (`POST /api/auth/forgot-password` + `reset-password` par OTP email).
  5. Passer `createdAt` des notifications en ISO-8601 complet (`new Date().toISOString()`) pour affichage horaire précis.
- **Critères de validation** : Reconnexion WS automatique après coupure réseau de 10s, actions message accessibles au doigt, reset mot de passe fonctionnel bout-en-bout.

### CHANTIER 6 — Conformité Monétisation (Google Play Billing & Flutterwave) & Légal
- **Priorité** : **P1 (Bloquant publication Play Store si abonnements actifs)**
- **Effort estimé** : **3 à 4 jours**
- **Objectif** : Éliminer tout rejet Play Console lié aux paiements in-app et aux permissions.
- **Fichiers impactés** :
  - `src/screens/AccountFeatureViews.tsx`, `server.ts`, `android/app/src/main/AndroidManifest.xml`, `src/site/PublicPages.tsx`
- **Sous-tâches** :
  1. Sur APK (`isCapacitorNative()`), intégrer **Google Play Billing** (ex: `@revenuecat/purchases-capacitor` ou plugin Billing v6/v7) avec vérification de reçu côté `server.ts` (`/api/subscriptions/verify-google-play`), ou désactiver temporairement l'achat in-app dans l'APK (lancement v1 100 % gratuit) tant que les produits Play Console ne sont pas configurés.
  2. Sur Web, brancher les webhooks et checkout réels **Flutterwave** (`FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_HASH`) et retirer le flux `activate-demo` de la prod.
  3. Vérifier l'alignement strict des formulaires Play Console (Data Safety, suppression de compte `/profile` -> `DELETE /api/users/me` déjà présente, Privacy Policy accessible).
- **Critères de validation** : Zéro endpoint `activate-demo` exposé en prod ; flux Play Billing validé en test fermé Play Console (ou mode v1 gratuit validé sans violation Billing Policy).

### CHANTIER 7 — Suite de Tests Automatisée (UI Playwright + APK Release CI)
- **Priorité** : **P2**
- **Effort estimé** : **2 jours**
- **Objectif** : Remplir `/tests/e2e/` vide, sécuriser la non-régression mobile `360px` et automatiser un APK/AAB propre à chaque release.
- **Fichiers impactés** :
  - `tests/e2e/*.spec.ts` (à créer), `playwright.config.ts` (à créer), `package.json`, `.github/workflows/android-release.yml`, `docs/E2E_TESTS.md`, `docs/APK_DOWNLOAD.md`
- **Sous-tâches** :
  1. Écrire les tests Playwright E2E couvrant : Auth/Onboarding, Dashboard, Flashcards swipe/review, Mock Exam timer/submit, AI Tutor, Social/DM, Admin (`360x800` mobile + `1280x800` desktop).
  2. Ajouter des tests unitaires Vitest pour `Sm2Engine`, `mathEvaluator`, `authStorage`, `apiBase`.
  3. Corriger `.github/workflows/android-release.yml` pour compiler avec `android-35`, injecter `google-services.json` via secret Base64, et publier l'APK réel vérifié vers le stockage/release servi sur `/app-release.apk`.
  4. Mettre à jour `docs/APK_DOWNLOAD.md` et `docs/PLAY_STORE_BUILD.md` (supprimer les références erronées à Flutter).
- **Critères de validation** : `npx playwright test` 100 % vert en `360px` et desktop ; artefact `mindora-aab` signé `targetSdk 35` téléchargeable depuis GitHub Actions.

### CHANTIER 8 — Préparation Port iOS App Store (Phase 2)
- **Priorité** : **P3 (Après lancement Android Play Store)**
- **Effort estimé** : **3 à 5 jours (nécessite macOS + Xcode)**
- **Objectif** : Capitaliser sur l'unification Capacitor pour déployer sur l'App Store.
- **Fichiers impactés** :
  - `ios/` (à générer via `npx cap add ios`), `capacitor.config.ts`, `src/screens/AccountFeatureViews.tsx`, `src/screens/AuthAndOnboarding.tsx`
- **Sous-tâches** :
  1. Générer `ios/` sur macOS (`npx cap add ios`), configurer Bundle ID `com.mindora.app`, `Info.plist` (descriptions Camera/Micro/Notifications) et LaunchScreen Storyboard.
  2. Gérer `safe-area-inset-top/bottom` (`viewport-fit=cover`) pour Dynamic Island / encoche iPhone.
  3. Activer APNs dans `@capacitor/push-notifications` + FCM iOS.
  4. Implémenter **StoreKit / In-App Purchase** (via RevenueCat) et vérifier l'exigence **Sign in with Apple** si un login tiers (Google) est proposé.
- **Critères de validation** : Archive `.ipa` validée sur TestFlight sans rejet Guideline 2.1 / 3.1.1 / 4.8.

---

## SECTION 8 — ROADMAP STRATÉGIQUE

### Phase 1 : Mise en Production Android Play Store (Objectif : ~3 semaines)

| Semaine | Chantiers exécutés | Jalon / Livrable clé |
|---|---|---|
| **Semaine 1** | **Chantier 1** (Backend Render, CORS APK, PostgreSQL/Stockage, Gemini model, FCM v1) + début **Chantier 2** (Plugins Capacitor, Back button, Splash Android 12+) | L'APK debug connecté à Render fonctionne de bout en bout (auth, IA, uploads persistants, retour matériel, splash propre). |
| **Semaine 2** | Fin **Chantier 2** (`targetSdk 35`, Signing, Permissions) + **Chantier 3** (PDF natif/pdfjs, Offline Outbox, Share URLs) + **Chantier 4** (Flashcards interactives + Fix timer MockExam) | Release Candidate v1.0.1 installable sur téléphone réel : mode offline fonctionnel, flashcards fluides, zéro crash WebView. |
| **Semaine 3** | **Chantier 5** (WS Reconnect, tactile, Forgot Password) + **Chantier 6** (Play Billing / politique abonnements) + **Chantier 7** (Playwright + CI AAB 35) | **AAB signé `targetSdk 35`** soumis en **Test Fermé Play Console** (12+ testeurs / 14 jours ou validation directe selon statut compte développeur), puis **Production Play Store**. |

### Phase 2 : Port & Publication iOS App Store (Semaines 4–5)

| Semaine | Chantiers exécutés | Jalon / Livrable clé |
|---|---|---|
| **Semaine 4–5** | **Chantier 8** (Capacitor iOS sur macOS/Xcode, Safe Areas, APNs, StoreKit / Sign in with Apple si OAuth) | Build **TestFlight** validé puis soumission **App Store Connect**. |
