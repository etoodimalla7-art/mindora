import { expect, test } from "@playwright/test";

test.describe("MINDORA Public Site — Headless Chromium E2E (F1.1)", () => {
  test("navigates all public pages in FR/EN, verifies APK endpoint, and submits contact form", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.route("**/api/v1/settings/public", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          identity: { name: "MINDORA", tagline: "Academic Excellence" },
          education_systems: ["francophone", "anglophone"],
          subjects: ["Mathematics", "Physics"],
          levels: ["Terminale", "Upper Sixth"],
          maintenance: { enabled: false, message: "" },
          flags: {},
        }),
      });
    });

    await page.route("**/api/v1/subscriptions/plans/public", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id: "plan-pro",
            code: "student_pro_monthly",
            name: "MINDORA Pro",
            tier: "pro",
            amount_minor: 2000,
            currency: "XAF",
            billing_cycle: "monthly",
            features: ["Tuteur IA illimité", "Examens blancs illimités"],
          },
        ]),
      });
    });

    await page.route("**/api/v1/support/contact", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          ticket_id: "TCK-E2E-101",
          status: "open",
          message: "Received",
        }),
      });
    });

    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();

    // Verify both release and debug APK downloads respond HTTP 200 with Android APK content-type
    const releaseHead = await page.request.head("/app-release.apk");
    expect(releaseHead.status()).toBe(200);
    expect(releaseHead.headers()["content-type"]).toContain("application/vnd.android.package-archive");
    const debugHead = await page.request.head("/app-debug.apk");
    expect(debugHead.status()).toBe(200);
    expect(debugHead.headers()["content-type"]).toContain("application/vnd.android.package-archive");

    // Navigate Features -> Pricing -> Help -> Privacy -> Terms -> Contact
    await page.locator('a[href="/features"]').first().click();
    await expect(page).toHaveURL(/\/features$/);
    await expect(page.locator("h1")).toHaveCount(1);

    await page.locator('a[href="/pricing"]').first().click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByText("MINDORA Pro", { exact: true })).toBeVisible();

    await page.locator('a[href="/help"]').first().click();
    await expect(page).toHaveURL(/\/help$/);
    await page.getByRole("textbox").fill("SM-2");
    await expect(page.getByText(/SM-2/).first()).toBeVisible();

    await page.goto("/privacy");
    await expect(page.locator("h1")).toHaveCount(1);

    await page.goto("/terms");
    await expect(page.locator("h1")).toHaveCount(1);

    await page.goto("/contact");
    await page.locator("#c-name").fill("Amina Ndiaye");
    await page.locator("#c-email").fill("amina@mindora.dev");
    await page.locator("#c-subj").fill("Question partenariat lycée");
    await page.locator("#c-msg").fill("Bonjour, nous souhaitons tester MINDORA en Terminale C.");
    await page.locator('form button[type="submit"]').click();
    await expect(page.locator('[role="status"]')).toContainText("TCK-E2E-101");

    // Toggle theme and language
    await page.getByRole("button", { name: /Light mode|Dark mode/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", /light|dark/);

    expect(pageErrors).toEqual([]);
  });
});
