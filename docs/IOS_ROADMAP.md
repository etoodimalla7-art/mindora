# MINDORA — iOS App Store Roadmap (Phase N1 → N5)

> Plan d'architecture, prérequis Apple, chiffrage temps/coût et différences critiques iOS vs Android pour publier MINDORA sur l'App Store.

---

## 1. Analyse de Compatibilité du Stack Actuel

L'état réel du dépôt après Phase W-BIS v2 est le suivant :
- **Application principale complète** : SPA React + TypeScript + Tailwind CSS (`src/`) adossée à un backend Express (`server.ts`, `server/db.ts`), 100 % responsive mobile-first (`360px` → `1024px`), avec gestion de session, Quiz par matière/document, Admin temps réel, notifications push/préférences et suppression de compte RGPD.
- **Dossier `frontend/flutter_app/`** : ne contient qu'un squelette partiel `ios/` sans `pubspec.yaml` ni couche métier Phase Q→W-BIS.

### Comparatif des 3 Options iOS

| Critère | Option A : **Capacitor + React SPA (Recommandé)** | Option B : React Native | Option C : Flutter complet |
|---|---|---|---|
| **Réutilisation du code actuel** | **95–100 %** (`dist/` embarqué nativement) | ~20 % (types/API uniquement) | ~0 % UI (réécriture Dart intégrale) |
| **Fonctionnalités Phase R→W-BIS** | Identiques dès le jour 1 | 4 à 6 semaines de portage | 6 à 8 semaines de portage |
| **Push Notifications (APNs / FCM)** | Natif via `@capacitor/push-notifications` | Natif | Natif |
| **Caméra / Scanner PDF / Haptique** | Plugins officiels Capacitor | Plugins RN | Plugins Flutter |
| **Délai jusqu'à TestFlight** | **5 à 8 jours ouvrés** | 4 à 6 semaines | 6 à 8 semaines |
| **Maintenance long terme** | Base de code web + mobile unifiée | Double codebase UI | Double codebase UI |

**Décision recommandée** : **Capacitor 6 (`@capacitor/ios`)** enveloppant le build Vite (`npm run build` → `dist/`), avec pont natif vers APNs, Camera, Share Sheet et StoreKit 2.

---

## 2. Prérequis Apple Obligatoires

