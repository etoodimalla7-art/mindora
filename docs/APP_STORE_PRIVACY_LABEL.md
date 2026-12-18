# MINDORA — App Store Privacy Nutrition Labels & Conformité Apple

Ce document fournit les réponses exactes à saisir dans **App Store Connect → App Privacy** (`Privacy Policy URL : https://mindora.dev/privacy`), ainsi que l'audit de conformité aux **Apple App Store Review Guidelines 5.1.2(i)** (données partagées avec une IA tierce) et **1.2** (modération UGC).

---

## 1. Déclaration globale App Store Connect

| Question App Store Connect | Réponse | Détails |
|---|---|---|
| **Do you or your third-party partners collect data from this app?** | **Yes** | Données nécessaires au compte étudiant, à l'historique de révision, aux groupes d'étude et au tuteur IA. |
| **Do you use data for Tracking (cross-app / third-party ad networks)?** | **No** | Aucun SDK publicitaire, aucun IDFA (`NSUserTrackingUsageDescription` non requis), aucun courtier de données. |
| **Privacy Policy URL** | `https://mindora.dev/privacy` | Également embarquée hors-ligne dans l'application (route `/privacy`). |

---

## 2. Privacy Nutrition Labels — Détail par catégorie Apple

> Règle App Store : *« Linked to User's Identity »* = **Yes** si la donnée est associée au compte utilisateur (`userId`) ; *« Used for Tracking »* = **No** pour 100 % des catégories.

| Catégorie Apple | Sous-type | Collectée ? | Liée à l'identité ? | Tracking ? | Finalité (App Store Connect) | Usage réel dans MINDORA |
|---|---|---|---|---|---|---|
| **Contact Info** | **Name** | Oui | Oui | Non | **App Functionality** | Nom / prénom ou pseudo affiché sur le profil, les groupes et les classements. |
| **Contact Info** | **Email Address** | Oui | Oui | Non | **App Functionality** | Connexion, récupération de compte, export RGPD et notifications de sécurité. |
| **Contact Info** | **Phone Number** | Conditionnel *(si paiement Mobile Money saisi)* | Oui | Non | **App Functionality** | Numéro MTN MoMo / Orange Money saisi volontairement pour un paiement (Web/Android). |
| **Contact Info** | Physical Address | Non | — | — | — | Non collectée. |
| **Identifiers** | **User ID** | Oui | Oui | Non | **App Functionality** | Identifiant interne de compte, progression SM-2, groupes et jetons de session. |
| **Identifiers** | **Device ID** *(Push Token APNs)* | Oui *(si notifications acceptées)* | Oui | Non | **App Functionality** | Envoi des rappels de révision et messages via APNs (`@capacitor/push-notifications`). |
| **User Content** | **Emails or Text Messages** *(Groupes & DM)* | Oui | Oui | Non | **App Functionality** | Messages dans les salons d'étude et messages directs entre étudiants. |
| **User Content** | **Photos or Videos** *(Avatars & exercices)* | Oui *(sur action utilisateur)* | Oui | Non | **App Functionality** | Photo d'exercice envoyée au Tuteur IA (après consentement explicite) ou image partagée en groupe. |
| **User Content** | **Audio Data** *(Dictée / Notes vocales)* | Oui *(sur action utilisateur)* | Oui | Non | **App Functionality** | Notes vocales en groupe et dictée vocale (traitée via reconnaissance vocale OS). |
| **User Content** | **Other User Content** *(Cours PDF, flashcards, prompts IA)* | Oui | Oui | Non | **App Functionality** | Prompts Tuteur IA, documents PDF/TXT importés, paquets de flashcards et notes. |
| **Purchases** | **Purchase History** | Oui *(si abonnement/pack activé)* | Oui | Non | **App Functionality** | Historique d'abonnements (`Starter`, `Scholar Plus`, `Distinction Pro`), factures et crédits IA. |
| **Usage Data** | **Product Interaction** | Oui | Non *(pseudonymisé)* / Oui *(progression)* | Non | **Analytics** · **App Functionality** | Progression d'étude, scores de quiz/examens blancs, série quotidienne, télémétrie interne sans publicité. |
| **Usage Data** | Advertising Data | Non | — | — | — | Aucune publicité ni profilage publicitaire. |
| **Diagnostics** | **Crash Data** | Oui *(Sentry)* | Non | Non | **App Functionality** | Rapports d'erreurs techniques pour corriger les crashs (sans contenu privé de cours). |
| **Diagnostics** | **Performance Data** | Oui | Non | Non | **App Functionality** | Latence réseau / API pour fiabiliser le mode hors-ligne et la synchronisation. |
| **Location / Health / Financial Info / Contacts / Browsing** | — | **Non** | — | — | — | Aucune géolocalisation GPS, aucune donnée de santé, aucun accès au carnet d'adresses. |

