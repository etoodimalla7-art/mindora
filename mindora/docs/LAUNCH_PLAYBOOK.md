# MINDORA — Launch Playbook Complet (F2.1 → F2.10)

Guide opérationnel pas-à-pas pour le développeur solo afin de finaliser les prérequis externes (keystore, comptes, clés API, DNS, Play Console, monitoring) et publier MINDORA en production.

---

## F2.1 — Générer et sécuriser le keystore de production

Ne commite **jamais** un fichier `.jks` ou `key.properties` dans Git.

1. Exécuter une seule fois sur votre machine locale sécurisée :
   ```bash
   keytool -genkey -v \
     -keystore ~/mindora-release.jks \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -alias mindora
   ```
2. **Sauvegarde obligatoire en 3 endroits distincts** :
   - **Google Drive privé** (dossier restreint / archive chiffrée) — **OBLIGATOIRE** pour ne jamais perdre la clé de signature Google Play.
   - **Clé USB chiffrée hors ligne** stockée en lieu sûr.
   - **Gestionnaire de mots de passe séparé** (Bitwarden / 1Password) pour `storePassword`, `keyAlias` (`mindora`) et `keyPassword` (jamais dans le même dossier que le `.jks`).
3. Pour le prototype Flutter (`mindora/frontend/flutter_app/android/key.properties`, déjà dans `.gitignore`) :
   ```properties
   storePassword=<MINDORA_KEYSTORE_PASSWORD>
   keyPassword=<MINDORA_KEY_PASSWORD>
   keyAlias=mindora
   storeFile=/chemin/absolu/vers/mindora-release.jks
   ```
4. Pour l'application active Kotlin/Compose et la CI GitHub Actions (`.github/workflows/android-release.yml`) :
   - Encoder le keystore : `base64 -w0 ~/mindora-release.jks`
   - Créer les secrets GitHub Repository : `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`mindora`), `ANDROID_KEY_PASSWORD`.

---

## F2.2 — Créer le compte Google Play Developer

1. Ouvrir `https://play.google.com/console/signup`.
2. Régler les frais d'inscription uniques de **$25 USD**.
3. Compléter la vérification d'identité (pièce d'identité + justificatif d'adresse ; prévoir **24h à 48h** de validation Google).
4. Pour un compte personnel créé après novembre 2023, prévoir la phase de test fermé obligatoire avant la mise en production (voir F2.9).

---

## F2.3 — Déployer le backend sur Render

1. Se connecter à `https://render.com`.
2. Créer une base **PostgreSQL** managée puis activer `pgvector` :
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
3. Créer une instance **Redis** managée.
4. Importer le Blueprint **`mindora/backend/python_api/render.yaml`** (ou créer un Web Service pointant sur `mindora/backend/python_api` via `Dockerfile` ou Python 3.12).
   - Choisir le plan **Starter ($7/mois)** pour éliminer les cold starts.
   - Build command : `pip install poetry && poetry config virtualenvs.create false && poetry install --only main --no-interaction && alembic upgrade head && python -m scripts.seed_plans`
   - Start command : `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - Health check path : `/api/v1/health/ready`
5. Configurer les variables d'environnement secrètes dans Render :
   - `APP_ENV=production`
   - `JWT_SECRET_KEY` (chaîne aléatoire >= 32 caractères)
   - `DATABASE_URL` (`postgresql+asyncpg://...`) & `DATABASE_URL_SYNC` (`postgresql+psycopg://...`)
   - `REDIS_URL` (`rediss://...`)
   - `GEMINI_API_KEY`
   - `FCM_PROJECT_ID` / `FCM_SERVER_KEY` (ou `FCM_SERVICE_ACCOUNT_PATH`)
   - `FLWSECK_LIVE_KEY` / `FLUTTERWAVE_SECRET_KEY` & `FLUTTERWAVE_WEBHOOK_HASH`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (ou `RESEND_API_KEY`)
   - `S3_ENDPOINT`, `S3_PUBLIC_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_USE_SSL=true`
   - `SENTRY_DSN`

