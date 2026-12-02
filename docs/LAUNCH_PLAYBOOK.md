# MINDORA — Playbook de Lancement Complet (15 Étapes)

> Feuille de route séquentielle de bout en bout, de la création du keystore Android jusqu'à la mise en production sur Google Play et `mindora.dev`.

---

## Vue d'Ensemble Financière & Temporelle

| Poste | Montant estimé | Fréquence |
|---|---|---|
| Google Play Console Developer | `25 USD` | Paiement unique |
| Nom de domaine `mindora.dev` | `12 – 18 USD` | Annuel |
| Render (Backend Node/Express) | `0 USD` (Free) ou `7 USD/mois` (Starter recommandé en prod) | Mensuel |
| Vercel (Site Public + Admin) | `0 USD` (Hobby) | Mensuel |
| Sentry / UptimeRobot | `0 USD` (Plans gratuits) | Mensuel |
| Gemini API / Firebase / Flutterwave | À l'usage (Pay-as-you-go) | Mensuel |
| **Budget minimum de lancement** | **`~37 – 44 USD` initial** | — |

---

## Les 15 Étapes dans l'Ordre Exact

### Étape 1 — Générer le Keystore Android de Production
- **Description** : Créer la clé de signature cryptographique RSA 2048 bits (`mindora-release.jks`), l'encoder en Base64 pour GitHub Actions, et exécuter une sauvegarde 3-2-1 (Gestionnaire de mots de passe + Cloud chiffré + Clé USB hors-ligne). **Ne jamais commiter `.jks` dans Git.**
- **Coût** : `0 USD`
- **Effort** : `15 min`
- **Commande exacte** :
  ```bash
  keytool -genkey -v -keystore mindora-release.jks \
    -alias mindora-release -keyalg RSA -keysize 2048 -validity 10000
  base64 -w 0 mindora-release.jks > keystore_base64.txt
  ```
- **Prérequis** : JDK 17+ installé localement (`java -version` / `keytool`). Voir `docs/KEYSTORE_GUIDE.md`.

---

