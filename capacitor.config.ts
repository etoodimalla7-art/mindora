import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mindora.app",
  appName: "MINDORA",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
