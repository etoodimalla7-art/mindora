import confetti from "canvas-confetti";

export function triggerHaptic(pattern: number | number[] = 15): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported browsers
  }
}

export function triggerConfetti(): void {
  try {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.65 },
      colors: ["#4f46e5", "#f59e0b", "#10b981", "#818cf8"],
    });
  } catch {
    // Ignore in headless/non-DOM tests
  }
}
