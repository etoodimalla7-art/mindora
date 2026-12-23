# MINDORA — Guide de configuration Production

Ce document centralise les variables d'environnement et réglages indispensables pour éviter les erreurs **« serveur offline »** et **« IA indisponible (503) »** en production.

## 1. Backend API (Render — `https://mindora-w3jv.onrender.com`)

Variables d'environnement à définir dans **Render → Dashboard → Environment** :

| Variable | Obligatoire | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Oui (IA)** | Clé API Google Gemini côté serveur uniquement. Sans elle, `POST /api/ai/chat` renvoie proprement `HTTP 503`. |
| `GEMINI_MODEL` | Optionnel | Modèle par défaut utilisé par le serveur si surchargé. |
| `ALLOWED_ORIGINS` | **Recommandé** | Liste séparée par des virgules des domaines autorisés par CORS (ex. `https://mindora.dev,https://www.mindora.dev`). |
| `APP_BASE_URL` | Recommandé | URL publique de la vitrine/app (ex. `https://mindora.dev`). |
| `DATABASE_URL` | Recommandé | Chaîne PostgreSQL persistante (sinon fallback fichier JSON local `.data/mindora-db.json` non durable sur Render Free). |
| `REDIS_URL` | Optionnel | Redis pour rate-limiting partagé et scaling WebSocket. |
| `SENTRY_DSN` | Optionnel | Monitoring des erreurs backend. |
| `FCM_SERVICE_ACCOUNT_JSON` | Push Android | Compte de service Firebase Admin (JSON complet ou base64) pour FCM HTTP v1. |

> **Cold Start (Render Free)** : un service inactif met 30 à 60 secondes à se réveiller.
> Le client mobile utilise déjà un timeout de `60_000 ms` (`API_FETCH_TIMEOUT_MS` dans `src/utils/apiBase.ts`).
> Le site vitrine public (`/`, `/features`, `/download`, `/reviews`, etc.) **ne bloque jamais** son affichage en cas d'erreur réseau ou de démarrage à froid du serveur.

## 2. Séparation Vitrine Web / App Mobile / Admin

| Surface | Hôte | Routes actives | Variable `VITE_ENABLE_WEB_APP` |
| :--- | :--- | :--- | :--- |
| **Site vitrine public** | Web (`mindora.dev`) | `/`, `/features`, `/how-it-works`, `/download`, `/faq`, `/reviews`, `/pricing`, `/contact`, `/help`, `/about`, `/privacy`, `/terms`, `/cookies` | Absente / `false` |
| **Console Admin Web** | Web (`mindora.dev/admin`) | `/login`, `/admin`, `/admin/*` | Absente / `false` |
| **App mobile étudiante** | Capacitor Android / iOS | Toutes les routes (`/home`, `/ai`, `/flashcards`, `/planner`, etc.) | Non nécessaire (détecté via `isCapacitorNative()`) |
| **Preview / QA Web** | Environnement local ou staging | Toutes les routes étudiantes + Admin | `true` |

## 3. Build Frontend (Vitrine & Mobile CI)

| Variable | Valeur recommandée |
| :--- | :--- |
| `VITE_API_BASE_URL` | `https://mindora-w3jv.onrender.com` |
| `VITE_PUBLIC_WEB_URL` | `https://mindora.dev` |
| `VITE_ENABLE_WEB_APP` | `false` (vitrine prod) ou `true` (staging/QA) |

## 4. Diagnostic rapide : « Pourquoi l'IA ne répond pas ? »

1. Vérifier que `GEMINI_API_KEY` est bien configurée dans Render et que le service a été redéployé.
2. Vérifier `GET https://mindora-w3jv.onrender.com/api/health` → doit répondre `200 OK`.
3. Dans l'app mobile, vérifier que l'étudiant a accepté la modale de consentement IA (`AiConsentModal`) et n'est pas hors-ligne.
4. En mode hors-ligne, la calculatrice mathématique locale (`src/utils/mathEvaluator.ts`) reste active dans le chat IA.

## 5. Activer Postgres sur Render

Sans PostgreSQL actif, Render utilise un système de fichiers éphémère (`.data/mindora-db.json`) : **tous les comptes créés via `/api/auth/register` disparaissent à chaque redéploiement**.

### Option A — Blueprint automatique (`render.yaml`)

1. Dans le Dashboard Render, choisir **New → Blueprint** et sélectionner le dépôt GitHub contenant `render.yaml`.
2. Render crée automatiquement :
   - la base PostgreSQL **`mindora-db`** (`plan: free`),
   - le service web **`mindora-w3jv`**,
   - la variable **`DATABASE_URL`** liée automatiquement via `fromDatabase`.
3. Renseigner manuellement les variables marquées `sync: false` (`GEMINI_API_KEY`, `ALLOWED_ORIGINS`, `APP_BASE_URL`, etc.).

### Option B — Étapes manuelles (service `mindora-w3jv` existant)

1. Dans **Render → Dashboard → New → PostgreSQL** :
   - Nom : `mindora-db`
   - Region : **la même région** que `mindora-w3jv`
   - Plan : `Free` (pour démarrer) ou `Basic` (production durable)
2. Ouvrir la base `mindora-db` créée, puis copier **Internal Database URL** (format `postgresql://...@dpg-.../mindora`).
3. Ouvrir le service web `mindora-w3jv` → **Environment** → ajouter/mettre à jour :
   - Clé : `DATABASE_URL`
   - Valeur : coller l'**Internal Database URL**
4. Cliquer sur **Save Changes** (Render redéploie automatiquement le service).
5. *(Optionnel / CI)* Les migrations SQL s'exécutent **automatiquement au démarrage du serveur** (`server/migrate.ts`). Pour les lancer manuellement depuis le Shell Render :
   ```bash
   npm run migrate
   ```
6. Vérifier le statut sur `GET https://mindora-w3jv.onrender.com/api/health` :
   - `postgresConfigured: true`
   - `postgresActive: true`
   - `postgresLastError: null`
   - `postgresMigrationsTotal: 2`

### Si `postgresConfigured: true` mais `postgresActive: false`

- Consulter le champ `postgresLastError` retourné par `/api/health` (les identifiants sont automatiquement masqués) et les logs Render (`[PG] ...`).
- Vérifier que `DATABASE_URL` pointe bien vers l'**Internal Database URL** (même région) ou vers une **External Database URL** complète avec SSL (le serveur négocie automatiquement SSL / sans SSL et réessaie avec backoff 3 fois au démarrage).
- Une fois Postgres actif, ré-exécuter si besoin le seed des comptes initiaux depuis le Shell Render :
  ```bash
  npx tsx scripts/seed_admin_demo.ts
  ```

### Expiration du plan gratuit Render (important)

> **La base PostgreSQL gratuite (`plan: free`) sur Render expire après 30 jours.**
> Passé ce délai, les données deviennent inaccessibles puis sont supprimées.
> Pour une persistance long terme en production, prévoir **avant J-30** :
> - soit un passage sur un plan PostgreSQL payant Render (`Basic`+),
> - soit une migration vers **Neon** ou **Supabase** (il suffit alors de remplacer `DATABASE_URL` dans Render par la nouvelle chaîne de connexion et de relancer `npm run migrate` / redéployer).

