# MINDORA — Responsive & Mobile-First UI Audit (Phase W-BIS · W3)

**Date :** 2026-12-02  
**Périmètre :** Audit complet mobile-first des 13 écrans principaux, de la coque de navigation (`LayoutShell`), des modales et des pages publiques sur 5 viewports cibles : **360×800**, **390×844**, **412×915**, **768×1024**, **1024×768**.

---

## 1. Problèmes transversaux identifiés (Shell, Typographie, Modales)

| Zone | Fichier | Symptôme observé sur mobile (360–412px) | Impact | Correction planifiée |
| --- | --- | --- | --- | --- |
| **Wrapper principal flex** | `src/components/LayoutShell.tsx:244` | `<div className="flex min-h-screen flex-1 flex-col">` n'a pas `min-w-0 overflow-x-hidden`. Tout enfant large (tableau, input `min-w`, bulle de code/URL) force le dépassement horizontal (`scrollWidth > innerWidth`). | Débordement horizontal global | Ajouter `min-w-0 w-full overflow-x-hidden` sur le wrapper + `overflow-x: clip; max-width: 100%;` sur `html, body` (`src/index.css`). |
| **Header mobile** | `src/components/LayoutShell.tsx:246` | Barre supérieure mobile avec logo + badge crédits + 3 icônes (`h-11 w-11`) + bouton langue serrés sur `360px`. | Compression / risque de chevauchement à `360px` | Compacter `px-3`, gaps `gap-1`, libellés concis, `min-w-0`. |
| **Bottom Navigation mobile** | `src/components/LayoutShell.tsx:314` | Barre à `68px+`, padding généreux, pas alignée sur le gabarit `56px` (`h-14`) avec icônes `20px` et labels `10px`. | Hauteur verticale excessive réduisant le viewport utile | Fixer `h-14` (`56px`), `min-h-[48px]` touch target, icônes `20px` (`h-5 w-5`), texte `text-[10px]`, `pb-20` sur `<main>`. |
| **Échelle typographique & tokens** | `src/index.css` | Tailles fixes Tailwind (`text-4xl`, `text-6xl`, `text-3xl`) dans le Hero et la Focus View sans clamp/CSS tokens responsive (`--text-display`, `--text-h1..h3`, `--space-xs..xl`). | Titres trop gros sur `360px`, cards coupées | Définir les tokens CSS W3 (`@media (min-width: 768px)` & `1024px`) dans `src/index.css`. |
| **Modales sur mobile** | `src/components/MindoraComponents.tsx`, `src/site/PublicLayout.tsx`, `src/screens/ProfileAndSettingsViews.tsx` | Modales centrées `max-w-md/lg` avec `p-4` externe, trop étroites ou débordantes en hauteur pour Privacy, Cookies, Mentions légales, Followers, Chat/Groupes, APK. | Modales illisibles, boutons difficiles à toucher | Créer `src/components/ResponsiveModal.tsx` (bottom-sheet `<768px` avec barre de poignée, sticky header, `max-h-[90vh]`, `p-5/6`, modale centrée `max-w-[640px]` `>=768px`) et y migrer `ModalContainer` + modales publiques. |

---

## 2. Audit détaillé des 13 écrans applicatifs

