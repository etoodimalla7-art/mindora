# Comment builder et installer MINDORA sur ton téléphone

## Prérequis
- Un compte GitHub (gratuit)
- Accès au repo `etoodimalla7-art/mindora`
- Sur la branche `main` : les sources Flutter/Android (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/`, ou projet Android `android/gradlew`)
- *(Optionnel pour build signé Play Store)* : les 4 secrets `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` dans **Settings → Secrets and variables → Actions** (sans ces secrets, le workflow génère quand même un APK testable pour la Beta)

## Étape 1 — Déclencher le build
1. Va sur `https://github.com/etoodimalla7-art/mindora/actions`
2. Clique sur **"Android Release (AAB & APK)"** (à gauche)
3. Clique sur **"Run workflow"** (bouton à droite)
4. Sélectionne la branche `main` (et l'environnement `production` ou `staging`)
5. Clique **"Run workflow"**
6. Attends 10-15 min (tu peux fermer l'onglet — le build tourne automatiquement sur les serveurs GitHub)

> **Astuce** : Tout `git push` sur la branche `main` déclenche aussi ce build automatiquement.

## Étape 2 — Télécharger l'APK
1. Une fois le build terminé (coche verte), ouvre l'exécution du workflow
2. Consulte le résumé (**Summary**) pour vérifier la taille de `app-release.apk`
3. En bas dans **Artifacts**, clique sur **`mindora-android-release`**
   - *(Pour Google Play Store, le bundle se trouve dans l'artifact **`mindora-aab-release`**)*
4. Un fichier ZIP se télécharge
5. Décompresse le ZIP → tu obtiens `app-release.apk`

## Étape 3 — Installer sur ton téléphone
1. Transfère `app-release.apk` sur ton téléphone (email, câble USB, Google Drive ou WhatsApp)
2. Sur ton téléphone, ouvre le fichier `app-release.apk` depuis **Mes Fichiers** ou **Téléchargements**
3. Si Android demande : *"Autoriser l'installation d'applications provenant de cette source"* → active **Autoriser**
4. Appuie sur **Installer**
5. L'app **MINDORA** apparaît sur ton écran d'accueil

## Étape 4 — Tester
1. Ouvre **MINDORA**
2. Connecte-toi avec le compte de démo : `demo@mindora.dev` / `DemoPass123!` *(ou crée un nouveau compte)*
3. Suis la checklist complète dans [`docs/BETA_TEST_CHECKLIST.md`](./BETA_TEST_CHECKLIST.md)
4. Envoie tes retours directement depuis l'app : **Menu Profil → Envoyer un feedback** (`/profile/feedback`)

## En cas de problème
- **Le workflow échoue à l'étape `Check signing secrets & project structure`** : vérifie que le dossier Flutter/Android (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/`) est bien poussé sur `main` (dans ce sandbox web, seul `frontend/flutter_app/ios/` est présent pour l'instant).
- **L'APK ne s'installe pas** : vérifie que ton téléphone tourne sous **Android 7.0+ (Nougat, API 24+)** et désinstalle toute ancienne version signée avec une clé différente.
- **L'app crash au démarrage** : fais une capture d'écran ou copie le message d'erreur et envoie-le via `/profile/feedback` ou à `admin@mindora.dev`.
- **Autre question** : ouvre un ticket dans l'app via **Support (`/help`)**.
