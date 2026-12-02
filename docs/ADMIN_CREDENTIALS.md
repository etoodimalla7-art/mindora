# MINDORA — Credentials Administrateur & Compte Démo

## 1. Accès Console Admin (`/admin/`)

- **URL de connexion** : `/#/admin` ou `/admin/` (redirige vers l'écran de connexion si déconnecté, puis ouvre la **Console Administration MINDORA** après authentification).
- **Email** : `admin@mindora.dev`
- **Mot de passe** : `MindoraAdmin2024!`
- **Rôle** : `super_admin`
- **Profil configuré** : Système `Francophone`, Niveau `Terminale` (`Série C`), Matières `Mathematics`, `Physics`, `emailVerified: true`, `onboardingCompleted: true`.

### Modules disponibles dans `/admin/`
- `/admin` — Console centrale + configuration Double Authentification (2FA TOTP)
- `/admin/contributions` — Modération des documents soumis (approbation, crédits IA, motif de refus)
- `/admin/study-groups` — Création et gestion des groupes d'étude officiels
- `/admin/support-contacts` — Contacts WhatsApp, téléphone et e-mail affichés sur le site & dans l'app
- `/admin/faq` — Éditeur FAQ bilingue FR / EN + publication groupée
- `/admin/about` — Version de l'app, équipe, changelog, liens sociaux & textes légaux

---

## 2. Double Authentification (2FA TOTP — RFC 6238)

Le compte `super_admin` dispose d'un secret Base32 compatible **Google Authenticator**, **Authy** et **1Password** :

1. Au premier seed (`npx tsx scripts/seed_admin_demo.ts`), le secret TOTP Base32 et l'URI `otpauth://` sont affichés dans la console serveur.
2. Par défaut, `totpEnabled` est `false` afin de permettre la connexion immédiate par e-mail + mot de passe.
3. Pour activer l'exigence stricte du code à 6 chiffres à chaque connexion :
   - Se connecter sur `/admin/` → section **Double authentification (2FA TOTP)**
   - Cliquer sur **Afficher QR & Clé secrète 2FA**, scanner le QR code avec votre application Authenticator, saisir le code à 6 chiffres et cliquer sur **Valider et activer la 2FA** (`POST /api/auth/2fa/enable`).
4. Pour désactiver la 2FA : utiliser le formulaire **Désactiver 2FA** dans `/admin/` (`POST /api/auth/2fa/disable` avec mot de passe actuel ou code TOTP valide).

---

## 3. Compte Étudiant de Démonstration

Pour tester le parcours étudiant sans créer de compte :

- **Email** : `demo@mindora.dev`
- **Mot de passe** : `DemoPass123!`
- **Rôle** : `student` (`Terminale · Série C`, 30 crédits IA)

---

## 4. Réinitialisation des comptes (Seed)

Pour recréer ou réinitialiser les comptes admin et démo avec les valeurs par défaut :

```bash
npx tsx scripts/seed_admin_demo.ts
```

Variables d'environnement optionnelles :
- `MINDORA_ADMIN_EMAIL` (défaut : `admin@mindora.dev`)
- `MINDORA_ADMIN_PASSWORD` (défaut : `MindoraAdmin2024!`)
- `MINDORA_DEMO_EMAIL` (défaut : `demo@mindora.dev`)
- `MINDORA_DEMO_PASSWORD` (défaut : `DemoPass123!`)
