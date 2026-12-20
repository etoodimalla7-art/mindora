# MINDORA — Audit d'utilité & nettoyage UX/UI

Conformément au **Principe Directeur N°1** (*OÙ suis-je ? QUE puis-je faire ici ? COMMENT y arriver sans deviner ?*), chaque écran a été passé en revue pour retirer le bruit visuel et les doublons.

## Éléments retirés ou déplacés

| Élément | Avant | Après | Raison |
| :--- | :--- | :--- | :--- |
| **Top bar mobile globale** (`LayoutShell.tsx`) | Logo + crédits + recherche + messages + cloche + **langue** figés sur *tous* les écrans | **Retirée** — chaque écran possède son propre header contextuel | Réduisait l'espace vertical, répétait les mêmes icônes et surchargeait l'IA / Flashcards / Planner |
| **Bouton langue dans le header / sidebar** (`LayoutShell.tsx`) | Présent en haut à gauche sur desktop ET en haut à droite sur mobile | **Déplacé uniquement dans Paramètres** (`SettingsView`) | Un élève change sa langue une seule fois, pas à chaque session |
| **Cadre carré / bordures autour du Tuteur IA** (`AiTutorView.tsx`) | Chat enfermé dans une carte arrondie avec `PageHeader`, compteur de crédits, bouton Express 5 min et barre de modes au-dessus | **Plein écran edge-to-edge** style ChatGPT / Claude (`fullBleed`, `100dvh`), header minimal (« Tuteur IA » + Historique + Nouveau chat), composer flottant | Maximise la lisibilité des explications et le confort clavier mobile |
| **3 boutons d'attachement séparés** (`AiTutorView.tsx`) | Icônes Trombone + Image + Micro + texte « Envoyer » en ligne | Menu d'attachement unique (**PDF/RAG** ou **Image**) + zone de texte auto-extensible + micro + bouton rond Envoyer | Plus propre et ergonomique sur petits écrans Android/iOS |
| **CTA « Ouvrir la Web App / S'inscrire » sur la vitrine** (`PublicHomeView`, `PublicPages`, `PublicLayout`) | Redirigeait les visiteurs vers `/register` (app web étudiante) | **Redirigé vers `/download` et `/reviews`**, accès web limité à `/admin` | MINDORA est une application mobile native avec vitrine web, pas une app web étudiante |
| **Blocage `workspaceError` sur la vitrine publique** (`App.tsx`) | Une erreur API ou un cold start affichait « serveur offline » sur `/` | **Bypassé pour toutes les routes vitrine** | La vitrine doit rester consultable instantanément même si Render démarre |
| **Flux Mobile Money / paiements au lancement** (`AccountFeatureViews.tsx`) | Boutons MTN MoMo / Orange Money exposés sur Web/Android lorsque `betaFreeMode` était actif | **Masqués uniformément en mode Bêta gratuite** (`betaFreeMode !== false`) ; lien discret « Soutenir MINDORA » ajouté dans Paramètres | Lancement gratuit sans friction commerciale |
| **Bouton « Éditer » manquant sur le header Profil** (`ProfileView`) | Navigation indirecte | Ajouté en action principale contextuelle du header | Clarifie immédiatement l'action principale |

## Audit Son (TTS / Dictée / SFX)

- **TTS (Synthèse vocale)** : actif via `@capacitor-community/text-to-speech` (natif Android/iOS) avec fallback `window.speechSynthesis` dans `AiTutorView.tsx` et `FlashcardsViews.tsx`.
- **Dictée vocale (STT)** : active via `@capacitor-community/speech-recognition` (natif Android/iOS) avec fallback `SpeechRecognition` / `webkitSpeechRecognition` dans `AiTutorView.tsx`.
- **Effets sonores UI (`src/utils/feedback.ts`)** : déjà pilotés par un interrupteur dédié dans **Paramètres → Notifications** (`soundEnabled`, `getSoundEnabled()` / `setSoundEnabled()`).
- **Notes vocales** : limite d'upload 8 Mo vérifiée dans le pipeline chat / pièces jointes.
- **Écoute sur appareil physique** : reste à valider lors de la session QA sur smartphone Android/iOS réel (`docs/QA_REAL_DEVICE.md`).

## Vérification par écran principal

- **Home** : Header contextuel mobile (« Bonjour, [nom] » + série + recherche + notifications), hero compact, « Prochaine meilleure action », progression.
- **Tuteur IA** : Header minimal, thread plein écran avec rendu Markdown propre (`AiMarkdown.tsx`), avatars discrets, actions discrètes (écoute TTS, 👍/👎, signaler), composer flottant, tiroir d'historique.
- **Flashcards / Planner / Messages** : Headers contextuels propres sans langue ni crédits superflus.
- **Profil / Paramètres** : Bouton « Éditer » sur Profil ; langue, thème, effets sonores, rappels locaux et « Soutenir MINDORA » regroupés dans Paramètres.
