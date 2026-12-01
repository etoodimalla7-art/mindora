# MINDORA — Identifiants Super Admin & Accès Portail Admin

Ce document décrit les identifiants de démonstration / bootstrap du portail d'administration MINDORA (`/admin/`) et la procédure de double authentification (2FA) obligatoire.

## 1. Compte Super Admin (Démo / Bootstrap)

- **URL du portail Admin (local / preview)** : `/admin/` (`http://127.0.0.1:3000/admin/`)
- **URL API Backend (local)** : `http://127.0.0.1:8001/api/v1` (proxifiée sur `:3000/api/v1`)
- **Email** : `admin@mindora.dev`
- **Mot de passe** : `MindoraAdmin2024!`
- **Rôle RBAC** : `super_admin` (`is_admin = true`, `is_verified = true`, 24 permissions effectives)
- **Compte étudiant de test (seed associé)** : `student@mindora.dev` / `MindoraStudent2026!`

> **AVERTISSEMENT SÉCURITÉ OBLIGATOIRE** : Changez immédiatement ce mot de passe en production (via réinitialisation ou script dédié avec variable d'environnement) et configurez un fournisseur email transactionnel (`RESEND_API_KEY` ou `SMTP_USER` / `SMTP_PASS`) pour recevoir les codes 2FA par email.

## 2. Script d'initialisation idempotent

Pour créer ou réinitialiser le compte Super Admin à tout moment sans dupliquer les lignes :

```bash
cd mindora/backend/python_api
.venv/bin/python -m scripts.seed_demo
.venv/bin/python -m scripts.seed_admin_demo
```

Le script `scripts/seed_admin_demo.py` :
1. Crée ou met à jour l'utilisateur `admin@mindora.dev` avec le hash bcrypt de `MindoraAdmin2024!`.
2. Active `is_admin=True`, `is_active=True`, `is_verified=True`.
3. Crée `Profile`, `EducationProfile`, les crédits de départ, et le rôle RBAC `super_admin` (`UserRole`).

## 3. Procédure de connexion avec 2FA Email OTP

L'accès au portail `/admin/` exige deux étapes :

1. **Étape 1 (`POST /api/v1/auth/admin/login`)** : Saisir `admin@mindora.dev` + `MindoraAdmin2024!`. L'API valide les identifiants, crée un `challenge_token` temporaire et génère un code OTP 6 chiffres (`purpose = 'login_2fa'`, validité 10 min).
2. **Étape 2 (`POST /api/v1/auth/admin/2fa/verify`)** : Saisir le code à 6 chiffres reçu par email. En environnement local sans serveur SMTP configuré (`SMTP_USER` vide), l'email n'est pas envoyé vers Internet ; récupérez le dernier code actif dans PostgreSQL :

```bash
LD_LIBRARY_PATH=/opt/pg/usr/lib/x86_64-linux-gnu /opt/pg/usr/lib/postgresql/15/bin/psql \
  -h 127.0.0.1 -U mindora -d mindora -t -A \
  -c "SELECT code FROM otp_codes WHERE email='admin@mindora.dev' AND purpose='login_2fa' AND used=false ORDER BY created_at DESC LIMIT 1;"
```

## 4. Preuve de vérification live

Tests `curl` exécutés avec succès sur `http://127.0.0.1:3000/api/v1` (proxifié vers `uvicorn` `:8001` + PostgreSQL 15) :
- `GET /api/v1/health` → `200 OK` (`{"status":"ok","app":"MINDORA","version":"0.1.0"}`)
- `POST /api/v1/auth/login` → `200 OK` (access & refresh JWT émis)
- `POST /api/v1/auth/admin/login` → `200 OK` (`requires_2fa: true`, `challenge_token` émis)
- `POST /api/v1/auth/admin/2fa/verify` → `200 OK` (`roles: ["super_admin"]`, `two_factor_verified: true`, 24 permissions)
- `GET /api/v1/admin/stats` (avec `Bearer <access_token>`) → `200 OK`
