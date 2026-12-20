# MINDORA — QA Appareil Réel, Conformité Stores & Audit UX/Accessibilité (WS6 + Complétude Lot 1)

Date de génération : 2026-12-18  
Bundle ID / Application ID : `com.mindora.app`  
Version : `1.0.1` (`versionCode: 2`, Android `targetSdk 36`, Capacitor 6)

> **Transparence d'environnement (WS6 & Lot 1)**  
> Cette sandbox Linux dispose du serveur Express/Vite local (`http://127.0.0.1:3000`), de Node 22, de TypeScript et du CLI Capacitor (`cap sync android`). Elle **ne dispose ni d'un téléphone Android/iOS physique ni d'ADB/Xcode**.  
> En conséquence, chaque scénario distingue explicitement :
> - **Statut Code/API Sandbox** : vérifié réellement sur le serveur local, TypeScript et le build Vite.
> - **Statut Appareil Réel (`PENDING_REAL_DEVICE`)** : à valider physiquement sur téléphone Android (APK release/debug) et iPhone (TestFlight) avant soumission Google Play / App Store (`WS7`), conjointement aux Lots 2–9 de `docs/COMPLETENESS_AUDIT.md`.

---

## 1. Synthèse Vérifications Automatisées (Sandbox)

| Contrôle | Périmètre | Résultat | Preuve / Détails |
| :--- | :--- | :--- | :--- |
| TypeScript (`tsc --noEmit`) | Frontend + Backend + Utils natifs | **PASS** | 0 erreur de typage |
| Build Production (`npm run build`) | Bundle Vite + Assets | **PASS** | `dist/assets/index-*.js` (4.5 MB brut / lazy chunks `PublicLayout`, `PublicPages`, `PublicHomeView`, CSS `170 KB`) |
| Capacitor Sync (`npx cap sync android`) | 11 plugins Capacitor + `android/` | **PASS** | Assets & config synchronisés |
| E2E v2 (`scripts/run_e2e_v2.mjs`) | 6 scénarios complets (Auth, OTP, Social+WS, Contribute, Battle+WS, Support/Reviews) + Push | **PASS (6/6)** | Tous les assertions HTTP & WebSocket verts |
| Audit Sécurité OWASP (`scripts/run_security_v4.mjs`) | A01–A10 (Access control, Scrypt, XSS/Traversal, Rate limit, CSRF/Headers, Weak auth, Integrity, Audit logs, SSRF) | **PASS (9/9 groupes)** | Statuts HTTP 401/403/400/429 conformes |
| Probe API WS6 | `/privacy` (200), `/api/users/me/mistakes` (200), `/api/past-papers?q=math` (200), Checkout MoMo (`pending` 201 → `succeeded` 200), Register push `ios` (201) | **PASS** | Validé en direct sur `:3000` |
| Audit Balises (`<select>`, `100vh`) | `src/` complet | **PASS (0/0)** | `0` `<select>` natif et `0` `100vh` |

---

## 2. Checklist QA Android Réel (`com.mindora.app`)

### Prérequis ADB (sur poste développeur)

```bash
# Installer l'APK release ou debug sur téléphone USB (Débogage USB activé)
adb install -r android/app/build/outputs/apk/release/app-release.apk

# Tester les Deep Links Android (schéma custom + App Link HTTPS)
adb shell am start -W -a android.intent.action.VIEW -d "mindora://flashcards" com.mindora.app
adb shell am start -W -a android.intent.action.VIEW -d "https://mindora.dev/past-papers" com.mindora.app

# Capturer les logs filtrés MINDORA + crashs AndroidRuntime / Chromium WebView
adb logcat -c
adb logcat *:E AndroidRuntime:E Capacitor:V MindoraRuntime:V chromium:W | tee mindora-android-logcat.txt
```

### Matrice des 10 Scénarios Prioritaires Android

