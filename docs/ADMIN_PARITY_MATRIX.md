# Matrice de parité Admin MINDORA (Vitrine ↔ App Mobile ↔ Backend)

Dernière mise à jour : Lot 2 Admin.  
Légende : **Oui** = CRUD/contrôle complet dans la console Admin · **Partiel** = lecture/action ciblée ou mixte · **Env** = variable serveur/build (par sécurité, jamais exposée dans l'UI).

## 1. Vitrine publique (`src/site/`)

| Contenu / Section vitrine | Route publique | Flux API public | Contrôlable Admin | Route Admin | Fichier principal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Avis étudiants (modération, notes, filtres, suppression) | `/reviews`, `/` | `GET /api/reviews/public` | **Oui** | `/admin/showcase/reviews` | `src/screens/AdminShowcaseViews.tsx` |
| Témoignages éditoriaux mis en avant (FR/EN) | `/` (section Avis) | `GET /api/showcase/public` | **Oui** | `/admin/showcase/testimonials` | `src/screens/AdminShowcaseViews.tsx`, `src/site/PublicHomeView.tsx` |
| Actualités / Blog (liste, catégories, détail article) | `/news`, `/news/:slug`, `/` | `GET /api/showcase/public` | **Oui** | `/admin/showcase/news` | `src/screens/AdminShowcaseViews.tsx`, `src/site/PublicPages.tsx` |
| FAQ publique & App (FR/EN, catégories, ordre, publication) | `/faq`, `/help` | `GET /api/showcase/public`, `GET /api/faq` | **Oui** | `/admin/showcase/faq` | `src/screens/AdminShowcaseViews.tsx`, `src/screens/AdminPhaseRViews.tsx` |
| Pages légales (`/privacy`, `/terms`, `/cookies` FR/EN) | `/privacy`, `/terms`, `/cookies` | `GET /api/showcase/public` | **Oui** | `/admin/showcase/legal` | `src/screens/AdminShowcaseViews.tsx`, `src/site/PublicPages.tsx` |
| Histoire / À propos (nom, version, slogans, équipe, changelog) | `/about` | `GET /api/showcase/public` | **Oui** | `/admin/showcase/about` | `src/screens/AdminShowcaseViews.tsx`, `src/screens/AdminPhaseRViews.tsx` |
| Boîte de réception Contact (`new`/`read`/`resolved`, suppression) | `/contact` | `POST /api/contact` | **Oui** | `/admin/showcase/contact` | `src/screens/AdminShowcaseViews.tsx` |
| Paramètres vitrine (titre/SEO, liens stores, APK, réseaux, thème) | Toutes pages vitrine | `GET /api/showcase/public` | **Oui** | `/admin/showcase/settings` | `src/screens/AdminShowcaseViews.tsx`, `src/site/usePublicShowcase.ts` |
| Grille tarifaire (plans officiels) | `/pricing`, `/` | `GET /api/plans/public` | **Oui** | `/admin/subscriptions` | `src/screens/AdminContentAndBillingViews.tsx` |
| Lien APK binaire signé / version | `/download` | `GET /api/app/version` + `showcaseSettings.apkDownloadUrl` | **Partiel** (URL custom en admin ; compilation binaire via CI) | `/admin/showcase/settings` | `src/site/PublicPages.tsx` |
| Assistant Vitrine (Q/R prédéfinies, arbre, recherche mots-clés, clics RGPD) | Toutes pages vitrine | `GET /api/showcase/assistant`, `GET /api/showcase/assistant/search` | **Oui** | `/admin/assistant` | `src/screens/AdminAssistantView.tsx`, `src/site/ShowcaseAssistantWidget.tsx`, `server/assistantCatalog.ts` |

## 2. App mobile (`src/screens/`) & Backend (`server.ts`)

| Feature mobile / produit | Contrôlable Admin | Route Admin | Endpoints Admin | Fichier principal |
| :--- | :--- | :--- | :--- | :--- |
| Flashcards officielles (CRUD + publication) | **Oui** | `/admin/content` | `GET/POST/PATCH/DELETE /api/admin/flashcards` | `src/screens/AdminContentAndBillingViews.tsx` |
| Examens blancs officiels (CRUD + publication) | **Oui** | `/admin/content` | `GET/POST/PATCH/DELETE /api/admin/mock-exams` | `src/screens/AdminContentAndBillingViews.tsx` |
| Annales officielles (CRUD + corrigés) | **Oui** | `/admin/content` | `GET/POST/PATCH/DELETE /api/admin/past-papers` | `src/screens/AdminContentAndBillingViews.tsx` |
| FAQ intégrée dans l'app | **Oui** | `/admin/showcase/faq` | `GET/POST/PATCH/DELETE /api/admin/faq` | `src/screens/AdminShowcaseViews.tsx` |
| Contributions utilisateurs (PDF/annales soumises) | **Oui** | `/admin/contributions` | `GET /api/admin/contributions`, `PATCH .../approve\|reject` | `src/screens/AdminPhaseRViews.tsx` |
| Utilisateurs (recherche, activité, suspension, rôle, révocation sessions) | **Oui** | `/admin/users`, `/admin/users/:id` | `GET /api/admin/users`, `PATCH .../suspend\|role\|subscription`, `POST .../revoke-sessions` | `src/screens/AdminControlViews.tsx` |
| Rôles & Permissions (RBAC) | **Oui** | `/admin/roles` | `GET /api/admin/roles`, `PATCH /api/admin/users/:id/role` | `src/screens/AdminAuditViews.tsx` |
| Journal d'audit sécurité & actions admin | **Oui** | `/admin/audit-logs` | `GET /api/admin/audit-logs` | `src/screens/AdminAuditViews.tsx` |
| Flux d'activité temps réel | **Oui** | `/admin/activity` | `GET /api/admin/activity/feed` | `src/screens/AdminControlViews.tsx` |
| Groupes d'étude (inspection, messages, suspension, suppression) | **Oui** | `/admin/groups` | `GET /api/admin/groups`, `PATCH .../suspend`, `DELETE /api/admin/groups/:id` | `src/screens/AdminControlViews.tsx` |
| Modération messages (groupes & DM) | **Oui** | `/admin/messages` | `GET /api/admin/messages`, `PATCH .../flag`, `DELETE /api/admin/messages/:id` | `src/screens/AdminControlViews.tsx` |
| Signalements utilisateurs (file + sanctions) | **Oui** | `/admin/reports` | `GET /api/admin/reports`, `PATCH /api/admin/reports/:id` | `src/screens/AdminControlViews.tsx` |
| Fil communautaire public (modération) | **Oui** | `/admin/community` | `GET /api/admin/community/posts`, `DELETE .../posts/:id` | `src/screens/AdminCommunityView.tsx` |
| Duels 1v1 (supervision & suppression) | **Oui** | `/admin/operations` | `GET /api/admin/battles`, `DELETE /api/admin/battles/:id` | `src/screens/AdminContentAndBillingViews.tsx` |
| Diffusion de notifications push & in-app | **Oui** | `/admin/operations` | `POST /api/admin/notifications/broadcast` | `src/screens/AdminContentAndBillingViews.tsx` |
| Abonnements, quotas & paiements Mobile Money | **Oui** | `/admin/subscriptions` | `GET /api/admin/subscriptions/overview`, `PATCH .../quotas`, `PATCH /api/admin/payments/:id` | `src/screens/AdminContentAndBillingViews.tsx` |
| Contacts Support (WhatsApp, email, téléphone, ordre) | **Oui** | `/admin/support-contacts` | `GET/POST/PATCH/DELETE /api/admin/support/contacts` | `src/screens/AdminPhaseRViews.tsx` |
| Retours bêta & réponses admin | **Oui** | `/admin/feedback` | `GET /api/admin/feedback`, `PATCH .../feedback/:id`, `POST .../reply` | `src/screens/AdminPhaseRViews.tsx` |
| Statistiques (DAU/WAU/MAU, rétention, funnel, top features, CSV) | **Oui** | `/admin/analytics`, `/admin/metrics` | `GET /api/admin/analytics/*`, `GET /api/admin/metrics` | `src/screens/AdminAnalyticsViews.tsx`, `src/screens/AdminControlViews.tsx` |
| Clé IA (`GEMINI_API_KEY`) & identifiants push FCM/APNs | **Env** | — (sécurité serveur) | Variables d'environnement serveur | `.env.example`, `server.ts`, `server/push.ts` |

## 3. Ce qui reste hors périmètre ou hardcodé volontairement
- Les **copies UI système** (labels de boutons, messages d'accessibilité FR/EN) restent dans `src/i18n/site.ts` et `src/i18n/translations.ts`.
- Les **clées secrètes** (`GEMINI_API_KEY`, SMTP, FCM, secrets JWT/OAuth) restent exclusivement dans l'environnement serveur.
- La **compilation binaire Android/iOS signée** se fait via GitHub Actions (`.github/workflows/android-release.yml`, `ios-release.yml`), tandis que l'URL de téléchargement final peut être surchargée en direct via `/admin/showcase/settings`.
