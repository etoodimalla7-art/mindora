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

export function getNativePlatform(): "android" | "ios" | "web" {
  if (!isCapacitorNative()) return "web";
  try {
    const plat = typeof Capacitor?.getPlatform === "function" ? Capacitor.getPlatform() : "android";
    if (plat === "ios") return "ios";
    if (plat === "android") return "android";
    return "web";
  } catch {
    return "android";
  }
}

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
 * Checks safely whether native push is ready BEFORE invoking @capacitor/push-notifications.
 * - Android: verifies google-services.json via MindoraRuntime (avoids fatal Java IllegalStateException).
 * - iOS: uses APNs directly when the PushNotifications plugin is available.
 */
export function isFirebasePushAvailable(): Promise<boolean> {
  if (!isCapacitorNative()) {
    return Promise.resolve(typeof Notification !== "undefined");
  }
  if (!isPluginAvailable("PushNotifications")) {
    return Promise.resolve(false);
  }
  if (getNativePlatform() === "ios") {
    return Promise.resolve(true);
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
