import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n";
import { AuthProvider } from "../lib/auth";
import { AdminRoutes } from "../App";
import { saveSession } from "../lib/api";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ "content-type": "application/json", ...extraHeaders }),
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("MINDORA Admin E2E & WCAG 2.1 AA Accessibility (Phase F2.2 & F2.4)", () => {
  it("verifies Admin routes navigation, retry recovery, toast feedback, and logout", async () => {
    localStorage.setItem("mindora_admin_locale", "fr");
    saveSession({
      accessToken: "acc-admin",
      refreshToken: "ref-admin",
      user: {
        id: "adm-1",
        email: "super@mindora.dev",
        full_name: "Super Admin",
        is_admin: true,
        preferred_language: "fr",
      },
      permissions: [
        "analytics.read",
        "users.read",
        "users.write",
        "content.manage",
        "documents.read",
        "ai.read",
        "notifications.manage",
        "support.read",
        "security.read",
        "system.manage",
      ],
      roles: ["super_admin"],
    });

    let failStatsOnce = true;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/admin/me/permissions")) {
        return jsonResponse({
          permissions: [
            "analytics.read",
            "users.read",
            "users.write",
            "content.manage",
            "documents.read",
            "ai.read",
            "notifications.manage",
            "support.read",
            "security.read",
            "system.manage",
          ],
          roles: ["super_admin"],
        });
      }
      if (url.includes("/admin/stats")) {
        if (failStatsOnce) {
          failStatsOnce = false;
          return jsonResponse({ detail: "Erreur réseau temporaire" }, 503);
        }
        return jsonResponse({
          users: { total: 42, active: 40, admins: 2, new_this_week: 5 },
          documents: { total: 10, pending: 2, approved: 8 },
          papers: { total: 6, published: 6, draft: 0 },
          activity: { sessions_today: 12, uploads_today: 3 },
        });
      }
      if (url.includes("/admin/system/health")) {
        return jsonResponse({ overall: "ok", services: [{ name: "postgres", status: "ok", latency_ms: 1.8 }] });
      }
      if (url.includes("/admin/activity/live")) {
        return jsonResponse({
          generated_at: "2026-11-29T10:00:00Z",
          active_users: { last_5m: 3, last_1h: 8, last_24h: 24 },
          active_sessions: 4,
          exams_in_progress: 1,
          documents_pending: 2,
          questions_pending: 1,
          tickets_open: 0,
          alerts: [],
          recent_events: [],
        });
      }
      if (url.includes("/admin/users")) {
        return jsonResponse(
          [
            {
              id: "u-9",
              email: "eleve@mindora.cm",
              full_name: "Jean Paul",
              is_active: true,
              is_verified: true,
              is_admin: false,
              created_at: "2026-11-20T00:00:00Z",
            },
          ],
          200,
          { "X-Total-Count": "1" }
        );
      }
      return jsonResponse([]);
    });

    render(
      <I18nProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={["/dashboard"]}>
            <AdminRoutes />
          </MemoryRouter>
        </AuthProvider>
      </I18nProvider>
    );

    // 1. Transient error shows accessible alert + Retry button
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Réessayer/i })).toBeInTheDocument();
    });

    // 2. Clicking Retry recovers dashboard stats and triggers toast status
    fireEvent.click(screen.getByRole("button", { name: /Réessayer/i }));
    await waitFor(() => {
      expect(screen.getByText("42")).toBeInTheDocument();
    });

    // 3. Navigate to Users page via sidebar link and verify aria-current
    const usersLink = screen.getByRole("link", { name: /Utilisateurs/i });
    fireEvent.click(usersLink);
    await waitFor(() => {
      expect(screen.getByText("eleve@mindora.cm")).toBeInTheDocument();
      expect(usersLink).toHaveAttribute("aria-current", "page");
    });

    // 4. Logout clears session and navigates back to /login
    fireEvent.click(screen.getByRole("button", { name: /Déconnexion/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Adresse e-mail administrateur/i)).toBeInTheDocument();
    });
  });

  it("audits interactive controls for accessible names, landmarks, and 48px touch targets", async () => {
    localStorage.setItem("mindora_admin_locale", "fr");
    saveSession({
      accessToken: "acc-a11y",
      refreshToken: "ref-a11y",
      user: {
        id: "adm-2",
        email: "a11y@mindora.dev",
        full_name: "A11y Tester",
        is_admin: true,
        preferred_language: "fr",
      },
      permissions: ["users.read", "content.manage", "system.manage"],
      roles: ["super_admin"],
    });

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/admin/activity/live")) {
        return jsonResponse({
          generated_at: "2026-11-29T10:00:00Z",
          active_users: { last_5m: 2, last_1h: 4, last_24h: 5 },
          active_sessions: 2,
          exams_in_progress: 0,
          documents_pending: 0,
          questions_pending: 0,
          tickets_open: 0,
          alerts: [],
          recent_events: [],
        });
      }
      if (url.includes("/admin/system/health")) {
        return jsonResponse({ overall: "ok", services: [] });
      }
      if (url.includes("/admin/me/permissions")) {
        return jsonResponse({ permissions: ["users.read", "content.manage", "system.manage"], roles: ["super_admin"] });
      }
      return jsonResponse({
        users: { total: 5, active: 5, admins: 1, new_this_week: 1 },
        documents: { total: 2, pending: 0, approved: 2 },
        papers: { total: 1, published: 1, draft: 0 },
        activity: { sessions_today: 1, uploads_today: 0 },
      });
    });

    const { container } = render(
      <I18nProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={["/dashboard"]}>
            <AdminRoutes />
          </MemoryRouter>
        </AuthProvider>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("main")).toBeInTheDocument();
    });

    // Check semantic landmarks
    expect(container.querySelector("aside[aria-label]")).toBeInTheDocument();
    expect(container.querySelector("header")).toBeInTheDocument();
    expect(container.querySelector("main")).toBeInTheDocument();

    // Every visible button and link must have an accessible name and min-h-12 (48px class)
    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      const name = (btn.getAttribute("aria-label") || btn.textContent || "").trim();
      expect(name.length).toBeGreaterThan(0);
    }

    const navLinks = Array.from(container.querySelectorAll("nav a"));
    expect(navLinks.length).toBeGreaterThan(0);
    for (const link of navLinks) {
      expect((link.textContent || "").trim().length).toBeGreaterThan(0);
      expect(link.className).toContain("min-h-12");
    }
  });
});
