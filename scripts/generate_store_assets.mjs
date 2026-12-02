import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const STORE_DIR = path.join(ROOT, "store_assets");
const SCREENSHOTS_DIR = path.join(STORE_DIR, "screenshots");

const FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
const FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf";
const FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf";

fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

function runConvert(args) {
  execFileSync("convert", args, { stdio: "pipe" });
}

function esc(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

/**
 * Compute annotate Y coordinate so ink center matches vertical midpoint of [y1, y2]
 * under NorthWest or North gravity in ImageMagick 6.9.
 */
function centerY(y1, y2, pointSize) {
  return Math.round((y1 + y2) / 2 - pointSize * 0.64);
}

/**
 * Render centered text inside [x1, y1, x2, y2] on a canvas of width canvasW.
 * Switches to -gravity North and restores -gravity NorthWest afterwards.
 */
function boxText(canvasW, x1, y1, x2, y2, font, pointSize, fill, text) {
  const dx = Math.round((x1 + x2) / 2 - canvasW / 2);
  const dxStr = dx >= 0 ? `+${dx}` : `${dx}`;
  const y = centerY(y1, y2, pointSize);
  return [
    "-gravity",
    "North",
    "-font",
    font,
    "-pointsize",
    String(pointSize),
    "-fill",
    fill,
    "-annotate",
    `${dxStr}+${y}`,
    esc(text),
    "-gravity",
    "NorthWest",
  ];
}

function generateIcon512() {
  const srcLogo = path.join(ROOT, "public", "mindora_logo.png");
  const innerMask = "/tmp/mindora_inner_mask.png";
  const innerLogo = "/tmp/mindora_inner_logo.png";
  const outIcon = path.join(STORE_DIR, "play_store_icon_512.png");

  // Clip strictly inside the 470x470 source squircle curve so zero white/gray rim survives
  runConvert([
    "-size",
    "470x470",
    "xc:black",
    "-fill",
    "white",
    "-draw",
    "roundrectangle 34,34 435,435 96,96",
    innerMask,
  ]);

  runConvert([
    srcLogo,
    innerMask,
    "-alpha",
    "off",
    "-compose",
    "CopyOpacity",
    "-composite",
    "-trim",
    "+repage",
    "-filter",
    "Lanczos",
    "-resize",
    "460x460",
    innerLogo,
  ]);

  // Composite centered onto seamless full-bleed #030927 512x512 canvas (Play Store adaptive icon standard)
  runConvert([
    "-size",
    "512x512",
    "xc:#030927",
    innerLogo,
    "-gravity",
    "Center",
    "-composite",
    "-strip",
    outIcon,
  ]);

  for (const tmp of [innerMask, innerLogo]) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
  return outIcon;
}

function generateFeatureGraphic1024x500() {
  const iconPath = path.join(STORE_DIR, "play_store_icon_512.png");
  const outFeature = path.join(STORE_DIR, "play_store_feature_1024x500.png");
  const roundedIconTmp = "/tmp/mindora_icon_rounded.png";

  runConvert([
    iconPath,
    "-resize",
    "144x144!",
    "(",
    "-size",
    "144x144",
    "xc:none",
    "-fill",
    "white",
    "-draw",
    "roundrectangle 0,0 143,143 32,32",
    ")",
    "-compose",
    "CopyOpacity",
    "-composite",
    roundedIconTmp,
  ]);

  runConvert([
    "-size",
    "1024x500",
    "gradient:#1E1B4B-#4F46E5",
    // Subtle background glows
    "-fill",
    "rgba(129,140,248,0.16)",
    "-draw",
    "circle 920,90 920,270",
    "-fill",
    "rgba(167,139,250,0.14)",
    "-draw",
    "circle 120,460 120,620",
    // Composite logo left
    roundedIconTmp,
    "-geometry",
    "+58+108",
    "-composite",
    // Brand Title + Tagline
    "-gravity",
    "NorthWest",
    "-font",
    FONT_BOLD,
    "-pointsize",
    "60",
    "-fill",
    "#FFFFFF",
    "-annotate",
    "+228+106",
    "MINDORA",
    "-font",
    FONT_REG,
    "-pointsize",
    "24",
    "-fill",
    "#E0E7FF",
    "-annotate",
    "+230+186",
    "Tuteur IA pour réussir tes examens",
    // Feature badges row (wide enough for crisp inner padding)
    "-fill",
    "rgba(255,255,255,0.14)",
    "-stroke",
    "rgba(255,255,255,0.28)",
    "-strokewidth",
    "1.5",
    "-draw",
    "roundrectangle 58,292 346,346 14,14",
    "-draw",
    "roundrectangle 364,292 664,346 14,14",
    "-stroke",
    "none",
    ...boxText(1024, 58, 292, 346, 346, FONT_BOLD, 16, "#FFFFFF", "GCE · BEPC · BAC · HND"),
    ...boxText(1024, 364, 292, 664, 346, FONT_BOLD, 16, "#FFFFFF", "IA · Flashcards · Mock Exams"),
    // Subfooter tagline
    "-font",
    FONT_REG,
    "-pointsize",
    "16",
    "-fill",
    "#C7D2FE",
    "-annotate",
    "+60+382",
    "Bilingue FR / EN · Cours vérifiés · Annales corrigées",
    // Right Mini Phone UI Card Preview
    "-fill",
    "#0F172A",
    "-stroke",
    "#818CF8",
    "-strokewidth",
    "3",
    "-draw",
    "roundrectangle 694,44 974,462 34,34",
    "-stroke",
    "none",
    "-fill",
    "#1E293B",
    "-draw",
    "roundrectangle 716,80 952,184 18,18",
    "-fill",
    "#10B981",
    "-draw",
    "roundrectangle 716,202 952,302 18,18",
    "-fill",
    "#4F46E5",
    "-draw",
    "roundrectangle 716,320 952,424 18,18",
    "-font",
    FONT_BOLD,
    "-pointsize",
    "13",
    "-fill",
    "#94A3B8",
    "-annotate",
    "+736+94",
    "PRÉPARATION EXAMEN",
    "-pointsize",
    "25",
    "-fill",
    "#FFFFFF",
    "-annotate",
    "+736+122",
    "84% Prêt · 14j",
    "-pointsize",
    "13",
    "-fill",
    "#ECFDF5",
    "-annotate",
    "+736+216",
    "MOCK EXAM TERMINÉ",
    "-pointsize",
    "23",
    "-fill",
    "#FFFFFF",
    "-annotate",
    "+736+246",
    "Score : 17 / 20",
    "-pointsize",
    "13",
    "-fill",
    "#E0E7FF",
    "-annotate",
    "+736+334",
    "TUTEUR IA",
    "-pointsize",
    "16",
    "-fill",
    "#FFFFFF",
    "-annotate",
    "+736+364",
    "Théorème expliqué ✓",
    "-strip",
    outFeature,
  ]);

  if (fs.existsSync(roundedIconTmp)) fs.unlinkSync(roundedIconTmp);
  return outFeature;
}

function buildPhoneScreenBase({ title, subtitle, tag, dark = false, showBottomNav = true, activeTab = 0 }) {
  const bgScreen = dark ? "#0A0E1A" : "#F8FAFC";
  const topBarBg = dark ? "#131824" : "#FFFFFF";
  const topBarText = dark ? "#F8FAFC" : "#0F172A";
  const borderCol = dark ? "#2D3748" : "#E2E8F0";

  const args = [
    "-size",
    "1080x1920",
    "gradient:#0F172A-#312E81",
    // Ambient glow top-right
    "-fill",
    "rgba(99,102,241,0.22)",
    "-draw",
    "circle 920,160 920,380",
    // Header tag pill centered
    "-fill",
    "rgba(129,140,248,0.22)",
    "-stroke",
    "rgba(129,140,248,0.5)",
    "-strokewidth",
    "1.5",
    "-draw",
    "roundrectangle 330,62 750,108 22,22",
    "-stroke",
    "none",
    ...boxText(1080, 330, 62, 750, 108, FONT_BOLD, 17, "#C7D2FE", tag),
    // Overlay Title & Subtitle centered
    "-gravity",
    "North",
    "-font",
    FONT_BOLD,
    "-pointsize",
    "44",
    "-fill",
    "#FFFFFF",
    "-annotate",
    "+0+128",
    esc(title),
    "-font",
    FONT_REG,
    "-pointsize",
    "24",
    "-fill",
    "#CBD5E1",
    "-annotate",
    "+0+196",
    esc(subtitle),
    "-gravity",
    "NorthWest",
    // Device outer bezel (104..976, 284..1862)
    "-fill",
    "#1E293B",
    "-stroke",
    "#475569",
    "-strokewidth",
    "4",
    "-draw",
    "roundrectangle 104,284 976,1862 60,60",
    "-stroke",
    "none",
    // Inner screen (126..954, 306..1840)
    "-fill",
    bgScreen,
    "-draw",
    "roundrectangle 126,306 954,1840 44,44",
    // App header inside phone (306..414)
    "-fill",
    topBarBg,
    "-draw",
    "roundrectangle 126,306 954,414 44,44",
    "-draw",
    "rectangle 126,368 954,414",
    "-fill",
    borderCol,
    "-draw",
    "rectangle 126,413 954,415",
    // Speaker notch & status time
    "-fill",
    "#020617",
    "-draw",
    "roundrectangle 470,318 610,338 10,10",
    "-font",
    FONT_BOLD,
    "-pointsize",
    "17",
    "-fill",
    topBarText,
    "-annotate",
    "+166+322",
    "9:41",
    // Brand & Credits pill centered in header lower row (364..406)
    "-font",
    FONT_BOLD,
    "-pointsize",
    "22",
    "-fill",
    "#6366F1",
    "-annotate",
    `+166+${centerY(362, 408, 22)}`,
    "MINDORA",
    "-fill",
    dark ? "#1E2433" : "#FEF3C7",
    "-draw",
    "roundrectangle 776,362 918,402 12,12",
    ...boxText(1080, 776, 362, 918, 402, FONT_MONO, 15, dark ? "#FBBF24" : "#B45309", "30 Crédits"),
  ];

  if (showBottomNav) {
    const tabs = ["Accueil", "Tuteur IA", "Planning", "Apprendre", "Profil"];
    args.push(
      "-fill",
      topBarBg,
      "-draw",
      "roundrectangle 126,1744 954,1840 44,44",
      "-draw",
      "rectangle 126,1744 954,1790",
      "-fill",
      borderCol,
      "-draw",
      "rectangle 126,1744 954,1746"
    );
    tabs.forEach((label, idx) => {
      const x1 = 136 + idx * 161;
      const x2 = x1 + 161;
      const cx = Math.round((x1 + x2) / 2);
      const col = idx === activeTab ? "#6366F1" : "#64748B";
      args.push(
        "-fill",
        col,
        "-draw",
        `roundrectangle ${cx - 13},1758 ${cx + 13},1784 6,6`,
        ...boxText(1080, x1, 1790, x2, 1826, idx === activeTab ? FONT_BOLD : FONT_REG, 15, col, label)
      );
    });
  }

  return args;
}

const SCREENSHOTS = [
  {
    file: "screenshot-01-dashboard.png",
    tag: "MINDORA · TABLEAU DE BORD",
    title: "Révisions organisées chaque jour",
    subtitle: "Streak, score de préparation et séances ciblées",
    dark: false,
    activeTab: 0,
    draw: [
      // Hero greeting card
      "-fill", "#4F46E5", "-draw", "roundrectangle 158,438 922,638 24,24",
      "-font", FONT_BOLD, "-pointsize", "27", "-fill", "#FFFFFF", "-annotate", "+190+462", "Bonjour, Samuel !",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#E0E7FF", "-annotate", "+190+504", "Terminale Série C · Examens dans 28 jours",
      "-fill", "#FFFFFF", "-draw", "roundrectangle 190,554 410,608 14,14",
      "-fill", "#6366F1", "-draw", "roundrectangle 428,554 648,608 14,14",
      ...boxText(1080, 190, 554, 410, 608, FONT_BOLD, 18, "#4F46E5", "Tuteur IA"),
      ...boxText(1080, 428, 554, 648, 608, FONT_BOLD, 18, "#FFFFFF", "Quiz Rapide"),
      // Ta progression horizontal card
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2", "-draw", "roundrectangle 158,660 922,824 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "20", "-fill", "#0F172A", "-annotate", "+190+678", "Ta progression",
      "-fill", "#EEF2FF", "-draw", "roundrectangle 190,722 396,796 14,14",
      "-fill", "#FEF3C7", "-draw", "roundrectangle 416,722 622,796 14,14",
      "-fill", "#ECFDF5", "-draw", "roundrectangle 642,722 890,796 14,14",
      ...boxText(1080, 190, 722, 396, 796, FONT_BOLD, 22, "#4F46E5", "78% Prêt"),
      ...boxText(1080, 416, 722, 622, 796, FONT_BOLD, 22, "#D97706", "14j Streak"),
      ...boxText(1080, 642, 722, 890, 796, FONT_BOLD, 22, "#059669", "16/20 Moy."),
      // Programme du jour
      "-font", FONT_BOLD, "-pointsize", "21", "-fill", "#0F172A", "-annotate", "+162+846", "Programme du jour",
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2",
      "-draw", "roundrectangle 158,886 922,998 20,20",
      "-draw", "roundrectangle 158,1016 922,1128 20,20",
      "-draw", "roundrectangle 158,1146 922,1258 20,20",
      "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "19", "-fill", "#0F172A",
      "-annotate", "+190+908", "Mathématiques · Probabilités conditionnelles",
      "-annotate", "+190+1038", "Physique · Ondes mécaniques progressives",
      "-annotate", "+190+1168", "Chimie · Cinétique et catalyse",
      "-font", FONT_REG, "-pointsize", "16", "-fill", "#64748B",
      "-annotate", "+190+948", "18:00 · 45 min · Focus chronométré",
      "-annotate", "+190+1078", "19:30 · 40 min · Fiches + Exercice",
      "-annotate", "+190+1208", "20:30 · 30 min · Révision SM-2",
      // 2x2 Quick Actions
      "-font", FONT_BOLD, "-pointsize", "21", "-fill", "#0F172A", "-annotate", "+162+1290", "Actions rapides",
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2",
      "-draw", "roundrectangle 158,1332 528,1500 20,20",
      "-draw", "roundrectangle 552,1332 922,1500 20,20",
      "-draw", "roundrectangle 158,1522 528,1690 20,20",
      "-draw", "roundrectangle 552,1522 922,1690 20,20",
      "-stroke", "none",
      "-fill", "#EEF2FF",
      "-draw", "roundrectangle 188,1358 244,1414 14,14",
      "-draw", "roundrectangle 582,1358 638,1414 14,14",
      "-draw", "roundrectangle 188,1548 244,1604 14,14",
      "-draw", "roundrectangle 582,1548 638,1604 14,14",
      ...boxText(1080, 188, 1358, 244, 1414, FONT_BOLD, 20, "#4F46E5", "EX"),
      ...boxText(1080, 582, 1358, 638, 1414, FONT_BOLD, 20, "#4F46E5", "AN"),
      ...boxText(1080, 188, 1548, 244, 1604, FONT_BOLD, 20, "#4F46E5", "FC"),
      ...boxText(1080, 582, 1548, 638, 1604, FONT_BOLD, 20, "#4F46E5", "DC"),
      "-font", FONT_BOLD, "-pointsize", "20", "-fill", "#0F172A",
      "-annotate", "+188+1434", "Examens blancs",
      "-annotate", "+582+1434", "Annales GCE/BAC",
      "-annotate", "+188+1624", "Flashcards SM-2",
      "-annotate", "+582+1624", "Mes Documents",
    ],
  },
  {
    file: "screenshot-02-ai-tutor.png",
    tag: "MINDORA · TUTEUR IA",
    title: "Ton tuteur IA personnel",
    subtitle: "Réponses claires, pas-à-pas et ancrées dans tes cours",
    dark: false,
    activeTab: 1,
    draw: [
      // Subject & Mode header
      "-fill", "#EEF2FF", "-draw", "roundrectangle 158,438 446,492 14,14",
      "-fill", "#F1F5F9", "-draw", "roundrectangle 462,438 922,492 14,14",
      ...boxText(1080, 158, 438, 446, 492, FONT_BOLD, 17, "#4F46E5", "Physique · Terminale C"),
      ...boxText(1080, 462, 438, 922, 492, FONT_BOLD, 17, "#475569", "Mode : Explication Pas-à-Pas"),
      // User Prompt Bubble
      "-fill", "#4F46E5", "-draw", "roundrectangle 300,522 922,638 22,22",
      "-font", FONT_REG, "-pointsize", "20", "-fill", "#FFFFFF",
      "-annotate", "+330+544", "Explique le théorème de Gauss et",
      "-annotate", "+330+580", "comment l'appliquer en exercice ?",
      // AI Response Card with RAG Sources
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2", "-draw", "roundrectangle 158,666 904,1274 22,22", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "19", "-fill", "#4F46E5", "-annotate", "+190+692", "Tuteur MINDORA · RAG Vérifié",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#0F172A",
      "-annotate", "+190+736", "1. Principe clé : Le flux du champ électrique E",
      "-annotate", "+190+772", "à travers une surface fermée S vaut Q_int / ε₀.",
      "-fill", "#F8FAFC", "-draw", "roundrectangle 190,818 870,896 14,14",
      ...boxText(1080, 190, 818, 870, 896, FONT_MONO, 22, "#4F46E5", "Φ = ∬ E · dS = Q_int / ε₀"),
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#0F172A",
      "-annotate", "+190+924", "2. Méthode en 3 étapes :",
      "-annotate", "+190+962", "• Choisir une surface de Gauss symétrique",
      "-annotate", "+190+998", "• Calculer le flux sortant E · S",
      "-annotate", "+190+1034", "• Isoler la charge intérieure Q_int",
      // Source citation chip
      "-fill", "#ECFDF5", "-stroke", "#A7F3D0", "-strokewidth", "1.5", "-draw", "roundrectangle 190,1094 870,1232 16,16", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "16", "-fill", "#047857", "-annotate", "+216+1112", "SOURCE DU COURS CITÉE",
      "-font", FONT_REG, "-pointsize", "17", "-fill", "#065F46", "-annotate", "+216+1146", "Cours_Electrostatique_TermC.pdf · p.14",
      "-annotate", "+216+1180", "Annale BAC C 2023 — Exercice 2",
      // Follow-up prompt suggestions
      "-fill", "#FFFFFF", "-stroke", "#C7D2FE", "-strokewidth", "2",
      "-draw", "roundrectangle 158,1312 530,1374 16,16",
      "-draw", "roundrectangle 548,1312 922,1374 16,16",
      "-stroke", "none",
      ...boxText(1080, 158, 1312, 530, 1374, FONT_BOLD, 17, "#4F46E5", "Donne un exercice corrigé"),
      ...boxText(1080, 548, 1312, 922, 1374, FONT_BOLD, 17, "#4F46E5", "Créer 5 flashcards SM-2"),
      // Input composer
      "-fill", "#FFFFFF", "-stroke", "#CBD5E1", "-strokewidth", "2", "-draw", "roundrectangle 158,1624 922,1710 20,20", "-stroke", "none",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#94A3B8", "-annotate", "+190+1654", "Pose une question ou importe une photo...",
      "-fill", "#4F46E5", "-draw", "roundrectangle 848,1638 908,1696 14,14",
      ...boxText(1080, 848, 1638, 908, 1696, FONT_BOLD, 22, "#FFFFFF", "→"),
    ],
  },
  {
    file: "screenshot-03-mock-exam.png",
    tag: "MINDORA · MOCK EXAMS",
    title: "Examens blancs chronométrés",
    subtitle: "Timer réel, correction auto et score par thème",
    dark: true,
    activeTab: 3,
    draw: [
      // Top timer + score header
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2", "-draw", "roundrectangle 158,438 922,608 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "22", "-fill", "#FFFFFF", "-annotate", "+190+460", "Examen Blanc · Mathématiques",
      "-font", FONT_REG, "-pointsize", "18", "-fill", "#94A3B8", "-annotate", "+190+496", "Question 4 / 10 · Nombres Complexes",
      "-fill", "#1E2433", "-draw", "roundrectangle 190,540 390,588 12,12",
      // Vector clock icon inside timer pill
      "-fill", "none", "-stroke", "#FBBF24", "-strokewidth", "2.5", "-draw", "circle 220,564 220,575",
      "-draw", "line 220,564 220,556", "-draw", "line 220,564 227,564", "-stroke", "none",
      "-font", FONT_MONO, "-pointsize", "21", "-fill", "#FBBF24", "-annotate", "+246+550", "42:18",
      // Score badge
      "-fill", "#064E3B", "-draw", "roundrectangle 714,470 892,582 20,20",
      ...boxText(1080, 714, 476, 892, 540, FONT_BOLD, 28, "#34D399", "85%"),
      ...boxText(1080, 714, 536, 892, 574, FONT_REG, 15, "#A7F3D0", "17/20 moy."),
      // Question Card
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2", "-draw", "roundrectangle 158,636 922,1430 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "22", "-fill", "#FFFFFF",
      "-annotate", "+190+666", "Soit z = 1 + i√3. Quel est le module",
      "-annotate", "+190+702", "et un argument principal de z ?",
      // Options A, B, C, D
      "-fill", "#1E2433", "-stroke", "#334155", "-strokewidth", "2", "-draw", "roundrectangle 190,774 890,870 16,16",
      "-fill", "#064E3B", "-stroke", "#10B981", "-strokewidth", "3", "-draw", "roundrectangle 190,894 890,990 16,16",
      "-fill", "#1E2433", "-stroke", "#334155", "-strokewidth", "2", "-draw", "roundrectangle 190,1014 890,1110 16,16",
      "-draw", "roundrectangle 190,1134 890,1230 16,16",
      "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "20",
      "-fill", "#CBD5E1", "-annotate", `+222+${centerY(774, 870, 20)}`, "A.  |z| = 2  et  arg(z) = π/6",
      "-fill", "#ECFDF5", "-annotate", `+222+${centerY(894, 990, 20)}`, "B.  |z| = 2  et  arg(z) = π/3   ✓",
      "-fill", "#CBD5E1", "-annotate", `+222+${centerY(1014, 1110, 20)}`, "C.  |z| = √2  et  arg(z) = π/4",
      "-fill", "#CBD5E1", "-annotate", `+222+${centerY(1134, 1230, 20)}`, "D.  |z| = 4  et  arg(z) = 2π/3",
      // Feedback explanation
      "-fill", "#1E1B4B", "-draw", "roundrectangle 190,1260 890,1398 16,16",
      "-font", FONT_BOLD, "-pointsize", "16", "-fill", "#818CF8", "-annotate", "+216+1280", "CORRECTION AUTOMATIQUE",
      "-font", FONT_REG, "-pointsize", "17", "-fill", "#E0E7FF",
      "-annotate", "+216+1314", "|z| = √(1² + (√3)²) = 2 ; cos θ = 1/2, sin θ = √3/2",
      "-annotate", "+216+1348", "Donc l'argument principal est θ = π/3 rad.",
      // Submit / Next CTA
      "-fill", "#818CF8", "-draw", "roundrectangle 158,1590 922,1676 18,18",
      ...boxText(1080, 158, 1590, 922, 1676, FONT_BOLD, 21, "#0A0E1A", "Question suivante →"),
    ],
  },
  {
    file: "screenshot-04-past-papers.png",
    tag: "MINDORA · ANNALES OFFICIELLES",
    title: "Sujets GCE, BEPC & BAC corrigés",
    subtitle: "10 ans d'épreuves officielles filtrées par matière",
    dark: false,
    activeTab: 3,
    draw: [
      // Search & Filter Bar
      "-fill", "#FFFFFF", "-stroke", "#CBD5E1", "-strokewidth", "2", "-draw", "roundrectangle 158,438 922,506 16,16", "-stroke", "none",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#94A3B8", "-annotate", `+190+${centerY(438, 506, 19)}`, "Rechercher une matière, année ou série...",
      // Filter Chips
      "-fill", "#4F46E5", "-draw", "roundrectangle 158,528 278,582 14,14",
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2",
      "-draw", "roundrectangle 294,528 492,582 14,14",
      "-draw", "roundrectangle 508,528 662,582 14,14",
      "-draw", "roundrectangle 678,528 820,582 14,14",
      "-stroke", "none",
      ...boxText(1080, 158, 528, 278, 582, FONT_BOLD, 17, "#FFFFFF", "Tous"),
      ...boxText(1080, 294, 528, 492, 582, FONT_BOLD, 17, "#334155", "GCE A-Level"),
      ...boxText(1080, 508, 528, 662, 582, FONT_BOLD, 17, "#334155", "BAC C/D"),
      ...boxText(1080, 678, 528, 820, 582, FONT_BOLD, 17, "#334155", "BEPC"),
      // 4 Paper Cards
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2",
      "-draw", "roundrectangle 158,614 922,852 20,20",
      "-draw", "roundrectangle 158,876 922,1114 20,20",
      "-draw", "roundrectangle 158,1138 922,1376 20,20",
      "-draw", "roundrectangle 158,1400 922,1638 20,20",
      "-stroke", "none",
      // Badges inside cards
      "-fill", "#ECFDF5", "-draw", "roundrectangle 720,642 894,682 10,10",
      "-draw", "roundrectangle 720,904 894,944 10,10",
      "-draw", "roundrectangle 720,1166 894,1206 10,10",
      "-draw", "roundrectangle 720,1428 894,1468 10,10",
      ...boxText(1080, 720, 642, 894, 682, FONT_BOLD, 15, "#047857", "Corrigé inclus"),
      ...boxText(1080, 720, 904, 894, 944, FONT_BOLD, 15, "#047857", "Corrigé inclus"),
      ...boxText(1080, 720, 1166, 894, 1206, FONT_BOLD, 15, "#047857", "Corrigé inclus"),
      ...boxText(1080, 720, 1428, 894, 1468, FONT_BOLD, 15, "#047857", "Corrigé inclus"),
      // Titles
      "-font", FONT_BOLD, "-pointsize", "21", "-fill", "#0F172A",
      "-annotate", "+190+650", "GCE A-Level · Pure Mathematics",
      "-annotate", "+190+912", "BAC Série C · Sciences Physiques",
      "-annotate", "+190+1174", "Probatoire D · Chimie Organique",
      "-annotate", "+190+1436", "GCE O-Level · Biology Paper 2",
      // Meta
      "-font", FONT_REG, "-pointsize", "17", "-fill", "#64748B",
      "-annotate", "+190+696", "Session Juin 2024 · Durée 3h00 · Cameroun",
      "-annotate", "+190+958", "Session Mai 2023 · Durée 3h00 · MINESEC",
      "-annotate", "+190+1220", "Session Juin 2024 · Durée 2h00 · Série D",
      "-annotate", "+190+1482", "Session Juin 2023 · Durée 2h30 · Anglophone",
      // Actions
      "-fill", "#EEF2FF", "-draw", "roundrectangle 190,750 440,806 12,12",
      "-draw", "roundrectangle 190,1012 440,1068 12,12",
      "-draw", "roundrectangle 190,1274 440,1330 12,12",
      "-draw", "roundrectangle 190,1536 440,1592 12,12",
      ...boxText(1080, 190, 750, 440, 806, FONT_BOLD, 16, "#4F46E5", "Ouvrir sujet & corrigé"),
      ...boxText(1080, 190, 1012, 440, 1068, FONT_BOLD, 16, "#4F46E5", "Ouvrir sujet & corrigé"),
      ...boxText(1080, 190, 1274, 440, 1330, FONT_BOLD, 16, "#4F46E5", "Ouvrir sujet & corrigé"),
      ...boxText(1080, 190, 1536, 440, 1592, FONT_BOLD, 16, "#4F46E5", "Ouvrir sujet & corrigé"),
    ],
  },
  {
    file: "screenshot-05-flashcards.png",
    tag: "MINDORA · FLASHCARDS SM-2",
    title: "Mémorise durablement sans oublier",
    subtitle: "Algorithme SM-2 adaptatif au moment idéal",
    dark: false,
    activeTab: 3,
    draw: [
      // Deck progress header
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2", "-draw", "roundrectangle 158,438 922,554 20,20", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "21", "-fill", "#0F172A", "-annotate", "+190+462", "Chimie Organique · Fonctions",
      "-font", FONT_REG, "-pointsize", "17", "-fill", "#64748B", "-annotate", "+190+500", "Carte 5 sur 12 à réviser aujourd'hui",
      "-fill", "#4F46E5", "-draw", "roundrectangle 750,470 892,520 12,12",
      ...boxText(1080, 750, 470, 892, 520, FONT_MONO, 17, "#FFFFFF", "42% fait"),
      // Flashcard elevated surface
      "-fill", "#FFFFFF", "-stroke", "#C7D2FE", "-strokewidth", "3", "-draw", "roundrectangle 158,590 922,1350 28,28", "-stroke", "none",
      "-fill", "#EEF2FF", "-draw", "roundrectangle 196,626 404,670 12,12",
      ...boxText(1080, 196, 626, 404, 670, FONT_BOLD, 15, "#4F46E5", "QUESTION (RECTO)"),
      "-font", FONT_BOLD, "-pointsize", "28", "-fill", "#0F172A",
      "-annotate", "+196+704", "Quelle est la formule générale",
      "-annotate", "+196+748", "des alcools aliphatiques saturés ?",
      // Divider
      "-fill", "#E2E8F0", "-draw", "rectangle 196,834 884,837",
      // Answer back side
      "-fill", "#ECFDF5", "-draw", "roundrectangle 196,874 404,918 12,12",
      ...boxText(1080, 196, 874, 404, 918, FONT_BOLD, 15, "#047857", "RÉPONSE (VERSO)"),
      "-fill", "#F8FAFC", "-draw", "roundrectangle 196,950 884,1130 18,18",
      "-font", FONT_MONO, "-pointsize", "34", "-fill", "#4F46E5", "-annotate", "+232+984", "CₙH₂ₙ₊₁OH  (ou  R—OH)",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#334155", "-annotate", "+232+1064", "Groupe caractéristique : hydroxyle (—OH)",
      "-font", FONT_REG, "-pointsize", "18", "-fill", "#64748B",
      "-annotate", "+196+1172", "Exemple : Éthanol CH₃—CH₂—OH (n = 2)",
      "-annotate", "+196+1212", "Prochaine révision calculée selon ta note SM-2",
      // 4 SM-2 Grade buttons
      "-font", FONT_BOLD, "-pointsize", "19", "-fill", "#0F172A", "-annotate", "+162+1396", "Évalue ta mémorisation :",
      "-fill", "#FEE2E2", "-draw", "roundrectangle 158,1446 334,1580 18,18",
      "-fill", "#FEF3C7", "-draw", "roundrectangle 354,1446 530,1580 18,18",
      "-fill", "#E0E7FF", "-draw", "roundrectangle 550,1446 726,1580 18,18",
      "-fill", "#D1FAE5", "-draw", "roundrectangle 746,1446 922,1580 18,18",
      ...boxText(1080, 158, 1466, 334, 1514, FONT_BOLD, 18, "#B91C1C", "À revoir"),
      ...boxText(1080, 158, 1514, 334, 1560, FONT_BOLD, 18, "#B91C1C", "1j"),
      ...boxText(1080, 354, 1466, 530, 1514, FONT_BOLD, 18, "#B45309", "Difficile"),
      ...boxText(1080, 354, 1514, 530, 1560, FONT_BOLD, 18, "#B45309", "3j"),
      ...boxText(1080, 550, 1466, 726, 1514, FONT_BOLD, 18, "#4338CA", "Bien"),
      ...boxText(1080, 550, 1514, 726, 1560, FONT_BOLD, 18, "#4338CA", "6j"),
      ...boxText(1080, 746, 1466, 922, 1514, FONT_BOLD, 18, "#047857", "Facile"),
      ...boxText(1080, 746, 1514, 922, 1560, FONT_BOLD, 18, "#047857", "12j"),
    ],
  },
  {
    file: "screenshot-06-study-groups.png",
    tag: "MINDORA · COMMUNAUTÉ",
    title: "Révise ensemble, progresse plus vite",
    subtitle: "Groupes d'étude par matière, duels et messages",
    dark: false,
    activeTab: 4,
    draw: [
      // Active Group Card
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2", "-draw", "roundrectangle 158,438 922,616 20,20", "-stroke", "none",
      "-fill", "#4F46E5", "-draw", "roundrectangle 186,466 258,538 18,18",
      ...boxText(1080, 186, 466, 258, 538, FONT_BOLD, 25, "#FFFFFF", "BC"),
      "-font", FONT_BOLD, "-pointsize", "21", "-fill", "#0F172A", "-annotate", "+280+466", "BAC Série C · Yaoundé",
      "-font", FONT_REG, "-pointsize", "17", "-fill", "#64748B", "-annotate", "+280+504", "Mathématiques & Physique · 42 membres en ligne",
      "-fill", "#ECFDF5", "-draw", "roundrectangle 280,548 462,590 10,10",
      ...boxText(1080, 280, 548, 462, 590, FONT_BOLD, 15, "#047857", "Salon Officiel ✓"),
      // Chat Thread Container
      "-fill", "#FFFFFF", "-stroke", "#E2E8F0", "-strokewidth", "2", "-draw", "roundrectangle 158,642 922,1586 22,22", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "17", "-fill", "#4F46E5", "-annotate", "+190+668", "Amina K. (Lycée Leclerc)",
      "-fill", "#F1F5F9", "-draw", "roundrectangle 190,702 770,842 18,18",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#0F172A",
      "-annotate", "+216+722", "Quelqu'un a fait l'exercice 3 de",
      "-annotate", "+216+756", "l'annale BAC C 2023 sur les suites ?",
      "-font", FONT_REG, "-pointsize", "15", "-fill", "#64748B", "-annotate", "+216+802", "18:14",
      // My Reply
      "-fill", "#4F46E5", "-draw", "roundrectangle 280,874 890,1028 18,18",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#FFFFFF",
      "-annotate", "+310+896", "Oui ! Par récurrence : vérifie u₀ ≥ 1 puis",
      "-annotate", "+310+932", "utilise la croissance de f(x) sur [1, +∞[.",
      "-font", FONT_REG, "-pointsize", "15", "-fill", "#C7D2FE", "-annotate", "+310+982", "Moi · 18:16 ✓✓",
      // Peer Reply + Shared Paper
      "-font", FONT_BOLD, "-pointsize", "17", "-fill", "#059669", "-annotate", "+190+1058", "Junior M. (Buea)",
      "-fill", "#F1F5F9", "-draw", "roundrectangle 190,1092 830,1298 18,18",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#0F172A", "-annotate", "+216+1112", "Merci ! Je viens d'ajouter ma fiche PDF :",
      "-fill", "#FFFFFF", "-stroke", "#C7D2FE", "-strokewidth", "2", "-draw", "roundrectangle 216,1162 800,1274 14,14", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "17", "-fill", "#4F46E5", "-annotate", "+240+1182", "Fiche_Suites_Recurrence.pdf",
      "-font", FONT_REG, "-pointsize", "15", "-fill", "#64748B", "-annotate", "+240+1224", "Document vérifié · 3 pages",
      // Duel Banner inside chat
      "-fill", "#FEF3C7", "-draw", "roundrectangle 190,1330 890,1438 18,18",
      "-font", FONT_BOLD, "-pointsize", "19", "-fill", "#92400E", "-annotate", "+220+1350", "⚔ Duel Quiz : Amina vs Samuel",
      "-font", FONT_REG, "-pointsize", "16", "-fill", "#B45309", "-annotate", "+220+1390", "10 questions de Maths · Score : 90 vs 80",
      // Chat input
      "-fill", "#F8FAFC", "-stroke", "#CBD5E1", "-strokewidth", "2", "-draw", "roundrectangle 190,1478 890,1554 16,16", "-stroke", "none",
      "-font", FONT_REG, "-pointsize", "18", "-fill", "#94A3B8", "-annotate", `+216+${centerY(1478, 1554, 18)}`, "Écrire un message au groupe...",
    ],
  },
  {
    file: "screenshot-07-progress.png",
    tag: "MINDORA · PROGRESSION & BADGES",
    title: "Suis ton évolution en temps réel",
    subtitle: "Heatmap d'étude, maîtrise par matière et succès SVG",
    dark: true,
    activeTab: 4,
    draw: [
      // Streak + XP Card
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2", "-draw", "roundrectangle 158,438 922,626 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "40", "-fill", "#FBBF24", "-annotate", "+196+470", "14 jours",
      "-font", FONT_REG, "-pointsize", "19", "-fill", "#94A3B8", "-annotate", "+196+542", "Série d'étude active sans interruption",
      "-fill", "#1E2433", "-draw", "roundrectangle 646,474 892,590 18,18",
      ...boxText(1080, 646, 480, 892, 546, FONT_MONO, 28, "#818CF8", "1 420 XP"),
      ...boxText(1080, 646, 540, 892, 582, FONT_REG, 15, "#CBD5E1", "Top 5% Terminale C"),
      // Activity Heatmap Card (4 weeks x 7 days)
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2", "-draw", "roundrectangle 158,654 922,996 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "20", "-fill", "#FFFFFF", "-annotate", "+190+678", "Régularité des 28 derniers jours",
      ...(() => {
        const squares = [];
        const shades = ["#1E293B", "#065F46", "#059669", "#10B981", "#34D399"];
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 7; c++) {
            const lvl = (r * 3 + c * 2 + 1) % 5;
            const x = 198 + c * 98;
            const y = 732 + r * 58;
            squares.push("-fill", shades[lvl], "-draw", `roundrectangle ${x},${y} ${x + 76},${y + 44} 10,10`);
          }
        }
        return squares;
      })(),
      // Subject Readiness Bars
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2", "-draw", "roundrectangle 158,1024 922,1356 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "20", "-fill", "#FFFFFF", "-annotate", "+190+1048", "Maîtrise par matière",
      "-font", FONT_BOLD, "-pointsize", "18", "-fill", "#E2E8F0",
      "-annotate", "+190+1102", "Mathématiques", "-annotate", "+836+1102", "84%",
      "-annotate", "+190+1188", "Physique", "-annotate", "+836+1188", "76%",
      "-annotate", "+190+1274", "Chimie", "-annotate", "+836+1274", "71%",
      "-fill", "#1E293B",
      "-draw", "roundrectangle 190,1144 890,1164 8,8",
      "-draw", "roundrectangle 190,1230 890,1250 8,8",
      "-draw", "roundrectangle 190,1316 890,1336 8,8",
      "-fill", "#818CF8", "-draw", "roundrectangle 190,1144 778,1164 8,8",
      "-fill", "#34D399", "-draw", "roundrectangle 190,1230 722,1250 8,8",
      "-fill", "#FBBF24", "-draw", "roundrectangle 190,1316 686,1336 8,8",
      // Achievements grid preview with geometric emblems inside circles
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2", "-draw", "roundrectangle 158,1384 922,1712 24,24", "-stroke", "none",
      "-font", FONT_BOLD, "-pointsize", "20", "-fill", "#FFFFFF", "-annotate", "+190+1408", "Succès débloqués · 6/12",
      "-fill", "#1E2433",
      "-draw", "roundrectangle 190,1460 416,1680 18,18",
      "-draw", "roundrectangle 432,1460 658,1680 18,18",
      "-draw", "roundrectangle 674,1460 890,1680 18,18",
      "-fill", "#4F46E5", "-draw", "circle 303,1542 303,1586",
      "-fill", "#F59E0B", "-draw", "circle 545,1542 545,1586",
      "-fill", "#10B981", "-draw", "circle 782,1542 782,1586",
      // Crisp geometric symbols inside badge circles
      ...boxText(1080, 259, 1498, 347, 1586, FONT_BOLD, 30, "#FFFFFF", "✓"),
      ...boxText(1080, 501, 1498, 589, 1586, FONT_BOLD, 28, "#FFFFFF", "7j"),
      ...boxText(1080, 738, 1498, 826, 1586, FONT_BOLD, 28, "#FFFFFF", "#1"),
      ...boxText(1080, 190, 1608, 416, 1658, FONT_BOLD, 17, "#FFFFFF", "Premier Pas"),
      ...boxText(1080, 432, 1608, 658, 1658, FONT_BOLD, 17, "#FFFFFF", "Série 7 jours"),
      ...boxText(1080, 674, 1608, 890, 1658, FONT_BOLD, 17, "#FFFFFF", "Major Promo"),
    ],
  },
  {
    file: "screenshot-08-onboarding.png",
    tag: "MINDORA · BIENVENUE",
    title: "Prêt pour ton examen en 2 min",
    subtitle: "Personnalise ton niveau, ta série et ton objectif",
    dark: true,
    showBottomNav: false,
    draw: [
      // Onboarding Hero Gradient Card
      "-fill", "#312E81", "-draw", "roundrectangle 158,452 922,824 28,28",
      "-fill", "#4F46E5", "-draw", "circle 540,564 540,624",
      ...boxText(1080, 480, 504, 600, 624, FONT_BOLD, 48, "#FFFFFF", "M"),
      ...boxText(1080, 158, 650, 922, 706, FONT_BOLD, 33, "#FFFFFF", "Bienvenue sur MINDORA"),
      ...boxText(1080, 158, 712, 922, 750, FONT_REG, 20, "#E0E7FF", "GCE O/A-Level · BEPC · Probatoire · BAC · BTS"),
      ...boxText(1080, 158, 754, 922, 794, FONT_REG, 19, "#C7D2FE", "Cameroun & Afrique francophone / anglophone"),
      // 3 Benefit cards
      "-fill", "#131824", "-stroke", "#2D3748", "-strokewidth", "2",
      "-draw", "roundrectangle 158,862 922,1040 20,20",
      "-draw", "roundrectangle 158,1068 922,1246 20,20",
      "-draw", "roundrectangle 158,1274 922,1452 20,20",
      "-stroke", "none",
      "-fill", "#4F46E5", "-draw", "roundrectangle 190,916 254,980 16,16",
      "-fill", "#10B981", "-draw", "roundrectangle 190,1122 254,1186 16,16",
      "-fill", "#F59E0B", "-draw", "roundrectangle 190,1328 254,1392 16,16",
      ...boxText(1080, 190, 916, 254, 980, FONT_BOLD, 22, "#FFFFFF", "IA"),
      ...boxText(1080, 190, 1122, 254, 1186, FONT_BOLD, 22, "#FFFFFF", "✓"),
      ...boxText(1080, 190, 1328, 254, 1392, FONT_BOLD, 22, "#FFFFFF", "30j"),
      "-font", FONT_BOLD, "-pointsize", "22", "-fill", "#FFFFFF",
      "-annotate", "+280+904", "Tuteur IA bilingue FR / EN",
      "-annotate", "+280+1110", "Annales officielles & Mock Exams",
      "-annotate", "+280+1316", "Planning de révision adaptatif",
      "-font", FONT_REG, "-pointsize", "18", "-fill", "#94A3B8",
      "-annotate", "+280+950", "Réponses claires et photos d'exercices résolues",
      "-annotate", "+280+1156", "Sujets corrigés + flashcards SM-2 automatiques",
      "-annotate", "+280+1362", "Séances quotidiennes calibrées sur ta date d'examen",
      // Primary & Secondary CTAs
      "-fill", "#818CF8", "-draw", "roundrectangle 158,1540 922,1634 20,20",
      "-fill", "#131824", "-stroke", "#334155", "-strokewidth", "2", "-draw", "roundrectangle 158,1662 922,1750 20,20", "-stroke", "none",
      ...boxText(1080, 158, 1540, 922, 1634, FONT_BOLD, 23, "#0A0E1A", "Commencer gratuitement"),
      ...boxText(1080, 158, 1662, 922, 1750, FONT_BOLD, 21, "#E2E8F0", "J'ai déjà un compte MINDORA"),
    ],
  },
];

function generateScreenshots() {
  const created = [];
  for (const shot of SCREENSHOTS) {
    const baseArgs = buildPhoneScreenBase(shot);
    const outPath = path.join(SCREENSHOTS_DIR, shot.file);
    runConvert([...baseArgs, ...shot.draw, "-strip", outPath]);
    created.push(outPath);
  }
  return created;
}

const iconFile = generateIcon512();
const featureFile = generateFeatureGraphic1024x500();
const shotFiles = generateScreenshots();

console.log(
  JSON.stringify(
    {
      iconFile,
      featureFile,
      screenshotsCount: shotFiles.length,
      shotFiles,
    },
    null,
    2
  )
);
