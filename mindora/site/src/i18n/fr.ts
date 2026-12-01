export const fr = {
  brand: "MINDORA",
  tagline: "Tuteur Académique IA · Cameroun & Afrique",
  nav: {
    home: "Accueil",
    features: "Fonctionnalités",
    pricing: "Tarifs",
    help: "Aide",
    contact: "Contact",
    downloadApk: "Télécharger l'APK",
    admin: "Administration",
    privacy: "Confidentialité",
    terms: "Conditions",
  },
  hero: {
    badge: "GCE O/A-Level · BEPC · Probatoire · Baccalauréat · HND/BTS · Licence",
    title: "Passe de « Je ne sais pas quoi réviser » à un plan précis pour réussir tes examens.",
    subtitle:
      "MINDORA réunit tuteur IA socratique sur tes cours, annales officielles PDF, flashcards SM-2 adaptatives, examens blancs chronométrés et groupes d'étude en direct.",
    downloadCta: "Télécharger l'APK Android",
    playStoreCta: "Google Play (En préparation)",
    playStoreNote:
      "Publication Google Play Store et App Store en préparation — APK officiel signé disponible en téléchargement direct.",
    exploreCta: "Découvrir les modules",
  },
  phoneMockup: {
    tablistLabel: "Aperçus interactifs de l'application Android",
    tabs: {
      tutor: "Tuteur IA",
      exam: "Examens Blancs",
      flashcards: "Flashcards SM-2",
    },
    tutor: {
      header: "Tuteur Socratique",
      track: "BAC C · Physique",
      question: "Comment calculer l'énergie cinétique d'un solide en translation à 12 m/s ?",
      methodLabel: "Guidage étape par étape",
      answer: "Identifie d'abord la masse m en kg, puis applique Ec = 1/2 · m · v² avant de substituer v = 12 m/s.",
      citation: "Source : Cours Mécanique Ch. 3 · p. 14",
      inputPlaceholder: "Pose ta question ou importe une photo...",
    },
    exam: {
      header: "Examen Blanc GCE",
      questionNumber: "Question 08 / 20 · Mathématiques",
      prompt: "Quelle est la dérivée de f(x) = ln(2x + 1) sur ]-1/2, +∞[ ?",
      options: ["f'(x) = 1 / (2x + 1)", "f'(x) = 2 / (2x + 1)", "f'(x) = 2x / (2x + 1)"],
      gradingNote: "Correction serveur sécurisée",
    },
    flashcards: {
      header: "Répétition SM-2",
      dueCount: "14 cartes dues",
      deck: "Chimie Organique · Terminale",
      front: "Quelle est la formule générale des alcanes acycliques ?",
      back: "CnH2n+2 (liaisons simples C-C saturées)",
      intervals: [
        { label: "Difficile", delay: "12 h" },
        { label: "Bien", delay: "3 j" },
        { label: "Facile", delay: "7 j" },
      ],
    },
  },
  capabilities: [
    { title: "Filières couvertes", desc: "GCE O/A-Level, BEPC, Probatoire, Baccalauréat, HND, BTS, Licence & Master" },
    { title: "100% Bilingue", desc: "Interface, consignes et ressources pédagogiques disponibles en français et en anglais" },
    { title: "Répétition espacée SM-2", desc: "Planification adaptative des révisions calculée selon ta courbe de rappel" },
    { title: "Cache hors ligne SQLite", desc: "Annales PDF et paquets de flashcards synchronisés pour réviser sans réseau" },
  ],
  howItWorks: {
    title: "Une méthode claire en trois étapes",
    subtitle: "Conçue pour transformer des heures de lecture passive en progression mesurable chaque semaine.",
    steps: [
      {
        num: "01.",
        title: "Choisis ta filière et importe tes cours",
        desc: "Configure ton système éducatif (GCE ou Francophone), ton niveau et indexe tes propres supports PDF dans ton espace sécurisé.",
      },
      {
        num: "02.",
        title: "Révise avec le Tuteur IA et SM-2",
        desc: "Pose tes questions à l'IA socratique qui cite tes chapitres et ancre les définitions clés grâce aux flashcards SM-2 hors ligne.",
      },
      {
        num: "03.",
        title: "Évalue-toi en conditions d'examen",
        desc: "Passe des examens blancs chronométrés corrigés côté serveur et suis ton indice de préparation par matière et par chapitre.",
      },
    ],
  },
  zigzag: {
    title: "Des outils conçus pour les examens exigeants",
    subtitle: "Chaque module Android communique avec un backend audité pour garantir fiabilité, hors-ligne et confidentialité.",
    items: [
      {
        kicker: "01. Intelligence pédagogique",
        title: "Tuteur IA socratique ancré dans tes propres cours",
        desc: "Au lieu de donner une réponse brute sans explication, le tuteur retrouve les passages pertinents de tes documents approuvés et te pose la bonne question pour te faire progresser.",
        bullets: [
          "Citations précises des documents et pages sources",
          "Analyse d'exercices photographiés et saisie vocale",
          "Bascule instantanée entre français et anglais",
        ],
      },
      {
        kicker: "02. Évaluation rigoureuse",
        title: "Examens blancs chronométrés et analytique de maîtrise",
        desc: "Simule tes épreuves officielles avec minuterie, correction exclusivement côté serveur, carte thermique 30 jours et recommandations ciblées sur tes chapitres faibles.",
        bullets: [
          "Annales PDF officielles téléchargeables hors ligne",
          "Recommandation de révision générée selon ton historique réel",
          "Suivi de série (streak) et indice de préparation par matière",
        ],
      },
      {
        kicker: "03. Révision continue",
        title: "Flashcards SM-2 et groupes d'étude en temps réel",
        desc: "Continue à réviser dans les transports ou en zone sans réseau grâce au cache SQLite local, puis échange avec les camarades de ta filière dès la reconnexion.",
        bullets: [
          "Calcul d'intervalle SM-2 (facteur de facilité & rappels dus)",
          "Salons par filière via WebSocket et messagerie directe",
          "Plafond strict de 3 rappels par jour avec plages silencieuses",
        ],
      },
    ],
  },
  reviewsSection: {
    title: "Retours d'étudiants",
    subtitle: "Seuls les avis vérifiés et approuvés par l'équipe sont affichés ici.",
    emptyState: "Aucun avis publié pour l'instant — Soyez le premier à donner votre avis",
    formTitle: "Partager ton expérience avec MINDORA",
    nameLabel: "Ton prénom ou nom",
    trackLabel: "Ta filière (ex : Baccalauréat C, GCE A-Level)",
    ratingLabel: "Note sur 5",
    commentLabel: "Ton avis",
    submitCta: "Publier mon avis",
    submitting: "Envoi en cours...",
    successMsg: "Merci ! Ton avis a été enregistré et sera visible après modération.",
  },
  downloadSection: {
    title: "Télécharger MINDORA sur mobile",
    subtitle: "Installe l'application Android officielle dès maintenant ou inscris-toi à l'alerte de sortie iOS.",
    androidTitle: "Android — APK Officiel Signé",
    androidDesc: "Compatible Android 5.0+ (API 21+). Inclut Tuteur IA, Examens blancs, Annales PDF et Flashcards hors ligne.",
    androidButton: "Télécharger l'APK Android",
    qrLabel: "QR code vers le téléchargement de l'APK MINDORA",
    qrCaption: "Scanne depuis ton téléphone Android pour télécharger l'APK directement.",
    iosTitle: "iOS (iPhone & iPad)",
    iosDesc: "La version iOS natives SwiftUI / TestFlight est planifiée dans notre feuille de route.",
    iosButtonDisabled: "Bientôt sur iOS",
    iosWaitlistLabel: "Prévenir à la sortie iOS",
    iosWaitlistPlaceholder: "ton-email@exemple.cm",
    iosWaitlistButton: "Me prévenir",
    iosWaitlistSuccess: "Parfait ! Tu recevras un e-mail dès l'ouverture de la bêta iOS.",
  },
  socialSection: {
    title: "Rejoindre la communauté MINDORA",
    subtitle: "Suis les annonces officielles, les fiches de révision et l'ouverture des prochaines filières.",
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    youtube: "YouTube",
    facebook: "Facebook",
    tiktok: "TikTok",
    whatsappNote: "Canal officiel et support via notre formulaire vérifié (aucun numéro non vérifié).",
  },
  features: {
    title: "Tout ce qu'il faut pour majorer",
    subtitle: "Conçu avec la rigueur des meilleurs outils EdTech, adapté aux programmes du Cameroun et d'Afrique.",
    items: [
      {
        title: "Tuteur IA Socratique & RAG",
        desc: "Pose ta question par texte : le tuteur s'appuie sur tes propres cours indexés et te guide étape par étape avec citations des sources.",
      },
      {
        title: "Vision & Saisie Vocale",
        desc: "Importe une photo d'exercice manuscrit ou dicte ta question pour obtenir un guidage structuré en mathématiques, physique ou chimie.",
      },
      {
        title: "Bibliothèque d'Annales Officielles",
        desc: "Télécharge les épreuves GCE, BEPC, Probatoire, Baccalauréat et BTS en PDF avec gestion des crédits et historique hors ligne.",
      },
      {
        title: "Examens Blancs Corrigés Serveur",
        desc: "Simulations chronométrées avec score détaillé, explications officielles post-soumission et analyse par chapitre.",
      },
      {
        title: "Flashcards SM-2 Adaptatives",
        desc: "Mémorisation longue durée calculée par algorithme SM-2 (facteur de facilité, intervalle et répétitions).",
      },
      {
        title: "Planificateur Intelligent",
        desc: "Sessions quotidiennes priorisées automatiquement selon tes dates d'examens et ta maîtrise par matière.",
      },
      {
        title: "Groupes d'Étude & Messagerie",
        desc: "Salons par filière et messagerie directe temps réel pour réviser en équipe avec tes camarades.",
      },
      {
        title: "Rappels Ciblés (F-13)",
        desc: "Plages silencieuses configurables et plafond strict de 3 notifications par jour pour préserver ta concentration.",
      },
      {
        title: "Export RGPD & Contrôle Total",
        desc: "Exporte tes données académiques au format JSON ou programme la suppression de ton compte à tout moment.",
      },
    ],
  },
  pricing: {
    title: "Tarifs simples et accessibles",
    subtitle: "Démarre gratuitement pendant la phase bêta ou contacte-nous pour un déploiement établissement.",
    freeTitle: "Gratuit — Bêta Ouverte",
    freePrice: "0 FCFA",
    freePeriod: "/ mois",
    freeFeatures: [
      "Accès au planificateur de révisions",
      "Consultation des annales publiques",
      "10 crédits IA offerts à l'inscription",
      "Flashcards SM-2 et groupes d'étude",
    ],
    proCta: "Activer dans l'app Android",
    schoolTitle: "Établissements & Écoles",
    schoolSubtitle: "Déploiement campus, suivi de cohortes et banque de sujets dédiée.",
    schoolCta: "Contacter l'équipe",
    popularBadge: "Recommandé",
    fallbackPlans: [
      {
        code: "monthly_pro",
        name: "MINDORA Pro Mensuel",
        price_xaf: 2500,
        duration_days: 30,
        features: [
          "Tuteur IA & Vision étendus",
          "Examens blancs illimités avec correction détaillée",
          "Téléchargement des annales PDF officielles",
          "Support prioritaire",
        ],
      },
      {
        code: "annual_pro",
        name: "MINDORA Pro Annuel",
        price_xaf: 20000,
        duration_days: 365,
        features: [
          "Tous les avantages Pro Mensuel pendant 12 mois",
          "Économie annuelle supérieure à 33%",
          "Accès complet aux filières HND/BTS et Licence",
          "Suivi de maîtrise détaillé par chapitre",
        ],
      },
    ],
  },
  help: {
    title: "Centre d'Aide & Installation APK",
    subtitle: "Réponses détaillées pour installer MINDORA sur Android, réviser hors ligne et gérer ton compte.",
    searchPlaceholder: "Rechercher une question (APK, SM-2, GCE, hors ligne...)",
    noResults: "Aucune question ne correspond à ta recherche.",
    faqs: [
      {
        q: "Comment installer l'APK MINDORA sur mon téléphone Android ?",
        a: "Clique sur « Télécharger l'APK », ouvre le fichier mindora-release.apk depuis tes téléchargements puis autorise l'installation depuis cette source si Android le demande.",
      },
      {
        q: "L'application est-elle disponible sur Google Play Store ?",
        a: "La publication Google Play Store et App Store est en cours de préparation. En attendant, l'APK officiel signé est accessible directement depuis ce site.",
      },
      {
        q: "L'application fonctionne-t-elle en français et en anglais ?",
        a: "Oui. Tu peux basculer entre le français et l'anglais à tout moment pour correspondre au système anglophone (GCE O/A-Level, HND) ou francophone (BEPC, Probatoire, BAC, BTS).",
      },
      {
        q: "Puis-je réviser quand ma connexion internet est faible ou coupée ?",
        a: "Oui. Tes documents téléchargés, ton planning et tes flashcards synchronisées sont mis en cache localement (SQLite) sur Android et se synchronisent dès le retour du réseau.",
      },
      {
        q: "Comment fonctionne l'algorithme SM-2 des flashcards ?",
        a: "Après chaque carte, tu évalues ta facilité de rappel (0 à 5). SM-2 ajuste automatiquement l'intervalle avant la prochaine révision pour ancrer les formules à long terme.",
      },
      {
        q: "Comment sont corrigés les examens blancs ?",
        a: "Les examens blancs chronométrés sont corrigés exclusivement côté serveur après soumission afin de garantir l'intégrité du score et de générer un bilan détaillé par thème.",
      },
      {
        q: "À quoi servent les crédits IA à l'inscription ?",
        a: "Chaque nouvel élève reçoit des crédits de départ pour interroger le tuteur IA et télécharger des documents de la bibliothèque communautaire.",
      },
      {
        q: "Comment payer un abonnement Pro au Cameroun ?",
        a: "Les paiements sont prévus via Mobile Money (MTN/Orange) et carte bancaire via Flutterwave dès l'activation de la clé de passerelle en production.",
      },
      {
        q: "Comment contrôler les notifications quotidiennes ?",
        a: "Dans les préférences de l'application, tu peux définir tes plages silencieuses et choisir chaque type d'alerte, avec un plafond strict de 3 notifications par jour.",
      },
      {
        q: "Comment exporter mes données personnelles (RGPD) ?",
        a: "Depuis ton profil mobile, l'option d'export te permet de récupérer une archive complète de tes données scolaires et historiques.",
      },
      {
        q: "Puis-je supprimer définitivement mon compte ?",
        a: "Oui, une procédure de suppression de compte est accessible depuis les paramètres de ton profil mobile ou sur demande via le formulaire de contact.",
      },
      {
        q: "Mon établissement scolaire peut-il utiliser MINDORA ?",
        a: "Oui. Écris-nous via la page Contact en sélectionnant « Partenariat établissement » pour organiser un pilote avec tes classes.",
      },
    ],
  },
  legalCommon: {
    draftNotice: "Document de travail — projet, à valider par un juriste",
    downloadPdf: "Télécharger en PDF",
  },
  privacy: {
    title: "Politique de Confidentialité",
    updated: "Dernière mise à jour : Novembre 2026",
    sections: [
      {
        heading: "1. Données collectées",
        body: "Nous collectons uniquement les informations nécessaires à ton parcours scolaire : adresse e-mail, nom, système éducatif, niveau, documents importés et résultats d'entraînement.",
      },
      {
        heading: "2. Sécurité et chiffrement",
        body: "Les mots de passe sont hachés, les communications utilisent HTTPS/TLS, les sessions administrateurs exigent une double authentification (2FA) et chaque consultation d'épreuve élève requiert un motif écrit journalisé.",
      },
      {
        heading: "3. Conservation et finalité",
        body: "Les données servent exclusivement au suivi de maîtrise académique, à la répétition espacée et à la correction des examens blancs. Aucune donnée n'est revendue à des tiers.",
      },
      {
        heading: "4. Tes droits (Accès, Export & Suppression)",
        body: "Depuis l'application mobile, tu peux télécharger une archive complète de tes données au format JSON ou demander la suppression définitive de ton compte.",
      },
    ],
  },
  terms: {
    title: "Conditions Générales d'Utilisation",
    updated: "Dernière mise à jour : Novembre 2026",
    sections: [
      {
        heading: "1. Objet du service",
        body: "MINDORA fournit des outils d'aide aux révisions, de planification et d'entraînement académique. L'usage reste strictement personnel et éducatif.",
      },
      {
        heading: "2. Contenus partagés & Modération",
        body: "Les documents publiés par les utilisateurs sont soumis à une file de modération avant indexation afin de garantir la qualité et la conformité légale des ressources.",
      },
      {
        heading: "3. Intégrité des examens blancs",
        body: "Les sujets et réponses d'entraînement sont corrigés côté serveur. Toute tentative d'extraction automatisée ou de fraude entraîne la suspension du compte.",
      },
      {
        heading: "4. Abonnements et paiements",
        body: "Les offres payantes sont traitées de manière sécurisée via Flutterwave et activées après confirmation de transaction.",
      },
    ],
  },
  contact: {
    title: "Contacter l'équipe MINDORA",
    subtitle: "Une question sur ton établissement, un partenariat ou un besoin technique ? Écris-nous directement.",
    name: "Nom complet",
    email: "Adresse e-mail",
    category: "Sujet",
    subject: "Objet du message",
    message: "Ton message",
    send: "Envoyer le message",
    sending: "Envoi en cours...",
    successPrefix: "Message enregistré sous le ticket #",
    categories: [
      { value: "general", label: "Question générale" },
      { value: "technical", label: "Support technique / APK" },
      { value: "school", label: "Partenariat établissement" },
      { value: "billing", label: "Paiement & abonnement" },
    ],
  },
  footer: {
    rights: "© 2026 MINDORA. Plateforme EdTech pour la réussite académique.",
    apkVersion: "Build Android direct",
    productHeading: "Plateforme",
    legalHeading: "Confiance & Portail",
    newsletterHeading: "Newsletter & Mises à jour",
    newsletterSubtitle: "Reçois les nouvelles annales et la disponibilité Play Store / iOS.",
    newsletterPlaceholder: "etudiant@exemple.cm",
    newsletterButton: "S'inscrire",
    newsletterSuccess: "Inscription confirmée !",
  },
} as const;
