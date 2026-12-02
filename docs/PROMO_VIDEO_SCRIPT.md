# MINDORA — Script & Guide de Production Vidéo Promo (30s)

> Script complet pour la vidéo promotionnelle Google Play Store (`YouTube 16:9` intégré à la fiche Play Console) et déclinaison verticale `9:16` (TikTok, Instagram Reels, YouTube Shorts).

---

## 1. Fiche Technique & Spécifications Export

| Paramètre | Format Play Store / YouTube (Principal) | Format Social / Shorts / Reels (Déclinaison) |
|---|---|---|
| **Résolution** | `1920 × 1080` px (Full HD 16:9) | `1080 × 1920` px (Vertical 9:16) |
| **Durée exacte** | `30 secondes` (strict) | `30 secondes` |
| **Framerate** | `60 fps` (animations UI fluides) | `60 fps` |
| **Codec Vidéo** | `H.264 (.mp4)`, débit `15–20 Mbps` | `H.264 (.mp4)`, débit `12–15 Mbps` |
| **Audio** | AAC `48 kHz`, `320 kbps`, normalisé `-14 LUFS` | AAC `48 kHz`, `320 kbps`, normalisé `-14 LUFS` |
| **Musique de fond** | Électro-lo-fi motivante sans paroles (`110–120 BPM`, volume `-22 dB` sous la voix) | Idem |

---

## 2. Storyboard & Script Détaillé (4 Scènes — 30 secondes)

### Scène 1 (`0:00 → 0:05`) — Le Hook (Problème & Solution)
- **Visuel** :
  - `0:00–0:02` : Plan serré / animation rapide d'un bureau encombré de polycopiés froissés, texte plein écran : *« Trop de cours, pas assez de temps avant l'examen ? »*
  - `0:02–0:05` : Transition swipe lumineuse vers le mockup mobile MINDORA sur le **Tableau de Bord (`screenshot-01`)** montrant le streak `14j` et `78% Prêt`.
- **Voix off (FR)** : *« Tes examens approchent et tes cours s'empilent ? Découvre MINDORA, ton tuteur IA tout-en-un. »*
- **Voiceover (EN)** : *"Exams around the corner and notes piling up? Meet MINDORA, your all-in-one AI study tutor."*
- **Sous-titre écran** : `GCE · BEPC · BAC · HND`

---

### Scène 2 (`0:05 → 0:15`) — Tuteur IA + Annales & Mock Exams
- **Visuel** :
  - `0:05–0:10` : Capture écran animée de **Tuteur IA (`/tutor`)** : l'utilisateur tape *"Explique le théorème de Gauss"*, l'IA affiche la formule `Φ = ∬ E · dS = Q_int / ε₀` en temps réel avec le bloc vert **SOURCE DU COURS CITÉE**.
  - `0:10–0:15` : Cut dynamique sur **Examens Blancs (`/mock-exams`)** et **Annales (`/learn/past-papers`)** : le chrono tourne (`42:18`), l'option `B` passe au vert (`✓`), le score monte à `17/20`.
- **Voix off (FR)** : *« Pose n'importe quelle question à ton tuteur IA ancré dans tes cours, puis entraîne-toi sur de vraies annales GCE, BEPC et BAC chronométrées avec correction immédiate. »*
- **Voiceover (EN)** : *"Ask your AI tutor anything grounded in your own notes, then practice with timed GCE and BAC past papers and instant grading."*
- **Sous-titre écran** : `IA ancrée dans tes cours · Correction instantanée`

---

### Scène 3 (`0:15 → 0:25`) — Flashcards SM-2 + Communauté + Progression
- **Visuel** :
  - `0:15–0:19` : Capture de **Flashcards SM-2 (`/learn/flashcards`)** : la carte pivote du recto vers le verso (`CₙH₂ₙ₊₁OH`), tap sur le bouton vert **Facile (12j)**.
  - `0:19–0:22` : Aperçu fluide de **Groupes d'Étude (`/social`)** : partage d'une fiche PDF et bannière **Duel Quiz** entre camarades.
  - `0:22–0:25` : Vue rapide du **Profil & Heatmap 28 jours (`/profile`)** + déblocage d'un badge SVG géométrique avec confetti.
