# MINDORA — Guide de Build Android Release (AAB + APK Play Store)

## 1. Diagnostic de l'environnement de build actuel

Résultat vérifié dans le conteneur d'exécution :

```text
flutter: ABSENT
java: ABSENT
keytool: ABSENT
gradle: ABSENT
ANDROID_HOME=EMPTY
build-tools: ABSENT
```

> **BLOQUÉ PAR** : `Flutter SDK`, `Java JDK (keytool / jarsigner)`, `Gradle` et `Android SDK` sont absents dans ce conteneur Linux, et le dépôt contient uniquement `frontend/flutter_app/ios/` sans l'arborescence Android (`frontend/flutter_app/android/` + `pubspec.yaml` ou projet Capacitor `android/`).

Pour générer l'AAB release signé prêt pour Google Play Console, deux options propres existent :
1. **CI/CD automatisée** via `.github/workflows/android-release.yml` (recommandé).
2. **Compilation locale** sur votre poste avec Java 17 + Android Studio / Flutter SDK.

---

## 2. Générer le keystore de signature (1 seule fois)

Exécutez cette commande sur un poste disposant du JDK (`keytool`) :

```bash
export KEYSTORE_PASSWORD="<mot-de-passe-coffre-fort>"
export KEY_PASSWORD="<mot-de-passe-cle>"

keytool -genkey -v \
  -keystore ~/mindora-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias mindora \
  -storepass "$KEYSTORE_PASSWORD" \
  -keypass "$KEY_PASSWORD" \
  -dname "CN=MINDORA, OU=Mobile, O=MINDORA, L=Yaounde, ST=Centre, C=CM"
```

Convertissez ensuite le keystore en Base64 pour GitHub Actions :

```bash
base64 -w 0 ~/mindora-release.jks   # Linux / Git Bash
base64 -i ~/mindora-release.jks     # macOS
```

> Consultez [`docs/KEYSTORE_GUIDE.md`](./KEYSTORE_GUIDE.md) pour la sauvegarde sécurisée et les vérifications de signature.

---

## 3. Configurer les 4 secrets GitHub Actions

Dans votre dépôt GitHub → **Settings → Secrets and variables → Actions → New repository secret**, créez exactement ces 4 secrets :

| Nom du secret | Valeur attendue |
| --- | --- |
| `KEYSTORE_BASE64` | Sortie Base64 sur une ligne du fichier `mindora-release.jks` |
| `KEYSTORE_PASSWORD` | Mot de passe du keystore (`-storepass`) |
| `KEY_ALIAS` | `mindora` |
| `KEY_PASSWORD` | Mot de passe de la clé (`-keypass`) |

---

## 4. Déclencher le build AAB + APK

1. Vérifiez que le module Android natif (`frontend/flutter_app/pubspec.yaml` + `android/`, ou projet Capacitor `android/gradlew`) est présent sur la branche `main`.
2. **Déclenchement automatique** : faites un `git push origin main`.
3. **Déclenchement manuel** : allez dans l'onglet **Actions → Android Release (AAB & APK) → Run workflow**, sélectionnez `production`, puis cliquez sur **Run workflow**.

---

## 5. Télécharger et vérifier l'AAB

1. Ouvrez l'exécution terminée dans **GitHub Actions**.
2. Vérifiez dans le résumé (**Summary**) que le statut est `success` et que la ligne `jar verified` est présente dans le step `Sign & verify AAB with jarsigner`.
3. Descendez dans **Artifacts** et téléchargez **`mindora-android-release`**.
4. L'archive contient :
   - `mindora-release.aab` → à téléverser dans **Google Play Console**.
   - `mindora-release.apk` → à installer sur votre téléphone Android pour les tests manuels et la mise à disposition sur `/app-release.apk`.

---

## 6. Build local (si Flutter + Java 17 + Android SDK installés)

```bash
cd frontend/flutter_app
flutter clean
flutter pub get
flutter build appbundle --release \
  --dart-define=API_BASE_URL=https://api.mindora.dev/api/v1 \
  --dart-define=APP_ENV=production

jarsigner -verify -verbose -certs build/app/outputs/bundle/release/app-release.aab
ls -lh build/app/outputs/bundle/release/app-release.aab
```
