# MINDORA — Google Play Data Safety Form Guide

> Document de préparation complet pour remplir le formulaire **App content → Data safety** dans Google Play Console (`com.mindora.app`, `targetSdk 36`).
> Aligné avec la politique de confidentialité publique (`/privacy`) et le code effectif de l'application.

---

## 1. Réponses générales (Data Safety Overview)

| Question Play Console | Réponse à déclarer | Justification technique |
|---|---|---|
| **Does your app collect or share any of the required user data types?** | **Yes** | Compte étudiant, historique d'apprentissage, prompts IA, documents, paiements, diagnostics crash. |
| **Is all of the user data collected by your app encrypted in transit?** | **Yes** | Toutes les communications client ↔ backend (`VITE_API_BASE_URL`) et backend ↔ Google Gemini API passent par HTTPS / TLS. |
| **Do you provide a way for users to request that their data is deleted?** | **Yes** | Auto-suppression immédiate dans l'application (`Paramètres → Supprimer mon compte`, `DELETE /api/users/me`) + demande par e-mail à `support@mindora.dev`. |
| **Data deletion URL** | `https://mindora.dev/privacy` (et in-app `Paramètres → Supprimer mon compte`) | Explique clairement la suppression complète des données compte. |
| **Independent security review** | **No** *(tant qu'aucun audit MASA externe certifié n'a été passé)* | Conserver à « No » par défaut pour éviter un rejet administratif. |

---

## 2. Matrice détaillée par type de donnée

| Catégorie Play Console | Donnée MINDORA exacte | Collectée ? | Partagée avec un tiers ? | Chiffrée en transit ? | Supprimable par l'utilisateur ? | Finalité (Purpose) |
|---|---|---|---|---|---|---|
| **Personal info — Name** | Nom complet / prénom étudiant | **Oui** | Non *(affiché uniquement sur profil/groupes choisis par l'utilisateur)* | **Oui** (HTTPS/TLS) | **Oui** | App functionality, Account management |
| **Personal info — Email address** | Adresse e-mail (vérification OTP, connexion, support) | **Oui** | Non *(jamais exposée aux autres utilisateurs)* | **Oui** (HTTPS/TLS) | **Oui** | Account management, Fraud prevention & security |
| **Personal info — Phone number** | Téléphone sécurité / Mobile Money optionnel | **Oui** | Non *(sauf transmission au prestataire de paiement si Mobile Money activé en production)* | **Oui** (HTTPS/TLS) | **Oui** | Account management, App functionality |
| **Personal info — Other info** | Pays, ville, établissement, système éducatif, niveau, filière, date d'examen | **Oui** | Non | **Oui** (HTTPS/TLS) | **Oui** | App functionality, Personalization |
| **Financial info — Purchase history** | Historique d'abonnements & transactions (`Starter`, `Scholar Plus`, `Distinction Pro`, montant XAF, référence, statut) — *aucun code PIN / carte bancaire* | **Oui** | Non *(dans la version bac à sable actuelle ; PSP Mobile Money si connecté)* | **Oui** (HTTPS/TLS) | **Oui** *(anonymisé/supprimé avec le compte selon obligations légales)* | App functionality, Account management |
| **Messages — In-app messages** | Prompts/réponses Tuteur IA, messages groupes d'étude & messages directs (DM) | **Oui** | **Oui (Tuteur IA uniquement)** → Google Gemini API *(avec consentement explicite in-app)* | **Oui** (HTTPS/TLS) | **Oui** | App functionality (AI tutoring & collaboration) |
| **Files & docs / Photos** | Documents PDF/texte et photos de cours importés (Espace Documents, Contribute, Avatar) | **Oui** | **Oui (extraits RAG IA uniquement)** → Google Gemini API *(si l'utilisateur attache le document au Tuteur IA)* | **Oui** (HTTPS/TLS) | **Oui** | App functionality |
| **Audio** | Saisie vocale Tuteur IA / messages audio dans les groupes (si micro autorisé) | **Oui** *(à la demande)* | Non *(transcription système / fichier envoyé uniquement sur action utilisateur)* | **Oui** (HTTPS/TLS) | **Oui** | App functionality |
| **App activity — App interactions & In-app content** | Historique d'apprentissage (planning, sessions focus, flashcards SM-2, scores examens blancs, favoris, carnet d'erreurs, duels, badges) | **Oui** | Non | **Oui** (HTTPS/TLS) | **Oui** | App functionality, Personalization, Analytics (interne) |
| **App info and performance — Crash logs & Diagnostics** | Journaux d'erreurs JS & crashs natifs Android (`mindora-native-crash.log`), télémétrie Sentry optionnelle (`VITE_SENTRY_DSN`) | **Oui** | **Optionnel** (Sentry si DSN configuré) | **Oui** (HTTPS/TLS) | **Oui** | Analytics, App stability & diagnostics |
| **Device or other IDs** | Jeton push appareil (FCM) si notifications push activées, ID session anonyme | **Oui** | **Oui (Push uniquement)** → Firebase Cloud Messaging (Google) | **Oui** (HTTPS/TLS) | **Oui** | App functionality (Notifications) |

---

## 3. Précisions importantes pour les validateurs Google Play

1. **Partage tiers Google Gemini (AI Disclosure)** :
   - Aucune requête n'est envoyée à Google Gemini sans acceptation préalable de la fenêtre de consentement IA (`AiConsentModal`) dans l'application.
   - Le consentement est révocable à tout moment depuis `Paramètres`.
   - Aucune donnée étudiante n'est partagée à des fins publicitaires (`Zero Advertising SDKs`).
2. **Permissions Android minimales (`AndroidManifest.xml`)** :
   - `INTERNET`, `ACCESS_NETWORK_STATE` : connexion API et détection mode hors-ligne.
   - `POST_NOTIFICATIONS` : rappels d'étude et notifications (Android 13+).
   - `CAMERA` (`required="false"`) : scan photo de cours / avatar uniquement sur action explicite de l'utilisateur.
   - `RECORD_AUDIO` (`required="false"`) : dictée vocale Tuteur IA et notes vocales uniquement sur action explicite.
   - `VIBRATE` : retours haptiques et alertes.
   - **Aucune permission `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE` ou `WRITE_EXTERNAL_STORAGE`** n'est déclarée : les sélections de fichiers passent par le sélecteur système Android (Photo Picker / `ACTION_GET_CONTENT`) et les exports locaux utilisent le stockage privé applicatif (`Directory.Data` / `Directory.Cache`).
3. **Suppression de compte et portabilité** :
   - Export JSON en un clic : `Paramètres → Exporter mes données`.
   - Suppression définitive en un clic : `Paramètres → Supprimer mon compte` (`DELETE /api/users/me`).
   - Support manuel : `support@mindora.dev` ou `https://mindora.dev/contact`.
