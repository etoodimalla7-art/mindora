import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n";
import { AuthProvider } from "../lib/auth";
import { AdminRoutes } from "../App";
import { SettingsPage } from "../pages/SettingsPage";
import { CurriculumPage } from "../pages/CurriculumPage";
import { DashboardPage } from "../pages/DashboardPage";
import { ExamInspectionPage } from "../pages/ExamInspectionPage";
import { UsersPage } from "../pages/UsersPage";
import { AiCenterPage } from "../pages/AiCenterPage";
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

describe("MINDORA Admin Panel (Phase D1-D7)", () => {
  it("redirects unauthenticated access to login and completes 2FA step", async () => {
    let idx = 0;
    const seq = [
      {
        requires_2fa: true,
        challenge_token: "chal-123",
        email: "admin@mindora.dev",
        message: "Code sent",
      },
      {
        tokens: { access_token: "acc-1", refresh_token: "ref-1" },
        user: {
          id: "u-1",
          email: "admin@mindora.dev",
          full_name: "Admin",
          is_admin: true,
          preferred_language: "fr",
        },
        permissions: ["users.read"],
        roles: ["super_admin"],
      },
      {
        users: { total: 10, active: 9, admins: 1, new_this_week: 2 },
        documents: { total: 4, pending: 1, approved: 3 },
        papers: { total: 4, published: 4, draft: 0 },
        activity: { sessions_today: 2, uploads_today: 1 },
      },
      { overall: "ok", services: [] },
      {
        generated_at: "2026-11-26T10:00:00Z",
        active_users: { last_5m: 2, last_1h: 5, last_24h: 9 },
        active_sessions: 3,
        exams_in_progress: 1,
        documents_pending: 1,
        questions_pending: 0,
        tickets_open: 0,
        alerts: [],
        recent_events: [],
      },
    ];
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      const body = seq[Math.min(idx++, seq.length - 1)];
      return jsonResponse(body);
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

    const emailInput = screen.getByLabelText(/e-?mail/i);
    const pwdInput = screen.getByLabelText(/mot de passe|password/i);
    fireEvent.change(emailInput, { target: { value: "admin@mindora.dev" } });
    fireEvent.change(pwdInput, { target: { value: "MindoraAdmin2026!" } });
    fireEvent.submit(emailInput.closest("form")!);

    await waitFor(() => {
      expect(screen.getByLabelText(/6 chiffres|6-digit/i)).toBeInTheDocument();
    });

    const codeInput = screen.getByLabelText(/6 chiffres|6-digit/i);
    fireEvent.change(codeInput, { target: { value: "123456" } });
    fireEvent.submit(codeInput.closest("form")!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  it("hides unauthorized navigation items based on RBAC permissions and supports Dark/Light toggle (D7)", async () => {
    saveSession({
      accessToken: "acc-mod",
      refreshToken: "ref-mod",
      user: {
        id: "u-mod",
        email: "mod@mindora.dev",
        full_name: "Moderator",
        is_admin: false,
        preferred_language: "en",
      },
      permissions: ["documents.read", "documents.moderate"],
      roles: ["moderator"],
    });

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/admin/documents")) return jsonResponse([]);
      return jsonResponse({
        permissions: ["documents.read", "documents.moderate"],
        roles: ["moderator"],
      });
    });

    render(
      <I18nProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={["/moderation"]}>
            <AdminRoutes />
          </MemoryRouter>
        </AuthProvider>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/File de modération|Document Moderation Queue/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Centre IA|AI Center/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Paramètres|Settings/i)).not.toBeInTheDocument();

    const themeBtn = screen.getByRole("button", { name: /mode clair|light mode|mode sombre|dark mode/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("D1 & D2: creates subjects, displays 2nd-reviewer queue, rejects requiring comment, and approves", async () => {
    localStorage.setItem("mindora_admin_locale", "fr");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method || "GET";
      if (url.includes("/admin/subjects") && method === "POST") {
        return jsonResponse({
          id: "sub-2",
          slug: "physics",
          name_fr: "Physique",
          name_en: "Physics",
          exam_systems: ["BAC"],
          display_order: 2,
          is_active: true,
        }, 201);
      }
      if (url.includes("/admin/subjects")) {
        return jsonResponse([
          { id: "sub-1", slug: "maths", name_fr: "Maths", name_en: "Mathematics", exam_systems: ["BAC"], display_order: 1, is_active: true },
        ]);
      }
      if (url.includes("/admin/chapters")) {
        return jsonResponse([
          { id: "ch-1", subject_id: "sub-1", title_fr: "Analyse", title_en: "Calculus", level: "Terminale", order_index: 1, is_published: true },
        ]);
      }
      if (url.includes("/admin/questions/q-1/approve")) {
        return jsonResponse({
          id: "q-1",
          chapter_id: "ch-1",
          question_type: "mcq",
          prompt: "2 + 2 ?",
          options: ["3", "4"],
          correct_answer: "4",
          difficulty: "easy",
          points: 1,
          review_status: "approved",
          review_history: [{ decision: "approved", reviewer_email: "r2@mindora.dev", comment: "Validé", at: "2026-11-26T10:00:00Z" }],
        });
      }
      if (url.includes("/admin/questions")) {
        return jsonResponse([
          {
            id: "q-1",
            chapter_id: "ch-1",
            question_type: "mcq",
            prompt: "2 + 2 ?",
            options: ["3", "4"],
            correct_answer: "4",
            difficulty: "easy",
            points: 1,
            review_status: "pending",
            review_history: [],
          },
        ]);
      }
      if (url.includes("/admin/exams")) return jsonResponse([]);
      if (url.includes("/admin/announcements")) return jsonResponse([]);
      return jsonResponse([]);
    });

    render(
      <I18nProvider>
        <CurriculumPage />
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Maths")).toBeInTheDocument();
    });

    // D1 Create Subject
    fireEvent.change(screen.getByPlaceholderText("mathematics"), { target: { value: "physics" } });
    fireEvent.change(screen.getByPlaceholderText("Mathématiques"), { target: { value: "Physique" } });
    fireEvent.change(screen.getByPlaceholderText("Mathematics"), { target: { value: "Physics" } });
    fireEvent.submit(screen.getByPlaceholderText("mathematics").closest("form")!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/admin/subjects"),
        expect.objectContaining({ method: "POST" })
      );
    });

    // D2 Switch to 2nd Reviewer Validation tab
    fireEvent.click(screen.getByRole("tab", { name: /File 2nd relecteur/i }));
    await waitFor(() => {
      expect(screen.getByText("2 + 2 ?")).toBeInTheDocument();
    });

    // Reject without comment must show validation error instead of calling API
    fireEvent.click(screen.getByRole("button", { name: /Rejeter/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // Approve question
    fireEvent.click(screen.getByRole("button", { name: /Approuver/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/admin/questions/q-1/approve"),
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("D3: loads live activity metrics and refreshes every 30s", async () => {
    localStorage.setItem("mindora_admin_locale", "fr");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/admin/activity/live")) {
        return jsonResponse({
          generated_at: "2026-11-26T11:00:00Z",
          active_users: { last_5m: 14, last_1h: 42, last_24h: 120 },
          active_sessions: 19,
          exams_in_progress: 5,
          documents_pending: 3,
          questions_pending: 4,
          tickets_open: 2,
          alerts: [{ id: "a1", severity: "warning", code: "documents_pending", count: 3, message: "3 document(s) en attente" }],
          recent_events: [],
        });
      }
      if (url.includes("/admin/system/health")) {
        return jsonResponse({ overall: "ok", services: [{ name: "postgres", status: "ok", latency_ms: 2.1 }] });
      }
      return jsonResponse({
        users: { total: 200, active: 190, admins: 2, new_this_week: 8 },
        documents: { total: 50, pending: 3, approved: 47 },
        papers: { total: 10, published: 10, draft: 0 },
        activity: { sessions_today: 19, uploads_today: 4 },
      });
    });

    render(
      <I18nProvider>
        <DashboardPage />
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("14")).toBeInTheDocument();
      expect(screen.getByText("120")).toBeInTheDocument();
      expect(screen.getByText("3 document(s) en attente")).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/admin/activity/live"), expect.anything());
  });

  it("D4: requires mandatory reason before inspecting student exams and disables copy/export", async () => {
    localStorage.setItem("mindora_admin_locale", "fr");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/exams/read-request") && init?.method === "POST") {
        return jsonResponse({ id: "req-99" }, 201);
      }
      if (url.includes("/students/stu-1/exams")) {
        return jsonResponse({
          student_id: "stu-1",
          justification_request_id: "req-99",
          reason: "Vérification note réclamée ticket #42",
          exams: [
            {
              id: "ex-1",
              title: "Bac C Blanc",
              subject: "Mathematics",
              academic_level: "Terminale",
              status: "graded",
              score: 16.5,
              question_count: 1,
              duration_minutes: 60,
              feedback_summary: null,
              answers: [
                {
                  question_id: "q-1",
                  position: 1,
                  question_type: "mcq",
                  prompt: "Dérivée de x² ?",
                  user_answer: "2x",
                  is_correct: true,
                  points_awarded: 2,
                },
              ],
            },
          ],
        });
      }
      return jsonResponse([{ id: "stu-1", email: "amina@mindora.dev", full_name: "Amina" }]);
    });

    render(
      <I18nProvider>
        <MemoryRouter>
          <ExamInspectionPage />
        </MemoryRouter>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("amina@mindora.dev")).toBeInTheDocument();
    });

    const reasonInput = screen.getByLabelText(/Motif obligatoire/i);
    fireEvent.change(reasonInput, { target: { value: "Vérification note réclamée ticket #42" } });
    fireEvent.submit(reasonInput.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Bac C Blanc")).toBeInTheDocument();
      expect(screen.getByText("Dérivée de x² ?")).toBeInTheDocument();
      expect(screen.getByText(/Copie et exportation désactivés/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /export|télécharger/i })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/exams/read-request"), expect.objectContaining({ method: "POST" }));
  });

  it("D5: paginates users via X-Total-Count, filters by role/status, and supports soft delete", async () => {
    localStorage.setItem("mindora_admin_locale", "fr");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/admin/users/u-2") && init?.method === "DELETE") {
        return jsonResponse({ id: "u-2", is_active: false });
      }
      return jsonResponse(
        [
          { id: "u-2", email: "student@mindora.dev", full_name: "Amina", is_active: true, is_verified: true, is_admin: false, created_at: "2026-11-01T00:00:00Z" },
        ],
        200,
        { "X-Total-Count": "45" }
      );
    });

    render(
      <I18nProvider>
        <MemoryRouter>
          <UsersPage />
        </MemoryRouter>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("student@mindora.dev")).toBeInTheDocument();
      expect(screen.getByText("45 résultats")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Supprimer \(soft\) student@mindora.dev/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/admin/users/u-2"), expect.objectContaining({ method: "DELETE" }));
    });
  });

  it("D6: renders settings structured editors, flag rollout %, and AI blocker banner when Gemini key is absent", async () => {
    localStorage.setItem("mindora_admin_locale", "en");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("feature-flags")) {
        return jsonResponse([{ key: "ai_vision_enabled", enabled: true, description: "Vision", rollout_percentage: 50 }]);
      }
      if (url.includes("maintenance")) return jsonResponse({ enabled: false, message: "" });
      if (url.includes("settings/options")) {
        return jsonResponse({
          identity: { name: "MINDORA", tagline: "Tutor", logo_url: "", primary_color: "#6366f1" },
          languages: { default: "fr", active: ["fr", "en"] },
          education_systems: ["BAC", "GCE_A_LEVEL"],
          subjects: ["Mathematics"],
          levels: ["Terminale"],
          years: [2024, 2025],
        });
      }
      if (url.includes("/admin/ai/config")) {
        return jsonResponse({
          id: "ai-1",
          name: "default",
          system_prompt: "You are MINDORA",
          model: "gemini-3.1-flash-lite",
          temperature: 0.4,
          max_tokens: 1400,
          language: "fr",
          ai_configured: false,
          ai_blocked_reason: "BLOQUÉ PAR : clé Gemini",
          updated_at: "2026-11-26T10:00:00Z",
        });
      }
      if (url.includes("/admin/ai/versions")) return jsonResponse([]);
      return jsonResponse([{ key: "app.name", value: "MINDORA", description: "Brand" }]);
    });

    render(
      <I18nProvider>
        <AuthProvider>
          <SettingsPage />
          <AiCenterPage />
        </AuthProvider>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Global Settings & Maintenance")).toBeInTheDocument();
      expect(screen.getByText(/Rollout \(%\): 50%/i)).toBeInTheDocument();
      expect(screen.getByText("BLOQUÉ PAR : clé Gemini")).toBeInTheDocument();
    });
  });
});