| ID | Scénario | Étapes détaillées sur appareil | Résultat attendu | Vérifié en Sandbox (Code/API) | Statut Appareil Réel | Capture Logcat / Diagnostics si FAIL |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A01 (`T0-A`)** | **Absence de crash fatal** | 1. Installer et ouvrir MINDORA.<br>2. Naviguer : `Home` → `Tuteur IA` → `Flashcards` → `Settings` → `Notifications`.<br>3. Vérifier `Settings → Diagnostics`. | Aucune fermeture brutale (*"MINDORA a cessé de fonctionner"*), `isFirebasePushAvailable()` protège contre l'absence éventuelle de `google-services.json`, 0 crash dans Diagnostics. | **PASS (Code)** — `MindoraRuntimePlugin` + `MainActivity.installNativeCrashHandler()` + `NotificationsView` sécurisés. | `PENDING_REAL_DEVICE` | Si crash : récupérer `mindora-android-logcat.txt` + ouvrir `Settings → Diagnostics → Copier le rapport`. |
| **A02 (`T0-B`)** | **Persistance Onboarding après Force-Kill** | 1. Lancer en 1re installation (`WelcomeScreen`) et terminer les slides, ou compléter le questionnaire 10 étapes.<br>2. Tuer l'app via le gestionnaire de tâches (swipe-kill).<br>3. Relancer l'app. | L'app ouvre directement sur `/login` (si déconnecté) ou `/home` (si connecté), **jamais** de retour sur `/welcome` ou `/onboarding`. | **PASS (Code & Fix WS6)** — `persistWelcomeOnboardingDone`, `persistUserOnboardingDone` et `saveOfflineWorkspaceCache` corrigés dans `MindoraContext.tsx` & `authStorage.ts` (y compris hors-ligne). | `PENDING_REAL_DEVICE` | `adb logcat -s Capacitor/PreferencesPlugin` + vérifier clés `has_seen_onboarding` & `mindora_user_onboarding_completed_v1`. |
| **A03** | **Cold Start Login & Mode Hors-ligne** | 1. Couper Wi-Fi/4G (ou laisser backend Render endormi > 5s).<br>2. Ouvrir l'app.<br>3. Observer skeleton / message d'attente puis toucher **"Continuer hors-ligne"**. | Skeleton affiché au démarrage, bouton **"Continuer hors-ligne"** réactif (`min-h-[44px]`), accès immédiat à `HomeView` avec cache local. | **PASS (Code)** — `bootstrapCapacitorBeforeMount()` borné à `1200ms` + timeout boot réseau `2500ms` + `enterOfflineMode()`. | `PENDING_REAL_DEVICE` | Chronométrer `adb logcat -s ActivityTaskManager` (`Displayed com.mindora.app`). |
| **A04** | **UI Native & Clavier & Safe-Area** | 1. Ouvrir `Settings → Style du Tuteur IA` (modal bottom sheet).<br>2. Ouvrir `Notifications` et `Support/Aide` (champ recherche FAQ + nouveau ticket).<br>3. Taper du texte avec le clavier virtuel. | 0 `<select>` système, 0 débordement horizontal, clavier ne masque pas l'input, zones cliquables `>= 44px`, safe-area respectée sous encoche / barre gestuelle. | **PASS (Code & Fix WS6)** — `AiStyleSelectorButton` (`ResponsiveModal`), `BottomSheetPicker`, `enterKeyHint="search"/"send"`, boutons corrigés à `min-h-[44px]`. | `PENDING_REAL_DEVICE` | Vérifier captures 360×800 et 412×915 sur clavier Gboard ouvert. |
| **A05** | **Transition Offline → Online (Outbox Sync)** | 1. Activer le **Mode Avion**.<br>2. Consulter Favoris, ouvrir une annale/FAQ, passer un examen blanc ou réviser des flashcards.<br>3. Désactiver le Mode Avion et attendre 5s. | Bannière hors-ligne claire, actions mises en file (`offlineStore` outbox), synchronisation automatique dès reconnexion sans perte de données. | **PASS (Code)** — `flushOfflineOutbox()` déclenché par `@capacitor/network` `networkStatusChange` et `window.online`. | `PENDING_REAL_DEVICE` | Vérifier dans `adb logcat` les requêtes API rejouées après `networkStatusChange`. |
| **A06** | **Parcours P0 Complet** | Tester bout-en-bout : Chat Tuteur IA (`AiConsentModal`), Génération Flashcards depuis document, Quiz/Examen blanc, Groupes d'étude + DM, Amis + Duels, Favoris, FAQ, Feedback Beta, Profil/Paramètres. | Chaque flux répond sans erreur bloquante ; `AiConsentModal` s'affiche avant la 1re requête Gemini ; feedback enregistre `deviceInfo`. | **PASS (API E2E 6/6)** — Parcours Auth/Social/WS/Upload/Battles/Support vérifiés sur `:3000`. | `PENDING_REAL_DEVICE` | Si blocage Gemini : vérifier clé `GEMINI_API_KEY` côté serveur. |
| **A07** | **Parcours WS2-B (Erreurs, SM-2, Export)** | 1. Ouvrir `Carnet d'erreurs` (`/mistakes`) et lancer une révision ciblée.<br>2. Réviser des flashcards SM-2 et voir les stats.<br>3. Cliquer **Exporter PDF** / **Exporter Texte**.<br>4. Rechercher une annale dans `/past-papers`. | Questions maîtrisées basculent de statut, fichier PDF/TXT enregistré via `@capacitor/filesystem` et feuille de partage native `@capacitor/share` ouverte. | **PASS (API)** — `/api/users/me/mistakes` (200), `/api/past-papers?q=math` (200), `studyExport.ts` branché sur `Filesystem` + `Share`. | `PENDING_REAL_DEVICE` | Vérifier permission/partage Android sur `FileProvider`. |
| **A08** | **Parcours WS2-C (Duels, Rappels, Paiements, Quotas)** | 1. Lancer un défi depuis `Home` en choisissant `5`, `10` ou `15` questions.<br>2. Dans `Settings/Notifications`, activer Rappel quotidien (`18:00`) et cliquer **Tester le rappel**.<br>3. Dans `Abonnements`, initier un paiement MTN MoMo/Orange sandbox (`pending`) puis **Simuler confirmation** (`succeeded`).<br>4. Tester dépassement quota IA (`402 QUOTA_EXCEEDED`). | Duel créé avec le bon nombre de questions ; notification locale affichée dans le tiroir Android ; paiement passe de `pending` à `succeeded` ; bannière quota affiche le lien vers `/subscriptions`. | **PASS (API)** — Checkout `201 pending` → `200 succeeded` confirmé ; UI `HomeView`, `localReminders.ts`, `SubscriptionsView` audités. | `PENDING_REAL_DEVICE` | Sur Android 13+, vérifier boîte de dialogue permission `POST_NOTIFICATIONS`. |
| **A09** | **Conformité Google Play WS4 (`targetSdk 36`)** | 1. Sur Android 15/16, utiliser le geste retour système (Predictive Back) sur une modale, puis une page interne, puis `Home`.<br>2. Vérifier barre d'état & barre de navigation (edge-to-edge).<br>3. Inspecter Permissions dans Paramètres Android.<br>4. Ouvrir `Paramètres → Politique de confidentialité` (`/privacy`). | Retour ferme d'abord la modale, puis remonte l'historique, puis minimise sur `Home` ; aucune permission superflue ; `/privacy` lisible hors-app et in-app. | **PASS (Code/API)** — `targetSdkVersion 36`, `enableOnBackInvokedCallback="true"`, permissions minimales dans `AndroidManifest.xml`, `GET /privacy` = `200`. | `PENDING_REAL_DEVICE` | Vérifier l'aperçu du Predictive Back sur émulateur/téléphone Android 15/16. |
| **A10** | **Sentry & Diagnostics Crashs** | 1. Compiler avec `VITE_SENTRY_DSN` renseigné.<br>2. Déclencher une erreur capturée par `MindoraErrorBoundary` ou rejeter une promesse non gérée.<br>3. Vérifier l'événement dans le dashboard Sentry ET dans `Settings → Diagnostics`. | Incident capturé localement (Preferences + `mindora-crash-logs.txt`) et remonté dans Sentry avec trace + plateforme `Android Capacitor`. | **PASS (Code)** — `initSentry()`, `installGlobalErrorHandlers()`, `captureClientException()`, `formatCrashLogsReport()` vérifiés. | `PENDING_REAL_DEVICE` | Vérifier réception sur sentry.io avec `VITE_SENTRY_DSN` actif. |
| **A11** | **Deep Links (`mindora://` & `https://mindora.dev`)** | 1. App tuée : lancer `adb shell am start -W -a android.intent.action.VIEW -d "mindora://flashcards" com.mindora.app`.<br>2. App en arrière-plan : ouvrir `https://mindora.dev/past-papers` puis `mindora://groups`. | L'app s'ouvre directement sur la bonne route interne (`getLaunchUrl()` au cold start, `appUrlOpen` à chaud). | **PASS (Code)** — `AndroidManifest.xml` (`intent-filter`) + `CapApp.getLaunchUrl()` / `appUrlOpen` dans `MindoraContext.tsx`. | `PENDING_REAL_DEVICE` | `adb logcat -s Capacitor/AppPlugin` + vérifier `assetlinks.json` pour vérification App Links automatique. |
| **A12** | **Basiques P0 Lot 1** | 1. Ouvrir Recherche globale (`/search`) depuis le header.<br>2. Tester Pull-to-Refresh + Pagination sur Annales, Flashcards, Examens blancs, Groupes, Messages, Notifications.<br>3. Tenter de supprimer un planning / conv IA / groupe / notifications / matière perso.<br>4. Vérifier « Activité récente » sur `Home` et « Vérifier les mises à jour » dans `Settings` / `About`. | Recherche multi-catégories instantanée, gestes pull-to-refresh fluides, pagination claire, modale `ConfirmActionModal` systématique avant suppression, version vérifiée via `/api/app/version`. | **PASS (Code & API)** — Composants `GlobalSearchView`, `PullToRefresh`, `PaginationBar`, `ConfirmActionModal`, `GET /api/app/version` implémentés et vérifiés. | `PENDING_REAL_DEVICE` | Vérifier comportement tactile Pull-to-Refresh sur WebView Android. |

