# Build APK via GitHub Actions — Guide pas-à-pas

## Prérequis
- Compte GitHub (gratuit)
- Accès au dépôt `https://github.com/etoodimalla7-art/mindora` (owner ou collaborator)
- Sources Android/Flutter présentes sur la branche `main` (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/`, ou projet Gradle/Capacitor `android/gradlew`)
- Keystore généré sur votre machine locale (voir [`docs/KEYSTORE_GUIDE.md`](./KEYSTORE_GUIDE.md))

> **Note importante sur l'état actuel du dépôt** : Le workflow `.github/workflows/android-release.yml` est prêt et configuré, mais le dépôt web actuel contient uniquement `frontend/flutter_app/ios/`. Avant de lancer le build, assurez-vous que le module Flutter Android (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/`) ou le dossier `android/gradlew` est bien poussé sur `main`.

---

## Étape 1 — Générer le keystore (si pas déjà fait)

Exécutez cette commande sur **votre machine locale** (avec JDK 17+ installé, pas dans le sandbox) :

```bash
keytool -genkey -v \
  -keystore ~/mindora-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias mindora \
  -storepass "TON_MOT_DE_PASSE" \
  -keypass "TON_MOT_DE_PASSE" \
  -dname "CN=MINDORA, OU=Mobile, O=MINDORA, L=Yaounde, ST=Centre, C=CM"
```

### Sauvegarde OBLIGATOIRE (règle 3-2-1, ne jamais commiter dans Git)
1. Gestionnaire de mots de passe (Bitwarden / 1Password)
2. Cloud privé chiffré (Google Drive privé)
3. Clé USB hors-ligne

---

## Étape 2 — Encoder le keystore en Base64

Sur Linux / Git Bash (Windows) :
```bash
base64 -w 0 ~/mindora-release.jks > keystore.b64
cat keystore.b64
```

Sur macOS :
```bash
base64 -i ~/mindora-release.jks | tr -d '\n' > keystore.b64
cat keystore.b64
```

Copiez l'intégralité du contenu (une seule longue ligne sans retour à la ligne).

---

## Étape 3 — Ajouter les 4 secrets GitHub

1. Ouvrez `https://github.com/etoodimalla7-art/mindora/settings/secrets/actions`
2. Cliquez sur **New repository secret** pour chacun des 4 secrets suivants :

| Nom | Valeur |
|---|---|
| `KEYSTORE_BASE64` | Contenu complet de `keystore.b64` |
| `KEYSTORE_PASSWORD` | `TON_MOT_DE_PASSE` (`-storepass`) |
| `KEY_ALIAS` | `mindora` |
| `KEY_PASSWORD` | `TON_MOT_DE_PASSE` (`-keypass`) |

3. Vérifiez que les 4 secrets apparaissent bien sous **Repository secrets**.
4. Supprimez ensuite le fichier temporaire `keystore.b64` de votre machine (`rm -f keystore.b64`).

---

## Étape 4 — Déclencher le build

