# MINDORA Android — Refonte Design, Stabilité & Fonctionnalités (Chantiers 1–5)

## 1. Chantier 1 — Crashes & Cold-Start Login (Render)
- **Diagnostic et remontée Sentry (`src/utils/sentry.tsx`, `src/main.tsx`)** :
  - `MindoraErrorBoundary` capture toute exception React via `Sentry.captureException` et expose une vue de secours traduite avec réinitialisation sécurisée.
  - `installGlobalErrorHandlers()` capture les erreurs synchrones (`window.error`) et promesses rejetées non gérées (`unhandledrejection`) vers Sentry dès le boot.
- **Initialisation Capacitor avant montage React (`src/utils/authStorage.ts`, `src/main.tsx`)** :
  - `bootstrapCapacitorBeforeMount()` pré-charge `@capacitor/preferences` (état `has_seen_onboarding`, migration de l'ancienne clé `onboarding_done`, session locale) avant `createRoot(...).render(...)`, avec plafond strict de 700 ms pour éviter tout blocage du splash screen.
- **Cold-Start Render & Mode Hors-Ligne instantané (`src/store/MindoraContext.tsx`, `src/screens/AuthAndOnboarding.tsx`)** :
  - Timeout réseau porté à 60 s avec état `isWakingBackend` (indicateur discret de réveil serveur) et action `retryBackendConnection()`.
  - Remplacement de l'ancien encart ambre massif par un **snackbar discret en haut de l'écran** (`LoginScreen` / `RegisterScreen`), désactivation claire du bouton *Se connecter* si le serveur est injoignable et bouton **« Continuer hors-ligne »** ouvrant `/home` sans attente.

---

## 2. Chantier 2 — Expérience Mobile Native
- **Onboarding unique (`has_seen_onboarding`)** : Persisté dans `@capacitor/preferences` + `localStorage` via `authStorage.ts` (les slides d'accueil ne réapparaissent plus à chaque ouverture).
- **Bouton Retour Android (`src/store/MindoraContext.tsx`, `src/utils/backNavigation.ts`)** :
  - `replaceRootRoute()` réinitialise la pile d'historique lors des transitions vers `/home` (`login`, `verifyOtp`, `completeOnboarding`, `enterOfflineMode`).
  - L'appui sur Retour matériel ferme d'abord les modales/bottom sheets enregistrés, remonte l'historique interne si existant, et minimise proprement l'application sur `/home` via `App.minimizeApp()` sans jamais revenir sur `/login`.
- **Transitions fluides (`src/components/LayoutShell.tsx`, `src/App.tsx`)** : Transitions horizontales + fondu (`framer-motion`, `AnimatePresence mode="wait"`, respect de `prefers-reduced-motion`).

---

## 3. Chantier 3 — Refonte UI/UX Mobile-First
- **Sélecteur natif Bottom Sheet (`src/screens/ProfileAndSettingsViews.tsx`)** :
  - Remplacement des menus déroulants `<select>` débordants du *Style du Tuteur IA* (Édition de profil & Paramètres) par `AiStyleSelectorButton` ouvrant un `ResponsiveModal` (Bottom Sheet tactile `min-h-[52px]`, titre + description claire, état actif validé).
- **Alignement Notifications (`src/screens/AccountFeatureViews.tsx`)** : Cartes `rounded-2xl` avec icône `40x40`, ligne titre + horodatage `tabular-nums` alignée sur la ligne de base, corps lisible et barre d'action compacte (*Ouvrir →*, *Marquer lu*).
- **Hiérarchie de l'écran Accueil (`src/screens/HomeView.tsx`)** : Hero compact -> Préparation -> **Mes amis** -> Programme du jour -> Actions rapides (*Documents & Favoris*) -> Maîtrise par matière & Notifications récentes.

---

## 4. Chantier 4 — Fonctionnalités Complétées
1. **Favoris (`src/types/mindora.ts`, `server.ts`, `src/utils/offlineStore.ts`, `LearnAndPapersViews.tsx`, `FlashcardsViews.tsx`)** :
   - Bouton cœur sur chaque Annale (*Past Papers*), Document et Paquet de Flashcards + filtre **« Favoris »** avec compteur dynamique.
   - Persistance locale immédiate (`mindora_favorites_v1`) + synchronisation API (`/api/users/me/favorites/toggle`, `/api/users/me/favorites`) et file hors-ligne (`favorite_toggle`).
2. **FAQ GCE / Bac / Paiements / Technique (`src/screens/AccountFeatureViews.tsx`, `src/data/seedCatalog.ts`, `server/catalog.ts`, `src/site/PublicPages.tsx`, `src/screens/AdminPhaseRViews.tsx`)** :
   - Catégories étendues : `All`, `GCE`, `Bac`, `Payments`, `Technical`, `Account`, `AI` avec entrées bilingues FR/EN disponibles même hors-ligne et accordéon animé.
3. **Scores des Amis & Défis sur Home (`src/screens/HomeView.tsx`, `server.ts`, `server/db.ts`)** :
   - Section **« Mes amis »** exposant avatar/initiales, niveau, série (`j`), `XP`, victoires et bouton **« Défier »** ouvrant directement un duel 1v1 (`/battles/:id`).
4. **Accès Feedback dans Aide & Support (`src/screens/AccountFeatureViews.tsx`)** :
   - Bouton d'action **« Envoyer un feedback »** (en-tête + bannière dédiée) vers `/profile/feedback` en complément des contacts WhatsApp / e-mail / tickets.

---

## 5. Chantier 5 — Offline-First & Synchronisation
- **Mode hors-ligne complet (`src/store/MindoraContext.tsx`, `src/utils/offlineStore.ts`)** :
  - Révision des flashcards SM-2, lecture des annales/PDF en cache, consultation FAQ & favoris, et passage complet d'examens blancs avec notation locale immédiate hors connexion.
  - Replay automatique au retour réseau (`flushOfflineOutbox`) pour `flashcard_review`, `session_status`, `favorite_toggle`, et `mock_exam_submit` (`/api/mock-exams/:id/submit` avec carte `answers`).