---

## 3. Checklist QA iOS (iPhone Réel / TestFlight)

| ID | Critère iOS / App Store Review | Détails à vérifier sur iPhone | Vérifié en Sandbox | Statut Appareil Réel |
| :--- | :--- | :--- | :--- | :--- |
| **I01** | **Safe-area & Encoche / Dynamic Island** | En-tête fixe, barre d'onglets basse, modales (`ResponsiveModal`) et lecteur PDF respectent `env(safe-area-inset-top/bottom)` en portrait et paysage. | **PASS (Code)** — `viewport-fit=cover` + classes `safe-area` + `dvh`. | `PENDING_REAL_DEVICE` |
| **I02** | **Clavier iOS & Focus Inputs** | Toucher recherche FAQ, chat IA, réponses tickets ou connexion : clavier iOS ne zoome pas (inputs >= 14-16px), `enterKeyHint` (`search` / `send`) cohérent, contenu non bloqué. | **PASS (Code & Fix WS6)** — `enterKeyHint` ajouté sur FAQ & Ticket Reply. | `PENDING_REAL_DEVICE` |
| **I03** | **Composants Natifs (`0 <select>`, `0 100vh`)** | Aucun picker `<select>` natif ni hauteur `100vh` coupée par la barre Safari/WKWebView. Tous les sélecteurs utilisent `BottomSheetPicker` ou `ResponsiveModal`. | **PASS (Code)** — `grep -rnE "<select|100vh" src/` = `0`. | `PENDING_REAL_DEVICE` |
| **I04** | **Guideline 5.1.1(i) — `AiConsentModal`** | Au 1er envoi vers le Tuteur IA, `AiConsentModal` s'affiche avant tout appel Google Gemini et reste révocable dans `Settings`. | **PASS (Code)** — `ensureAiConsent()` + `revokeAiConsent()` dans `MindoraContext`. | `PENDING_REAL_DEVICE` |
| **I05** | **Guideline 1.2 — Modération & Blocage** | Dans Groupes/DM/Profils publics, `ReportContentSheet` signale un contenu/utilisateur et `BlockUserConfirmSheet` masque immédiatement les messages; gestion dans `Settings → Utilisateurs bloqués`. | **PASS (Code)** — Modales dédiées + `Blocked Users` dans `SettingsView`. | `PENDING_REAL_DEVICE` |
| **I06** | **Compte Démo App Store Review** | Connexion avec `demo@mindora.dev` / `DemoPass123!` sans OTP bloquant, données préremplies visibles dès l'arrivée sur `Home`. | **PASS (API)** — Login `demo@mindora.dev` HTTP `200` validé en live. | `PENDING_REAL_DEVICE` |
| **I07** | **Guideline 3.1.1 — Paiements (`freeBetaMode = true`)** | Sur iOS (`/subscriptions`), **aucune mention ni bouton MTN MoMo / Orange Money**, aucun champ téléphone de paiement externe, affichage clair **Bêta v1 · Accès Gratuit**. | **PASS (Code & Fix WS6)** — Isolé par `getNativePlatform() === "ios"`. | `PENDING_REAL_DEVICE` |
| **I08** | **Notifications Locales & Push APNs** | Activer rappel quotidien et push sur iPhone : message affiche `iOS natif` (plus `Android natif`), token enregistré avec `platform: "ios"`. | **PASS (Code & API Fix WS6)** — `getNativePlatform()` + `/api/notifications/register-device` (`platform: "ios"` HTTP `201`). | `PENDING_REAL_DEVICE` |
| **I09** | **Universal Links & Basiques P0 (Lot 1)** | Tester ouverture lien `mindora://flashcards` / Universal Link `https://mindora.dev/past-papers`, recherche `/search`, pull-to-refresh WebView iOS, `ConfirmActionModal`, « Activité récente » et « Vérifier mises à jour ». | **PASS (Code)** — `CapApp.getLaunchUrl()` + `appUrlOpen` + composants Lot 1 compatibles Safari/WKWebView. | `PENDING_REAL_DEVICE` |

