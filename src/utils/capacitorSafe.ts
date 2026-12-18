import { Capacitor, registerPlugin } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { isCapacitorNative } from "./apiBase";

interface MindoraRuntimePlugin {
  getCapabilities(): Promise<{
    firebaseConfigured: boolean;
    lastNativeCrash?: string;
  }>;
  clearNativeCrash(): Promise<void>;
}

const MindoraRuntime = registerPlugin<MindoraRuntimePlugin>("MindoraRuntime");

let cachedFirebaseAvailablePromise: Promise<boolean> | null = null;
let splashHiddenOnce = false;

export function isPluginAvailable(name: string): boolean {
  try {
    return typeof Capacitor?.isPluginAvailable === "function"
      ? Capacitor.isPluginAvailable(name)
      : false;
  } catch {
    return false;
  }
}

export async function getAndroidRuntimeCapabilities(): Promise<{
  firebaseConfigured: boolean;
  lastNativeCrash?: string;
}> {
  if (!isCapacitorNative() || !isPluginAvailable("MindoraRuntime")) {
    return { firebaseConfigured: false };
  }
  try {
    return await Promise.race([
      MindoraRuntime.getCapabilities(),
      new Promise<{ firebaseConfigured: boolean }>((resolve) =>
        setTimeout(() => resolve({ firebaseConfigured: false }), 1200)
      ),
    ]);
  } catch {
    return { firebaseConfigured: false };
  }
}

export async function clearAndroidNativeCrash(): Promise<void> {
  if (!isCapacitorNative() || !isPluginAvailable("MindoraRuntime")) return;
  try {
    await MindoraRuntime.clearNativeCrash();
  } catch {
    // Ignore native clear error
  }
}

/**
 * Checks safely whether Firebase (google-services.json) is bundled into the Android APK
 * BEFORE invoking @capacitor/push-notifications (which throws a fatal Java IllegalStateException
 * if google-services.json is absent).
 */
export function isFirebasePushAvailable(): Promise<boolean> {
  if (!isCapacitorNative()) {
    return Promise.resolve(typeof Notification !== "undefined");
  }
  if (!isPluginAvailable("PushNotifications")) {
    return Promise.resolve(false);
  }
  if (!cachedFirebaseAvailablePromise) {
    cachedFirebaseAvailablePromise = getAndroidRuntimeCapabilities()
      .then((caps) => Boolean(caps.firebaseConfigured))
      .catch(() => false);
  }
  return cachedFirebaseAvailablePromise;
}

export async function safeHideSplashScreen(): Promise<void> {
  if (splashHiddenOnce || !isCapacitorNative() || !isPluginAvailable("SplashScreen")) {
    return;
  }
  splashHiddenOnce = true;
  try {
    await SplashScreen.hide({ fadeOutDuration: 250 });
  } catch {
    // Ignore if splash already dismissed
  }
}
