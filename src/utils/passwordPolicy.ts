import { AppLanguage } from "../types/mindora";

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  level: "weak" | "fair" | "good" | "strong";
  isValid: boolean;
  rules: {
    minLength: boolean;
    hasLower: boolean;
    hasUpper: boolean;
    hasDigit: boolean;
    hasSpecial: boolean;
    withinMaxLength: boolean;
  };
}

export function evaluatePasswordStrength(rawPassword: string): PasswordStrengthResult {
  const password = String(rawPassword || "");
  const minLength = password.length >= 8;
  const withinMaxLength = password.length <= 128;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const isValid =
    minLength && withinMaxLength && hasLower && hasUpper && hasDigit && password.trim().length > 0;

  let rawScore = 0;
  if (minLength) rawScore += 1;
  if (hasLower && hasUpper) rawScore += 1;
  if (hasDigit) rawScore += 1;
  if (hasSpecial || password.length >= 12) rawScore += 1;

  const score = Math.max(0, Math.min(4, rawScore)) as 0 | 1 | 2 | 3 | 4;
  const level: PasswordStrengthResult["level"] =
    !isValid || score <= 1
      ? "weak"
      : score === 2
        ? "fair"
        : score === 3
          ? "good"
          : "strong";

  return {
    score,
    level,
    isValid,
    rules: {
      minLength,
      hasLower,
      hasUpper,
      hasDigit,
      hasSpecial,
      withinMaxLength,
    },
  };
}

export function getPasswordPolicyError(
  password: string,
  language: AppLanguage = AppLanguage.EN
): string | null {
  const res = evaluatePasswordStrength(password);
  if (res.isValid) return null;
  const isFr = language === AppLanguage.FR;
  if (!res.rules.minLength) {
    return isFr
      ? "Le mot de passe doit contenir au moins 8 caractères."
      : "Password must be at least 8 characters long.";
  }
  if (!res.rules.withinMaxLength) {
    return isFr
      ? "Le mot de passe ne doit pas dépasser 128 caractères."
      : "Password cannot exceed 128 characters.";
  }
  if (!res.rules.hasUpper || !res.rules.hasLower || !res.rules.hasDigit) {
    return isFr
      ? "Le mot de passe doit inclure au moins une majuscule, une minuscule et un chiffre."
      : "Password must include at least one uppercase letter, one lowercase letter, and one number.";
  }
  return isFr
    ? "Mot de passe invalide selon la politique de sécurité."
    : "Password does not meet security requirements.";
}
