# MINDORA — Checklist de Terminaison Pré-WS7 (Lots 1 à 9)

Date : 2026-12-18  
Périmètre : Lots 1 à 9 livrés avant tests sur appareils physiques Android/iOS et soumission stores (`WS7`).

> **Note de transparence** : les éléments cochés **[x]** ont été implémentés et vérifiés dans le code/sandbox Linux (`tsc --noEmit`, `npm run build`, `npx cap sync android`, `run_e2e_v2.mjs`, `run_security_v4.mjs`). Les éléments **[ ]** requièrent un appareil réel, un compte tiers/clé API de production ou une action manuelle hors sandbox.

---

## 1. Fonctionnalités Livrées (Lots 1 à 9)

- [x] **Lot 1 — Basiques P0** : Recherche globale `/search`, `PullToRefresh`, `PaginationBar`, Deep Links (`mindora://` + `https://`), `ConfirmActionModal` sur suppressions destructrices, bloc « Activité récente » (`HomeView`), « Vérifier les mises à jour » (`/api/app/version`), bannière cookies RGPD.
- [x] **Lot 2 — Sécurité, RGPD & Admin RBAC** : `/admin/audit-logs`, `/admin/roles` (matrice `super_admin`/`admin`/`moderator`/`support`/`student`), sessions actives & révocation, changement MDP + `PasswordStrengthMeter`, lockout 5 essais / 15 min, export & purge/anonymisation RGPD.
- [x] **Lot 3 — Stockage, Quota & Téléchargements** : `storageManager.ts` (jauge + purge sélective cache), bannière globale `QuotaExceededError`, streaming PDF (`downloadManager.ts`, pause/reprise HTTP `206 Range`, annulation), progression upload XHR, `ShareResourceModal` + vérifications blocages/UGC.
- [x] **Lot 4 — Site Public, `/download` & SEO** : Pages `/download` (APK/QR/SHA-256/stores), `/how-it-works`, `/faq`, captures WebP optimisées, avis réels modérés (`/admin/reviews`), consentement cookies strict, `sitemap.xml` / `robots.txt` / JSON-LD (`docs/SITE_LIGHTHOUSE.md`).
- [x] **Lot 5 — Planner Pro** : Vues Jour / Semaine / Mois, report 1 tap (`RescheduleSessionSheet`), Fait / Annulé / Supprimer + Historique, stats adhérence (`PlannerAdherenceCard`), synchro hors-ligne (`offlineOutbox` dernier arrivé gagne), lien Examens/Erreurs → Planner, rappels locaux séances.
- [x] **Lot 6 — Chat & Communauté Avancés** : Présence en ligne (`PresenceBadge` + heartbeat + WS), typing (`typing:start`/`typing:stop`), accusés 3 états (`deliveredAt`), badges non-lus globaux, recherche/filtres in-chat, archivage/suppression fil DM, pagination 50 msgs, prévisualisation média, réactions emoji, fil `/community` + modération `/admin/community`.
- [x] **Lot 7 — Tuteur IA Complet** : Historique searchable & paginé, codes d'erreur structurés (`503`/`504`/`502`/`402`) + bouton « Réessayer », fallback mathématique hors-ligne (`mathEvaluator.ts`), feedback 👍/👎 (`POST /api/ai/feedback`), purge RGPD IA (`DELETE /api/ai/conversations`), Révision Express 5 min (`/express-revision`).
- [x] **Lot 8 — Notifications, Design & Accessibilité** : Onglets catégories + badges non-lus + groupement par jour + toggle lu/non-lu (`POST /api/notifications/:id/unread`), émetteurs XP/communauté/signalements, guidage Réglages OS si permission refusée sans boucle, typing pluralisé `role="status"`, **0 `<input type="date">` brut** (6 remplacés par `DatePickerSheet`), cibles tactiles `>=44px`, lien clavier `skip-to-content`, `overflow-wrap` zoom 200%, sidebar tablette `md:w-56 lg:w-64`.
- [x] **Lot 9 — Signature Features & QA Finale** :
  - Bloc adaptatif **« Prochaine meilleure action »** (`src/utils/nextBestAction.ts`, `HomeView.tsx`).
  - **Revanche 1v1** (`POST /api/battles/:id/rematch`, `BattlesListView`, `BattleArenaView`).
  - **Bouclier de série hebdomadaire** (`POST /api/users/me/streak-shield`, `HomeView`, `AchievementsView`).
  - Script de seed reproductible **`scripts/seed_e2e.ts`**.
  - Relance réussie de **`run_e2e_v2.mjs` (6/6 PASS)** et **`run_security_v4.mjs` (9/9 PASS)**.

