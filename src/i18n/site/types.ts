export interface SiteFeatureItem {
  id: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  benefits: string[];
  mockupType:
    | "ai_tutor"
    | "past_papers"
    | "flashcards"
    | "mock_exams"
    | "planner"
    | "study_groups"
    | "progress"
    | "gamification"
    | "profile"
    | "support";
}

export interface SiteDictionary {
  seo: {
    home: { title: string; description: string };
    features: { title: string; description: string };
    pricing: { title: string; description: string };
    help: { title: string; description: string };
    faq: { title: string; description: string };
    download: { title: string; description: string };
    howItWorks: { title: string; description: string };
    about: { title: string; description: string };
    privacy: { title: string; description: string };
    terms: { title: string; description: string };
    cookies: { title: string; description: string };
    contact: { title: string; description: string };
    notFound: { title: string; description: string };
  };
  nav: {
    features: string;
    howItWorks: string;
    pricing: string;
    help: string;
    about: string;
    contact: string;
    download: string;
    signIn: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaApk: string;
    ctaFeatures: string;
    ctaWebApp: string;
    mockupLabel: string;
    mockupGreeting: string;
    mockupReadiness: string;
    mockupStreak: string;
    mockupNextExam: string;
  };
  howItWorks: {
    title: string;
    subtitle: string;
    pageTitle: string;
    pageSubtitle: string;
    viewAllCta: string;
    steps: Array<{
      number: string;
      title: string;
      description: string;
    }>;
    fullSteps: Array<{
      number: string;
      title: string;
      description: string;
      detail: string;
      screenshot: string;
      alt: string;
    }>;
  };
  features: {
    title: string;
    subtitle: string;
    pageTitle: string;
    pageSubtitle: string;
    viewAllCta: string;
    items: SiteFeatureItem[];
  };
  reviews: {
    title: string;
    subtitle: string;
    averageLabel: string;
    countLabel: string;
    sortRecent: string;
    sortHighest: string;
    sortLowest: string;
    emptyTitle: string;
    emptyDescription: string;
    leaveReviewCta: string;
    signInToReview: string;
    modalTitle: string;
    ratingLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    submitCta: string;
    cancelCta: string;
    submittedNotice: string;
    errorNotice: string;
  };
  pricing: {
    title: string;
    subtitle: string;
    betaNotice: string;
    comingSoonLabel: string;
    popularLabel: string;
    perMonth: string;
    freeLabel: string;
    creditsLabel: string;
    choosePlan: string;
    compareTitle: string;
    compareRows: Array<{
      feature: string;
      starter: string;
      scholar: string;
      pro: string;
    }>;
    faqTitle: string;
    faqItems: Array<{ question: string; answer: string }>;
  };
  download: {
    title: string;
    subtitle: string;
    pageTitle: string;
    pageSubtitle: string;
    playStoreLabel: string;
    playStoreSub: string;
    playStoreSoon: string;
    appStoreLabel: string;
    appStoreSub: string;
    appStoreSoon: string;
    androidTitle: string;
    androidCta: string;
    apkPendingNote: string;
    iosTitle: string;
    iosCta: string;
    iosNotifyCta: string;
    iosModalTitle: string;
    iosModalDesc: string;
    iosEmailPlaceholder: string;
    iosSubmitCta: string;
    iosSuccess: string;
    qrTitle: string;
    qrDesc: string;
    stepsTitle: string;
    steps: Array<{ number: string; title: string; description: string }>;
    screenshotsTitle: string;
    screenshotsSubtitle: string;
    requirementsTitle: string;
    requirementsAndroid: string[];
    requirementsIos: string[];
    faqTitle: string;
    faqItems: Array<{ question: string; answer: string }>;
    shaLabel: string;
    versionLabel: string;
    sizeLabel: string;
  };
  footer: {
    tagline: string;
    columns: {
      product: string;
      resources: string;
      legal: string;
      contact: string;
    };
    links: {
      features: string;
      pricing: string;
      download: string;
      roadmap: string;
      changelog: string;
      help: string;
      faq: string;
      documentation: string;
      privacy: string;
      terms: string;
      cookies: string;
      legalNotice: string;
      contactPage: string;
      whatsappSupport: string;
    };
    newsletterTitle: string;
    newsletterDesc: string;
    newsletterPlaceholder: string;
    newsletterSubmit: string;
    newsletterSuccess: string;
    newsletterExists: string;
    storePlayLabel: string;
    storePlaySub: string;
    storeIosLabel: string;
    storeIosSub: string;
    copyright: string;
  };
  about: {
    title: string;
    subtitle: string;
    storyTitle: string;
    storyBody: string;
    missionTitle: string;
    missionBody: string;
    valuesTitle: string;
    values: Array<{ title: string; description: string }>;
    teamTitle: string;
    roadmapTitle: string;
    roadmap: Array<{ phase: string; title: string; description: string; status: string }>;
    changelogTitle: string;
  };
  help: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    emptyFaq: string;
    directContactsTitle: string;
    whatsappBtn: string;
    emailBtn: string;
    phoneBtn: string;
    contactFormTitle: string;
  };
  contact: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitCta: string;
    sending: string;
    successMsg: string;
    directTitle: string;
    coverageTitle: string;
    coverageBody: string;
  };
  legal: {
    downloadPdf: string;
    lastUpdated: string;
    privacyTitle: string;
    privacySections: Array<{ heading: string; body: string }>;
    termsTitle: string;
    termsSections: Array<{ heading: string; body: string }>;
    cookiesTitle: string;
    cookiesSections: Array<{ heading: string; body: string }>;
  };
  notFound: {
    code: string;
    title: string;
    description: string;
    backHome: string;
    browseFeatures: string;
  };
}
