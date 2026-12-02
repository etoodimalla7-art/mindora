# MINDORA — Guide Keystore & Signature Android

> Règle critique : **Ne commitez JAMAIS `*.jks`, `*.keystore`, `key.properties` ou vos mots de passe dans Git.** Si votre keystore est perdu, Google Play refusera les futures mises à jour de l'application sous le même `applicationId` (sauf activation préalable de Play App Signing).

---

## 1. Commande exacte pour générer le keystore

Prérequis : **Java JDK 17+** (`keytool` disponible dans votre `PATH`).

```bash
keytool -genkey -v \
  -keystore ~/mindora-release.jks \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -alias mindora \
  -storepass "$KEYSTORE_PASSWORD" \
  -keypass "$KEY_PASSWORD" \
  -dname "CN=MINDORA, OU=Mobile, O=MINDORA, L=Yaounde, ST=Centre, C=CM"
```

Vérifiez le contenu du keystore :

```bash
keytool -list -v -keystore ~/mindora-release.jks -alias mindora
```

Notez les empreintes **SHA-1** et **SHA-256** (nécessaires plus tard pour Firebase Console / Google Sign-In).

---

## 2. Stratégie de sauvegarde (Règle 3-2-1)

Stockez le fichier `mindora-release.jks` et ses mots de passe dans **3 emplacements séparés** :

1. **Gestionnaire de mots de passe** (1Password / Bitwarden) : enregistrez `KEYSTORE_PASSWORD`, `KEY_PASSWORD`, `KEY_ALIAS` (`mindora`) et le fichier `.jks` en pièce jointe chiffrée.
2. **Stockage cloud chiffré** (Google Drive dans un dossier restreint / archive chiffrée).
3. **Clé USB physique** conservée hors ligne en lieu sûr.

**Interdictions absolues :**
- Jamais dans le dépôt Git (`.gitignore` bloque `*.jks`, `*.keystore`, `key.properties`).
- Jamais en clair sur Slack, WhatsApp ou par e-mail non chiffré.

---

## 3. Signer et vérifier manuellement un AAB

```bash
jarsigner -verbose \
  -sigalg SHA256withRSA \
  -digestalg SHA-256 \
  -keystore ~/mindora-release.jks \
  app/build/outputs/bundle/release/app-release.aab \
  mindora

jarsigner -verify -verbose -certs app/build/outputs/bundle/release/app-release.aab
```

Sortie attendue à la dernière ligne :

```text
jar verified.
```

---

## 4. Uploader les secrets sur GitHub Actions

1. Encodez le fichier en Base64 :
   ```bash
   base64 -w 0 ~/mindora-release.jks
   ```
2. Dans GitHub → **Settings → Secrets and variables → Actions**, créez :
   - `KEYSTORE_BASE64` : la chaîne Base64 complète (sans espaces ni retours à la ligne).
   - `KEYSTORE_PASSWORD` : le mot de passe du keystore.
   - `KEY_ALIAS` : `mindora`.
   - `KEY_PASSWORD` : le mot de passe de la clé.

---

## 5. Récupérer l'AAB signé depuis GitHub Actions

1. Ouvrez **GitHub → Actions → Android Release (AAB & APK)**.
2. Cliquez sur le dernier workflow vert (`main` ou déclenché manuellement).
3. En bas de la page, dans **Artifacts**, cliquez sur **`mindora-android-release`**.
4. Décompressez le `.zip` téléchargé pour obtenir **`mindora-release.aab`** (Play Console) et **`mindora-release.apk`** (installation directe sur appareil).
