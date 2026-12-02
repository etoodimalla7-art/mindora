# Programme Beta MINDORA

## Objectif
Tester **MINDORA** sur téléphones Android réels en conditions d'examen et de révision avant la soumission publique sur Google Play Store.

## Beta testeurs (10 max)
1. **Admin Fondateur** — Testeur principal & validation checklist complète (`admin@mindora.dev`)
2. **Testeur 2** — Étudiant Terminale C / D (Système Francophone)
3. **Testeur 3** — Étudiant GCE A-Level (Système Anglophone)
4. **Testeur 4** — Étudiant Terminale Littéraire / ES
5. **Testeur 5** — Étudiant GCE O-Level / 3ème
6. **Testeur 6** — Étudiant Licence 1 / Prépa
7. **Testeur 7** — Testeur mobile Android d'entrée de gamme (RAM 2–3 Go, écran 360px)
8. **Testeur 8** — Testeur réseau faible / mode hors-ligne (3G intermittente)
9. **Testeur 9** — Testeur bilingue EN / FR (vérification traductions & TTS)
10. **Testeur 10** — Relecteur UX & modération communautaire

## Calendrier
- **Semaine 1** : Admin testeur seul déroule l'intégralité de [`docs/BETA_TEST_CHECKLIST.md`](./BETA_TEST_CHECKLIST.md) sur téléphone réel.
- **Semaine 2** : Ouverture aux 10 beta testeurs (amis + étudiants) avec collecte via le formulaire intégré (`/profile/feedback`).
- **Semaine 3** : Triage dans `/admin/feedback`, correctifs des bugs remontés (`docs/BETA_BUG_FIXES.md`), rebuild APK et re-test ciblé.
- **Semaine 4** : Gel de version (`codeFreeze`), génération AAB signé et soumission Play Store (`docs/LAUNCH_PLAYBOOK.md`).

## Ce qu'on demande aux testeurs
1. Installer l'APK via le guide [`docs/APK_BUILD_GUIDE.md`](./APK_BUILD_GUIDE.md) (artifact GitHub Actions `mindora-android-release`) ou tester la Web App responsive.
2. Parcourir les 13 sections de [`docs/BETA_TEST_CHECKLIST.md`](./BETA_TEST_CHECKLIST.md).
3. Noter tout bug visuel, crash, lenteur ou texte incorrect.
4. Envoyer le retour via **Profil → Envoyer un feedback** (avec capture d'écran si possible).
5. Participer à un court échange de feedback de 15 minutes en fin de Semaine 2 (optionnel).

## Ce qu'on offre
- Accès gratuit à vie à **MINDORA Pro** pour les 10 testeurs actifs.
- Badge exclusif **"Early Supporter"** sur le profil public.
- Mention dans la page **À propos** / crédits de lancement (avec accord du testeur).

## Limitations & éléments déjà connus (à ne PAS rapporter)
- **Paiements Stripe / Mobile Money** : les plans payants sont actuellement en mode démonstration sans débit bancaire réel tant que les clés marchandes ne sont pas branchées.
- **Distribution APK locale** : le téléchargement direct `/app-release.apk` sur le serveur web renvoie `503` tant qu'un véritable APK signé généré par GitHub Actions (`mindora-android-release`) n'est pas déposé sur le serveur.
- **Clés externes non configurées en dev** : PostHog Cloud (`VITE_POSTHOG_KEY`), Sentry Cloud (`SENTRY_DSN` / `VITE_SENTRY_DSN`) et SMTP (`dev-mail.log`) tournent en mode console/fichier local tant que les variables d'environnement de production ne sont pas renseignées.
- **Sources natives Android Flutter** : le workflow `.github/workflows/android-release.yml` nécessite la présence du module Android (`frontend/flutter_app/pubspec.yaml` + `frontend/flutter_app/android/` ou `android/gradlew`) sur la branche `main` (seul `frontend/flutter_app/ios/` est présent dans le dépôt web actuel).

## Comment envoyer un feedback
1. Ouvre MINDORA et va dans l'onglet **Profil** (`/profile`).
2. Touche **"Envoyer un feedback"** (`/profile/feedback`).
3. Choisis le type (**Bug**, **Suggestion** ou **Général**).
4. Décris précisément l'écran et le comportement observé, puis joins une capture d'écran si besoin.
5. Touche **"Envoyer"** — l'équipe admin reçoit le retour instantanément dans `/admin/feedback` et te répond directement par notification.