- **Voix off (FR)** : *« Mémorise durablement avec les flashcards adaptatives SM-2, défie tes amis en duel quiz et suis ta progression jour après jour jusqu'au jour J. »*
- **Voiceover (EN)** : *"Lock in formulas with adaptive SM-2 flashcards, challenge friends in quiz duels, and watch your readiness score climb daily."*
- **Sous-titre écran** : `Flashcards SM-2 · Groupes & Duels · 12 Badges`

---

### Scène 4 (`0:25 → 0:30`) — Call To Action Final
- **Visuel** :
  - Fond dégradé indigo `#1E1B4B → #4F46E5`, logo officiel MINDORA au centre (`512×512`), 3 badges à côté (`Gratuit · Bilingue FR/EN · Hors-ligne`), URL `mindora.dev` et badge **Disponible sur Google Play**.
- **Voix off (FR)** : *« Révise plus intelligemment, réussis brillamment. Télécharge MINDORA gratuitement dès maintenant ! »*
- **Voiceover (EN)** : *"Study smarter, score higher. Download MINDORA for free today!"*
- **Sous-titre écran** : `Télécharge MINDORA · mindora.dev`

---

## 3. Workflow de Production (Loom / ScreenFlow / DaVinci Resolve)

### Étape A — Capture des séquences écran (30 min)
1. Ouvrir l'application MINDORA en mode mobile dans Chrome DevTools (`390 × 844`, `DPR 3` pour netteté Retina) ou enregistrer directement sur Android via `scrcpy --bit-rate 16M --record raw.mp4`.
2. Utiliser **Loom** (navigateur) ou **ScreenFlow** (macOS) / **OBS Studio** (`60 fps`, capture fenêtre sans bordure) pour enregistrer 4 clips courts de 8 secondes chacun :
   - Clip 1 : Dashboard (`HomeView`) + scroll fluide vers Programme du jour.
   - Clip 2 : Tuteur IA (`AiTutorView`) envoyant une question + affichage citation PDF.
   - Clip 3 : Mock Exam (`MockExamRunner`) sélectionnant la bonne réponse + score.
   - Clip 4 : Flashcard flip + Groupe d'étude + Heatmap du Profil.

### Étape B — Enregistrement Voix Off
- Enregistrer dans une pièce calme avec micro USB ou micro-cravate via **Audacity** (gratuit) :
  - Appliquer *Réduction de bruit*, *Compresseur*, et *Normalisation intensité sonore à `-14 LUFS`*.
  - Vérifier que chaque bloc texte tient confortablement dans son créneau (`5s`, `10s`, `10s`, `5s`) sans parler trop vite.

### Étape C — Montage dans DaVinci Resolve (Gratuit)
1. Créer une timeline `1920×1080 @ 60 fps` (puis dupliquer en `1080×1920` avec *Smart Reframe* pour la version Reels/Shorts).
2. Placer un fond animé indigo (`#0F172A → #312E81`) et centrer le mockup téléphone avec une ombre portée douce (`Drop Shadow`).
3. Caler les 4 clips sur les marqueurs temporels `00:00`, `00:05`, `00:15`, `00:25` avec transitions `Cross Dissolve` courtes (`6 frames`) ou `Slide Up`.
4. Ajouter les titres en police `Manrope Bold` / `DejaVu Sans Bold` avec contour ou cartouche semi-transparent pour un contraste AAA sur mobile.
5. Exporter via **Deliver → H.264 Master (`MP4`)**, uploader en mode **Non répertorié ou Public sur YouTube**, puis coller l'URL YouTube dans **Google Play Console → Main store listing → Video**.
