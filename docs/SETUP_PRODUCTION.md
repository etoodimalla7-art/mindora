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
