import React from "react";

export interface AchievementBadgeSvgProps {
  code: string;
  unlocked?: boolean;
  className?: string;
}

/**
 * 12 Bespoke flat geometric brand SVGs (64x64 viewBox) for MINDORA achievements.
 * Zero emojis — crisp vector geometry adapted for light & dark mode.
 */
export const AchievementBadgeSvg: React.FC<AchievementBadgeSvgProps> = ({
  code,
  unlocked = true,
  className = "h-12 w-12",
}) => {
  const c1 = unlocked ? "#4F46E5" : "#64748B";
  const c2 = unlocked ? "#818CF8" : "#94A3B8";
  const accent = unlocked ? "#F59E0B" : "#CBD5E1";
  const emerald = unlocked ? "#10B981" : "#94A3B8";
  const bg = unlocked ? "#EEF2FF" : "#F1F5F9";
  const bgDark = unlocked ? "#1E1B4B" : "#1E293B";

  const renderGlyph = () => {
    switch (code) {
      case "first_step":
      case "ach-first-session":
        // Concentric Target Rings + Center Dart
        return (
          <>
            <circle cx="32" cy="32" r="21" fill={c2} opacity="0.22" />
            <circle cx="32" cy="32" r="15" stroke={c1} strokeWidth="3.5" fill="none" />
            <circle cx="32" cy="32" r="8" stroke={accent} strokeWidth="3" fill="none" />
            <circle cx="32" cy="32" r="3.5" fill={c1} />
          </>
        );
      case "momentum_builder":
      case "ach-5-sessions":
        // Geometric Open Book & Spark Bars
        return (
          <>
            <path d="M14 20C14 18 16 17 18 17H30V45H18C16 45 14 44 14 42V20Z" fill={c1} opacity="0.9" />
            <path d="M50 20C50 18 48 17 46 17H34V45H46C48 45 50 44 50 42V20Z" fill={c2} />
            <path d="M22 25H27M22 31H27M37 25H42M37 31H42" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="32" cy="14" r="3.5" fill={accent} />
          </>
        );
      case "streak_3":
      case "ach-streak-3":
        // Geometric Triple Flame
        return (
          <>
            <path
              d="M32 12C32 12 44 22 44 34C44 41.2 38.6 47 32 47C25.4 47 20 41.2 20 34C20 27 25 22 27 19C27 24 30 25 32 12Z"
              fill={accent}
            />
            <path
              d="M32 25C32 25 38 31 38 37C38 40.8 35.3 44 32 44C28.7 44 26 40.8 26 37C26 32.5 29.5 29 32 25Z"
              fill={unlocked ? "#FEF3C7" : "#E2E8F0"}
            />
          </>
        );
      case "streak_7":
      case "ach-streak-7":
        // Lightning Bolt Shield
        return (
          <>
            <path d="M32 11L49 18V33C49 42.5 41.5 49.8 32 53C22.5 49.8 15 42.5 15 33V18L32 11Z" fill={c1} opacity="0.2" />
            <path d="M35 15L22 34H31L28 49L42 29H33L35 15Z" fill={accent} stroke={c1} strokeWidth="1.5" strokeLinejoin="round" />
          </>
        );
      case "exam_pass":
      case "ach-exam-pass":
        // Mortarboard / Graduation Cap
        return (
          <>
            <polygon points="32,16 52,25 32,34 12,25" fill={c1} />
            <path d="M21 31V41C21 44 26 47 32 47C38 47 43 44 43 41V31L32 36L21 31Z" fill={c2} />
            <path d="M48 27V39" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="48" cy="40.5" r="2.5" fill={accent} />
          </>
        );
      case "exam_ace":
      case "ach-exam-ace":
        // Precision Trophy Chalice
        return (
          <>
            <path d="M21 16H43V27C43 33.5 38 38.5 32 38.5C26 38.5 21 33.5 21 27V16Z" fill={accent} />
            <path d="M21 19H15C15 25 17 29 21 29M43 19H49C49 25 47 29 43 29" stroke={c1} strokeWidth="3" fill="none" strokeLinecap="round" />
            <rect x="29.5" y="38.5" width="5" height="6.5" fill={c1} />
            <rect x="23" y="45" width="18" height="4.5" rx="2" fill={c1} />
          </>
        );
      case "sm2_adept":
      case "ach-flashcards-10":
        // Stacked Spaced-Repetition Cards
        return (
          <>
            <rect x="17" y="15" width="24" height="30" rx="4" transform="rotate(-8 29 30)" fill={c2} opacity="0.5" />
            <rect x="23" y="18" width="24" height="30" rx="4" fill={c1} />
            <path d="M29 28H41M29 34H37" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="43" cy="21" r="4" fill={emerald} />
          </>
        );
      case "knowledge_sharer":
      case "ach-contributor":
        // Document Node & Verified Check
        return (
          <>
            <path d="M20 14H36L45 23V48C45 49.7 43.7 51 42 51H20C18.3 51 17 49.7 17 48V17C17 15.3 18.3 14 20 14Z" fill={c1} />
            <polygon points="36,14 45,23 36,23" fill={c2} />
            <circle cx="38" cy="40" r="8" fill={emerald} />
            <path d="M34.5 40L37 42.5L42 37.5" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "community_joiner":
      case "ach-social-group":
        // Geometric Connected Trio
        return (
          <>
            <circle cx="32" cy="23" r="6" fill={c1} />
            <circle cx="20" cy="28" r="4.5" fill={c2} />
            <circle cx="44" cy="28" r="4.5" fill={c2} />
            <path d="M22 45C22 39 26.5 35 32 35C37.5 35 42 39 42 45" fill={c1} />
            <path d="M13 45C13 40.5 16 37.5 20 37.5" stroke={c2} strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M51 45C51 40.5 48 37.5 44 37.5" stroke={c2} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </>
        );
      case "direct_connect":
      case "ach-first-dm":
        // Dual Chat Bubbles
        return (
          <>
            <rect x="14" y="16" width="26" height="18" rx="6" fill={c1} />
            <polygon points="18,34 18,41 25,34" fill={c1} />
            <rect x="25" y="29" width="25" height="17" rx="6" fill={emerald} />
            <polygon points="45,46 45,52 39,46" fill={emerald} />
          </>
        );
      case "battle_challenger":
      case "ach-battle-complete":
        // Crossed Geometric Swords / Duel Hexagon
        return (
          <>
            <polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill={c1} opacity="0.16" />
            <path d="M21 43L43 21M43 21H36M43 21V28" stroke={c1} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M43 43L21 21M21 21H28M21 21V28" stroke={accent} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "battle_victor":
      case "ach-battle-victor":
        // Royal Crown Geometric
        return (
          <>
            <polygon points="14,42 18,21 26,31 32,17 38,31 46,21 50,42" fill={accent} />
            <rect x="15" y="44" width="34" height="5" rx="2.5" fill={c1} />
            <circle cx="32" cy="15" r="2.8" fill={c1} />
            <circle cx="17" cy="19" r="2.2" fill={c1} />
            <circle cx="47" cy="19" r="2.2" fill={c1} />
          </>
        );
      default:
        // Geometric Star Medal Fallback
        return (
          <>
            <circle cx="32" cy="32" r="18" fill={c1} opacity="0.2" />
            <polygon
              points="32,15 36.8,25.2 48,26.8 39.8,34.6 41.8,45.8 32,40.4 22.2,45.8 24.2,34.6 16,26.8 27.2,25.2"
              fill={accent}
              stroke={c1}
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0 select-none`}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        className="dark:hidden"
        fill={bg}
        stroke={unlocked ? "#C7D2FE" : "#E2E8F0"}
        strokeWidth="2"
      />
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        className="hidden dark:block"
        fill={bgDark}
        stroke={unlocked ? "#4338CA" : "#334155"}
        strokeWidth="2"
      />
      {renderGlyph()}
    </svg>
  );
};
