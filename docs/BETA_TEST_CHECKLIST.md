# Checklist de test MINDORA — Beta

Coche chaque item après l'avoir testé sur ton téléphone (ou navigateur mobile). Note les bugs trouvés dans le tableau **"Bugs trouvés"** en bas, puis soumets-les dans l'app (**Profil → Envoyer un feedback**).

## 1. Installation
- [ ] APK téléchargé depuis GitHub Actions (`mindora-android-release`) sans fichier corrompu
- [ ] APK installé sur Android 7.0+ sans erreur système
- [ ] Icône **MINDORA** visible sur l'écran d'accueil
- [ ] L'application s'ouvre sans crash ni écran blanc

## 2. Authentification
- [ ] Login avec `demo@mindora.dev` / `DemoPass123!` fonctionne
- [ ] Inscription (`Register`) avec un nouvel email fonctionne
- [ ] Code OTP reçu par email (vérifier `.data/dev-mail.log` en environnement dev sans SMTP)
- [ ] Déconnexion (`Logout`) redirige proprement vers `/login`

## 3. Onboarding (nouvel utilisateur)
- [ ] Étape 1 : Langue FR / EN appliquée immédiatement
- [ ] Étape 2 : Choix du pays & système éducatif (Anglophone / Francophone)
- [ ] Étape 3 : Choix du niveau (`Terminale`, `GCE A-Level`, etc.)
- [ ] Étape 4 : Sélection des matières officielles
- [ ] Étape 5 : Ajout d'une matière personnalisée (ex : `"Informatique"`)
- [ ] Étape 6 : Sélection de la date d'examen cible
- [ ] Étape 7 : Choix du style de tuteur IA
- [ ] Étape 8 : Fin de l'onboarding avec animation de confettis

## 4. Home Dashboard
- [ ] Salutation personnalisée (*"Bonjour, [nom]"* / *"Good morning, [name]"*)
- [ ] Streak affiché (`0` au départ puis incrémenté après activité)
- [ ] Readiness ring affiché (`0%` au départ) et mis à jour dynamiquement
- [ ] Solde de crédits affiché (`30` au départ sur compte gratuit)
- [ ] Programme du jour affiché (vide au départ avec CTA clair)
- [ ] 4 cartes d'actions rapides cliquables et sans débordement
- [ ] Barre de navigation inférieure (5 onglets : Home, AI Tutor, Planner, Learn, Profil)

## 5. AI Tutor
- [ ] L'écran de chat IA s'ouvre sans erreur
- [ ] Envoi du message `"salut"` → réponse naturelle et joviale
- [ ] Envoi du message `"explique Pythagore"` → explication claire + exemple structuré
- [ ] Joindre un document PDF/texte → réponse basée UNIQUEMENT sur le document joint
- [ ] Bouton **"Écouter" (TTS)** → lecture vocale fonctionnelle en FR / EN
- [ ] Partage d'une conversation → lien `/shared/...` consultable
- [ ] Signalement d'une réponse → ticket créé et visible dans le support

## 6. Planner
- [ ] L'écran Planner s'ouvre proprement
- [ ] Bouton **"Créer un plan"** → formulaire fonctionnel
- [ ] Template **"Examen dans 30 jours"** génère des sessions
- [ ] Plan créé visible dans la liste et consultable en détail
- [ ] Marquer une session comme complétée → streak +1 et XP crédités
- [ ] Cercle de progression (`Progress ring`) mis à jour

## 7. Learn Hub
- [ ] **Past Papers** : liste, filtres par matière/année et aperçu détaillé
- [ ] **Flashcards** : créer un deck, ajouter une carte, révision SM-2 (`Again / Hard / Good / Easy`)
- [ ] **Mock Exams** : créer un examen blanc ou quiz ciblé sur matière/document, timer, soumission et résultats détaillés
- [ ] **Contribute** : upload PDF/note, statut `pending` puis crédits accordés après approbation admin
- [ ] **Study Groups** : liste, rejoindre un groupe ou par code, chat temps réel
- [ ] **Achievements** : grille compacte avec badges SVG verrouillés / débloqués
- [ ] **Battles** : créer un duel, inviter un étudiant, jouer et voir le vainqueur
- [ ] **Leaderboard** : classement temps réel

## 8. Profil & Social
- [ ] La page Profil s'ouvre sans contenu HTML brut / XSS
- [ ] Couverture + avatar visibles et modifiables par upload
- [ ] Bio affichée proprement et sécurisée
- [ ] Grille de stats (Streak, Readiness, Achievements, XP) alignée
- [ ] Modifier le profil (`/profile/edit`) sauvegarde bien les changements
- [ ] Modale **Followers / Following** affiche les listes paginées
- [ ] Voir son profil public (`/users/:id`) fonctionne
- [ ] **Envoyer un feedback** (`/profile/feedback`) enregistre et affiche l'historique

## 9. Paramètres (Settings)
- [ ] Bascule thème Clair / Sombre (contraste lisible partout)
- [ ] Bascule langue FR / EN instantanée
- [ ] Préférences de notifications (toggles + heures calmes) sauvegardées
- [ ] Confidentialité (profil public / privé) fonctionne
- [ ] Zone de danger : déconnexion et suppression de compte avec confirmation par mot de passe

## 10. Help & Support
- [ ] Contacts admin affichés (WhatsApp, email, téléphone)
- [ ] Cliquer sur WhatsApp ouvre le lien `wa.me` avec message pré-rempli
- [ ] FAQ bilingue : recherche et accordéon questions/réponses
- [ ] Créer un ticket → visible immédiatement dans l'historique

## 11. Responsive (multi-écrans)
- [ ] Mobile `360px` : aucun débordement horizontal, cartes non coupées
- [ ] Mobile `412px` : textes et boutons tous lisibles (`>= 44px` de zone tactile)
- [ ] Tablette `768px` : grilles et navigation adaptées
- [ ] Desktop `1024px+` : sidebar latérale + largeur max maîtrisée

## 12. Performance
- [ ] L'application démarre en moins de 3 secondes
- [ ] Transitions entre écrans fluides sans saccade
- [ ] Scroll fluide dans les chats, listes et dashboards
- [ ] Aucun crash durant 15 minutes de navigation continue

## 13. Offline (couper Wi-Fi / données mobiles)
- [ ] Bannière hors-ligne claire (aucun crash ni écran blanc)
- [ ] Bouton **"Réessayer"** recharge les données dès le retour du réseau
- [ ] Les données déjà chargées restent consultables en cache local

## Bugs trouvés

| # | Écran | Description | Sévérité | Screenshot |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## Notes générales

- Impression globale : ___ / 10
- Points forts :
- Points à améliorer :
- Features manquantes :