---

## 2. Parité Contrôle Admin (P0 / P1)

| Domaine P0 / P1 | Contrôlable depuis l'admin ? | Écran(s) Admin |
| :--- | :--- | :--- |
| Utilisateurs, suspension, rôles RBAC | **Oui** | `/admin/users`, `/admin/roles`, `/admin/activity` |
| Journaux d'audit & sécurité | **Oui** | `/admin/audit-logs` |
| Groupes d'étude & messages | **Oui** | `/admin/groups`, `/admin/messages` |
| Communauté & signalements UGC | **Oui** | `/admin/community`, `/admin/reports` |
| Contributions PDF & crédits | **Oui** | `/admin/contributions` |
| Avis publics, FAQ, À propos, Support | **Oui** | `/admin/reviews`, `/admin/faq`, `/admin/about`, `/admin/support-contacts` |
| Abonnements, paiements MoMo & quotas | **Oui** | `/admin` (Contenus & Billing / Quotas) |
| KPIs, rétention, funnel & exports CSV | **Oui** | `/admin/analytics`, `/admin/metrics` |
| Bouclier de série / duels (triche & audit) | **Oui (lecture)** | Journalisé dans `/admin/audit-logs` (`STREAK_SHIELD_USED`) & duels supervisables |

---

## 3. Vérifications Transversales Finales

- [x] **0 `<select>` natif** dans `src/`
- [x] **0 `type="date"` brut** dans `src/`
- [x] **0 `100vh`** dans `src/`
- [x] **Safe-area + `dvh`** conservés sur modales, headers, bottom nav et composer
- [x] **`tsc --noEmit`**, **`npm run build`**, **`npx cap sync android`** : vérifiés après Lot 9

---

## 4. Éléments Différés (P2) & Hors Scope v1.0

- **Différés P2 (post-v1.0)** :
  - Digest hebdomadaire généré par IA (les rapports hebdomadaires déterministes/notifications existent déjà).
  - Découpage fin (manual chunk Vite) de `pdfjs-dist` pour réduire le bundle principal JS.
  - Intégration **StoreKit 2** sur iOS si sortie du mode `freeBetaMode = true` (v1.1+).
  - Passerelles marchandes MTN MoMo / Orange Money de production avec webhooks signés.
- **Hors scope sandbox Linux** :
  - Tests physiques **Android 13+** (permission `POST_NOTIFICATIONS`, Gboard, Pull-to-Refresh, Deep Links, Predictive Back) et **iOS TestFlight** (APNs, Dynamic Island, WKWebView, Guideline 3.1.1/5.1.1).
  - Audit Lighthouse Chrome réel sur l'URL déployée.
  - Configuration des secrets de production (`GEMINI_API_KEY`, PostgreSQL/Redis, `VITE_SENTRY_DSN`, `firebase`/APNs).
  - Dépôt Git distant (absent de cet environnement sandbox) et publication store (**WS7**).

---

## 5. Feuille de Route Immédiate Avant WS7

- [ ] Exécuter la matrice **A01–A12** (Android) et **I01–I09** (iOS) dans `docs/QA_REAL_DEVICE.md`.
- [ ] Configurer `GEMINI_API_KEY`, `DATABASE_URL` / `REDIS_URL` (si actifs en prod), FCM/APNs et `VITE_SENTRY_DSN`.
- [ ] Exécuter un run Lighthouse sur l'URL de production et archiver dans `docs/SITE_LIGHTHOUSE.md`.
- [ ] Lancer **WS7** (soumission Google Play & App Store TestFlight / Review).
