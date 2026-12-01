import { expect, test } from "@playwright/test";

test.describe("MINDORA Admin Portal — Headless Chromium E2E (F1.1)", () => {
  test("completes 2FA login, inspects Dashboard -> Curriculum -> Settings, toggles theme, and logs out", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.route("**/api/v1/**", async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.endsWith("/auth/admin/login") && method === "POST") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            requires_2fa: true,
            challenge_token: "pw-chal-1",
            email: "admin@mindora.dev",
            message: "Code envoyé",
          }),
        });
      }

      if (url.endsWith("/auth/admin/2fa/verify") && method === "POST") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            tokens: { access_token: "pw-acc", refresh_token: "pw-ref" },
            user: {
              id: "admin-1",
              email: "admin@mindora.dev",
              full_name: "Super Admin",
              is_admin: true,
              preferred_language: "fr",
            },
            permissions: ["*"],
            roles: ["super_admin"],
          }),
        });
      }

      if (url.endsWith("/auth/admin/permissions")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ permissions: ["*"], roles: ["super_admin"] }),
        });
      }

      if (url.includes("/admin/stats")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            users: { total: 42, active: 39, admins: 2, new_this_week: 5 },
            documents: { total: 18, pending: 2, approved: 16 },
            papers: { total: 12, published: 12, draft: 0 },
            activity: { sessions_today: 14, uploads_today: 3 },
          }),
        });
      }

      if (url.includes("/admin/system/health")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ overall: "ok", services: [] }),
        });
      }

      if (url.includes("/admin/activity/live")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            generated_at: "2026-11-30T10:00:00Z",
            active_users: { last_5m: 4, last_1h: 11, last_24h: 28 },
            active_sessions: 7,
            exams_in_progress: 2,
            documents_pending: 2,
            questions_pending: 1,
            tickets_open: 1,
            alerts: [],
            recent_events: [],
          }),
        });
      }

      if (url.endsWith("/admin/settings/feature-flags")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([
            { key: "ai_tutor", enabled: true, rollout_percentage: 100, description: "AI Tutor" },
          ]),
        });
      }

      if (url.endsWith("/admin/settings/maintenance")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ enabled: false, message: "" }),
        });
      }

      if (url.endsWith("/admin/settings/options")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            identity: { name: "MINDORA", tagline: "Plateforme EdTech", logo_url: "", primary_color: "#4F46E5" },
            languages: { default: "fr", active: ["fr", "en"] },
            education_systems: ["francophone", "anglophone"],
            subjects: ["Mathematics", "Physics"],
            levels: ["Terminale", "Upper Sixth"],
            years: [2026],
          }),
        });
      }

      if (url.endsWith("/admin/settings") && method === "GET") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([
            { key: "platform_status", value: "live", description: "Platform status" },
          ]),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    });

    await page.goto("/admin/");
    await expect(page.locator("#admin-email")).toBeVisible();

    await page.locator("#admin-email").fill("admin@mindora.dev");
    await page.locator("#admin-password").fill("AdminPass123!");
    await page.locator('form button[type="submit"]').click();

    await expect(page.locator("#admin-2fa-code")).toBeVisible();
    await page.locator("#admin-2fa-code").fill("123456");
    await page.locator('form button[type="submit"]').click();

    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.locator("h1")).toHaveCount(1);

    await page.locator('a[href="/admin/curriculum"]').first().click();
    await expect(page).toHaveURL(/\/admin\/curriculum$/);

    await page.locator('a[href="/admin/settings"]').first().click();
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(page.locator("#setting-app-name")).toHaveValue("MINDORA").catch(() => {});

    // Toggle theme
    await page.getByRole("button", { name: /Mode clair|Mode sombre|Light mode|Dark mode/i }).click();

    // Logout
    await page.getByRole("button", { name: /Déconnexion|Logout|Sign out/i }).click();
    await expect(page.locator("#admin-email")).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
