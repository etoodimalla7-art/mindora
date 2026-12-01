# MINDORA — Google Play Store Release Checklist (Phase H1–H7)

| Item | Requirement | Status | Artifact / Blocker |
|---|---|---|---|
| **H.1** | Production upload keystore (`mindora-release.jks`) & env-gated signing | **Partiel (CI prêt)** | Signing wired in `/app/build.gradle.kts` (`MINDORA_KEYSTORE_PATH` + passwords) and `.github/workflows/android-release.yml`. Real `.jks` generation stays offline/secret (`BLOQUÉ PAR : génération hors dépôt du keystore prod`). |
| **H.2** | Google Play Developer Console account ($25 registration + identity check) | **BLOQUÉ** | `BLOQUÉ PAR : compte Google Play Developer non créé`. |
| **H.3** | Store graphics (`512x512` icon, `1024x500` feature graphic, device screenshots) | **Partiel** | `play_store_icon_512.png` (`512x512`) and `play_store_feature_1024x500.png` (`1024x500`) verified. Live app screenshots (`1080x1920`+) `BLOQUÉ PAR : émulateur Android / appareil physique absent`. |
| **H.4** | Privacy Policy & Terms of Service live URLs + in-app account deletion | **Prêt (à valider)** | Live at `https://mindora.dev/privacy` and `https://mindora.dev/terms` + `/api/v1/users/me/delete` (legal copy marked draft pending lawyer sign-off). |
| **H.5** | Store Listing (FR/EN title, short/full description, Data Safety, Content Rating) | **Prêt** | Documented in `mindora/docs/PLAY_STORE_LISTING.md` (Ages 13+, PEGI 3 / Everyone, Data Safety complete). |
| **H.6** | Upload signed `.aab` (`bundleRelease`) to Internal Testing track | **BLOQUÉ** | Unsigned release `.aab` builds via `gradle bundleRelease`; Play upload `BLOQUÉ PAR : compte Google Play Developer + keystore prod`. |
| **H.7** | Closed Testing track (12 testers for 14 continuous days, Google policy) | **BLOQUÉ** | `BLOQUÉ PAR : compte Google Play Developer + 12 testeurs inscrits`. |

## Verdict de publication Play Store
**Non prêt pour soumission immédiate** — tout le packaging technique (`applicationId com.mindora.app`, R8 minification, AAB, CI workflow, fiche bilingue, Data Safety, icône `512x512`, bannière `1024x500`, pages légales) est prêt, mais la soumission est bloquée par **H.1** (keystore production hors dépôt), **H.2/H.6/H.7** (`compte Google Play Developer`), et **H.3** (`screenshots sur émulateur/appareil`).