| # | Écran | Route / Fichier | Constats sur 360px / 390px / 412px / 768px / 1024px | Plan de correction (W3–W6) |
| --- | --- | --- | --- | --- |
| 1 | **Home** | `/home` · `src/screens/HomeView.tsx` | Hero massif (`p-8`, `text-3xl`), grille `4` cartes KPI puis grille `4` actions rapides créant beaucoup de scroll vertical et une faible hiérarchie avant la ligne de flottaison. Pas de bloc « Dernières notifications » ni de guidage si `0` examen blanc. | Refonte complète W5 : Hero compact (`max-h-[240px]` mobile, 2 CTA), carte horizontale « Ta progression » + CTA « Commence par un mock exam », Programme du jour (max 3), Actions rapides `2×2`, Maîtrise par matière, 2–3 Dernières notifications, espacement `space-y-8`. |
| 2 | **Chat AI** | `/ai` · `src/screens/AiTutorView.tsx` | Sur `360px`, sidebar conversations + sélecteur de mode + citations + prompts rapides nécessitent une meilleure gestion `min-w-0`, retour à la ligne des badges/liens, et modales d'import/partage en bottom-sheet. En outre, bugs `"Authentication required"` sans Bearer + refresh token (W1). | `min-w-0` sur le conteneur messages, `break-words` sur markdown/citations, barre de mode scrollable sans débordement, modals via `ResponsiveModal`, Bearer + refresh auto W1. |
| 3 | **Planner** | `/planner` · `src/screens/PlannerViews.tsx` | État vide sans modèles guidés (« Examen dans 30 jours », etc.) ; cartes de planning et en-tête nécessitent une hiérarchie claire (anneau de progression + sessions restantes/terminées + ajout rapide). | Refonte W6 : 3 templates cliquables à l'état vide pré-remplissant `/planner/create?template=...`, résumé visuel actif + actions tactiles `min-h-[44px]/48px`. |
| 4 | **Learn** | `/learn` · `src/screens/LearnAndPapersViews.tsx` | Pas de recherche ni de filtres par catégorie, pas de bloc « Recommandé pour toi » basé sur `user.level`, comptes à droite peu lisibles. Dans `PastPapersView`, input `min-w-[220px]` risqué à `360px`. | Refonte W6 : barre de recherche, chips filtres interactives (`<button>`), bloc « Recommandé pour toi », cartes avec compteur aligné à droite. Remplacer `min-w-[220px]` par `w-full sm:min-w-[220px]`. |
| 5 | **Profile** | `/profile` · `src/screens/ProfileAndSettingsViews.tsx` | Bio susceptible d'afficher des caractères HTML (`<` `>`), trop de cartes/lignes empilées, pas de grille `2×2` stats compacte + grille badges `3×2` + Danger Zone dédiée avec suppression de compte confirmée par mot de passe. | W2 (validation anti-XSS `<`/`>`), W6 refonte (`200px` cover responsive, avatar `80px`, stats `2×2`, 6 badges `3×2`, 3 dernières activités, liens rapides compacts, Danger Zone `Logout` + `Delete account` en `ResponsiveModal`). |
| 6 | **Settings** | `/settings` · `src/screens/ProfileAndSettingsViews.tsx` | Cartes plates non regroupées, absence de bascule `publicProfile` directe, absence d'export JSON RGPD (`GET /api/users/me/export`), d'accès légal en bottom-sheet lisible et de suppression de compte. | Refonte W6 en 5 groupes : Apparence, Notifications, Confidentialité (profil public + export JSON), Compte (2FA / déconnexion / suppression), À propos (version + modales légales `ResponsiveModal` + réseaux). |
| 7 | **Notifications** | `/notifications` · `src/screens/AccountFeatureViews.tsx` | Boutons d'en-tête (`Actualiser`, `Tout lire`, `Tout effacer`) pouvant dépasser ou se tasser sur `360px`; cartes de préférences avec inputs `time` sur 2 colonnes à vérifier. | `flex-wrap` propre, `min-w-0` sur les items de notification, `break-words` sur les corps de texte, `min-h-[44px]` sur les actions. |
| 8 | **Groups** | `/groups`, `/groups/:id` · `src/screens/StudyGroupsViews.tsx` | Barre de filtres multi-selects et boutons d'action pouvant serrer à `360px`; WebSocket sans `?token=` en auth Bearer-only; modales paramètres/membres/QR petites sur mobile. | `grid-cols-1 sm:grid-cols-3` sur filtres, `min-w-0` sur chat groupe, `?token=` sur WS (W1), modales via `ResponsiveModal` (W4). |
| 9 | **DM** | `/messages`, `/messages/:id` · `src/screens/MessagesViews.tsx` | Vue conversation + barre de recherche pairs : s'assurer que les lignes longues et pièces audio/image tiennent dans `360px` (`max-w-[230px]` déjà présent sur `<audio>`), WS sans `?token=`. | `min-w-0 overflow-hidden` sur les items de liste DM, `?token=` sur WS (W1). |
| 10 | **Achievements** | `/achievements` · `src/screens/GamificationViews.tsx` | Carte d'en-tête XP/Série/Débloqués OK mais grille 3 colonnes sur desktop → 1 colonne sur mobile ; vérifier `min-w-0` sur titres longs. | `min-w-0` sur cartes badges, espacement uniforme `gap-4`. |
| 11 | **Battles** | `/battles`, `/battles/:id`, `/leaderboard` · `src/screens/GamificationViews.tsx` | Actions `PageHeader` (`Classement` + `Défier`) sur `360px` peuvent élargir l'en-tête ; tableau Leaderboard enveloppé dans `overflow-x-auto` OK, WS sans `?token=`. | `flex-wrap` sur actions header, `min-w-0` sur scoreboard 3 colonnes, `?token=` sur WS (W1). |
| 12 | **Contribute** | `/contribute`, `/contribute/:id` · `src/screens/LearnAndPapersViews.tsx` | Input tags `min-w-[140px]`, iframe PDF `h-[460px]` et `<pre>` extrait peuvent dépasser horizontalement sans `min-w-0` / `overflow-x-auto`. | `min-w-0 w-full` sur tags input, `break-words overflow-x-auto` sur `<pre>`, modale d'upload en `ResponsiveModal` bottom-sheet sur mobile. |
| 13 | **Stats / Progress** | `/progress` · `src/screens/ProfileAndSettingsViews.tsx` | Grille `4` KPI `sm:grid-cols-2 lg:grid-cols-4`, barres matières lisibles ; vérifier tailles ring/labels sur `360px`. | Assurer `min-w-0` sur les items matières et l'alignement responsive. |

---

## 3. Éléments annexes audités (Public Site & Admin)

- **`src/site/PublicHomeView.tsx`** : Boutons Hero/CTA avec `min-w-[200px]` / `min-w-[210px]` et `whitespace-nowrap` peuvent serrer sur `360px` → passer à `w-full sm:w-auto sm:min-w-[200px]`.
- **`src/site/PublicLayout.tsx`** : Modales `ApkUnavailableModal`, `IosNotifyModal`, `ReviewModal` → basculer vers `ResponsiveModal`.
- **`src/screens/StudySessionFocusView.tsx`** : Chrono `text-6xl` → passer à `text-5xl sm:text-6xl` pour éviter tout risque de débordement sur `360px`.
- **`src/screens/AdminPhaseRViews.tsx`** : Champ mot de passe `min-w-[240px]` et recherche FAQ `min-w-[200px]` → passer à `w-full sm:min-w-[200px]`.