---

## F2.4 — Déployer le portail Admin sur Vercel

1. Ouvrir `https://vercel.com/new` et importer le dépôt GitHub.
2. Configurer le projet :
   - **Root Directory** : `mindora/admin`
   - **Framework Preset** : Vite
   - **Build Command** : `VITE_BASE_PATH=/ npm run build` (ou `npm run build` selon le sous-domaine racine)
   - **Output Directory** : `dist`
3. Ajouter la variable d'environnement :
   - `VITE_API_BASE_URL=https://api.mindora.dev/api/v1`
4. Dans **Settings → Domains**, ajouter **`admin.mindora.dev`**.

---

## F2.5 — Déployer le site public sur Vercel

1. Ouvrir `https://vercel.com/new` et importer le même dépôt GitHub.
2. Configurer le projet :
   - **Root Directory** : `mindora/site`
   - **Framework Preset** : Vite
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
3. Ajouter les variables d'environnement :
   - `VITE_API_BASE_URL=https://api.mindora.dev/api/v1`
   - Optionnel analytics : `VITE_PLAUSIBLE_DOMAIN=mindora.dev` (ou `VITE_GA_ID`)
4. Dans **Settings → Domains**, ajouter **`mindora.dev`** et **`www.mindora.dev`**.

---

## F2.6 — Configurer les enregistrements DNS

Chez votre registrar / DNS (Cloudflare, Namecheap, OVH) :

| Type | Hôte / Nom | Cible | Notes |
| :--- | :--- | :--- | :--- |
| `CNAME` | `api` (`api.mindora.dev`) | `mindora-w3jv.onrender.com` | Proxied OFF (DNS only) recommandé pour TLS Render |
| `CNAME` | `admin` (`admin.mindora.dev`) | `cname.vercel-dns.com` | HTTPS auto Let's Encrypt via Vercel |
| `CNAME` / `A` | `@` (`mindora.dev`) | `cname.vercel-dns.com` (ou IP Vercel) | HTTPS auto Let's Encrypt via Vercel |
| `CNAME` | `www` (`www.mindora.dev`) | `cname.vercel-dns.com` | Redirection vers `mindora.dev` |

Vérifier après propagation :
- `curl -fsS https://api.mindora.dev/api/v1/health/ready`
- `curl -I https://admin.mindora.dev/`
- `curl -I https://mindora.dev/`

---

## F2.7 — Récupérer et configurer les clés API externes

1. **Google Gemini** :
   - Ouvrir `https://aistudio.google.com/app/apikey` → *Create API key* (tier gratuit disponible pour démarrage).
   - Copier la clé dans `GEMINI_API_KEY` sur Render.