### Étape 2 — Créer le Compte Google Play Console Developer
- **Description** : Ouvrir un compte développeur Google Play, vérifier votre identité (pièce d'identité + justificatif de domicile / D-U-N-S si organisation) et configurer le profil marchand si vous activez les achats intégrés.
- **Coût** : `25 USD` (unique)
- **Effort** : `30 min` (+ 24–48h de vérification d'identité Google)
- **URL exacte** : `https://play.google.com/console/signup`
- **Prérequis** : Compte Google dédié (ex: `dev@mindora.dev`), carte bancaire internationale activée.

---

### Étape 3 — Provisionner les Comptes Cloud & Observabilité (Render, Vercel, Sentry, UptimeRobot)
- **Description** : Créer les comptes gratuits/starter sur :
  1. **Render** (`server.ts` backend Node + persistance)
  2. **Vercel** (site public `mindora.dev` + console admin `admin.mindora.dev`)
  3. **Sentry** (capture erreurs client React & serveur Express)
  4. **UptimeRobot** (ping `/api/health` toutes les 5 min avec alerte email/Telegram).
- **Coût** : `0 USD` (plans gratuits) à `7 USD/mois` (Render Starter sans cold start)
- **Effort** : `30 min`
- **URLs exactes** :
  - `https://dashboard.render.com/register`
  - `https://vercel.com/signup`
  - `https://sentry.io/signup/`
  - `https://uptimerobot.com/signUp`
- **Prérequis** : Compte GitHub connecté au dépôt `etoodimalla7-art/mindora`.

---

### Étape 4 — Acheter et Configurer le Domaine `mindora.dev`
- **Description** : Enregistrer le nom de domaine `.dev` (HTTPS HSTS obligatoire) auprès de Cloudflare Registrar, Porkbun ou Namecheap, puis pointer les serveurs DNS vers Cloudflare pour la gestion rapide des enregistrements CNAME/TXT.
- **Coût** : `12 – 18 USD / an`
- **Effort** : `20 min`
- **URLs exactes** : `https://dash.cloudflare.com/` ou `https://porkbun.com/`
- **Prérequis** : Carte bancaire ; choisir un registrar incluant la confidentialité WHOIS gratuite.

---

### Étape 5 — Générer les Clés API de Production (Gemini, Firebase, Flutterwave)
- **Description** : Créer des clés distinctes pour la production (ne pas réutiliser les clés de dev) :
  - `GEMINI_API_KEY` via Google AI Studio (activer facturation tier payant pour quota stable).
  - `FIREBASE_*` & service account (Firestore + FCM Push Web/Android).
  - `FLW_PUBLIC_KEY`, `FLW_SECRET_KEY`, `FLW_SECRET_HASH` via Flutterwave Dashboard (mode Live après validation KYC).
  - `JWT_SECRET` & `ADMIN_PASSWORD` fort générés via `openssl rand -hex 32`.
- **Coût** : `0 USD` fixe (facturation à l'usage API)
- **Effort** : `45 min`
- **URLs exactes** :
  - `https://aistudio.google.com/apikey`
  - `https://console.firebase.google.com/`
  - `https://dashboard.flutterwave.com/`
- **Prérequis** : Étape 3 et documents KYC entreprise/auto-entrepreneur pour Flutterwave Live.

---

### Étape 6 — Construire l'AAB et l'APK Signés via GitHub Actions
- **Description** : Ajouter les 4 secrets GitHub (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) dans *Settings → Secrets and variables → Actions*, vérifier le projet Gradle/Flutter sur le repo, puis déclencher `.github/workflows/android-release.yml` pour produire `app-release.aab` et `app-release.apk` signés.
- **Coût** : `0 USD` (GitHub Actions Linux inclus)
- **Effort** : `20 min`
- **URL / Commande exacte** :
  - `https://github.com/etoodimalla7-art/mindora/settings/secrets/actions`
  - `gh workflow run android-release.yml`
- **Prérequis** : Étape 1 (Keystore prêt) + projet Android/Flutter complet poussé sur `main`. Voir `docs/PLAY_STORE_BUILD.md`.

---

### Étape 7 — Tester l'APK Release sur Téléphone Android Réel
- **Description** : Télécharger l'artefact `mindora-release-apk` depuis GitHub Actions, installer `app-release.apk` sur au moins 2 téléphones Android (ex: Android 10 entrée de gamme + Android 14 récent), vérifier l'icône, le splash screen, la connexion, le Tuteur IA, les Mock Exams, les notifications push et l'absence totale de crash au lancement.
- **Coût** : `0 USD`
- **Effort** : `45 min`
- **Commande exacte** :
  ```bash
  adb install -r app-release.apk
  adb logcat | grep -iE "mindora|chromium|flutter|fatal"
  ```
- **Prérequis** : Étape 6 terminée avec succès ; débogage USB ou autorisation sources inconnues activée sur le téléphone test.

---

### Étape 8 — Configurer la Fiche & Soumettre l'AAB sur Google Play Console
- **Description** : Dans Google Play Console :
  1. Créer l'application (`Français`, `Gratuit`, `Education`).
  2. Copier-coller les textes FR + EN depuis `docs/PLAY_STORE_LISTING.md`.
  3. Uploader `store_assets/play_store_icon_512.png`, `store_assets/play_store_feature_1024x500.png` et les 8 captures `store_assets/screenshots/*.png`.
  4. Remplir *App Content* (Privacy Policy `https://mindora.dev/privacy`, Data Safety, Content Rating PEGI 3, Target Audience, Identifiant démo Testeur Google).
  5. Uploader `app-release.aab` dans *Internal Testing* / *Closed Testing* puis *Production*.
- **Coût** : `0 USD` (inclus dans Étape 2)
- **Effort** : `1 h 30`
- **URL exacte** : `https://play.google.com/console/`
- **Prérequis** : Étapes 2, 4, 6 et 7 validées ; Politique de confidentialité en ligne ou prête à être publiée avant review.

---

### Étape 9 — Déployer le Backend (`server.ts`) sur Render
- **Description** : Créer un *Web Service* Render relié au dépôt GitHub, configurer `Build Command: npm ci && npm run build`, `Start Command: npm start`, injecter toutes les variables d'environnement de l'Étape 5 (`NODE_ENV=production`, `PORT=3000`, `GEMINI_API_KEY`, `JWT_SECRET`, `FLW_*`, `ADMIN_*`), attacher un disque persistant pour `data/mindora.sqlite` (ou DB managée) et tester `GET /api/health`.
- **Coût** : `0 USD` (Free) ou `7 USD/mois` (Starter recommandé)
- **Effort** : `30 min`
- **URL / Commande exacte** :
  - `https://dashboard.render.com/create?type=web`
  - Vérification : `curl -fsS https://mindora-api.onrender.com/api/health`
- **Prérequis** : Étapes 3 et 5 terminées.

---

### Étape 10 — Déployer l'Interface Admin sur Vercel
- **Description** : Déployer le build frontend sur un projet Vercel dédié (`mindora-admin`) pointant vers l'API Render (`VITE_API_URL=https://api.mindora.dev`) avec routage SPA (`rewrites` vers `/index.html`) et accès direct sur `/admin/`. Vérifier la connexion admin (`admin@mindora.dev`) et le flux WebSocket temps réel `/api/admin/feed/ws`.
- **Coût** : `0 USD`
- **Effort** : `20 min`
- **URL / Commande exacte** :
  ```bash
  npx vercel --prod
  ```
  ou `https://vercel.com/new`
- **Prérequis** : Étapes 3 et 9 (Backend Render opérationnel).

---

### Étape 11 — Déployer le Site Public & App Web sur Vercel
- **Description** : Déployer le site public vitrine et l'app web principale (`mindora.dev` & `www.mindora.dev`) sur Vercel avec redirections propres, métadonnées SEO/OpenGraph vérifiées, pages légales `/privacy`, `/terms`, et lien direct Google Play + APK (une fois hébergé ou retiré en faveur du lien Play Store).
- **Coût** : `0 USD`
- **Effort** : `20 min`
- **URL / Commande exacte** : `https://vercel.com/new` (`npx vercel --prod`)
- **Prérequis** : Étapes 3 et 9 terminées.

---

### Étape 12 — Configurer les Enregistrements DNS & SSL (`mindora.dev`)
- **Description** : Dans Cloudflare DNS pour `mindora.dev`, ajouter les enregistrements :
  - `A` `@` → IP Vercel (`76.76.21.21`) ou `ALIAS/CNAME` aplati `cname.vercel-dns.com`
  - `CNAME` `www` → `cname.vercel-dns.com`
  - `CNAME` `admin` → `cname.vercel-dns.com`
  - `CNAME` `api` → `<votre-service>.onrender.com` (Proxy Cloudflare en *DNS Only* ou *Full Strict* pour WebSocket `/ws`).
  Vérifier les certificats SSL automatiques sur chaque sous-domaine.
- **Coût** : `0 USD`
- **Effort** : `20 min`
- **Commande de vérification** :
  ```bash
  dig +short mindora.dev www.mindora.dev admin.mindora.dev api.mindora.dev
  curl -I https://mindora.dev && curl -fsS https://api.mindora.dev/api/health
  ```
- **Prérequis** : Étapes 4, 9, 10 et 11 terminées.

---

### Étape 13 — Activer le Monitoring, les Alertes & les Backups
- **Description** :
  1. Configurer `SENTRY_DSN` dans Render et Vercel et envoyer une erreur test pour valider la remontée dans Sentry.
  2. Créer 3 moniteurs **UptimeRobot** (`https://mindora.dev`, `https://api.mindora.dev/api/health`, `https://admin.mindora.dev`) avec alerte < 1 min.
  3. Vérifier la sauvegarde automatique quotidienne de la base de données / snapshots Render.
- **Coût** : `0 USD`
- **Effort** : `25 min`
- **URLs exactes** : `https://sentry.io/` et `https://uptimerobot.com/dashboard`
- **Prérequis** : Étapes 9 à 12 en ligne sur HTTPS.

---

### Étape 14 — Suivre la Validation & Revue Google Play (2–7 jours / Test Fermé si Compte Personnel)
- **Description** : Surveiller quotidiennement *Google Play Console → Publishing overview* et les emails Google Play :
  - Si compte **Personnel créé après nov. 2023** : valider d'abord les **12 testeurs opt-in pendant 14 jours continus** en *Closed Testing* avant le déblocage du bouton *Apply for Production*.
  - Si compte **Organisation** ou test fermé déjà validé : répondre sous 24h à toute demande de clarification du testeur Google (comptes démo, Politique de confidentialité, Permissions).
- **Coût** : `0 USD`
- **Effort** : `15 min / jour` (délai passif `2 à 7 jours` ou `14 jours` si test fermé obligatoire)
- **URL exacte** : `https://play.google.com/console/`
- **Prérequis** : Étape 8 soumise et `https://mindora.dev/privacy` accessible publiquement (Étape 12).

---

### Étape 15 — Lancement en Production & Annonce Publique
- **Description** :
  1. Passer la release à **100 % Production** dans Google Play Console (ou déploiement progressif `20% → 50% → 100%` sur 48h).
  2. Remplacer le lien de téléchargement du site `mindora.dev` par le badge officiel Google Play (`https://play.google.com/store/apps/details?id=com.mindora.app`).
  3. Changer le mot de passe admin initial dès la première connexion prod si non modifié.
  4. Publier l'annonce de lancement (vidéo 30s de `docs/PROMO_VIDEO_SCRIPT.md`) auprès des premiers lycées, groupes étudiants et réseaux sociaux.
- **Coût** : `0 USD`
- **Effort** : `30 min`
- **URL exacte** : `https://play.google.com/store/apps/details?id=com.mindora.app`
- **Prérequis** : Étape 14 approuvée par Google Play + Étape 13 monitoring vert à 100 %.

---

## Checklist Rapide Pré-Vol (Go / No-Go)

- [ ] Keystore sauvegardé en 3 exemplaires hors Git (`docs/KEYSTORE_GUIDE.md`)
- [ ] `app-release.aab` signé & vérifié via `jarsigner -verify`
- [ ] `app-release.apk` testé sur 2 téléphones Android physiques
- [ ] 10 visuels Play Store validés (`512×512`, `1024×500`, 8 × `1080×1920`)
- [ ] Descriptions FR/EN dans les limites (`≤ 80` / `≤ 4000` caractères)
- [ ] `https://mindora.dev/privacy` et `https://api.mindora.dev/api/health` répondent HTTP 200
- [ ] Sentry + UptimeRobot actifs sans erreurs non gérées
