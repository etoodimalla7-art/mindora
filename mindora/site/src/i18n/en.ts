export const en = {
  brand: "MINDORA",
  tagline: "AI Academic Tutor · Cameroon & Africa",
  nav: {
    home: "Home",
    features: "Features",
    pricing: "Pricing",
    help: "Help",
    contact: "Contact",
    downloadApk: "Download APK",
    admin: "Admin Portal",
    privacy: "Privacy",
    terms: "Terms",
  },
  hero: {
    badge: "GCE O/A-Level · BEPC · Probatoire · Baccalauréat · HND/BTS · Bachelor",
    title: "Go from “I don't know what to study” to an exact roadmap for exam mastery.",
    subtitle:
      "MINDORA unifies a Socratic AI tutor grounded in your own notes, official PDF past papers, SM-2 spaced-repetition flashcards, timed mock exams, and live study groups.",
    downloadCta: "Download Android APK",
    playStoreCta: "Google Play (Coming Soon)",
    playStoreNote:
      "Google Play Store and App Store listings are in preparation — official signed Android APK is available for direct download.",
    exploreCta: "Explore modules",
  },
  phoneMockup: {
    tablistLabel: "Interactive Android app previews",
    tabs: {
      tutor: "AI Tutor",
      exam: "Mock Exams",
      flashcards: "SM-2 Cards",
    },
    tutor: {
      header: "Socratic Tutor",
      track: "GCE A-Level · Physics",
      question: "How do I compute the kinetic energy of a body moving linearly at 12 m/s?",
      methodLabel: "Step-by-step guidance",
      answer: "First identify mass m in kg, then apply Ek = 1/2 · m · v² before substituting v = 12 m/s.",
      citation: "Source: Mechanics Ch. 3 · p. 14",
      inputPlaceholder: "Ask your question or attach a photo...",
    },
    exam: {
      header: "GCE Mock Exam",
      questionNumber: "Question 08 / 20 · Mathematics",
      prompt: "What is the derivative of f(x) = ln(2x + 1) on ]-1/2, +∞[?",
      options: ["f'(x) = 1 / (2x + 1)", "f'(x) = 2 / (2x + 1)", "f'(x) = 2x / (2x + 1)"],
      gradingNote: "Server-verified grading",
    },
    flashcards: {
      header: "SM-2 Repetition",
      dueCount: "14 cards due",
      deck: "Organic Chemistry · Upper Sixth",
      front: "What is the general molecular formula for acyclic alkanes?",
      back: "CnH2n+2 (saturated single C-C bonds)",
      intervals: [
        { label: "Hard", delay: "12 h" },
        { label: "Good", delay: "3 d" },
        { label: "Easy", delay: "7 d" },
      ],
    },
  },
  capabilities: [
    { title: "Supported Tracks", desc: "GCE O/A-Level, BEPC, Probatoire, Baccalauréat, HND, BTS, Bachelor & Master" },
    { title: "100% Bilingual", desc: "Full French & English curriculum, prompts, and interface switching" },
    { title: "SM-2 Spaced Repetition", desc: "Adaptive memory scheduling calculated from your real recall performance" },
    { title: "Offline SQLite Cache", desc: "Synced PDF past papers and flashcard decks accessible without connectivity" },
  ],
  howItWorks: {
    title: "A focused three-step study workflow",
    subtitle: "Built to replace unfocused cramming with measurable weekly exam readiness.",
    steps: [
      {
        num: "01.",
        title: "Select your track and add your notes",
        desc: "Set your education board (GCE or Francophone), grade level, and index your own PDF materials in your private study vault.",
      },
      {
        num: "02.",
        title: "Revise with the AI Tutor and SM-2",
        desc: "Ask the Socratic tutor grounded in your uploaded chapters and lock in key formulas offline with SM-2 spaced repetition.",
      },
      {
        num: "03.",
        title: "Test yourself under real exam conditions",
        desc: "Complete timed mock exams graded securely server-side and track your readiness score across subjects and chapters.",
      },
    ],
  },
  zigzag: {
    title: "Purpose-built for high-stakes board exams",
    subtitle: "Every Android screen is backed by audited server endpoints, offline caching, and bilingual rigor.",
    items: [
      {
        kicker: "01. Guided Intelligence",
        title: "Socratic AI tutor grounded in your own syllabus",
        desc: "Instead of generic answers without context, the tutor retrieves passages from your approved study materials and asks guiding questions to build real mastery.",
        bullets: [
          "Explicit document and page citations for every hint",
          "Handwritten exercise photo analysis and voice input",
          "Instant switching between English and French",
        ],
      },
      {
        kicker: "02. Rigorous Assessment",
        title: "Timed mock exams and chapter mastery analytics",
        desc: "Practice under exam timers with strict server-side grading, a 30-day study heatmap, and prioritized next-chapter recommendations.",
        bullets: [
          "Official PDF past papers downloadable for offline study",
          "Personalized study actions generated from real test performance",
          "Daily streak tracking and per-subject readiness breakdown",
        ],
      },
      {
        kicker: "03. Continuous Retention",
        title: "Offline SM-2 flashcards and live peer study groups",
        desc: "Keep studying smoothly even when mobile connectivity drops via SQLite caching, then collaborate live with peers in your exam track.",
        bullets: [
          "SM-2 interval scheduling based on ease factor and recall",
          "Subject rooms via WebSocket and direct peer messaging",
          "Quiet hours with a strict 3-notifications-per-day cap",
        ],
      },
    ],
  },
  reviewsSection: {
    title: "Student Feedback",
    subtitle: "Only genuine reviews approved by our moderation team appear here.",
    emptyState: "Aucun avis publié pour l'instant — Soyez le premier à donner votre avis",
    formTitle: "Share your experience with MINDORA",
    nameLabel: "Your name",
    trackLabel: "Exam track (e.g. GCE A-Level, Baccalauréat C)",
    ratingLabel: "Rating out of 5",
    commentLabel: "Your review",
    submitCta: "Submit review",
    submitting: "Submitting...",
    successMsg: "Thank you! Your review has been queued for moderation.",
  },
  downloadSection: {
    title: "Get MINDORA on mobile",
    subtitle: "Install the signed Android APK right away or join the iOS release alert list.",
    androidTitle: "Android — Signed Official APK",
    androidDesc: "Compatible with Android 5.0+ (API 21+). Includes AI Tutor, Mock Exams, Past Papers PDFs, and offline flashcards.",
    androidButton: "Download Android APK",
    qrLabel: "QR code to download the MINDORA Android APK",
    qrCaption: "Scan with your Android phone camera to download the APK directly.",
    iosTitle: "iOS (iPhone & iPad)",
    iosDesc: "Native SwiftUI / TestFlight iOS release is scheduled in our upcoming mobile roadmap.",
    iosButtonDisabled: "Coming soon on iOS",
    iosWaitlistLabel: "Notify me on iOS launch",
    iosWaitlistPlaceholder: "student@example.cm",
    iosWaitlistButton: "Notify me",
    iosWaitlistSuccess: "You're on the list! We will email you as soon as the iOS beta opens.",
  },
  socialSection: {
    title: "Join the MINDORA community",
    subtitle: "Follow release announcements, exam revision tips, and new track rollouts.",
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    youtube: "YouTube",
    facebook: "Facebook",
    tiktok: "TikTok",
    whatsappNote: "Official channel & verified contact desk (no unverified phone numbers).",
  },
  features: {
    title: "Everything built for top exam results",
    subtitle: "Engineered to global EdTech benchmarks and tailored for Cameroonian and Pan-African exam boards.",
    items: [
      {
        title: "Socratic AI Tutor & RAG",
        desc: "Ask by text: your tutor retrieves your own indexed course materials, cites exact sources, and guides you step-by-step.",
      },
      {
        title: "Vision & Voice Input",
        desc: "Snap an exercise photo or ask by voice for structured guidance in Mathematics, Physics, Chemistry, and Biology.",
      },
      {
        title: "Official Past Papers Vault",
        desc: "Download GCE, BEPC, Probatoire, Baccalauréat, and HND/BTS PDFs with credit tracking and offline access.",
      },
      {
        title: "Server-Graded Mock Exams",
        desc: "Timed exam simulations with rigorous server-side grading, post-submit explanations, and topic analytics.",
      },
      {
        title: "Adaptive SM-2 Flashcards",
        desc: "Long-term memory scheduling powered by the SM-2 algorithm calibrated to ease factor and interval.",
      },
      {
        title: "Smart Revision Planner",
        desc: "Daily study sessions automatically prioritized by exam countdown and subject mastery.",
      },
      {
        title: "Study Groups & Messaging",
        desc: "Subject rooms and real-time direct messaging to revise collaboratively with peers.",
      },
      {
        title: "Focused Study Reminders",
        desc: "Configurable quiet hours and a strict cap of 3 notifications per day to prevent study fatigue.",
      },
      {
        title: "GDPR Export & Account Control",
        desc: "Download a full JSON archive of your academic profile or request account deletion anytime.",
      },
    ],
  },
  pricing: {
    title: "Simple, student-friendly pricing",
    subtitle: "Start free during open beta or reach out for a school-wide deployment.",
    freeTitle: "Free — Open Beta",
    freePrice: "0 XAF",
    freePeriod: "/ month",
    freeFeatures: [
      "Smart revision planner access",
      "Public past papers browsing",
      "10 starter AI credits included",
      "SM-2 flashcards & study groups",
    ],
    proCta: "Activate in Android App",
    schoolTitle: "Schools & Institutions",
    schoolSubtitle: "Cohort dashboards, dedicated question banks, and campus onboarding.",
    schoolCta: "Contact Team",
    popularBadge: "Popular",
    fallbackPlans: [
      {
        code: "monthly_pro",
        name: "MINDORA Pro Monthly",
        price_xaf: 2500,
        duration_days: 30,
        features: [
          "Extended AI Tutor & Vision usage",
          "Unlimited timed mock exams & detailed corrections",
          "Official PDF past paper downloads",
          "Priority student support",
        ],
      },
      {
        code: "annual_pro",
        name: "MINDORA Pro Annual",
        price_xaf: 20000,
        duration_days: 365,
        features: [
          "Full Pro access for 12 months",
          "Save over 33% across the academic year",
          "Full access to HND/BTS & University tracks",
          "Chapter-level mastery breakdown",
        ],
      },
    ],
  },
  help: {
    title: "Help Center & APK Installation",
    subtitle: "Detailed answers for installing MINDORA on Android, studying offline, and managing your account.",
    searchPlaceholder: "Search questions (APK, SM-2, GCE, offline...)",
    noResults: "No FAQ entries match your search.",
    faqs: [
      {
        q: "How do I install the MINDORA Android APK?",
        a: "Tap “Download APK”, open mindora-release.apk from your Downloads folder, and allow installation from your browser when prompted by Android.",
      },
      {
        q: "Is MINDORA available on Google Play Store?",
        a: "Google Play Store and App Store listings are currently in preparation. Meanwhile, the official signed Android APK is available directly here.",
      },
      {
        q: "Does MINDORA support both English and French systems?",
        a: "Yes. Switch effortlessly between English and French to study GCE O/A-Level, HND, or Francophone BEPC, Probatoire, and Baccalauréat tracks.",
      },
      {
        q: "Can I study with an unstable or offline connection?",
        a: "Yes. Synced study sessions, past papers, and flashcards are cached locally in SQLite on Android and synchronize once back online.",
      },
      {
        q: "How does the SM-2 flashcard algorithm work?",
        a: "After reviewing each card, you rate recall quality from 0 to 5. SM-2 schedules the next review interval automatically to maximize retention.",
      },
      {
        q: "How are mock exams graded?",
        a: "Timed mock exams are graded exclusively server-side upon submission to protect scoring integrity and generate per-topic explanations.",
      },
      {
        q: "How do AI starter credits work?",
        a: "Every newly registered student receives starter credits to query the AI tutor and download community resources.",
      },
      {
        q: "Which payment methods are supported for Pro plans?",
        a: "Mobile Money (MTN/Orange) and bank card payments are integrated via Flutterwave once production gateway keys are configured.",
      },
      {
        q: "How can I control daily study notifications?",
        a: "In your notification preferences, you can configure quiet hours and toggle categories, enforced under a strict 3-notifications-per-day cap.",
      },
      {
        q: "How do I export my personal data (GDPR)?",
        a: "From your mobile Profile settings, you can download a complete JSON archive of your profile and study activity.",
      },
      {
        q: "Can I permanently delete my account?",
        a: "Yes, account deletion can be triggered from mobile Profile settings or requested via our Contact page.",
      },
      {
        q: "Can my school partner with MINDORA?",
        a: "Yes. Use our Contact page and select “School partnership” to discuss onboarding your classes.",
      },
    ],
  },
  legalCommon: {
    draftNotice:
      "Document de travail — projet, à valider par un juriste (Working project draft — subject to legal counsel review)",
    downloadPdf: "Download PDF",
  },
  privacy: {
    title: "Privacy Policy",
    updated: "Last updated: November 2026",
    sections: [
      {
        heading: "1. Data we collect",
        body: "We only store data essential for your study experience: email, name, education system, level, uploaded course materials, and practice performance.",
      },
      {
        heading: "2. Security & encryption",
        body: "Passwords are securely hashed, transport uses HTTPS/TLS, administrator accounts enforce 2FA, and every admin inspection of a student's mock exam requires an audited written justification.",
      },
      {
        heading: "3. Retention & purpose",
        body: "Data is used strictly for mastery analytics, spaced repetition, and mock exam grading. Personal records are never sold to third parties.",
      },
      {
        heading: "4. Your rights (Access, Export & Deletion)",
        body: "From the mobile Profile screen, you can export a full JSON archive of your data or request complete account deletion.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    updated: "Last updated: November 2026",
    sections: [
      {
        heading: "1. Service scope",
        body: "MINDORA provides academic study tools, revision scheduling, and practice assessments strictly for personal educational use.",
      },
      {
        heading: "2. Shared materials & moderation",
        body: "User-submitted study documents undergo moderation prior to public indexing to uphold academic quality and legal compliance.",
      },
      {
        heading: "3. Mock exam integrity",
        body: "Practice assessments are graded server-side. Automated scraping or abuse results in account suspension.",
      },
      {
        heading: "4. Subscriptions & billing",
        body: "Paid plans are processed securely via Flutterwave and activated immediately upon payment verification.",
      },
    ],
  },
  contact: {
    title: "Contact the MINDORA Team",
    subtitle: "Questions about your school, technical support, or partnerships? Reach us directly.",
    name: "Full name",
    email: "Email address",
    category: "Topic",
    subject: "Subject",
    message: "Your message",
    send: "Send message",
    sending: "Sending...",
    successPrefix: "Message logged under support ticket #",
    categories: [
      { value: "general", label: "General inquiry" },
      { value: "technical", label: "Technical / APK support" },
      { value: "school", label: "School partnership" },
      { value: "billing", label: "Billing & subscriptions" },
    ],
  },
  footer: {
    rights: "© 2026 MINDORA. EdTech platform built for academic excellence.",
    apkVersion: "Direct Android Build",
    productHeading: "Platform",
    legalHeading: "Trust & Portal",
    newsletterHeading: "Newsletter & Updates",
    newsletterSubtitle: "Get new past paper drops and Play Store / iOS launch updates.",
    newsletterPlaceholder: "student@example.cm",
    newsletterButton: "Subscribe",
    newsletterSuccess: "Subscription confirmed!",
  },
} as const;