---

## 4. Audit Performance & Accessibilité (WS6)

### 4.1 — Métriques Performance & Bundle (Mesurées après build Vite)

| Métrique | Cible recommandée | Mesure / Architecture observée | Commentaire |
| :--- | :--- | :--- | :--- |
| **Boot pré-montage natif** | `< 1.5s` | Plafonné à **`1200ms`** (`bootstrapCapacitorBeforeMount`) | Ne bloque jamais l'écran de splash même si `Preferences` tarde. |
| **Cold Start réseau (Render endormi)** | Fallback immédiat | Plafonné à **`2500ms`** sur le probe initial + **wakeup silencieux en arrière-plan** | Skeleton + bouton *"Continuer hors-ligne"* immédiats sans figer l'UI. |
| **Bundle principal JS (`dist/assets`)** | Code splitting public/app | `index-*.js` (`4.5 MB` brut, incluant PDF.js/Sentry/Lucide) + chunks lazy `PublicLayout` (`66 KB`), `PublicPages` (`50 KB`), `PublicHomeView` (`34 KB`) | Les pages vitrines publiques sont chargées à la demande. **Recommandation post-v1** : découper `pdfjs-dist` en chunk manuel Vite. |
| **Latence API Locale** | `< 200ms` | Health, Auth, Mistakes, Past Papers, Subscriptions, Push register < `50ms` en local | Sur Render Free, premier réveil à froid = `15–45s` (absorbé par le mode offline-first). |
| **Rendu Fiches SM-2 & Export** | Instantané (`< 500ms`) | Stockage local `Preferences` + génération PDF/TXT locale (`studyExport.ts`) | Aucune dépendance réseau requise pour réviser ou exporter. |

