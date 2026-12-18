import type { SiteDictionary } from "./types";

export const SITE_FR: SiteDictionary = {
  seo: {
    home: {
      title: "MINDORA — Tuteur IA, Annales GCE/BAC & Examens Blancs",
      description:
        "Prépare tes examens GCE, Probatoire, BAC et Université avec un tuteur IA bilingue FR/EN, annales corrigées, fiches SM-2 et examens blancs chronométrés.",
    },
    features: {
      title: "Fonctionnalités MINDORA — Tuteur IA, SM-2 & Examens Blancs",
      description:
        "Découvre les 10 outils MINDORA : Tuteur IA avec RAG documentaire, annales GCE/BAC, répétition espacée SM-2, examens blancs et groupes d'étude.",
    },
    pricing: {
      title: "Tarifs MINDORA — Forfaits gratuits et Pro en XAF",
      description:
        "Compare les offres MINDORA Starter, Scholar Plus et Mention Pro en XAF avec accès gratuit pendant la bêta et foire aux questions tarifaire.",
    },
    help: {
      title: "Aide & FAQ MINDORA — Support Étudiants & WhatsApp",
      description:
        "Consulte la FAQ bilingue MINDORA, contacte directement l'équipe support sur WhatsApp ou par e-mail et résous tes questions en quelques minutes.",
    },
    faq: {
      title: "FAQ MINDORA — GCE, BAC, Paiements, Hors-ligne & Compte",
      description:
        "Toutes les réponses sur les annales GCE/BAC/WAEC, le Tuteur IA, les crédits, le mode hors-ligne et la sécurité de ton compte MINDORA.",
    },
    download: {
      title: "Télécharger MINDORA — Android APK, Google Play & App Store",
      description:
        "Télécharge MINDORA pour Android 8+ (APK direct et QR code) ou inscris-toi à l'alerte iOS 15+. Captures réelles, prérequis et FAQ stockage/hors-ligne.",
    },
    howItWorks: {
      title: "Comment ça marche — 5 étapes pour réussir avec MINDORA",
      description:
        "Découvre comment télécharger MINDORA, créer ton compte, choisir ton examen (GCE, BAC, WAEC), réviser avec l'IA et suivre ta progression réelle.",
    },
    about: {
      title: "À propos de MINDORA — Mission éducative au Cameroun",
      description:
        "Découvre l'histoire de MINDORA, notre mission pour la réussite aux examens MINESEC/MINESUP, notre équipe et la feuille de route produit.",
    },
    privacy: {
      title: "Politique de confidentialité — MINDORA",
      description:
        "Consulte comment MINDORA protège tes données académiques, ton numéro de téléphone, ton adresse e-mail et tes documents téléversés.",
    },
    terms: {
      title: "Conditions Générales d'Utilisation — MINDORA",
      description:
        "Conditions d'accès à la plateforme MINDORA, modération des contributions étudiantes, utilisation des crédits IA et règles communautaires.",
    },
    cookies: {
      title: "Politique de cookies — MINDORA",
      description:
        "Transparence complète sur le cookie de session HttpOnly mindora_sid et les préférences locales de langue et de thème.",
    },
    contact: {
      title: "Contacter MINDORA — Support, Partenariats & Établissements",
      description:
        "Écris à l'équipe MINDORA via notre formulaire dédié ou échange directement avec le support étudiant sur WhatsApp, téléphone et e-mail.",
    },
    notFound: {
      title: "Page introuvable (404) — MINDORA",
      description:
        "La page demandée n'existe pas ou a été déplacée. Retourne à l'accueil MINDORA pour continuer tes révisions.",
    },
  },
  nav: {
    features: "Fonctionnalités",
    howItWorks: "Comment ça marche",
    pricing: "Tarifs",
    help: "Aide & FAQ",
    about: "À propos",
    contact: "Contact",
    download: "Télécharger",
    signIn: "Connexion",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
  },
  hero: {
    kicker: "MINESEC · MINESUP · GCE & BAC",
    title: "Réussis tes examens avec ton tuteur IA personnel.",
    subtitle: "IA, past papers GCE/BAC, flashcards, mock exams — tout ce qu'il faut pour réussir.",
    ctaApk: "Télécharger l'APK",
    ctaFeatures: "Voir les features",
    ctaWebApp: "Ouvrir l'app web",
    mockupLabel: "Tableau de bord élève · Terminale C",
    mockupGreeting: "Bon retour, Amina",
    mockupReadiness: "Préparation",
    mockupStreak: "Série active",
    mockupNextExam: "Prochain examen : Maths BAC C",
  },
  howItWorks: {
    title: "Comment ça marche ?",
    subtitle: "Un parcours simple en trois étapes, calibré sur ton système éducatif et tes matières.",
    pageTitle: "Comment fonctionne MINDORA en 5 étapes",
    pageSubtitle:
      "Du téléchargement jusqu'au suivi de ta progression réelle : un parcours pensé pour les candidats GCE, Probatoire, BAC, WAEC et Université.",
    viewAllCta: "Voir le guide détaillé en 5 étapes",
    steps: [
      {
        number: "01",
        title: "Télécharger",
        description:
          "Installe MINDORA sur Android 8+ (APK direct) ou ouvre immédiatement la Web App depuis n'importe quel navigateur.",
      },
      {
        number: "02",
        title: "Créer un compte",
        description:
          "Choisis ton pays, ton système (Francophone, Anglophone, Technique ou Université), ta filière et tes matières.",
      },
      {
        number: "03",
        title: "Réviser",
        description:
          "Révise avec le Tuteur IA, mémorise tes fiches SM-2, entraîne-toi sur les examens blancs et suis ta progression.",
      },
    ],
    fullSteps: [
      {
        number: "01",
        title: "Télécharger MINDORA",
        description: "Récupère l'APK Android signé ou lance directement la Web App bilingue FR/EN.",
        detail: "L'application est légère, rapide et conçue pour fonctionner même avec une connexion mobile limitée.",
        screenshot: "/screenshots/screenshot-01-dashboard.webp",
        alt: "Tableau de bord MINDORA sur mobile",
      },
      {
        number: "02",
        title: "Créer ton compte sécurisé",
        description: "Inscription rapide en moins de 2 minutes avec vérification OTP par e-mail.",
        detail: "Tes données personnelles (e-mail, téléphone) restent strictement privées et ne sont jamais exposées aux autres élèves.",
        screenshot: "/screenshots/screenshot-08-onboarding.webp",
        alt: "Écran d'inscription et configuration MINDORA",
      },
      {
        number: "03",
        title: "Choisir ton examen et tes matières",
        description: "Sélectionne GCE O/A-Level, BEPC, Probatoire, BAC (C, D, A4, TI...), WAEC ou Université.",
        detail: "Les annales officielles, flashcards recommandées et groupes d'étude s'adaptent automatiquement à ta filière.",
        screenshot: "/screenshots/screenshot-04-past-papers.webp",
        alt: "Catalogue des annales officielles GCE et BAC",
      },
      {
        number: "04",
        title: "Réviser avec l'IA et les flashcards SM-2",
        description: "Pose tes questions ou envoie une photo d'exercice au Tuteur IA ancré sur tes cours PDF.",
        detail: "Mémorise les formules clés grâce à la répétition espacée SM-2 et teste-toi avec des quiz chronométrés.",
        screenshot: "/screenshots/screenshot-02-ai-tutor.webp",
        alt: "Tuteur IA MINDORA avec citations de cours",
      },
      {
        number: "05",
        title: "Suivre sa progression réelle",
        description: "Analyse ton taux de préparation par matière, ta série quotidienne (streak) et ton carnet d'erreurs.",
        detail: "Débloque des badges sur tes progrès réels et défie tes amis en duels chronométrés de 10 questions.",
        screenshot: "/screenshots/screenshot-07-progress.webp",
        alt: "Écran de progression et statistiques MINDORA",
      },
    ],
  },
  features: {
    title: "Tout ce qu'il te faut pour réussir",
    subtitle: "Huit modules conçus ensemble pour transformer chaque heure de révision en progression mesurable.",
    pageTitle: "Toutes les fonctionnalités MINDORA",
    pageSubtitle:
      "Dix outils intégrés pour les élèves du secondaire, candidats GCE/BAC et étudiants d'université.",
    viewAllCta: "Explorer les 10 fonctionnalités",
    items: [
      {
        id: "ai-tutor",
        title: "AI Tutor",
        shortDesc:
          "Pose une question, reçois une réponse claire avec sources. Photographie un exercice, obtiens la solution.",
        longDesc:
          "Bascule entre le mode Standard, le mode RAG Document (ancré uniquement sur ton cours PDF) et le mode Socratique qui te guide étape par étape. Photographie un exercice manuscrit pour obtenir une résolution structurée.",
        benefits: [
          "Réponses ancrées dans tes propres supports de cours (citations précises)",
          "Analyse photo d'exercices de mathématiques, physique et chimie",
          "Partage de discussion en lecture seule avec tes camarades",
        ],
        mockupType: "ai_tutor",
      },
      {
        id: "past-papers",
        title: "Past Papers GCE/BAC",
        shortDesc:
          "Accède aux épreuves officielles des 10 dernières années, corrigées et expliquées.",
        longDesc:
          "Parcours les sujets officiels GCE O/A-Level, BEPC, Probatoire, Baccalauréat et BTS/HND classés par matière, session et pays. Enregistre tes sujets pour les consulter hors ligne.",
        benefits: [
          "Filtrage rapide par matière, année et programme MINESEC / MINESUP",
          "Corrigés officiels révélables question par question",
          "Consultation hors ligne pour réviser sans connexion",
        ],
        mockupType: "past_papers",
      },
      {
        id: "flashcards",
        title: "Flashcards SM-2",
        shortDesc:
          "Mémorise efficacement grâce à la répétition espacée. L'app te fait réviser au bon moment.",
        longDesc:
          "Basé sur l'algorithme SuperMemo-2, MINDORA ajuste automatiquement l'intervalle de révision de chaque carte selon ta facilité de rappel. Génère un paquet complet en un clic à partir de tes notes.",
        benefits: [
          "Planification scientifique (1j, 6j, puis intervalle optimal)",
          "Auto-évaluation claire de 0 à 5 à chaque retournement",
          "Génération automatique de cartes depuis un chapitre ou sujet",
        ],
        mockupType: "flashcards",
      },
      {
        id: "mock-exams",
        title: "S'entraîner (Quiz & Examens blancs)",
        shortDesc:
          "Simule un examen GCE, BAC ou WAEC dans les conditions réelles. Timer, correction automatique et feedback détaillé.",
        longDesc:
          "Compose un quiz rapide ou un examen blanc sur mesure par matière, durée et difficulté (GCE, Probatoire, BAC, WAEC). Un chronomètre en direct encadre ton épreuve avant la correction immédiate et l'ajout automatique au carnet d'erreurs.",
        benefits: [
          "Conditions réelles avec minuteur et sauvegarde automatique",
          "Correction immédiate avec barème et explications détaillées",
          "Historique des scores relié à ton niveau de préparation",
        ],
        mockupType: "mock_exams",
      },
      {
        id: "planner",
        title: "Planner adaptatif",
        shortDesc:
          "Un plan de révision personnalisé selon ton niveau et ta date d'examen.",
        longDesc:
          "Indique ta date d'examen, tes matières prioritaires et tes disponibilités quotidiennes : MINDORA génère une feuille de route hebdomadaire avec minuteur Pomodoro intégré pour chaque séance.",
        benefits: [
          "Priorisation automatique selon tes matières à renforcer",
          "Chronomètre de session focus avec suivi du temps réel étudié",
          "Ajustement instantané si une séance est reportée",
        ],
        mockupType: "planner",
      },
      {
        id: "study-groups",
        title: "Study Groups",
        shortDesc:
          "Rejoins des groupes d'étude, échange avec des étudiants, partage des ressources.",
        longDesc:
          "Discute en temps réel via WebSocket avec des élèves de ton niveau, partage des notes vocales, photos d'exercices et PDF, ou rejoins des salons privés par code d'invitation.",
        benefits: [
          "Messagerie instantanée temps réel avec réponses et notes vocales",
          "Groupes publics officiels et groupes privés sur invitation",
          "Messagerie directe 1-à-1 sans exposer ton numéro ni ton e-mail",
        ],
        mockupType: "study_groups",
      },
      {
        id: "progress",
        title: "Progression",
        shortDesc:
          "Suis ta readiness, ton streak, tes points faibles. Progresse chaque jour.",
        longDesc:
          "Visualise ton temps d'étude réel, ton taux de préparation par matière, tes examens terminés et tes fiches dues, sans aucune donnée fictive.",
        benefits: [
          "Tableau de préparation par matière calculé depuis tes sessions réelles",
          "Suivi de série quotidienne (streak) et minutes d'étude",
          "Repérage immédiat des chapitres prioritaires avant l'examen",
        ],
        mockupType: "progress",
      },
      {
        id: "gamification",
        title: "Gamification",
        shortDesc:
          "Débloque des achievements, défie tes amis en battle, grimpe dans le leaderboard.",
        longDesc:
          "Transforme tes révisions en progression concrète : 12 succès débloqués automatiquement sur tes jalons réels et des duels quiz chronométrés de 10 questions entre pairs.",
        benefits: [
          "Duels 10 questions chronométrés sur ta matière",
          "Succès débloqués automatiquement sans triche possible",
          "Classement réel par XP, série et victoires en duel",
        ],
        mockupType: "gamification",
      },
      {
        id: "profile",
        title: "Profil Étudiant Riche",
        shortDesc:
          "Construis ton profil scolaire avec établissement, filière, stats et abonnements.",
        longDesc:
          "Présente ton parcours (lycée/université, filière, bio, photo de couverture), suis d'autres étudiants et consulte leurs succès, duels et groupes d'étude tout en gardant tes coordonnées privées.",
        benefits: [
          "Contrôle de confidentialité (profil public ou privé)",
          "Compteurs abonnés / abonnements et profils publics consultables",
          "E-mail et téléphone strictement masqués aux autres utilisateurs",
        ],
        mockupType: "profile",
      },
      {
        id: "support",
        title: "Support & Contributions",
        shortDesc:
          "Partage des cours modérés pour gagner des crédits et contacte l'équipe en un clic.",
        longDesc:
          "Téléverse des résumés ou annales avec prévisualisation directe pour gagner +2 à +10 crédits IA après modération, et accède à une FAQ bilingue ainsi qu'au support WhatsApp direct.",
        benefits: [
          "Workflow Contribute modéré avec ré-envoi guidé en cas de refus",
          "Contact WhatsApp, téléphone et e-mail en un clic",
          "Suivi complet des tickets de support depuis ton espace",
        ],
        mockupType: "support",
      },
    ],
  },
  reviews: {
    title: "Ils nous font confiance",
    subtitle:
      "Retours authentiques publiés par des étudiants vérifiés après modération.",
    averageLabel: "Note moyenne",
    countLabel: "avis vérifiés",
    sortRecent: "Plus récents",
    sortHighest: "Mieux notés",
    sortLowest: "Notes croissantes",
    emptyTitle: "Sois le premier à donner ton avis",
    emptyDescription:
      "Aucun avis public n'a encore été validé. Partage ton expérience réelle sur MINDORA après ta session d'étude.",
    leaveReviewCta: "Laisser un avis",
    signInToReview: "Connecte-toi pour laisser un avis",
    modalTitle: "Donner ton avis sur MINDORA",
    ratingLabel: "Note sur 5 étoiles",
    commentLabel: "Ton retour d'expérience",
    commentPlaceholder:
      "Décris concrètement comment MINDORA t'aide dans tes révisions (10 à 500 caractères)...",
    submitCta: "Envoyer mon avis",
    cancelCta: "Annuler",
    submittedNotice: "Merci ! Ton avis a été enregistré pour modération avant publication.",
    errorNotice: "Impossible d'enregistrer cet avis pour le moment.",
  },
  pricing: {
    title: "Tarifs simples et transparents",
    subtitle:
      "Commence gratuitement avec les fonctionnalités essentielles. Passe à un forfait supérieur quand tu en as besoin.",
    betaNotice: "Gratuit pendant la bêta · Paiement mobile bientôt disponible",
    comingSoonLabel: "Bientôt disponible",
    popularLabel: "Populaire",
    perMonth: "/ mois",
    freeLabel: "0 XAF",
    creditsLabel: "crédits IA / mois",
    choosePlan: "Choisir ce forfait",
    compareTitle: "Comparatif détaillé des offres",
    compareRows: [
      {
        feature: "Tuteur IA (Standard, RAG & Socratique)",
        starter: "Inclus (avec crédits gagnés)",
        scholar: "250 crédits / mois",
        pro: "750 crédits / mois",
      },
      {
        feature: "Fiches SM-2 & Planning adaptatif",
        starter: "Illimité",
        scholar: "Illimité + génération IA",
        pro: "Illimité + génération IA",
      },
      {
        feature: "Annales officielles GCE / BAC",
        starter: "Catalogue standard",
        scholar: "Complet + corrigés",
        pro: "Archive hors ligne complète",
      },
      {
        feature: "Examens blancs chronométrés",
        starter: "Accès standard",
        scholar: "Illimité + génération IA",
        pro: "Illimité + diagnostics avancés",
      },
      {
        feature: "Groupes d'étude & Duels Quiz",
        starter: "Inclus",
        scholar: "Inclus",
        pro: "Inclus + support prioritaire",
      },
    ],
    faqTitle: "Questions fréquentes sur les tarifs",
    faqItems: [
      {
        question: "Puis-je utiliser MINDORA gratuitement sans carte bancaire ?",
        answer:
          "Oui. L'offre Découverte à 0 XAF inclut le planning de révision, les fiches SM-2 illimitées, les groupes d'étude, les duels quiz et l'accès aux annales.",
      },
      {
        question: "Comment sont facturés Scholar Plus et Mention Pro ?",
        answer:
          "Les tarifs sont affichés directement en francs CFA (XAF) depuis notre catalogue serveur. Pendant la phase bêta actuelle, les fonctionnalités sont testables sans engagement.",
      },
      {
        question: "Comment gagner des crédits IA gratuitement ?",
        answer:
          "En partageant des documents de révision authentiques via l'onglet Contribuer : une image validée rapporte +2 crédits, un PDF de 5 à 14 pages +5 crédits et un polycopié complet +10 crédits.",
      },
      {
        question: "Quels moyens de paiement seront acceptés au Cameroun ?",
        answer:
          "MTN Mobile Money, Orange Money et cartes bancaires (Visa/Mastercard) via passerelle sécurisée.",
      },
      {
        question: "Mes crédits inutilisés disparaissent-ils si je change de formule ?",
        answer:
          "Ton solde existant est conservé et mis à niveau selon la formule choisie lors du passage à un forfait supérieur.",
      },
      {
        question: "Y a-t-il une différence entre les examens anglophones et francophones ?",
        answer:
          "Non, tous les forfaits donnent un accès bilingue complet aux filières MINESEC, MINESUP, GCE O/A-Level et internationales.",
      },
      {
        question: "Puis-je changer ou annuler mon forfait à tout moment ?",
        answer:
          "Oui, sans engagement de durée. Tu peux revenir à la formule Découverte à tout moment depuis Paramètres -> Abonnements.",
      },
      {
        question: "Les fiches SM-2 restent-elles accessibles si mon abonnement expire ?",
        answer:
          "Oui, tous tes paquets de fiches, plannings et notes créés restent dans ton compte sans aucune suppression.",
      },
      {
        question: "Proposez-vous des licences pour les lycées ou prépas ?",
        answer:
          "Oui, contacte notre équipe via la page Contact ou WhatsApp pour un déploiement dédié à ton établissement.",
      },
      {
        question: "Comment contacter l'équipe en cas de question de facturation ?",
        answer:
          "Directement depuis Aide & Support par WhatsApp en 1 clic, par e-mail ou via un ticket de support suivi.",
      },
    ],
  },
  download: {
    title: "Télécharge MINDORA maintenant",
    subtitle: "Gratuit. Fonctionne hors-ligne. FR + EN.",
    pageTitle: "Télécharger MINDORA",
    pageSubtitle:
      "Emporte ton tuteur IA, tes annales GCE/BAC/WAEC et tes fiches SM-2 partout avec toi — sur Android, iOS (bientôt) et Web.",
    playStoreLabel: "Google Play",
    playStoreSub: "Fiche Play Store",
    playStoreSoon: "Bientôt disponible",
    appStoreLabel: "App Store",
    appStoreSub: "iPhone & iPad",
    appStoreSoon: "Bientôt disponible",
    androidTitle: "Application Android (.APK)",
    androidCta: "Télécharger l'APK",
    apkPendingNote:
      "Aucun binaire APK signé n'est encore compilé sur ce serveur. En attendant, utilise immédiatement la Web App MINDORA ou inscris-toi aux alertes de sortie.",
    iosTitle: "Version iOS (iPhone & iPad)",
    iosCta: "Bientôt sur iOS",
    iosNotifyCta: "Me notifier",
    iosModalTitle: "Être averti de la sortie iOS",
    iosModalDesc:
      "Laisse ton adresse e-mail pour recevoir une notification dès que l'application MINDORA pour iOS sera disponible sur l'App Store.",
    iosEmailPlaceholder: "ton.email@exemple.com",
    iosSubmitCta: "M'avertir au lancement",
    iosSuccess: "C'est noté ! Tu recevras un e-mail dès la sortie sur iOS.",
    qrTitle: "Scanner depuis ton téléphone",
    qrDesc: "Pointe l'appareil photo vers ce QR code pour accéder au téléchargement Android.",
    stepsTitle: "Commence en 3 étapes simples",
    steps: [
      {
        number: "01",
        title: "Télécharger",
        description: "Récupère l'application Android (APK direct) ou ouvre la version Web sans installation.",
      },
      {
        number: "02",
        title: "Créer un compte",
        description: "Sélectionne ton pays, ton examen (GCE, BAC, WAEC, Université) et tes matières.",
      },
      {
        number: "03",
        title: "Réviser",
        description: "Pose tes questions au Tuteur IA, révise tes fiches SM-2 et lance tes examens blancs.",
      },
    ],
    screenshotsTitle: "Captures réelles de l'application",
    screenshotsSubtitle: "Découvre l'interface mobile MINDORA sur Accueil, Tuteur IA, Flashcards, Quiz, Groupes et Progression.",
    requirementsTitle: "Configuration requise",
    requirementsAndroid: [
      "Android 8.0 (Oreo) ou supérieur",
      "~25 Mo d'espace libre pour l'application",
      "50 Mo+ recommandés pour les annales PDF hors-ligne",
      "Connexion requise pour le Tuteur IA et le chat temps réel",
    ],
    requirementsIos: [
      "iOS 15.0 ou supérieur (iPhone & iPad)",
      "Publication App Store en cours de préparation",
      "Web App responsive compatible Safari dès maintenant",
    ],
    faqTitle: "FAQ téléchargement, stockage & hors-ligne",
    faqItems: [
      {
        question: "Quelle est la taille de l'application MINDORA ?",
        answer:
          "L'APK Android pèse moins de 25 Mo. Les paquets de flashcards ne prennent que quelques kilo-octets et chaque annale PDF téléchargée occupe environ 0,5 à 4 Mo.",
      },
      {
        question: "Comment gérer l'espace de stockage sur mon téléphone ?",
        answer:
          "Rends-toi dans Paramètres → Stockage pour consulter la répartition exacte (PDF, fiches, journaux) et vider le cache hors-ligne sans perdre ton compte ni tes favoris.",
      },
      {
        question: "Que puis-je utiliser sans connexion internet ?",
        answer:
          "Tes fiches SM-2, tes annales PDF téléchargées, tes favoris, ton carnet d'erreurs, ton planning et la calculatrice locale fonctionnent hors-ligne. Le Tuteur IA et les chats nécessitent internet.",
      },
      {
        question: "L'application est-elle sûre à installer hors Google Play ?",
        answer:
          "Oui : lorsque le build signé est disponible, le serveur vérifie sa signature Android et affiche l'empreinte SHA-256 pour que tu puisses contrôler l'intégrité du fichier.",
      },
    ],
    shaLabel: "Empreinte SHA-256",
    versionLabel: "Version",
    sizeLabel: "Taille",
  },
  footer: {
    tagline:
      "Compagnon d'étude IA bilingue conçu pour la réussite aux examens GCE, Probatoire, BAC et Université.",
    columns: {
      product: "Produit",
      resources: "Ressources",
      legal: "Légal",
      contact: "Contact",
    },
    links: {
      features: "Fonctionnalités",
      pricing: "Tarifs",
      download: "Télécharger l'APK",
      roadmap: "Feuille de route",
      changelog: "Nouveautés",
      help: "Aide & Support",
      faq: "FAQ",
      documentation: "Guide Contribute",
      privacy: "Confidentialité",
      terms: "Conditions d'utilisation",
      cookies: "Cookies",
      legalNotice: "Mentions légales",
      contactPage: "Formulaire de contact",
      whatsappSupport: "Support WhatsApp",
    },
    newsletterTitle: "Reste informé des mises à jour",
    newsletterDesc: "Nouvelles annales, modes IA et alertes examens — sans spam.",
    newsletterPlaceholder: "Adresse e-mail",
    newsletterSubmit: "S'abonner",
    newsletterSuccess: "Inscription confirmée à la newsletter MINDORA.",
    newsletterExists: "Cette adresse e-mail est déjà inscrite.",
    storePlayLabel: "Disponible en APK",
    storePlaySub: "Android 8.0+",
    storeIosLabel: "Bientôt sur App Store",
    storeIosSub: "iOS en préparation",
    copyright: "© 2026 MINDORA · Fait avec ❤️ au Cameroun",
  },
  about: {
    title: "À propos de MINDORA",
    subtitle:
      "Rendre la préparation d'excellence accessible à chaque élève et étudiant, en français et en anglais.",
    storyTitle: "Pourquoi MINDORA existe",
    storyBody:
      "Trop d'élèves au Cameroun et en Afrique francophone et anglophone révisent seuls, avec des polycopiés dispersés et sans correction personnalisée. MINDORA réunit en un seul espace fiable un tuteur IA qui connaît le programme officiel, des annales vérifiées, la mémorisation scientifique SM-2 et l'entraide entre camarades.",
    missionTitle: "Notre mission éducative",
    missionBody:
      "Donner à chaque candidat au BEPC, Probatoire, Baccalauréat, GCE O/A-Level, BTS, HND ou Licence les mêmes outils d'entraînement rigoureux, qu'il révise depuis Yaoundé, Douala, Buea, Bamenda, Garoua ou Maroua.",
    valuesTitle: "Nos principes fondateurs",
    values: [
      {
        title: "Zéro donnée inventée",
        description:
          "Chaque indicateur de progression, série et score provient uniquement de ton travail réel.",
      },
      {
        title: "Bilinguisme natif FR/EN",
        description:
          "Passerelles naturelles entre les systèmes francophone, anglophone, technique et universitaire.",
      },
      {
        title: "Confidentialité stricte",
        description:
          "Ton numéro de téléphone et ton adresse e-mail ne sont jamais exposés aux autres étudiants.",
      },
    ],
    teamTitle: "L'équipe derrière la plateforme",
    roadmapTitle: "Feuille de route produit",
    roadmap: [
      {
        phase: "Phases P – Q",
        title: "Noyau pédagogique, IA RAG & Social temps réel",
        description:
          "Auth OTP sécurisée, taxonomie MINESEC/MINESUP, Tuteur IA + Vision, groupes WebSockets, duels 10 questions et succès.",
        status: "Déployé",
      },
      {
        phase: "Phase R",
        title: "Profils riches, Support WhatsApp & Contribute modéré",
        description:
          "Profils publics/abonnés, upload multipart avatar/cover, FAQ dynamique et modération des cours avec crédits.",
        status: "Déployé",
      },
      {
        phase: "Phase S",
        title: "Site public bilingue & SEO",
        description:
          "Pages vitrines rapides, tarifs transparents, avis modérés, formulaire de contact et référencement complet.",
        status: "En cours",
      },
      {
        phase: "Phase T",
        title: "Mobile APK signé & lancement public",
        description:
          "Build Android signé, passerelle de paiement Mobile Money et ouverture App Store iOS.",
        status: "À venir",
      },
    ],
    changelogTitle: "Journal des versions",
  },
  help: {
    title: "Centre d'aide & FAQ",
    subtitle:
      "Trouve une réponse immédiate dans la base de connaissances ou contacte un administrateur en un clic.",
    searchPlaceholder: "Rechercher dans la FAQ (ex. OTP, RAG, crédits, SM-2)...",
    allCategories: "Toutes",
    emptyFaq: "Aucune question ne correspond à ta recherche.",
    directContactsTitle: "Contacts directs de l'équipe",
    whatsappBtn: "WhatsApp",
    emailBtn: "E-mail",
    phoneBtn: "Appeler",
    contactFormTitle: "Envoyer un message au support",
  },
  contact: {
    title: "Contacter MINDORA",
    subtitle:
      "Une question sur les examens, un partenariat scolaire ou un bug à signaler ? Écris-nous directement.",
    nameLabel: "Nom complet",
    namePlaceholder: "Ex. Amina Njoya",
    emailLabel: "Adresse e-mail",
    emailPlaceholder: "amina@exemple.com",
    subjectLabel: "Objet",
    subjectPlaceholder: "Ex. Partenariat lycée / Question sur mon compte",
    messageLabel: "Message",
    messagePlaceholder: "Décris ta demande avec le maximum de précision...",
    submitCta: "Envoyer le message",
    sending: "Envoi en cours...",
    successMsg: "Message envoyé avec succès ! Notre équipe te répondra très rapidement.",
    directTitle: "Canaux directs",
    coverageTitle: "Couverture académique",
    coverageBody:
      "Support étudiant francophone et anglophone disponible pour les programmes MINESEC, MINESUP, GCE Board et parcours internationaux.",
  },
  legal: {
    downloadPdf: "Télécharger / Imprimer en PDF",
    lastUpdated: "Dernière mise à jour : Décembre 2026",
    privacyTitle: "Politique de confidentialité",
    privacySections: [
      {
        heading: "1. Données de compte et profil",
        body: "MINDORA collecte les informations nécessaires à la création et la sécurisation de ton compte : nom complet, adresse e-mail vérifiée par OTP, numéro de téléphone (optionnel ou utilisé pour la sécurité/Mobile Money), pays, ville, établissement, système éducatif, niveau scolaire, spécialité et matières étudiées.",
      },
      {
        heading: "2. Historique d'apprentissage, favoris et carnet d'erreurs",
        body: "Nous enregistrons ton planning de révision, tes sessions d'étude, tes paquets de flashcards SM-2, tes résultats aux examens blancs et quiz, tes éléments mis en favoris (annales, flashcards, discussions, groupes) ainsi que ton carnet d'erreurs (Mistake Notebook) et les journaux techniques locaux en cas de crash applicatif.",
      },
      {
        heading: "3. Conversations IA et documents importés",
        body: "Tes questions posées au Tuteur IA, tes réponses et les documents PDF/images que tu importes (Espace Documents ou Contribute) sont traités pour générer des explications, fiches et quiz adaptés. Tes échanges avec le Tuteur IA restent strictement privés sauf si tu crées volontairement un lien de partage.",
      },
      {
        heading: "4. Paiements et abonnements",
        body: "Lors d'une souscription (Starter, Scholar Plus, Distinction Pro via MTN Mobile Money, Orange Money ou bac à sable), MINDORA conserve uniquement les métadonnées de transaction : identifiant, forfait, montant XAF, référence, statut et numéro saisi pour le déclenchement. Aucun code PIN Mobile Money n'est jamais collecté ni stocké.",
      },
      {
        heading: "5. Partage avec des tiers et traitement IA (Google Gemini)",
        body: "Avec ton consentement explicite recueilli dans l'application avant la première requête IA, le texte de tes prompts et extraits de documents sélectionnés sont transmis de façon sécurisée (TLS/HTTPS) à l'API Google Gemini pour générer les réponses pédagogiques. Si tu actives les notifications push, ton jeton appareil est acheminé via Firebase Cloud Messaging (FCM). MINDORA ne vend jamais tes données et n'intègre aucun traceur publicitaire tiers.",
      },
      {
        heading: "6. Confidentialité entre utilisateurs",
        body: "Ton adresse e-mail, ton numéro de téléphone, ta date de naissance et tes paiements ne sont jamais visibles dans les groupes d'étude, les messages directs, le classement ou sur ton profil public. Tu peux passer ton profil en mode privé ou bloquer tout utilisateur à tout moment.",
      },
      {
        heading: "7. Conservation, chiffrement et suppression de compte",
        body: "Toutes les communications sont chiffrées en transit (HTTPS/TLS) et les mots de passe sont hachés via scrypt. Tes données sont conservées tant que ton compte est actif. Tu peux exporter l'intégralité de tes données au format JSON ou supprimer définitivement ton compte et tes données personnelles en un clic depuis Paramètres → Supprimer mon compte.",
      },
      {
        heading: "8. Droits utilisateur et contact",
        body: "Conformément aux principes de protection des données (accès, rectification, portabilité, effacement et retrait du consentement IA), tu peux exercer tes droits directement depuis l'application (Profil, Paramètres) ou contacter notre délégué à la confidentialité à support@mindora.dev ou via la page /contact.",
      },
    ],
    termsTitle: "Conditions Générales d'Utilisation",
    termsSections: [
      {
        heading: "1. Objet du service",
        body: "MINDORA fournit des outils de révision assistée par intelligence artificielle, des annales d'examens, des fiches SM-2, un planificateur adaptatif et des espaces collaboratifs pour les étudiants.",
      },
      {
        heading: "2. Comportement dans les groupes et duels",
        body: "Les étudiants s'engagent à maintenir un échange respectueux dans les groupes d'étude et messages directs. Tout spam, harcèlement ou contenu inapproprié entraîne une suspension par les modérateurs.",
      },
      {
        heading: "3. Contributions et crédits IA",
        body: "Les crédits IA attribués après approbation de documents sont utilisables exclusivement pour les fonctionnalités IA internes de MINDORA et ne sont ni transférables ni remboursables en espèces.",
      },
      {
        heading: "4. Exactitude pédagogique",
        body: "Bien que le Tuteur IA s'appuie sur tes supports et des méthodes rigoureuses, il complète — sans remplacer — tes enseignants et les textes officiels des jurys d'examen.",
      },
    ],
    cookiesTitle: "Politique de cookies",
    cookiesSections: [
      {
        heading: "1. Cookie essentiel d'authentification",
        body: "MINDORA utilise un unique cookie de session sécurisé HttpOnly (mindora_sid) indispensable pour maintenir ta connexion sans exposer de jeton sensible au JavaScript côté client.",
      },
      {
        heading: "2. Préférences d'interface locales",
        body: "Ta langue choisie (FR ou EN) et ton thème visuel (clair, sombre ou système) sont mémorisés localement dans ton navigateur pour éviter toute réinitialisation lors de tes visites.",
      },
      {
        heading: "3. Aucun traçage publicitaire",
        body: "MINDORA n'intègre aucun pixel publicitaire tiers et ne revend jamais tes données de navigation.",
      },
    ],
  },
  notFound: {
    code: "404",
    title: "Page introuvable",
    description:
      "Cette adresse n'existe pas ou a été déplacée. Retourne à l'accueil MINDORA ou explore nos fonctionnalités.",
    backHome: "Retour à l'accueil",
    browseFeatures: "Voir les fonctionnalités",
  },
};
