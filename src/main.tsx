import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import App from "./App";
import "./index.css";
import { initAnalytics } from "./utils/analytics";
import { bootstrapCapacitorBeforeMount } from "./utils/authStorage";
import {
  initSentry,
  installGlobalErrorHandlers,
  MindoraErrorBoundary,
  recordDiagnosticBreadcrumb,
  syncNativeCrashLog,
} from "./utils/sentry";

recordDiagnosticBreadcrumb("boot_init");
initSentry();
installGlobalErrorHandlers();
try {
  initAnalytics();
} catch (err) {
  recordDiagnosticBreadcrumb("analytics_init_error", String(err));
}

async function mountApp() {
  try {
    await bootstrapCapacitorBeforeMount();
    recordDiagnosticBreadcrumb("boot_storage_ready");
    await syncNativeCrashLog().catch(() => null);
  } catch {
    // Never block app mount if native plugin hydration throws
  }

  recordDiagnosticBreadcrumb("boot_render_root");
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <MindoraErrorBoundary>
        <App />
      </MindoraErrorBoundary>
    </React.StrictMode>
  );
}

mountApp();
