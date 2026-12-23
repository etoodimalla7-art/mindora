# MINDORA — Checklist de soumission Apple App Store (WS7)

> Guide opérationnel pour préparer, tester via TestFlight et soumettre l'application iOS **MINDORA** (`com.mindora.app`) à l'App Review.

---

## 1. Build binaire signé (IPA) & TestFlight

- [ ] Vérifier les secrets de signature iOS dans GitHub Actions pour `.github/workflows/ios-release.yml` (certificat de distribution Apple, profil de provisioning, clé App Store Connect API ou identifiants de signature).
- [ ] Vérifier `VITE_API_BASE_URL` (HTTPS vers `https://mindora-w3jv.onrender.com`), le numéro de build (`CFBundleVersion`) et la version marketing (`CFBundleShortVersionString`).
- [ ] Lancer `.github/workflows/ios-release.yml` pour produire l'archive / **`.ipa`** signé et le téléverser vers **App Store Connect → TestFlight**.
- [ ] Vérifier sur iPhone physique (TestFlight) :
  - safe-areas (encoche / Dynamic Island / barre d'accueil), claviers et transitions ;
  - persistance de l'onboarding (**T0-B**) et absence de crash (**T0-A**) ;
  - langue FR/EN, notifications locales/APNs, export de fiches et mode hors-ligne.

## 2. Compte de démonstration & Notes App Review

- [ ] Vérifier que le backend de production a exécuté `npx tsx scripts/seed_admin_demo.ts` afin que le compte démo existe avec des crédits IA actifs (`>= 30`).
- [ ] Renseigner dans **App Store Connect → App Review Information → Sign-in required** les identifiants documentés dans [`docs/APP_STORE_DEMO_ACCOUNT.md`](./APP_STORE_DEMO_ACCOUNT.md) :
  - Email : `demo@mindora.dev`
  - Mot de passe : `DemoPass123!`
  - Aucun OTP / 2FA bloquant.
- [ ] Copier-coller les **App Review Notes** (EN) depuis `docs/APP_STORE_DEMO_ACCOUNT.md` en précisant les 5 flux clés (IA 5.1.2(i), UGC 1.2, Flashcards/Examens, Suppression 5.1.1(v), Confidentialité).
- [ ] Ne **jamais** transmettre les identifiants `super_admin` (`admin@mindora.dev`) à Apple.

## 3. Conformité Apple obligatoire

- [ ] **Privacy Nutrition Labels (`App Privacy`)** : saisir exactement les catégories de [`docs/APP_STORE_PRIVACY_LABEL.md`](./APP_STORE_PRIVACY_LABEL.md) :
  - `Used for Tracking` = **No** sur 100 % des catégories (aucun SDK publicitaire, aucun IDFA).
  - Privacy Policy URL : `https://mindora.dev/privacy`.
- [ ] **Guideline 5.1.2(i) — Partage IA tierce** :
  - Vérifier que `AiConsentModal` s'affiche **avant** tout appel `/api/ai/*`, nomme explicitement **Google Gemini**, liste les données envoyées (question, contexte, pièces jointes optionnelles) et propose **Refuser** / **Accepter et activer l'IA**.
  - Vérifier que la révocation du consentement reste possible depuis **Paramètres**.
- [ ] **Guideline 1.2 — Contenu généré par les utilisateurs (UGC)** :
  - Vérifier `ReportContentSheet` (signalement 1 tap sur message, groupe, DM, utilisateur, réponse IA) et `BlockUserConfirmSheet` (masquage immédiat + gestion des utilisateurs bloqués dans Paramètres).
  - Vérifier la modération active sous 24h dans `/admin/reports`, `/admin/groups` et `/admin/messages`.
- [ ] **Guideline 5.1.1(v) — Suppression de compte** :
  - Vérifier que **Paramètres → Zone de danger → Supprimer mon compte** (`DELETE /api/users/me`) fonctionne avec confirmation par mot de passe et sans détour vers le support.
- [ ] **Guideline 3.1.1 — Paiements & `freeBetaMode` (v1.0)** :
  - Pour le lancement v1.0 sans achat intégré StoreKit 2, activer **`freeBetaMode`** dans `/admin/operations` (afin qu'aucun écran d'achat externe / Mobile Money ne contredise la règle 3.1.1 sur iOS).
  - Avant d'activer des abonnements payants sur iOS, intégrer **StoreKit 2** (In-App Purchase).

## 4. Fiche App Store & Captures d'écran

- [ ] Renseigner nom, sous-titre, description, mots-clés, catégorie (**Education**), URL de support (`https://mindora.dev/contact`) et URL marketing (`https://mindora.dev`).
- [ ] Fournir des captures d'écran **réelles** aux formats requis par App Store Connect :
  - iPhone (6.7" / 6.9" et 6.1" selon les exigences en cours dans App Store Connect) ;
  - iPad (si le build supporte iPad — vérifier la configuration `TARGETED_DEVICE_FAMILY` dans Xcode).
- [ ] Vérifier le questionnaire **Age Rating** (mentionner contenu éducatif + accès web/UGC modéré).

## 5. Activation du lien live après approbation

- [ ] Une fois l'application publiée sur l'App Store, renseigner :
  - la variable d'environnement serveur `APP_STORE_URL` (utilisée par `GET /api/app/version`), **et/ou**
  - le champ **App Store URL** dans `/admin/showcase/settings` (`showcaseSettings.appStoreUrl`).
- [ ] Vérifier que le bouton App Store bascule en lien externe actif sur la Home (`/`), le Footer et `/download`.
