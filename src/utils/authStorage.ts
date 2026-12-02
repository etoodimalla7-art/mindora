const ACCESS_KEY = "mindora_access_token";
const REFRESH_KEY = "mindora_refresh_token";

interface CapacitorPreferencesPlugin {
  get: (opts: { key: string }) => Promise<{ value: string | null }>;
  set: (opts: { key: string; value: string }) => Promise<void>;
  remove: (opts: { key: string }) => Promise<void>;
}

function getCapacitorPreferences(): CapacitorPreferencesPlugin | null {
  try {
    const cap = (window as unknown as {
      Capacitor?: { Plugins?: { Preferences?: CapacitorPreferencesPlugin } };
    })?.Capacitor;
    return cap?.Plugins?.Preferences || null;
  } catch {
    return null;
  }
}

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
  const prefs = getCapacitorPreferences();
  if (prefs) {
    try {
      if (!access) {
        const res = await prefs.get({ key: ACCESS_KEY });
        if (res?.value) {
          access = res.value;
          localStorage.setItem(ACCESS_KEY, access);
        }
      }
      if (!refresh) {
        const res = await prefs.get({ key: REFRESH_KEY });
        if (res?.value) {
          refresh = res.value;
          localStorage.setItem(REFRESH_KEY, refresh);
        }
      }
    } catch {
      // Non-fatal fallback to localStorage
    }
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
    // Ignore storage quota / private mode issues
  }
  const prefs = getCapacitorPreferences();
  if (prefs) {
    try {
      if (accessToken) await prefs.set({ key: ACCESS_KEY, value: accessToken });
      if (refreshToken) await prefs.set({ key: REFRESH_KEY, value: refreshToken });
    } catch {
      // Ignore native Preferences errors
    }
  }
}

export async function clearAuthTokens(): Promise<void> {
  try {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // Ignore
  }
  const prefs = getCapacitorPreferences();
  if (prefs) {
    try {
      await prefs.remove({ key: ACCESS_KEY });
      await prefs.remove({ key: REFRESH_KEY });
    } catch {
      // Ignore
    }
  }
}