2. **Firebase (FCM Push Notifications)** :
   - Ouvrir `https://console.firebase.google.com` → créer/ouvrir le projet `mindora-app-4e384`.
   - Activer **Cloud Messaging**, enregistrer l'application Android `com.mindora.app`.
   - Télécharger `google-services.json` et le placer dans `app/google-services.json` (et `mindora/frontend/flutter_app/android/app/google-services.json` pour l'archive Flutter) — ne jamais commiter de secrets privés service-account.
   - Copier les credentials serveur FCM dans Render (`FCM_PROJECT_ID` / compte de service).
3. **Flutterwave (Paiements Mobile Money & Cartes)** :
   - Ouvrir `https://dashboard.flutterwave.com`.
   - Compléter le KYC entreprise/individuel puis basculer en **Live Mode**.
   - Copier `FLWSECK_LIVE_KEY` (`FLUTTERWAVE_SECRET_KEY`) et le hash webhook dans Render, avec l'URL webhook `https://api.mindora.dev/api/v1/webhooks/flutterwave`.

---

## F2.8 — Générer l'AAB Release (via CI GitHub Actions ou local)

### Option A — GitHub Actions (Recommandée)
1. Vérifier que les secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` sont configurés.
2. Pousser sur `main` (ou lancer manuellement *Android Build & Signed Release* via *Actions → Run workflow*).
3. Attendre ~5–10 minutes puis télécharger l'artifact **`mindora-release-bundles`** contenant `app-release.aab` signé.

### Option B — Build local
- **Application active Kotlin/Compose** (`/`) :
  ```bash
  ./gradlew bundleRelease --no-daemon \
    -PMINDORA_API_URL=https://api.mindora.dev/api/v1/ \
    -PMINDORA_KEYSTORE_PATH=~/mindora-release.jks \
    -PMINDORA_KEYSTORE_PASSWORD=... \
    -PMINDORA_KEY_ALIAS=mindora \
    -PMINDORA_KEY_PASSWORD=...
  ```
- **Prototype Flutter** (`mindora/frontend/flutter_app`) :
  ```bash
  flutter build appbundle --release \
    --dart-define=API_BASE_URL=https://api.mindora.dev/api/v1
  ```

---

## F2.9 — Configurer Google Play Console & Soumettre

1. **Créer l'application** :
   - Nom : **MINDORA**
   - Langue par défaut : Français (`fr-FR`) + ajout Anglais (`en-US`)
   - Package : `com.mindora.app`
   - Type : App (`Free` avec achats intégrés/abonnements gérés backend)
   - Catégorie : **Education**
2. **Conformité & Fiches** (détails complets dans `mindora/docs/PLAY_STORE_LISTING.md`) :
   - **Privacy Policy URL** : `https://mindora.dev/privacy`
   - **Terms of Service URL** : `https://mindora.dev/terms`
   - **Content Rating** : Everyone / PEGI 3
   - **Target Audience** : `13+` (13–15, 16–17, 18+)
   - **Data Safety** : compte (email/nom), progrès académiques, pièces jointes photos tuteur, suppression de compte in-app (`/api/v1/users/me/delete`)
   - **Descriptions FR + EN** : courte (`<= 80` caractères) et longue (`<= 4000` caractères) depuis `PLAY_STORE_LISTING.md`
3. **Assets graphiques** :
   - Icône `512×512` : `mindora/frontend/flutter_app/store_assets/play_store_icon_512.png`
   - Bannière `1024×500` : `mindora/frontend/flutter_app/store_assets/play_store_feature_1024x500.png`
   - **8 captures d'écran téléphone (`1080×1920`)** prises sur appareil réel : Dashboard, AI Chat, Mock Exam, Progression, Past Papers, Flashcards SM-2, Onboarding, Settings
   - Vidéo promo 30s YouTube (optionnel)
4. **Cycle de publication** :
   1. Upload `app-release.aab` sur **Internal Testing** → tester sur votre propre appareil Android.
   2. Promouvoir en **Closed Testing** → inviter **10 à 12 testeurs** actifs pendant **14 jours continus** (exigence Google Play pour nouveaux comptes).
   3. Promouvoir en **Open Testing** (`100` utilisateurs max ou ouvert).
   4. Demander l'accès **Production** et soumettre à la review Google (`2 à 7 jours`).

---

## F2.10 — Activer le Monitoring & les Alertes

1. **Sentry (Erreurs Backend)** :
   - Créer un projet Python/FastAPI sur `https://sentry.io`.
   - Copier le DSN dans la variable `SENTRY_DSN` sur Render (activé automatiquement dans `app/main.py` via `settings.SENTRY_DSN`).
   - Créer une règle d'alerte email si `> 5` erreurs HTTP 5xx en 5 minutes.
2. **UptimeRobot (Disponibilité & Anti-cold-start)** :
   - Créer un compte sur `https://uptimerobot.com`.
   - Ajouter 3 moniteurs HTTP(s) (intervalle 5 min, alerte email) :
     - `https://api.mindora.dev/api/v1/health/ready` (mot-clé `"ready"`)
     - `https://mindora.dev/`
     - `https://admin.mindora.dev/`
3. **Sauvegardes PostgreSQL** :
   - Activer les snapshots quotidiens sur Render/Neon + exécuter périodiquement `pg_dump` (voir `mindora/docs/MONITORING_RUNBOOK.md`).
