import { Preferences } from "@capacitor/preferences";

const ACCESS_KEY = "mindora_access_token";
const REFRESH_KEY = "mindora_refresh_token";
const ONBOARDING_SLIDES_KEY = "onboarding_done";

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
        localStorage.setItem(ACCESS_KEY, access);
      }
    }
    if (!refresh) {
      const res = await Preferences.get({ key: REFRESH_KEY });
      if (res?.value) {
        refresh = res.value;
        localStorage.setItem(REFRESH_KEY, refresh);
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

export async function getWelcomeOnboardingDone(): Promise<boolean> {
  try {
    const res = await Preferences.get({ key: ONBOARDING_SLIDES_KEY });
    if (res?.value === "true") return true;
  } catch {
    // Fallback
  }
  try {
    return localStorage.getItem(ONBOARDING_SLIDES_KEY) === "true";
  } catch {
    return false;
  }
}

export async function setWelcomeOnboardingDone(done: boolean = true): Promise<void> {
  const val = done ? "true" : "false";
  try {
    localStorage.setItem(ONBOARDING_SLIDES_KEY, val);
  } catch {
    // Ignore
  }
  try {
    await Preferences.set({ key: ONBOARDING_SLIDES_KEY, value: val });
  } catch {
    // Ignore
  }
}