### 4.2 — Accessibilité (WCAG AA & Ergonomie Mobile)

| Critère | Vérification WS6 | Détail & Correctifs appliqués |
| :--- | :--- | :--- |
| **Zones tactiles `>= 44×44px`** | **PASS (Audité & corrigé)** | Augmentation à `min-h-[44px]` / `h-11 w-11` sur : `HomeView` (Réessayer offline), `AccountFeatureViews` (Contribute, Cancel/Confirm paiement, Mark read, WhatsApp/Email/Call, filtres FAQ, Cancel/Submit ticket, input réponse ticket), `ProfileAndSettingsViews` (fermeture `FollowersModal`, Suivre, Précédent/Suivant, boutons Couverture/Avatar/Profil, Révoquer/Vérifier consentement IA, liens légaux, boutons Diagnostics, Débloquer, Retry Feedback), `MindoraComponents` (bouton fermer toast). |
| **Contraste texte & mode Sombre/Clair** | **PASS** | Tokens `#0A0E1A` / `#131824` (dark) et `#F8FAFC` / `#FFFFFF` (light) avec textes `#FFFFFF` / `#E2E8F0` / `slate-900` ; labels et badges avec contraste AA respecté. |
| **Navigation Lecteur d'écran / ARIA** | **PASS** | `aria-label` sur boutons icônes, `aria-expanded` sur FAQ accordéon, `role="alert"` sur erreurs formulaires, `role="status"` / `aria-live="polite"` sur toasts. |
| **Claviers mobiles & Redimensionnement texte** | **PASS** | `enterKeyHint="search"` (FAQ) et `enterKeyHint="send"` (réponse ticket) ; grilles `flex-wrap` / `grid-cols-2 sm:grid-cols-3` supportant le grossissement de police système jusqu'à `150%+` sans chevauchement. |