---

## 3. Audit Apple Guideline 5.1.2(i) — Partage de données avec une IA tierce

> **Exigence Apple 5.1.2(i)** : Toute app qui transmet des données utilisateur à une IA tierce doit identifier clairement l'entité destinataire, expliquer quelles données sont transmises et obtenir le **consentement explicite préalable** de l'utilisateur avant tout envoi.

**Statut dans MINDORA : CONFORME (vérifié dans le code source)**

1. **Modale bloquante de consentement** : `src/components/AiConsentModal.tsx`
   - Identifie explicitement le fournisseur : **Google Gemini**.
   - Liste précisément les données envoyées :
     - Texte de la question + historique récent de la conversation,
     - Matière, niveau et objectif sélectionnés,
     - Extraits du document PDF/TXT ou photo d'exercice **uniquement lorsque vous les joignez**.
   - Précise clairement les données **jamais** transmises à l'IA : e-mail, mot de passe, téléphone, données de paiement ou messages privés.
   - Offre deux boutons explicites : **Refuser** (`Decline`) et **Accepter et activer l'IA** (`Accept & Enable AI`).
2. **Verrouillage programmatique préalable (`ensureAiConsent()`)** dans `src/store/MindoraContext.tsx` :
   - Aucune requête réseau vers `/api/ai/*` ne part tant que `state.user.aiConsentAccepted` n'est pas `true` :
     - `sendAiMessage` (Tuteur IA),
     - `generateAiFlashcards` & `generateFlashcardsFromDocument` (Flashcards IA),
     - `createMockExam` avec `useAi: true` (Examens blancs IA),
     - `generateQuiz` (Quiz IA).
3. **Révocation & suppression** :
   - L'utilisateur peut révoquer son consentement IA à tout moment depuis **Paramètres (`SettingsView`)** et supprimer son compte + toutes ses conversations depuis l'app.

---

## 4. Audit Apple Guideline 1.2 — Contenu généré par les utilisateurs (UGC)

> **Exigence Apple 1.2** : Toute app avec messagerie ou contenu communautaire (groupes d'étude, messages directs) doit fournir : filtrage, signalement, blocage instantané d'utilisateur et modération.

**Statut dans MINDORA : CONFORME (vérifié dans le code source)**

1. **Signalement en 1 tap (`ReportContentSheet`)** — `src/components/ReportAndBlockModals.tsx` :
   - Accessible sur chaque message de groupe (`group_message`), message privé (`dm_message`), groupe d'étude (`study_group`), utilisateur (`user`) et réponse IA (`POST /api/reports`).
   - Motifs prédéfinis (Spam, Harcèlement, Contenu inapproprié, Hors-sujet, Autre) + commentaire libre.
2. **Blocage immédiat (`BlockUserConfirmSheet`)** — `src/components/ReportAndBlockModals.tsx` :
   - Accessible dans les salons de groupe (`StudyGroupsViews.tsx`), les DM (`MessagesViews.tsx`) et les profils publics.
   - Masque immédiatement tous les messages de l'utilisateur bloqué côté client et serveur, bloque l'envoi/réception de DM et les défis Quiz Battle, et permet le déblocage depuis **Paramètres (`ProfileAndSettingsViews.tsx`)**.
3. **Modération & sécurité** :
   - Masquage automatique des e-mails et numéros de téléphone dans les listes de pairs.
   - Console de modération administrateur (`/admin/reports`, `/admin/groups`, `/admin/messages`) permettant de traiter les signalements et bannir les comptes abusifs sous 24h.
