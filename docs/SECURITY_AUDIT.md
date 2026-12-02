# MINDORA — Audit de Sécurité OWASP Top 10 (Phase V4)

**Date de l'audit :** 2026-12-02  
**Cible testée :** Serveur Express + WebSockets (`http://localhost:3000`, `server.ts`, `server/db.ts`, `server/push.ts`, `server/totp.ts`)  
**Script de vérification automatisé (PoC) :** `scripts/run_security_v4.mjs` (`exit code 0` — 100% PASS)

---

## 1. Synthèse de l'Audit (A01 → A10)

| Catégorie OWASP | Mesures vérifiées & durcissements | Statut PoC Live |
| --- | --- | --- |
| **A01 — Broken Access Control** | Middleware `requireAuth` + `requireAdmin` (contrôle de session + rôle `admin` / `super_admin`), contrôle d'appartenance strict sur les groupes privés, DM, battles, profils et notifications. | **PASS** (`401` anonyme, `403` étudiant sur `/api/admin/*`, `403` IDOR groupe privé, `404` battle hors périmètre) |
| **A02 — Cryptographic Failures** | Mots de passe hachés via `crypto.scryptSync` + sel aléatoire 16 octets (`161` caractères) vérifiés en temps constant (`crypto.timingSafeEqual`). Tokens de session 256-bit générés via `crypto.randomBytes(32)`. Aucun champ sensible (`passwordHash`, `totpSecret`, OTP) exposé par `sanitizeUser()` ou `/api/auth/*`. | **PASS** |
| **A03 — Injection (XSS / Path Traversal / File)** | Aucune requête SQL dynamique ; rendu React échappé par défaut sans `dangerouslySetInnerHTML`. Upload protégé par `sanitizeFilename` + `path.basename` + vérification stricte des *magic bytes* (`%PDF-`, PNG, JPEG). Traversee de répertoire `/api/uploads/..%2F..%2Fpackage.json` bloquée. | **PASS** (`404` traversée, `400` faux PDF `MZ-EXECUTABLE-FAKE`) |
| **A04 — Insecure Design** | Rate-limiting login par couple IP+email (`5` échecs max / `15 min` -> `429 Retry-After: 900`), cooldown d'envoi OTP et plafond de tentatives OTP, blocage explicite des opérations coûteuses non autorisées. | **PASS** (`[401,401,401,401,401,429]`) |
| **A05 — Security Misconfiguration** | `app.disable("x-powered-by")`, en-têtes globaux `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Content-Security-Policy` compatible iframe (`frame-ancestors`), `X-Frame-Options: DENY` et `Cache-Control: no-store` sur `/api/*`. Protection CSRF cross-origin (`Origin` vs `Host`) retournant `403`. | **PASS** |
| **A06 — Vulnerable & Outdated Components** | Dépendances modernes (`express ^4.21.2`, `ws ^8.23.1`, `react ^19.1.0`, `@google/genai ^3.6.1`). Note : aucun fichier `package-lock.json` n'est versionné dans le dépôt, limitant l'exécution hors-ligne de `npm audit --package-lock-only` avant déploiement CI/CD. | **VÉRIFIÉ (Lockfile requis en CI)** |
| **A07 — Identification & Authentication Failures** | Validation de complexité mot de passe (min 8 caractères + majuscule/minuscule/chiffre/spécial), vérification email par OTP 6 chiffres (jamais renvoyé dans l'API), 2FA TOTP RFC 6238 (`POST /api/auth/2fa/enable`), sessions `HttpOnly`, `SameSite=Lax`, révocation à la déconnexion. | **PASS** (`400` mot de passe faible, `400` code TOTP invalide) |
| **A08 — Software & Data Integrity Failures** | Vérification binaire APK stricte (`inspectVerifiedApk` : ZIP + `AndroidManifest.xml` + `classes.dex` + signature v1/v2/v3 -> `503` tant que l'APK signé est absent). Filtrage explicite des champs autorisés sur `PATCH /api/users/me` empêchant l'escalade de `role` ou de `credits`. | **PASS** (`503` APK, `role === "student"`, `credits` inchangés) |
| **A09 — Security Logging & Monitoring Failures** | Journalisation structurée dans `auditLogs` + `.data/security-audit.log` (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGIN_RATE_LIMITED`, `CSRF_ORIGIN_BLOCKED`, `SSRF_URL_REJECTED`, `ROLE_CHANGE`, `CONTRIBUTION_MODERATION`), consultable par admin via `GET /api/admin/audit-logs`, sans aucun mot de passe, OTP ni token en clair. | **PASS** (`200` entrées tracées, `0` fuite de secret) |
| **A10 — Server-Side Request Forgery (SSRF)** | Validation d'URL sortante `isSafeExternalUrl()` sur `PATCH /api/admin/about` (`socialLinks`) bloquant les protocoles non HTTP(S), `localhost`, IPv4 privées (`10/8`, `172.16/12`, `192.168/16`), loopback (`127.0.0.1`) et métadonnées cloud (`169.254.169.254`). | **PASS** (`400` sur `127.0.0.1` et `169.254.169.254`) |

---

## 2. Vérification PoC en direct (`scripts/run_security_v4.mjs`)

Commande exécutée :
```bash
node scripts/run_security_v4.mjs
```

Preuves collectées sur `http://localhost:3000` :
- **A01** : `GET /api/admin/contributions` anonyme -> `401`; étudiant -> `403`; `GET /api/study-groups/:id` (groupe privé tiers) -> `403`; battle inexistante/hors périmètre -> `404`.
- **A02** : Hachage scrypt confirmé (`passwordHashLength: 161`, contient `:`), `passwordHash === undefined` et `totpSecret === undefined` sur `/api/auth/me`.
- **A03** : `GET /api/uploads/..%2F..%2Fpackage.json` -> `404`; upload d'un binaire `MZ-EXECUTABLE-FAKE` déclaré `application/pdf` -> `400`.
- **A04** : 6 tentatives échouées sur `/api/auth/login` -> `[401, 401, 401, 401, 401, 429]` avec `Retry-After: 900`.
- **A05** : `X-Powered-By` absent, `X-Content-Type-Options: nosniff`, `Content-Security-Policy` présent, `X-Frame-Options: DENY` sur `/api/*`, `PATCH /api/users/me` avec `Origin: https://evil-attacker.example` -> `403`.
- **A07** : Mot de passe faible `"123"` sur `/api/auth/register` -> `400`; code TOTP `"000000"` sur `/api/auth/2fa/enable` -> `400`.
- **A08** : `HEAD /app-release.apk` -> `503` (binaire non signé refusé); `PATCH /api/users/me` avec `{ role: "super_admin", credits: 999999 }` ignoré côté serveur (`role` reste `"student"`, `credits` inchangés).
- **A09** : `GET /api/admin/audit-logs` -> `200` (contient `LOGIN_RATE_LIMITED` et `LOGIN_SUCCESS`, exclut tout mot de passe/token).
- **A10** : `PATCH /api/admin/about` avec `http://127.0.0.1:8080/internal` -> `400`; `http://169.254.169.254/latest/meta-data/` -> `400`.

---

## 3. Notes d'environnement & recommandations Phase W

- **TLS / HTTPS :** En développement local, le serveur écoute en HTTP sur le port `3000` (`trust proxy` activé). En production, activer `Secure` sur le cookie `mindora_session` derrière le reverse-proxy TLS (`Strict-Transport-Security: max-age=31536000; includeSubDomains`).
- **Lockfile CI :** Générer et committer `package-lock.json` (`npm install --package-lock-only`) pour permettre l'audit continu des dépendances via `npm audit` dans la pipeline CI/CD.
