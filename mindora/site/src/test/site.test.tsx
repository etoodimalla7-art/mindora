import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n";
import { SiteRoutes } from "../App";
import { buildLegalPdfBytes } from "../lib/pdfExport";
import { getAnalyticsStatus } from "../lib/analytics";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("MINDORA Public Site (Phase E1-E3)", () => {
  it("E1 & E2: renders hero APK download, Play Store notice, factual capabilities, and admin footer link", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ identity: { name: "MINDORA" }, maintenance: { enabled: false, message: "" } }),
    } as Response);

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/"]}>
          <SiteRoutes />
        </MemoryRouter>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Télécharger l'APK Android/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Google Play/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Filières couvertes/i)).toBeInTheDocument();
    const adminLink = screen.getByRole("link", { name: /Administration|Admin Portal/i });
    expect(adminLink).toHaveAttribute("href", "/admin/");
  });

  it("E1: displays all 9 features and filters 12+ FAQs on Help page", async () => {
    localStorage.setItem("mindora_site_locale", "fr");
    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/features"]}>
          <SiteRoutes />
        </MemoryRouter>
      </I18nProvider>
    );

    expect(screen.getByText(/Tuteur IA Socratique & RAG/i)).toBeInTheDocument();
    expect(screen.getByText(/Export RGPD & Contrôle Total/i)).toBeInTheDocument();

    cleanup();
    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/help"]}>
          <SiteRoutes />
        </MemoryRouter>
      </I18nProvider>
    );

    const search = screen.getByPlaceholderText(/Rechercher une question/i);
    expect(screen.getByText(/Comment fonctionne l'algorithme SM-2/i)).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "Flutterwave" } });
    expect(screen.getByText(/Comment payer un abonnement Pro/i)).toBeInTheDocument();
    expect(screen.queryByText(/Comment installer l'APK MINDORA/i)).not.toBeInTheDocument();
  });

  it("E2: renders legal draft disclaimer and triggers valid PDF generation on Privacy & Terms pages", async () => {
    localStorage.setItem("mindora_site_locale", "fr");
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const createUrlMock = vi.fn(() => "blob:mindora-legal");
    const revokeMock = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, writable: true, value: createUrlMock });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, writable: true, value: revokeMock });

    try {
      render(
        <I18nProvider>
          <MemoryRouter initialEntries={["/privacy"]}>
            <SiteRoutes />
          </MemoryRouter>
        </I18nProvider>
      );

      expect(screen.getByText(/Document de travail — projet, à valider par un juriste/i)).toBeInTheDocument();
      const pdfBtn = screen.getByRole("button", { name: /Télécharger en PDF/i });
      fireEvent.click(pdfBtn);
      expect(createUrlMock).toHaveBeenCalled();
      expect(revokeMock).toHaveBeenCalled();

      const pdfBytes = buildLegalPdfBytes({
        title: "Politique de Confidentialite",
        updated: "Novembre 2026",
        disclaimer: "Document de travail - projet, a valider par un juriste",
        sections: [{ heading: "1. Donnees", body: "Texte RGPD de test." }],
      });
      const text = new TextDecoder().decode(pdfBytes);
      expect(text.startsWith("%PDF-1.4")).toBe(true);
      expect(text).toContain("Document de travail");
    } finally {
      Object.defineProperty(URL, "createObjectURL", { configurable: true, writable: true, value: origCreate });
      Object.defineProperty(URL, "revokeObjectURL", { configurable: true, writable: true, value: origRevoke });
    }
  });

  it("E3: submits live contact form to /api/v1/support/contact and reports analytics config status", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        ticket_id: "t-999",
        status: "open",
        message: "Received",
      }),
    } as Response);

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/contact"]}>
          <SiteRoutes />
        </MemoryRouter>
      </I18nProvider>
    );

    fireEvent.change(screen.getByLabelText(/Nom complet|Full name/i), {
      target: { value: "Amadou Bello" },
    });
    fireEvent.change(screen.getByLabelText(/Adresse e-mail|Email address/i), {
      target: { value: "amadou@example.cm" },
    });
    fireEvent.change(screen.getByLabelText(/Objet|Subject/i), {
      target: { value: "Question GCE A-Level" },
    });
    fireEvent.change(screen.getByLabelText(/Ton message|Your message/i), {
      target: { value: "Bonjour, comment activer les examens blancs ?" },
    });

    fireEvent.submit(screen.getByRole("button", { name: /Envoyer|Send/i }).closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/t-999/)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/support/contact"),
      expect.objectContaining({ method: "POST" })
    );

    const status = getAnalyticsStatus();
    expect(status.configured).toBe(false);
    expect(status.blockedReason).toContain("BLOQUÉ PAR");
  });
});
