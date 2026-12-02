# Vérification des secrets GitHub

## Checklist avant de déclencher le build

- [ ] Compte GitHub configuré
- [ ] Accès au dépôt `https://github.com/etoodimalla7-art/mindora` (owner ou collaborator)
- [ ] Keystore généré localement (`~/mindora-release.jks`)
- [ ] Keystore sauvegardé en 3 exemplaires hors Git (gestionnaire de mots de passe + Cloud privé chiffré + USB hors-ligne)
- [ ] `keystore.b64` généré en une seule ligne (`base64 -w 0 ~/mindora-release.jks`)
- [ ] 4 secrets ajoutés dans GitHub :
  - [ ] `KEYSTORE_BASE64`
  - [ ] `KEYSTORE_PASSWORD`
  - [ ] `KEY_ALIAS`
  - [ ] `KEY_PASSWORD`
- [ ] Workflow `.github/workflows/android-release.yml` présent et valide
- [ ] Sources Android/Flutter (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/`, ou `android/gradlew`) poussées sur la branche `main` (`git push origin main`)

## Comment vérifier les secrets

1. Ouvrez `https://github.com/etoodimalla7-art/mindora/settings/secrets/actions`
2. Vérifiez que les 4 noms exacts apparaissent sous **Repository secrets** :
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS`
   - `KEY_PASSWORD`
3. Si un secret manque ou contient une erreur de copier-coller (retour à la ligne dans `KEYSTORE_BASE64`, faute dans le mot de passe), cliquez sur **New repository secret** (ou sur l'icône crayon pour mettre à jour).

> **Note** : Si les 4 secrets ne sont pas encore configurés, le workflow `.github/workflows/android-release.yml` continue tout de même le build en mode non signé / debug-signed pour les tests Beta (`has_signing=false`), mais la signature Play Store requiert impérativement ces 4 secrets.

## Comment vérifier le workflow

1. Ouvrez `https://github.com/etoodimalla7-art/mindora/actions`
2. Dans la barre latérale gauche, le workflow **Android Release (AAB & APK)** doit être listé.
3. S'il est absent, vérifiez que `.github/workflows/android-release.yml` est bien commité et poussé sur la branche `main`.
4. Une fois le build lancé, ouvrez l'étape **Check signing secrets & project structure** et vérifiez dans les logs :
   - `Release signing secrets detected. APK and AAB will be signed with the production keystore.`

## Comment forcer un rebuild

Si un build échoue ou après avoir corrigé un secret :
1. Ouvrez l'exécution concernée dans **Actions → Android Release (AAB & APK)**.
2. Cliquez sur **Re-run all jobs** (en haut à droite), ou **Re-run failed jobs** si seule une étape a échoué.
3. Pour lancer un nouveau build avec d'autres paramètres (`app_env` ou `api_base_url`), utilisez **Run workflow** sur la branche `main`.