1. **Compte Apple Developer Program** : `99 USD / an` (inscription via [developer.apple.com](https://developer.apple.com/programs/) avec D-U-N-S si compte organisation, ou compte individuel en 24–48h).
2. **Environnement macOS / Xcode** :
   - **Local** : Mac (Apple Silicon recommandé) avec Xcode 15+ et CocoaPods (`sudo gem install cocoapods`).
   - **Sans Mac local (CI Cloud)** : Runner GitHub Actions `macos-14` (inclus dans quota GitHub Actions ou ~$0.08/min) + **Codemagic** ou **MacinCloud** (`~30 USD/mois`) pour la signature initiale.
3. **Identifiants & Certificats** :
   - Bundle ID unique : `com.mindora.app`
   - Certificat `Apple Distribution` + Profil de provisioning `App Store`
   - Clé **APNs `.p8`** générée dans Apple Developer → Keys (indispensable pour router FCM vers iOS)
   - Clé API **App Store Connect (`.p8`)** pour automatiser l'upload TestFlight via `xcrun altool` / Fastlane.

---

## 3. Plan d'Exécution en 5 Phases (N1 → N5)

### Phase N1 — Initialisation Capacitor & Ergonomie iOS (2 jours)
- Installer `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios` et exécuter `npx cap init MINDORA com.mindora.app`.
- Générer le projet Xcode (`npx cap add ios`) avec `webDir: "dist"`.
- Activer `viewport-fit=cover` dans `index.html` et respecter `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` (encoche Dynamic Island & barre Home iOS) sur la barre de navigation basse et `ResponsiveModal`.
- Vérifier les polices système / `Manrope` et les comportements de scroll (`-webkit-overflow-scrolling`, `overscroll-behavior`).

### Phase N2 — Plugins Natifs, Push APNs & Deep Links (2 jours)
- Installer `@capacitor/push-notifications`, `@capacitor/camera`, `@capacitor/share`, `@capacitor/haptics`, `@capacitor/status-bar`.
- Connecter le token APNs à Firebase Cloud Messaging (FCM) ou au service de notifications `server.ts` pour délivrer rappels d'étude, messages groupes et duels sur iOS.
- Configurer **Universal Links** (`apple-app-site-association` hébergé sur `https://mindora.dev/.well-known/apple-app-site-association`) pour ouvrir `/tutor`, `/mock-exams/:id`, `/social` directement dans l'app.

### Phase N3 — Paiements In-App StoreKit & Conformité Apple (2 à 3 jours)
- **Point critique App Store Guideline 3.1.1** : tout achat de biens numériques consommés dans l'app (packs crédits IA, abonnement MINDORA Pro) acheté **dans l'application iOS** DOIT passer par **Apple In-App Purchase (StoreKit 2)** (commission Apple 15 % sous Small Business Program ou 30 % standard).
- Intégrer `cordova-plugin-purchase` ou **RevenueCat SDK (`@revenuecat/purchases-capacitor`)** connecté à un webhook backend `POST /api/payments/apple/webhook` créditant le solde utilisateur côté serveur.
- Conserver **Flutterwave / Mobile Money** exclusivement pour les achats web hors application iOS (ne jamais afficher de lien ou bouton Flutterwave dans l'écran d'achat iOS sous peine de rejet immédiat).

### Phase N4 — TestFlight, Captures App Store & Privacy Labels (2 jours)
- Générer le jeu d'icônes Xcode (`1024×1024` PNG sans canal alpha / sans transparence) à partir de `store_assets/play_store_icon_512.png` ou du logo source haute résolution.
- Produire les captures iOS obligatoires :
  - **iPhone 6.7"** (`1290 × 2796` px — iPhone 15 Pro Max / 16 Plus)
  - **iPhone 6.5"** (`1284 × 2778` px) ou 6.1" selon console
  - **iPad 12.9"** (`2048 × 2732` px) si support iPad activé (`TARGETED_DEVICE_FAMILY=1` recommandé en v1 pour cibler iPhone uniquement).
- Remplir les **App Privacy Nutrition Labels** dans App Store Connect (Email, Nom, Données d'usage / progression, Contenu utilisateur PDF/Chat, Aucun tracking publicitaire IDFA).
- Déployer la build sur **TestFlight** et valider sur 3 à 5 iPhones réels (notifications, achats sandbox StoreKit, suppression de compte).

### Phase N5 — Soumission & Revue App Store (2 à 4 jours incluant review Apple)
- Ajouter des identifiants de démo dans **App Review Information** pour le testeur Apple (compte étudiant prérempli sans blocage OTP).
- Vérifier la conformité **Guideline 5.1.1(v)** : la suppression de compte en libre-service (`DELETE /api/users/me` déjà présente dans `SettingsView`) doit être accessible en moins de 3 taps.
- Soumettre pour révision Apple (délai moyen : 24–48h) puis passer en **Release Production** (ou déploiement progressif sur 7 jours).

---

## 4. Estimation Coût & Délai

| Poste | Coût | Délai |
|---|---|---|
| Apple Developer Program | `99 USD / an` | 24–48h activation |
| Mac / CI macOS (`macos-14` GitHub Actions ou MacinCloud) | `0 – 30 USD / mois` | Immédiat |
| Intégration Capacitor + APNs + StoreKit 2 (N1→N3) | ~6–7 jours dev | Semaine 1 |
| TestFlight + Assets iOS + Soumission (N4→N5) | ~4–5 jours | Semaine 2 |
| **Total jusqu'à publication App Store** | **`99–129 USD`** | **10 à 14 jours ouvrés** |

---

## 5. Différences Critiques iOS vs Android à Anticiper

| Domaine | Google Play (Android) | App Store (iOS) |
|---|---|---|
| **Paiements numériques** | Google Play Billing ou PSP externe selon contexte web/app | **Apple IAP obligatoire** pour crédits/abonnements in-app (commission 15 % Small Business / 30 % standard) |
| **Icône store** | `512 × 512` PNG | `1024 × 1024` PNG **opaque strictement sans transparence** |
| **Suppression de compte** | Recommandée + lien web | **Rejet automatique** si absente de l'app (Guideline 5.1.1(v)) — déjà prête dans MINDORA |
| **Modération UGC (Groupes / DM)** | Signalement + blocage | **Obligatoire Guideline 1.2** : filtrage, bouton Signaler, blocage utilisateur et modération admin active (déjà implémentés en Phase W-BIS v2) |
| **Revue initiale** | 2 à 7 jours (nouveau compte perso : test fermé 12 testeurs / 14 jours) | 24 à 48h par un testeur humain Apple (pas de quota de 12 testeurs) |
| **Design & Navigation** | Material / Edge-to-edge Android | Respect strict des Safe Areas (`Dynamic Island`, barre d'accueil iOS) et gestes swipe-back |
