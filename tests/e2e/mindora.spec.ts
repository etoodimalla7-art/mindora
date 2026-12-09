import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

function extractLatestOtp(email: string): string {
  const mailLog = path.resolve(process.cwd(), ".data/dev-mail.log");
  const raw = fs.readFileSync(mailLog, "utf8");
  const lines = raw.trim().split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].includes(`TO=${email}`)) {
      const m = /(?:est\s*:|is:)\s*(\d{6})/.exec(lines[i]);
      if (m) return m[1];
    }
  }
  throw new Error(`OTP not found for ${email}`);
}

test.describe("MINDORA Play Store & Responsive E2E", () => {
  test("Public landing renders cleanly without horizontal overflow", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 15_000 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
  });

  test("Full flow: Auth, Flashcards modes, Offline Canvas PDF Past Papers, Mock Exam & Free Beta v1", async ({
    page,
  }) => {
    const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const email = `pw.${stamp}@mindora.test`;
    const password = "MindoraPW#2026";

    // Register & verify account using page.request so cookie jar stays bound to `page`
    const reg = await page.request.post("/api/auth/register", {
      data: {
        name: "Kofi Mensah",
        email,
        phone: "+237677001122",
        password,
        language: "FR",
      },
    });
    expect(reg.status()).toBe(201);

    const otp = extractLatestOtp(email);
    const verify = await page.request.post("/api/auth/verify-otp", {
      data: { email, code: otp },
    });
    expect(verify.status()).toBe(200);

    const patchRes = await page.request.patch("/api/users/me", {
      data: {
        country: "Cameroon",
        educationSystem: "Francophone",
        level: "Terminale C",
        specialty: "Sciences",
        subjects: ["Mathématiques", "Physique"],
        onboardingCompleted: true,
      },
    });
    expect(patchRes.status()).toBe(200);

    // Bypass welcome slides & enter authenticated SPA workspace
    await page.addInitScript(() => {
      localStorage.setItem("mindora_welcome_done_v1", "true");
    });
    await page.goto("/#/home", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Kofi", { exact: false }).first()).toBeVisible({ timeout: 15_000 });

    // 1. Offline PDF Past Paper flow (zero iframe, renders Canvas)
    await page.goto("/#/past-papers");
    const offlineBtn = page.getByRole("button", { name: /^Enregistrer$|^Offline$/i }).first();
    await expect(offlineBtn).toBeVisible({ timeout: 10_000 });
    await offlineBtn.click();
    await expect(page.getByText(/Hors ligne \(\d+ KB\)|Saved \(\d+ KB\)/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^Ouvrir$|^Open$/i }).first().click();
    await page.getByRole("button", { name: /Lecteur PDF hors-ligne|Offline PDF Viewer/i }).click();
    const canvas = page.locator("canvas[aria-label]").first();
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    const iframeCount = await page.locator("iframe").count();
    expect(iframeCount).toBe(0);
    await page.getByRole("button", { name: /Fermer|Close/i }).first().click();

    // 2. Interactive Flashcards (Create deck + card + Review Flashcard/QCM/Write)
    await page.goto("/#/flashcards");
    await page.getByRole("button", { name: /Nouveau paquet|New Deck/i }).click();
    await page.getByPlaceholder(/Titre du paquet|Deck title/i).fill(`Analyse ${stamp}`);
    await page.getByRole("button", { name: /^Créer$|^Create$/i }).last().click();
    await expect(page.getByText(`Analyse ${stamp}`)).toBeVisible();

    await page.getByRole("button", { name: /\+ Fiche|\+ Add Card/i }).first().click();
    await page.getByPlaceholder(/Recto|Front/i).fill("Dérivée de sin(x)");
    await page.getByPlaceholder(/Verso|Back/i).fill("cos(x)");
    await page.getByRole("button", { name: /Enregistrer|Save/i }).click();

    await page.getByRole("button", { name: /Réviser|Study Due Cards|Practice All Cards/i }).first().click();
    await expect(page.getByText("Dérivée de sin(x)")).toBeVisible();
    await page.getByRole("button", { name: /QCM|Quiz/i }).click();
    await expect(page.getByText(/Choix multiple|Multiple Choice/i)).toBeVisible();
    await page.getByRole("button", { name: /Écriture|Write/i }).click();
    await expect(page.getByText(/Rappel actif écrit|Typed Active Recall/i)).toBeVisible();

    // 3. Mock Exams countdown & submission
    await page.goto("/#/mock-exams");
    await page.getByRole("button", { name: /Nouvel examen|New Mock Exam|Créer mon premier/i }).first().click();
    const aiToggle = page.getByRole("checkbox").first();
    if (await aiToggle.isChecked()) {
      await aiToggle.uncheck();
    }
    const startExamBtn = page.getByRole("button", { name: /Lancer l'épreuve|Launch Exam/i });
    await expect(startExamBtn).toBeVisible();
    await startExamBtn.click();
    const submitBtn = page.getByRole("button", { name: /Soumettre|Submit Exam/i }).first();
    await expect(submitBtn).toBeVisible({ timeout: 15_000 });
    await submitBtn.click();
    await expect(page).toHaveURL(/#\/mock-exams\/results\//, { timeout: 10_000 });

    // 4. Free Beta v1 Subscriptions page (no broken demo checkout)
    await page.goto("/#/subscriptions");
    await expect(page.getByText(/Bêta v1|Beta v1/i).first()).toBeVisible();

    // 5. Favorites persistence on Past Papers + Filter
    await page.goto("/#/past-papers");
    const favToggle = page.getByRole("button", { name: /Ajouter aux favoris|Toggle favorite/i }).first();
    await expect(favToggle).toBeVisible({ timeout: 10_000 });
    await favToggle.click();
    await expect(favToggle).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /Favoris \(1\)|Favorites \(1\)/i }).click();
    await expect(page.getByRole("button", { name: /^Ouvrir$|^Open$/i }).first()).toBeVisible();

    // 6. Help & Support: GCE/Bac FAQ + Send Feedback CTA
    await page.goto("/#/support");
    await expect(page.getByRole("button", { name: /Envoyer un feedback|Send Feedback/i }).first()).toBeVisible();
    const gceFilter = page.getByRole("button", { name: /^GCE$/i });
    await expect(gceFilter).toBeVisible();
    await gceFilter.click();
    await expect(page.getByText(/GCE/i).first()).toBeVisible();

    // 7. Home: Friends section ("Mes amis")
    await page.goto("/#/home");
    await expect(page.getByText(/Mes amis|My Friends/i)).toBeVisible();

    // 8. Settings: AI Tutor Style Bottom Sheet without horizontal overflow
    await page.goto("/#/settings");
    const aiPickerTrigger = page
      .locator("button")
      .filter({ hasText: /Socratique|Socratic|Direct|Concise|Examinateur|Exam/i })
      .first();
    await expect(aiPickerTrigger).toBeVisible();
    await aiPickerTrigger.click();
    await expect(page.getByRole("heading", { name: /Style du Tuteur IA|AI Tutor Style/i })).toBeVisible();
    await page.getByRole("button", { name: /Fermer|Close/i }).first().click();

    // Responsive check on current viewport
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);
  });
});
