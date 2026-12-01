import confetti from "canvas-confetti";

const SOUND_PREF_KEY = "mindora_sound_enabled";

export function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    );
  } catch {
    return false;
  }
}

export function getSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return true;
    return raw === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage quota issues
  }
}

export function triggerHaptic(pattern: number | number[] = 10): void {
  try {
    if (prefersReducedMotion()) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported browsers
  }
}

export function playSuccessSound(): void {
  try {
    if (!getSoundEnabled() || prefersReducedMotion()) return;
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 bright chime
    const start = ctx.currentTime;

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start + index * 0.065);

      gain.gain.setValueAtTime(0.0001, start + index * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.075, start + index * 0.065 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.065 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + index * 0.065);
      osc.stop(start + index * 0.065 + 0.26);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore AudioContext restrictions in headless browsers
  }
}

export function triggerConfetti(intensity: "standard" | "grand" = "standard"): void {
  try {
    playSuccessSound();
    if (prefersReducedMotion()) return;

    const palette = ["#4f46e5", "#818cf8", "#f59e0b", "#fbbf24", "#10b981"];

    // Primary center burst (100 particles)
    confetti({
      particleCount: intensity === "grand" ? 110 : 90,
      spread: 85,
      origin: { y: 0.62 },
      colors: palette,
    });

    // Follow-up side cannon bursts over 2-2.5s (total 160-200 particles)
    window.setTimeout(() => {
      try {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 60,
          origin: { x: 0.12, y: 0.68 },
          colors: palette,
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 60,
          origin: { x: 0.88, y: 0.68 },
          colors: palette,
        });
      } catch {
        // Ignore teardown issues
      }
    }, 280);

    if (intensity === "grand") {
      window.setTimeout(() => {
        try {
          confetti({
            particleCount: 40,
            spread: 110,
            startVelocity: 28,
            origin: { y: 0.45 },
            colors: palette,
          });
        } catch {
          // Ignore teardown issues
        }
      }, 950);
    }
  } catch {
    // Ignore in headless/non-DOM tests
  }
}
