# MINDORA — Guide d'exploitation de la console Admin

> Guide opérationnel synthétique pour piloter la vitrine publique, l'assistant vitrine, l'app mobile, la modération, les abonnements et les statistiques depuis `/admin`.
> Détail exhaustif des endpoints et fichiers : [`docs/ADMIN_PARITY_MATRIX.md`](./ADMIN_PARITY_MATRIX.md).

---

## 1. Accès & sécurité

- Connexion réservée aux comptes disposant d'un rôle admin (`super_admin` ou rôle autorisé RBAC).
- Le compte initial `admin@mindora.dev` est créé via `npx tsx scripts/seed_admin_demo.ts` (pensez à **changer le mot de passe** et activer la **2FA TOTP** dès le premier accès en production).
- Les secrets techniques (`GEMINI_API_KEY`, SMTP, FCM/APNs, secrets JWT/OAuth) sont **exclusivement** gérés par variables d'environnement serveur — jamais dans l'interface Admin.

## 2. Vitrine publique (`/admin/showcase/*`)

| Route Admin | Ce que vous pilotez | Effet visible |
| :--- | :--- | :--- |
| `/admin/showcase/settings` | Titre/SEO, thèmes, réseaux sociaux, **Play Store URL**, **App Store URL**, URL APK personnalisée | Toutes pages vitrine, Home (`/`), Footer et `/download` |
| `/admin/showcase/reviews` | Modération des avis étudiants publics (notes, filtres, suppression) | `/reviews` et `/` |
| `/admin/showcase/testimonials` | Témoignages éditoriaux mis en avant (FR/EN) | Section Avis sur `/` |
| `/admin/showcase/news` | Articles / Actualités (création, catégories, publication, suppression) | `/news`, `/news/:slug` et `/` |
| `/admin/showcase/faq` | Questions fréquentes FR/EN (catégories, ordre, publication) | `/faq` (vitrine) et `/help` (app mobile) |
| `/admin/showcase/legal` | Pages légales FR/EN (Confidentialité, CGU, Cookies) | `/privacy`, `/terms`, `/cookies` |
| `/admin/showcase/about` | Histoire, mission, équipe, version et changelog | `/about` |
| `/admin/showcase/contact` | Boîte de réception Contact (`new` / `read` / `resolved`, suppression) | Messages envoyés depuis `/contact` |

## 3. Assistant Vitrine (`/admin/assistant`)

- Pilote l'arbre de Q/R **déterministes** (sans LLM) affiché dans le widget public `<ShowcaseAssistantWidget />`.
- Permet de créer/modifier/réordonner les entrées, définir les questions racines, les suggestions suivantes (2–4 clics), les mots-clés de recherche (`GET /api/showcase/assistant/search`) et consulter les statistiques de clics respectueuses du RGPD.

## 4. App mobile, contenus & opérations

- `/admin/content` : CRUD complet et publication des **flashcards officielles**, **examens blancs officiels** et **annales officielles** (avec corrigés).
- `/admin/contributions` : file de validation (`approve` / `reject`) des PDF et annales soumis par la communauté.
- `/admin/operations` : supervision/suppression des duels 1v1, diffusion de notifications push & in-app (`broadcast`), et pilotage des flags produit (ex. `freeBetaMode` pour la soumission App Store v1.0).

## 5. Utilisateurs, RBAC & traçabilité

- `/admin/users` & `/admin/users/:id` : recherche, consultation d'activité, changement de rôle, suspension/réactivation, ajustement d'abonnement et révocation immédiate des sessions.
- `/admin/roles` : consultation des rôles et attribution fine des permissions (RBAC).
- `/admin/audit-logs` : historique immuable des actions sensibles et de sécurité admin.
- `/admin/activity` : flux d'activité temps réel.

## 6. Modération (conformité Apple 1.2 & Google Play)

- `/admin/reports` : file de traitement des signalements utilisateurs (sanctions, clôture). Traiter les signalements critiques **sous 24h**.
- `/admin/groups` : inspection des groupes d'étude, messages internes, suspension et suppression.
- `/admin/messages` : modération des messages de groupes et DM (marquage `flag`, suppression).
- `/admin/community` : modération et suppression des publications du fil communautaire public.

## 7. Abonnements, quotas & paiements

- `/admin/subscriptions` :
  - Gestion de la grille tarifaire officielle (reflétée en direct sur `/pricing` et `/`).
  - Supervision des abonnements actifs et ajustement des quotas IA.
  - Validation / suivi des paiements Mobile Money (statuts en attente, validés, expirés, échoués).

## 8. Support & retours bêta

- `/admin/support-contacts` : gestion des canaux support (WhatsApp, e-mail, téléphone, ordre d'affichage).
- `/admin/feedback` : lecture, changement de statut et réponse aux retours envoyés depuis l'app.

## 9. Statistiques & pilotage

- `/admin/analytics` et `/admin/metrics` : suivi DAU/WAU/MAU, rétention, funnel d'activation, fonctionnalités les plus utilisées et export CSV.

## 10. Opérations liées à la mise en production WS7

1. Vérifier que les comptes de production sont seedés (`npx tsx scripts/seed_admin_demo.ts`).
2. Vérifier que `demo@mindora.dev` possède suffisamment de crédits IA pour les reviewers Play Store / App Store.
3. Activer `freeBetaMode` dans `/admin/operations` si le lancement iOS v1.0 s'effectue sans achats intégrés StoreKit 2.
4. Une fois les fiches stores publiques, saisir `playStoreUrl` et `appStoreUrl` dans `/admin/showcase/settings` (ou via `PLAY_STORE_URL` / `APP_STORE_URL`) pour activer instantanément tous les liens de la vitrine.
5. Vérifier quotidiennement `/admin/reports` et `/admin/showcase/reviews` après ouverture publique.