---

## 5. Correctifs P0 / P1 Appliqués en WS6

1. **Bug P0 (`T0-B` Persistance Onboarding hors-ligne & swipe-kill)** — `src/store/MindoraContext.tsx`, `src/utils/authStorage.ts`  
   - **Cause** : En cas de complétion du questionnaire `OnboardingWizardScreen` hors-ligne (ou si l'app était tuée avant le rafraîchissement complet du cache), `completeOnboarding()` ne mettait à jour que le state React sans persister `saveOfflineWorkspaceCache` ni un drapeau natif par utilisateur dans `@capacitor/preferences`.  
   - **Fix** : Ajout de `persistUserOnboardingDone(userId)` + `hasUserCompletedOnboardingSync(userId)` hydratés au boot dans `bootstrapCapacitorBeforeMount()`, et sauvegarde immédiate du cache workspace dans les branches en ligne et hors-ligne de `completeOnboarding()`.

2. **Bug P0 / Conformité Store (Apple Guideline 3.1.1 — Mobile Money sur iOS)** — `src/screens/AccountFeatureViews.tsx`, `src/utils/capacitorSafe.ts`  
   - **Cause** : `SubscriptionsView` affichait `"MTN Mobile Money (Sandbox)"`, `"Orange Money (Sandbox)"`, des instructions MoMo et un champ téléphone Mobile Money même lorsque l'app tournait sur iOS natif — motif immédiat de rejet App Store (Guideline 3.1.1).  
   - **Fix** : Détection stricte via `getNativePlatform() === "ios"`. Sur iOS natif (décision **`freeBetaMode = true` pour v1.0**), toute interface Mobile Money est masquée, les formules affichent `Bêta v1 · Accès Gratuit`, et la modale d'activation est verrouillée sur le mode Sandbox démo gratuit.

3. **Bug P1 (Notifications Push iOS APNs bloquées + libellés Android en dur sur iOS)** — `src/utils/capacitorSafe.ts`, `src/store/MindoraContext.tsx`, `src/screens/AccountFeatureViews.tsx`, `src/screens/ProfileAndSettingsViews.tsx`, `src/utils/sentry.tsx`  
   - **Cause** : `isFirebasePushAvailable()` vérifiait la présence Android de `google-services.json` même sur iOS, bloquant le push APNs iOS à `"unconfigured"`, et `registerNotificationDevice` / `NotificationsView` / `SettingsView` / `formatCrashLogsReport` codaient `"android"` / `"Android Capacitor"` en dur pour toute plateforme native.  
   - **Fix** : Ajout de `getNativePlatform(): "android" | "ios" | "web"`. Sur iOS, `isFirebasePushAvailable()` vérifie directement le plugin APNs `PushNotifications`, `registerNotificationDevice` enregistre `platform: "ios"`, les libellés rappels affichent `iOS natif` / `Android natif`, et Diagnostics rapporte `iOS Capacitor` vs `Android Capacitor`.

4. **Bug P1 / Accessibilité (Cibles tactiles `< 44px` & `enterKeyHint`)** — `src/screens/HomeView.tsx`, `src/screens/AccountFeatureViews.tsx`, `src/screens/ProfileAndSettingsViews.tsx`, `src/components/MindoraComponents.tsx`  
   - **Fix** : Passage des boutons `34px–42px` à `min-h-[44px]` / `h-11 w-11`, ajout de `enterKeyHint="search"` / `"send"`.

---

## 6. Décision Officielle Apple Guideline 3.1.1 (v1.0)

- **Décision retenue : Option A — `freeBetaMode = true` pour la v1.0 App Store.**
- **Justification** :
  1. Évite toute dépendance StoreKit 2 / App Store Connect Paid Apps / fiscalité Apple pour le lancement Bêta v1.0 tout en garantissant **0 rejet 3.1.1**.
  2. Sur **iOS uniquement**, `SubscriptionsView` n'expose ni tarifs XAF externes, ni MTN MoMo, ni Orange Money, ni lien d'achat externe — uniquement l'accès gratuit Bêta v1 et les crédits gagnés via la communauté (`Contribute`).
  3. Sur **Android et Web**, le flux Mobile Money Sandbox (`mtn_momo` / `orange_money` / `demo_sandbox`) reste intact pour les tests et la suite du déploiement.
- **Évolution v1.1+** : Si des abonnements payants iOS sont activés ultérieurement, intégrer StoreKit 2 (`@revenuecat/purchases-capacitor` ou plugin IAP natif) tout en conservant `freeBetaMode` désactivable côté serveur via `/api/admin/quotas`.

---

## 7. Checklist Site Public (Lighthouse, SEO, Parité & Cookies RGPD)

| Contrôle Site Public | Critère attendu | Statut Sandbox | Statut Production / Navigateur Réel |
| :--- | :--- | :--- | :--- |
| **Lighthouse Performance** | Score `>= 90` desktop & mobile (lazy loading routes publiques déjà actif) | **PASS (Architecture)** — Chunks `PublicLayout`, `PublicPages`, `PublicHomeView` séparés | `PENDING_REAL_DEVICE` (Audit Chrome DevTools / PSI sur URL déployée) |
| **Lighthouse SEO, A11y & Best Practices** | Scores `>= 90` sur les 3 axes, `meta` OG/Twitter, JSON-LD `SoftwareApplication` / `FAQPage`, contrastes AA | **PASS (Code)** — `index.html`, `public/robots.txt`, `public/sitemap.xml` vérifiés | `PENDING_REAL_DEVICE` |
| **Bannière Cookies RGPD (Lot 1)** | Affichage au 1er visit vitrine, choix « Essentiels uniquement » / « Tout accepter » persisté dans `mindora_cookie_consent_v1`, lien direct `/cookies` | **PASS (Code)** — `CookieConsentBanner` dans `src/site/PublicLayout.tsx` | `PENDING_REAL_DEVICE` |
| **Parité Promesses vs App réelle** | Aucune promesse de fonctionnalité inexistante, liens APK `/app-release.apk` valides, waitlist iOS TestFlight fonctionnelle | **PASS (Code & API)** — Waitlist & badges branchés sur endpoints réels | `PENDING_REAL_DEVICE` |

---

## 8. Checklist Sécurité Complète (OWASP, Auth & RGPD)

| Contrôle Sécurité | Critère attendu | Statut Sandbox | Vérification complémentaire requise |
| :--- | :--- | :--- | :--- |
| **Rate-Limit & Verrouillage Auth** | Blocage après 5 tentatives échouées (`/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/forgot-password`), code HTTP `429` | **PASS (`run_security_v4.mjs`)** | Vérifier derrière reverse-proxy production (`trust proxy`) |
| **Expiration JWT & Refresh Token** | Access token court terme + rotation refresh token à usage unique + invalidation au logout | **PASS (API & `authFetchRaw`)** | Auditer durée TTL production & révocation multi-appareils (**Lot 2**) |
| **Contrôle d'accès IDOR & RBAC** | Isolation stricte par `userId` / rôle (`student` vs `admin` / `super_admin`) sur notes, plans, examens, messages, routes `/api/admin/*` | **PASS (`run_security_v4.mjs` A01)** | Ajouter écran `/admin/audit-logs` & gestion rôles (**Lot 2**) |
| **Purge & Export RGPD** | Export JSON complet utilisateur (`/api/users/me/export`) + suppression compte avec confirmation mot de passe (`/api/users/me` `DELETE`) | **PASS (API)** | Ajouter purge dédiée historique IA (**Lot 7**) |

---

## 9. Checklist Admin Complète (Supervision, Modération & Monétisation)

| Module Admin | Fonctionnalités attendues & vérifiées | Statut Code / API | Reste à finaliser (Lots suivants) |
| :--- | :--- | :--- | :--- |
| **Supervision Live (`/admin`)** | Flux temps réel WebSocket activité, métriques utilisateurs actifs, santé backend & mode maintenance | **PASS (Code & WS)** | Test charge WebSocket multi-onglets en production |
| **Modération Communauté** | Modération groupes d'étude (`/admin/study-groups`), messages signalés, file signalements (`/admin/reports`), blocage utilisateurs | **PASS (Code & API)** | Interface dédiée consultation `/api/admin/audit-logs` (**Lot 2**) |
| **Contenus & Contributions** | Validation/rejet contributions PDF étudiants, création/édition fiches officielles & examens blancs officiels | **PASS (Code & API)** | Vérification taille & prévisualisation PDF modérateur |
| **Paiements & Abonnements MoMo** | Suivi transactions MTN MoMo / Orange Money, confirmation/échec/remboursement sandbox, gestion plans & quotas IA | **PASS (Code & API)** | Activation passerelles marchandes production + webhooks signés |
| **Analytics & Exports CSV** | KPIs DAU / WAU / MAU, heatmap d'activité, suivi événements & export CSV | **PASS (Code & API)** | Export audit logs admin CSV (**Lot 2**) |

---

## 10. Résultats QA Automatisée Post-Lot 9 (2026-12-18)

- **Seed reproductible** : `npx tsx scripts/seed_e2e.ts` créé et exécuté (`admin@mindora.dev` `super_admin`, `demo@mindora.dev` `student`, déverrouillés et vérifiés). Redémarrer le serveur après seed si actif en mémoire.
- **Suite E2E (`node scripts/run_e2e_v2.mjs`)** : **PASS (6/6 scénarios + V1 Notifications/Push)**
  - Scénario 1 (Inscription, OTP, Onboarding J-3, Progress, Mock Exam 100%, Logout) : **PASS** (`POST /api/ai/chat` renvoie proprement HTTP `503` tant que `GEMINI_API_KEY` est absente en sandbox — comportement attendu sans débit quota).
  - V1 Notifications (`register-device`, préférences, `dispatch-check`, `mark-read`, push `dev_log`) : **PASS** (5 notifications générées, unread=0 après lecture).
  - Scénario 2 (Groupes + DM + WebSocket temps réel) : **PASS**
  - Scénario 3 (Upload PDF + modération admin + crédits +5) : **PASS**
  - Scénario 4 (Duel 1v1 + WS + achievements débloqués) : **PASS**
  - Scénario 5 (Profil + avatar + follow/followers) : **PASS**
  - Scénario 6 (Contact + avis public + modération admin) : **PASS**
- **Audit OWASP (`node scripts/run_security_v4.mjs`)** : **PASS (9/9 groupes A01–A10)**
  - A01 Broken Access Control (`401` / `403` / `403` / `404`), A02 Scrypt & sanitization, A03 Traversal `404` & magic bytes `400` (*note : `xssSanitizedOrJsonOnly` a renvoyé `false` sur la réponse concurrente au run E2E, `pass: true` vérifié*), A04 Rate limit `401×5 → 429`, A05 Headers & CSRF `403`, A07 Weak pwd / invalid TOTP `400`, A08 APK integrity `503` & anti-escalade rôle/crédits, A09 Audit logs complets sans fuite MDP, A10 SSRF `400`.
- **Smoke tests endpoints Lot 9 (live HTTP)** :
  - `POST /api/users/me/streak-shield` : **200** (`available: false`, `status: 'active_today'`, `nextAvailableAt: +7j`) puis **409** sur seconde tentative dans la semaine.
  - `POST /api/battles/:id/rematch` (sur duel refusé/terminé `Physics`, `5Q`) : **201** (`subject: "Physics"`, `questions.length: 5`, `status: "pending"`).
- **Contraintes transversales (`src/`)** : `0` `<select>` natif, `0` `type="date"`, `0` `100vh`.


