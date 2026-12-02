import * as Sentry from "@sentry/node";
import type { Express, NextFunction, Request, Response } from "express";

let sentryEnabled = false;

export function initSentry(): boolean {
  const dsn = (process.env.SENTRY_DSN || "").trim();
  if (!dsn) {
    console.info("[Sentry] SENTRY_DSN non configuré — erreurs backend loggées en console.");
    sentryEnabled = false;
    return false;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || "development",
    tracesSampleRate: 0.1,
  });
  sentryEnabled = true;
  console.info(`[Sentry] Backend error monitoring initialized (${process.env.NODE_ENV || "development"}).`);
  return true;
}

export function isSentryEnabled(): boolean {
  return sentryEnabled;
}

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  const errObj = error instanceof Error ? error : new Error(String(error));
  if (sentryEnabled) {
    Sentry.captureException(errObj, { extra: context });
  } else {
    console.error("[Sentry mock]", errObj.message, context || {});
  }
}

export function attachSentryErrorHandler(app: Express): void {
  if (sentryEnabled) {
    Sentry.setupExpressErrorHandler(app);
  }
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    captureException(err, {
      method: req.method,
      path: req.path,
      query: req.query,
    });
    if (res.headersSent) return;
    res.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  });
}
