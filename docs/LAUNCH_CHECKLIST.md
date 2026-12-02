# MINDORA V1.0 — Checklist de Lancement Finale (Phase Z1)

> État vérifié avant déploiement public Web & soumission Google Play Store.
> Légende : `[x]` Vérifié dans le dépôt/serveur | `[ ]` Action manuelle / compte externe requis (`BLOQUÉ PAR`).

---

## 1. Codebase, Build & Migration AI Studio
- [x] `npm install` complet sans erreur ni dépendance native bloquante
- [x] `npm run lint` (`tsc --noEmit`) : 0 erreur TypeScript
- [x] `npm run build` (`vite build`) : build production généré dans `dist/`
- [x] `npm run dev` (`tsx server.ts`) : serveur HTTP + WebSocket opérationnel sur `0.0.0.0:3000`
- [x] `npm run start` (`node --import tsx server.ts`) : compatible exécution TypeScript en production
- [x] `.env.example` complet (inclut `GEMINI_API_KEY`, `NODE_ENV`, `SENTRY_DSN`, `VITE_SENTRY_DSN`, `VITE_POSTHOG_KEY`, `OTP_SECRET`, `RESEND_API_KEY`, `SMTP_*`, `FIREBASE_SERVER_KEY`)
- [x] Aucun secret en dur dans le code client ou serveur

## 2. Sécurité & Authentification (OWASP Top 10)
- [x] `scripts/run_security_v4.mjs` : 9/9 contrôles OWASP Top 10 validés (`A01`–`A10`)
- [x] Hachage mot de passe `scrypt` + sel aléatoire, aucun leak dans `/api/auth/me`
- [x] OTP email 6 chiffres haché HMAC-SHA256, TTL 10 min, 5 essais max, 0 fuite en réponse JSON
- [x] 2FA TOTP (RFC 6238) activable pour `super_admin` dans `/admin`
- [x] Rate limiting login (`5` tentatives / `15 min` → HTTP `429`) + protection CSRF Origin + garde SSRF sur `/api/admin/about`
- [x] En-têtes HTTP durcis (`X-Content-Type-Options: nosniff`, `CSP frame-ancestors`, `X-Frame-Options: DENY` sur `/api/*`)
- [x] Validation anti-XSS `<` / `>` sur profil (`name`, `bio`, `city`, `school`, `fieldOfStudy`)

## 3. Tests Fonctionnels, E2E & Charge
- [x] `scripts/run_e2e_v2.mjs` : 6/6 scénarios E2E + notifications V1 validés en direct sur `http://localhost:3000`
- [x] `streakDays` initialisé à `0` pour tout nouvel utilisateur (incrémenté uniquement sur activité d'étude réelle)
- [x] `GET /api/health` et `GET /api/v1/health/ready` répondent HTTP `200`
- [x] Rapport de charge `tests/load/report.html` (`100` VUs k6, `P95 = 1717.74 ms < 2000 ms`, `0.00%` erreur hors clé Gemini)
- [ ] **BLOQUÉ PAR : `GEMINI_API_KEY`** — Renseigner la clé Gemini côté serveur pour activer les réponses IA réelles et la génération de quiz basée sur documents (`503` honnête sans clé)
- [ ] **BLOQUÉ PAR : Chromium absent en conteneur** — Exécuter une passe visuelle manuelle sur appareil réel / navigateur hôte (`docs/BETA_TEST_CHECKLIST.md`)

## 4. Assets Play Store, Fiches & Documentation
- [x] Icône Play Store `512×512` (`store_assets/play_store_icon_512.png`)
- [x] Feature graphic `1024×500` (`store_assets/play_store_feature_1024x500.png`)
- [x] 8 captures `1080×1920` (`store_assets/screenshots/screenshot-01..08.png`)
- [x] Fiches FR/EN conformes (`docs/PLAY_STORE_LISTING.md`) + script vidéo 30s (`docs/PROMO_VIDEO_SCRIPT.md`)
- [x] Pipeline CI Android (`.github/workflows/android-release.yml`) + guide keystore (`docs/KEYSTORE_GUIDE.md`) + roadmap iOS (`docs/IOS_ROADMAP.md`)
- [x] SEO public (`index.html` JSON-LD, `public/sitemap.xml`, `public/robots.txt`, pages `/privacy`, `/terms`, `/cookies`)

## 5. Actions Externes de Mise en Production (Hors Sandbox)
- [ ] **BLOQUÉ PAR : Sources natives Android + Keystore utilisateur** — Générer `mindora-release.jks`, configurer les 4 secrets GitHub Actions et lancer `.github/workflows/android-release.yml` pour obtenir `.aab` et `.apk` signés (`docs/PLAY_STORE_BUILD.md`)
- [ ] **BLOQUÉ PAR : Compte Google Play Developer (25 USD)** — Créer l'app, uploader les visuels + `.aab`, soumettre en Internal/Closed Testing (`docs/LAUNCH_PLAYBOOK.md` Étapes 2, 8, 14)
- [ ] **BLOQUÉ PAR : Comptes Cloud & Domaine utilisateur** — Déployer `server.ts` sur Render, frontend/admin sur Vercel, configurer DNS `mindora.dev` (`docs/LAUNCH_PLAYBOOK.md` Étapes 3, 4, 9–12)
- [ ] **BLOQUÉ PAR : Clés externes prod** — Provisionner `RESEND_API_KEY`/`SMTP_*`, `FIREBASE_SERVER_KEY`, `FLUTTERWAVE_*`, `SENTRY_DSN`, `VITE_SENTRY_DSN`, `VITE_POSTHOG_KEY`, et moniteurs UptimeRobot (`docs/MONITORING_RUNBOOK.md`, `docs/ALERTS.md`)
- [ ] **BLOQUÉ PAR : Retours bêta réels (`Y4`)** — Consigner et corriger les retours des 10 bêta-testeurs dans `docs/BETA_BUG_FIXES.md` après test sur appareils physiques (`docs/BETA_PROGRAM.md`)
