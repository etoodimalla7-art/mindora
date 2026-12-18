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

---

## 6. WS2-A & WS3 Lot 1 — Conformité Stores & Profil/Paramètres Natifs
1. **Consentement IA explicite (Apple 5.1.2(i) — `src/components/AiConsentModal.tsx`, `src/utils/authStorage.ts`, `server.ts`)** :
   - Modale bloquante avant le premier appel `/api/ai/*` nommant explicitement **Google Gemini**, détaillant les données envoyées (question, contexte récent, matière/niveau, extrait PDF/photo) et garantissant l'exclusion des identifiants privés.
   - Consentement persisté localement (`@capacitor/preferences` + `localStorage`) et côté backend (`/api/users/me/ai-consent`), consultable et révocable dans *Paramètres > Apparence & IA*.
   - Le moteur mathématique hors-ligne reste accessible sans appel réseau ni perte du brouillon si l'utilisateur refuse.
2. **Modération UGC — Signalement & Blocage (Apple 1.2 — `src/components/ReportAndBlockModals.tsx`, `src/components/ChatWidgets.tsx`, `StudyGroupsViews.tsx`, `MessagesViews.tsx`, `ProfileAndSettingsViews.tsx`, `server.ts`, `server/db.ts`)** :
   - Signalement en un geste (`group_message`, `dm_message`, `group`, `user`) via Bottom Sheet à motifs prédéfinis.
   - Blocage bilatéral avec masquage immédiat côté UI et serveur des messages/conversations/duels (`/api/users/me/block/:targetId`, `/api/users/me/blocked`), plus gestion complète des utilisateurs bloqués dans *Paramètres > Confidentialité*.
3. **Garde-fous hors-ligne & Feedback en file d'attente (`GamificationViews.tsx`, `ProfileAndSettingsViews.tsx`, `MindoraContext.tsx`)** :
   - Bannières *OÙ / QUOI / COMMENT* sur `/battles` et `/battles/:id` avec redirection vers les *Examens Blancs* hors-ligne et bouton *Réessayer*.
   - Mise en file locale automatique des feedbacks (`feedback_submit` dans `offlineStore.ts`) affichés comme *En attente hors-ligne · Synchro auto* dans l'historique et synchronisés à la reconnexion.
4. **Refonte Mobile-Native Profil, Édition, Paramètres & Safe-Areas (`BottomSheetPicker.tsx`, `ResponsiveModal.tsx`, `LayoutShell.tsx`, `index.html`, `src/index.css`)** :
   - Remplacement intégral des `<select>` de `EditProfileView`, `AiTutorView`, `BattlesListView`, `GroupDetailInfoView` et `LeaderboardView` par `BottomSheetPicker` ou segments tactiles.
   - Listes groupées style WhatsApp/Instagram (`36x36px` icon tiles, `min-h-[56px]` rows, zéro capsule décorative) dans `ProfileView` et `SettingsView`, avec support `viewport-fit=cover` et `env(safe-area-inset-*)`.

---

## 7. WS2-B (Lot 1) & WS3 Lot 2 — Carnet d'erreurs, Statistiques SM-2 & Écrans d'Étude Tactiles
1. **Carnet d'erreurs automatique (`src/utils/mistakes.ts`, `src/screens/MistakeNotebookView.tsx`, `server.ts`, `server/db.ts`, `MindoraContext.tsx`, `offlineStore.ts`)** :
   - Agrégation automatique de toutes les questions ratées en Quiz IA ou Examen blanc lors de `submitMockExam` (côté client hors-ligne et côté backend), dédupliquées par question.
   - Nouveaux endpoints `GET /api/users/me/mistakes` (filtres `subject`, `sourceType`, `status`) et `POST /api/users/me/mistakes/:id/review` avec replay en file d'attente hors-ligne (`mistake_review`) et bonus `+5 XP` en remédiation réussie.
   - Écran dédié `/mistakes` accessible depuis le Hub Apprendre et depuis les écrans Examens blancs / Résultats, avec compteurs (*À revoir / Maîtrisées / Taux*), filtres par matière et type d'examen via `BottomSheetPicker`, et session interactive de remédiation ciblée.
2. **Statistiques SM-2 détaillées (`src/utils/sm2Stats.ts`, `src/screens/FlashcardsViews.tsx`)** :
   - Calcul des métriques par paquet et globales : cartes *Maîtrisées* (répétitions >= 2 & intervalle >= 6j), *En cours*, *À revoir*, taux de rétention, facteur de facilité moyen (`EF`), compte à rebours vers la prochaine révision et prévision de charge sur 7 jours.
   - Barre segmentée visuelle sur chaque paquet + modale détaillée accessible en un geste et résumé SM-2 enrichi en fin de séance.
