import { Preferences } from "@capacitor/preferences";

const ACCESS_KEY = "mindora_access_token";
const REFRESH_KEY = "mindora_refresh_token";
const HAS_SEEN_ONBOARDING_KEY = "has_seen_onboarding";
const LEGACY_ONBOARDING_KEY = "onboarding_done";

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export async function hydrateTokensFromNative(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
}> {
  let access = getAccessToken();
  let refresh = getRefreshToken();
  try {
    if (!access) {
      const res = await Preferences.get({ key: ACCESS_KEY });
      if (res?.value) {
        access = res.value;
        try {
          localStorage.setItem(ACCESS_KEY, access);
        } catch {
          // Ignore storage quota issues
        }
      }
    }
    if (!refresh) {
      const res = await Preferences.get({ key: REFRESH_KEY });
      if (res?.value) {
        refresh = res.value;
        try {
          localStorage.setItem(REFRESH_KEY, refresh);
        } catch {
          // Ignore storage quota issues
        }
      }
    }
  } catch {
    // Fallback gracefully to localStorage
  }
  return { accessToken: access, refreshToken: refresh };
}

export async function persistAuthTokens(
  accessToken?: string | null,
  refreshToken?: string | null
): Promise<void> {
  try {
    if (accessToken) {
      localStorage.setItem(ACCESS_KEY, accessToken);
    }
    if (refreshToken) {
      localStorage.setItem(REFRESH_KEY, refreshToken);
    }
  } catch {
    // Ignore storage quota issues
  }
  try {
    if (accessToken) await Preferences.set({ key: ACCESS_KEY, value: accessToken });
    if (refreshToken) await Preferences.set({ key: REFRESH_KEY, value: refreshToken });
  } catch {
    // Ignore native Preferences errors
  }
}

export async function clearAuthTokens(): Promise<void> {
  try {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // Ignore
  }
  try {
    await Preferences.remove({ key: ACCESS_KEY });
    await Preferences.remove({ key: REFRESH_KEY });
  } catch {
    // Ignore
  }
}

export function getWelcomeOnboardingDoneSync(): boolean {
  try {
    return (
      localStorage.getItem(HAS_SEEN_ONBOARDING_KEY) === "true" ||
      localStorage.getItem(LEGACY_ONBOARDING_KEY) === "true"
    );
  } catch {
    return false;
  }
}

export async function getWelcomeOnboardingDone(): Promise<boolean> {
  const localSync = getWelcomeOnboardingDoneSync();
  try {
    const [seenRes, legacyRes] = await Promise.all([
      Preferences.get({ key: HAS_SEEN_ONBOARDING_KEY }).catch(() => ({ value: null })),
      Preferences.get({ key: LEGACY_ONBOARDING_KEY }).catch(() => ({ value: null })),
    ]);
    const nativeSeen = seenRes?.value === "true" || legacyRes?.value === "true";
    if (localSync || nativeSeen) {
      if (!localSync) {
        try {
          localStorage.setItem(HAS_SEEN_ONBOARDING_KEY, "true");
          localStorage.setItem(LEGACY_ONBOARDING_KEY, "true");
        } catch {
          // Ignore quota issues
        }
      }
      if (seenRes?.value !== "true") {
        Preferences.set({ key: HAS_SEEN_ONBOARDING_KEY, value: "true" }).catch(() => {});
      }
      if (legacyRes?.value !== "true") {
        Preferences.set({ key: LEGACY_ONBOARDING_KEY, value: "true" }).catch(() => {});
      }
      return true;
    }
  } catch {
    // Fallback to localStorage
  }
  return localSync;
}

export async function setWelcomeOnboardingDone(done: boolean = true): Promise<void> {
  const val = done ? "true" : "false";
  try {
    localStorage.setItem(HAS_SEEN_ONBOARDING_KEY, val);
    localStorage.setItem(LEGACY_ONBOARDING_KEY, val);
  } catch {
    // Ignore
  }
  try {
    await Promise.all([
      Preferences.set({ key: HAS_SEEN_ONBOARDING_KEY, value: val }),
      Preferences.set({ key: LEGACY_ONBOARDING_KEY, value: val }),
    ]);
  } catch {
    // Ignore
  }
}

/**
 * Pre-initializes Capacitor Preferences (auth tokens + has_seen_onboarding) BEFORE React mounts
 * with a strict 1200ms ceiling so native storage is ready without ever delaying launch.
 */
export async function bootstrapCapacitorBeforeMount(): Promise<void> {
  await Promise.race([
    Promise.all([
      hydrateTokensFromNative().catch(() => null),
      getWelcomeOnboardingDone().catch(() => false),
    ]),
    new Promise<void>((resolve) => setTimeout(resolve, 1200)),
  ]).catch(() => {});
}