1. Ouvrez `https://github.com/etoodimalla7-art/mindora/actions`
2. Dans la colonne de gauche, cliquez sur **Android Release (AAB & APK)**
3. À droite, cliquez sur **Run workflow**
4. Sélectionnez :
   - **Branch** : `main`
   - **Target environment** : `production`
   - **Override API base URL** : `https://api.mindora.dev/api/v1` (ou l'URL de votre backend déployé)
5. Cliquez sur le bouton vert **Run workflow**
6. La page se rafraîchit et une nouvelle exécution apparaît avec un indicateur orange (en cours).

> Vous pouvez aussi déclencher via GitHub CLI : `gh workflow run android-release.yml`

---

## Étape 5 — Attendre le build

- Durée habituelle : **10 à 15 minutes** (timeout max : 35 min).
- Statut : point orange (en cours) → coche verte (succès) ou croix rouge (échec).
- Vous pouvez fermer l'onglet : GitHub envoie un e-mail de notification à la fin du job.

---

## Étape 6 — Télécharger l'APK

1. Une fois le build vert, cliquez sur l'exécution du workflow.
2. Consultez le résumé (**Summary**) pour vérifier que `Release signing secrets configured: true` et voir la taille de `app-release.apk`.
3. Faites défiler tout en bas jusqu'à la section **Artifacts** :
   - `mindora-android-release` → contient `app-release.apk` (pour installation sur téléphone)
   - `mindora-aab-release` → contient `app-release.aab` (pour soumission Google Play Console)
4. Cliquez sur **`mindora-android-release`** → une archive `.zip` se télécharge.
5. Décompressez l'archive `.zip` → vous obtenez **`app-release.apk`**.

---

## Étape 7 — Transférer l'APK sur votre téléphone

- **Option A — Par e-mail (le plus simple)** :
  1. Envoyez `app-release.apk` en pièce jointe à votre propre adresse e-mail.
  2. Ouvrez l'e-mail sur votre téléphone Android et téléchargez la pièce jointe.
- **Option B — Par Google Drive** :
  1. Déposez `app-release.apk` sur Google Drive depuis votre ordinateur.
  2. Ouvrez l'application Google Drive sur votre téléphone et téléchargez le fichier.
- **Option C — Par câble USB** :
  1. Branchez le téléphone à l'ordinateur (mode *Transfert de fichiers / MTP*).
  2. Copiez `app-release.apk` dans le dossier `Download` du téléphone.
- **Option D — Téléchargement direct sur mobile** :
  1. Ouvrez le lien de l'exécution GitHub Actions dans le navigateur de votre téléphone.
  2. Téléchargez l'artifact `mindora-android-release` et décompressez le `.zip` avec **Files by Google** ou **RAR**.

---

## Étape 8 — Installer l'APK

1. Sur votre téléphone, ouvrez le gestionnaire de fichiers (**Mes Fichiers** / **Files** → **Téléchargements**) et appuyez sur `app-release.apk`.
2. Si Android affiche *"Pour votre sécurité, votre téléphone n'est pas autorisé à installer des applications inconnues provenant de cette source"* :
   - Appuyez sur **Paramètres**
   - Activez **Autoriser depuis cette source** pour votre navigateur ou gestionnaire de fichiers
   - Revenez en arrière et appuyez sur **Installer**
3. Attendez 10 à 20 secondes.
4. L'icône **MINDORA** apparaît sur votre écran d'accueil.

*(Alternative développeur via USB avec ADB : `adb install -r app-release.apk`)*

---

## Étape 9 — Ouvrir MINDORA et tester

1. Appuyez sur l'icône **MINDORA**.
2. Vérifiez que l'écran de démarrage et la page de connexion s'ouvrent sans crash.
3. Connectez-vous avec le compte de démonstration :
   - **Email** : `demo@mindora.dev`
   - **Mot de passe** : `DemoPass123!`
   *(ou créez un nouveau compte pour tester le parcours d'inscription + OTP + onboarding).*
4. Parcourez toutes les sections de la checklist [`docs/BETA_TEST_CHECKLIST.md`](./BETA_TEST_CHECKLIST.md).
5. Envoyez vos retours directement depuis l'application via **Profil → Envoyer un feedback** (`/profile/feedback`).

---

## En cas de problème

| Problème | Solution |
|---|---|
| Build échoue (rouge) à `Check signing secrets & project structure` | Vérifiez que `frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/` (ou `android/gradlew`) sont bien poussés sur `main` |
| Build échoue ailleurs (rouge) | Cliquez sur l'étape en rouge dans GitHub Actions et consultez [`docs/BUILD_TROUBLESHOOTING.md`](./BUILD_TROUBLESHOOTING.md) |
| L'APK ne s'installe pas | Vérifiez Android 7.0+ (API 24+), autorisez les sources inconnues, et désinstallez toute ancienne version signée avec un autre keystore |
| L'application crash au démarrage | Capturez les logs (`adb logcat \| grep -iE "mindora\|flutter\|fatal"`) et envoyez-les via `/help` ou `admin@mindora.dev` |
| Erreur `"Authentication required"` | Connectez-vous avec `demo@mindora.dev` / `DemoPass123!` ou vérifiez que l'API cible (`API_BASE_URL`) est en ligne |