3. **Harmonisation tactile & clavier des écrans d'étude (`ResponsiveModal.tsx`, `BottomSheetPicker.tsx`, `PlannerViews.tsx`, `StudySessionFocusView.tsx`, `LearnAndPapersViews.tsx`, `FlashcardsViews.tsx`, `MockExamViews.tsx`)** :
   - Suppression à 100 % des `<select>` natifs dans les écrans d'étude au profit de `BottomSheetPicker` et de boutons segmentés (`min-h-[44px]`/`min-h-[48px]`).
   - Adoption de `dvh` (`max-h-[90dvh]`, `md:max-h-[85dvh]`, `max-h-[82dvh]`) et d'`enterKeyHint` + `type="search"` pour résister au clavier virtuel Android.
   - Suppression des capsules statiques `rounded-full` restantes sur les statuts de contribution au profit d'indicateurs textuels épurés.

---

## 8. WS2-B (Lot 2) — Export PDF/Fiches & Recherche Enrichie des Annales
1. **Export PDF & Fiches texte 100 % hors-ligne (`src/utils/studyExport.ts`, `src/screens/FlashcardsViews.tsx`, `src/screens/MistakeNotebookView.tsx`, `@capacitor/share`, `@capacitor/filesystem`)** :
   - Générateur PDF A4 multi-pages autonome (sans appel réseau) et export en fiche texte structurée `.txt` avec titre, date d'export, cartes SM-2 (recto, verso, indice, statut) ou questions ratées (énoncé, réponse choisie, réponse correcte, explication).
   - Sur Android/Capacitor : écriture via `@capacitor/filesystem` (cache + archive persistante `mindora_exports`) puis partage natif via `@capacitor/share` (avec repli hors-ligne propre si le partage est annulé). Sur navigateur Web : téléchargement direct via `Blob`.
   - Boutons explicites **« Exporter en PDF »** et **« Exporter en fiche texte »** accessibles sur chaque paquet de flashcards (bouton dédié, modale *Gérer les cartes* et modale *Statistiques SM-2*) ainsi que sur le *Carnet d'erreurs*.
2. **Recherche, tri & filtrage enrichis des Annales (`src/screens/LearnAndPapersViews.tsx`, `src/types/mindora.ts`, `server/catalog.ts`)** :
   - Champ de recherche visible en haut de `/past-papers` (`type="search"`, `enterKeyHint="search"`) couvrant matière, année et examen (`GCE`, `Bac`, `WAEC`, pays).
   - Filtres combinables sans aucun `<select>` natif : segments d'examen (*Tous*, *GCE*, *Bac*, *WAEC*, *BEPC / BTS / HND*), 3 sélecteurs `BottomSheetPicker` (*Matière*, *Année*, *Tri : Pertinence / Plus récentes / Plus anciennes / Matière A–Z*) et bascule *Favoris*.
- **État vide explicite (« Aucune annale trouvée — modifie tes filtres »)** avec réinitialisation en un geste, cibles tactiles `>= 44px` et modales adaptées aux claviers virtuels (`max-h-[82dvh]`, `h-[52dvh]`, safe-area).

---

## 9. WS2-C (Lot 1) — Défis entre amis enrichis & Rappels locaux planifiés
1. **Défis entre amis enrichis (`src/screens/GamificationViews.tsx`, `src/screens/HomeView.tsx`, `src/screens/ProfileAndSettingsViews.tsx`, `server.ts`, `server/db.ts`, `MindoraContext.tsx`)** :
   - Création de duel personnalisée (`ResponsiveModal` + `BottomSheetPicker` amis en priorité & matière + sélecteur tactile `5 / 10 / 15` questions avec durée adaptée `180s / 300s / 450s`).
   - Notifications in-app et push lors de la **réception**, l'**acceptation** et la **fin** d'un duel (avec déduplication côté serveur).
   - Historique clair des duels (*Victoires / Défaites / Égalités / En cours*) sur `/battles`, bilan `V-D` par ami dans « Mes amis » sur Home, et accès « Mes duels & scores » dans le profil sans badges `rounded-full` décoratifs.
   - Bannières hors-ligne explicites avec bouton **« Réessayer »** sur `/battles` et dans « Mes amis ».
2. **Notifications locales planifiées — rappels quotidiens (`src/utils/localReminders.ts`, `@capacitor/local-notifications`, `ProfileAndSettingsViews.tsx`, `AccountFeatureViews.tsx`, `server/push.ts`)** :
   - Rappel quotidien contextualisé (*« Tu as X cartes à revoir aujourd'hui »* / erreurs en attente) via `@capacitor/local-notifications` sur Android (canal `mindora_study_reminders`) et repli Web Notification / in-app hors-Capacitor.
   - Activation/désactivation, aperçu en direct, choix de l'heure via `BottomSheetPicker` (0 `<select>` natif) et bouton **« Tester le rappel »** dans *Paramètres* et *Notifications*.
   - Remplacement du dernier `<select>` dans `AccountFeatureViews.tsx` (`SupportView`) par `BottomSheetPicker`.
