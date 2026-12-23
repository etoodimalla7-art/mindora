# Assistant Vitrine MINDORA (Q/R déterministe)

## 1. Principe & distinction produit
L'**Assistant Vitrine** est un guide conversationnel **100 % déterministe** intégré aux pages publiques de la vitrine web MINDORA :
- Il repose exclusivement sur un graphe de questions/réponses prédéfinies (`ShowcaseQaEntry`), stocké côté serveur.
- **Aucun LLM / aucune génération IA** (pas de Gemini, pas de réponses inventées).
- Il est totalement distinct du **Tuteur IA** de l'application mobile (qui, lui, fonctionne dans l'app native après consentement IA explicite).
- Si une recherche par mot-clé ne correspond à aucune Q/R active, l'assistant renvoie systématiquement le message de secours et les questions fréquentes racines (ou les liens vers `/download` et `/contact`).

## 2. Modèle de données (`src/types/mindora.ts`)
Collection persistée dans `MindoraDatabase.showcaseQaEntries` (`server/db.ts`, synchronisée JSON + PostgreSQL si configuré) :

| Champ | Type | Rôle |
| :--- | :--- | :--- |
| `id` | `string` | Identifiant unique (`qa-...`) |
| `questionFr` / `questionEn` | `string` | Question affichée en bouton et dans l'historique |
| `answerFr` / `answerEn` | `string` | Réponse prédéfinie (texte brut multi-lignes) |
| `category` | `ShowcaseQaCategory` | `"Gratuité" \| "Examens" \| "Téléchargement" \| "Fonctionnalités" \| "Compte" \| "Support" \| "Hors-ligne" \| "Confidentialité"` |
| `nextQuestionIds` | `string[]` | 0–6 IDs de questions suivantes suggérées (2–4 recommandées) |
| `order` | `number` | Ordre d'affichage croissant |
| `isRoot` | `boolean` | Affichée dès l'ouverture du panneau |
| `isActive` | `boolean` | Publiée (`true`) ou brouillon (`false`) |
| `viewCount` | `number?` | Compteur anonyme de consultations (incrémenté uniquement si consentement cookies actif) |
| `createdAt` / `updatedAt` | `string` | Dates ISO (`YYYY-MM-DD`) |

## 3. Seed initial (`server/assistantCatalog.ts`)
14 Q/R bilingues (FR + EN) ré-exportées depuis `server/catalog.ts` :
1. `qa-what-is-mindora` — C'est quoi MINDORA ? *(racine)*
2. `qa-is-free` — Est-ce gratuit ? *(racine)*
3. `qa-exams-covered` — Quels examens sont couverts ? *(racine — BEPC, Probatoire, Bac, GCE O/A, CAP, BTS, HND, Licence, Bachelor)*
4. `qa-how-download` — Comment télécharger l'app ? *(racine — Android / iOS)*
5. `qa-offline-mode` — Est-ce que ça marche hors-ligne ?
6. `qa-ai-tutor` — Comment fonctionne le Tuteur IA ?
7. `qa-mistake-notebook` — Qu'est-ce que le carnet d'erreurs ?
8. `qa-flashcards` — Comment réviser avec les flashcards ?
9. `qa-friends-chat` — Est-ce que je peux discuter avec des amis ?
10. `qa-data-privacy` — Comment sont protégées mes données ?
11. `qa-contact` — Comment vous contacter ?
12. `qa-leave-review` — Comment laisser un avis ?
13. `qa-beta-mode` — C'est quoi le mode Bêta ?
14. `qa-ios-release` — Quand sortira l'app sur iOS ?

Chaque entrée propose 3 questions suivantes actives, sans référence cassée ni orpheline.

## 4. Endpoints serveur (`server.ts`)

### Publics
- `GET /api/showcase/assistant` : retourne `{ rootIds, entries, categories, updatedAt }` filtré aux entrées actives, avec `nextQuestionIds` nettoyés.
- `GET /api/showcase/assistant/search?q=...` : recherche déterministe par mots-clés normalisés (sans regex utilisateur, sans LLM), rate-limitée (`45/min`). Retourne `{ query, matches, fallbackRootIds }`.
- `POST /api/showcase/assistant/track` : compteur anonyme `{ id, consent: true }`, rate-limité (`60/min`). Aucune donnée personnelle ni IP stockée ; sans `consent === true`, aucune incrémentation n'est effectuée.

### Administration (`requireAuth` + `requireAdminPermission("content.manage")` + journal d'audit)
- `GET /api/admin/assistant` : liste complète + diagnostics de graphe (`analyzeShowcaseQaGraph`).
- `POST /api/admin/assistant` : création d'une Q/R.
- `PATCH /api/admin/assistant/:id` : édition (texte, catégorie, liens, ordre, `isRoot`, `isActive`).
- `DELETE /api/admin/assistant/:id` : suppression + nettoyage automatique des références dans `nextQuestionIds` des autres entrées.
- `POST /api/admin/assistant/reorder` : réorganisation par tableau `orderedIds`.

## 5. Widget vitrine (`src/site/ShowcaseAssistantWidget.tsx`)
Monté dans `PublicFooter` (`src/site/PublicLayout.tsx`) :
- Visible sur **toutes les pages publiques de la vitrine** (`/`, `/features`, `/how-it-works`, `/download`, `/faq`, `/help`, `/reviews`, `/news`, `/news/:slug`, `/pricing`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`, `/404`).
- Masqué dans l'app native Capacitor (`isCapacitorNative()`), dans `/admin/*` et sur `/login`, `/register`, `/verify-otp`.
- Se décale automatiquement vers le haut lorsque le bandeau cookies est affiché pour éviter tout chevauchement.
- Accessibilité : `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap clavier (`Tab` / `Shift+Tab`), fermeture via `Escape` avec restauration du focus sur le bouton lanceur.
- Responsive & safe-area : hauteur bornée en `100dvh` (aucun `100vh`), marges `env(safe-area-inset-*)`, thèmes clair/sombre.
- Respect RGPD : événements `assistant_widget_open`, `assistant_question_click` et compteur serveur envoyés **uniquement** si `hasAnalyticsConsent()` est `true`.

## 6. Console d'administration (`/admin/assistant`)
Fichier : `src/screens/AdminAssistantView.tsx` (accessible depuis le tableau `/admin` et le header de `/admin/showcase`).
- Filtres par catégorie (`BottomSheetPicker`), statut et recherche.
- Création / édition bilingue FR/EN avec sélection par chips des questions suivantes.
- Réordonnancement par flèches (`↑`/`↓`) et par glisser-déposer (`drag & drop`).
- Suppression protégée par `ConfirmActionModal`.
- Onglet **Arbre de conversation** : rendu visuel depuis chaque racine + diagnostics temps réel des **questions orphelines**, **références cassées/inactives**, **culs-de-sac** et **boucles (cycles)**.
