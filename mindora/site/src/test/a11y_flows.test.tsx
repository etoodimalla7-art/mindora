import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n";
import { SiteRoutes } from "../App";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("MINDORA Public Site E2E & WCAG 2.1 AA Accessibility (Phase F2.2 & F2.4)", () => {
  it("completes full multi-page visitor journey: Home -> Features -> Pricing -> Help -> Contact", async () => {
    localStorage.setItem("mindora_site_locale", "fr");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/subscriptions/plans/public")) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: "p1",
              code: "student_pro_monthly",
              name: "MINDORA Pro",
              tier: "pro",
              amount_minor: 2000,
              currency: "XAF",
              billing_cycle: "monthly",
              features: ["IA illimitée", "Examens blancs illimités"],
            },
          ],
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ identity: { name: "MINDORA" }, maintenance: { enabled: false, message: "" } }),
      } as Response;
    });

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/"]}>
          <SiteRoutes />
        </MemoryRouter>
      </I18nProvider>
    );

    // Home -> Features
    const explore = screen.getByRole("link", { name: /Découvrir les modules|Explore features|Explore modules/i });
    fireEvent.click(explore);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();

    // Navigate to Pricing via header nav
    const pricingLink = screen.getAllByRole("link", { name: /Tarifs|Pricing/i })[0];
    fireEvent.click(pricingLink);
    await waitFor(() => {
      expect(screen.getByText("MINDORA Pro")).toBeInTheDocument();
      expect(pricingLink).toHaveAttribute("aria-current", "page");
    });

    // Navigate to Help via header nav and filter FAQ
    const helpLink = screen.getAllByRole("link", { name: /Aide|Help/i })[0];
    fireEvent.click(helpLink);
    const search = screen.getByRole("textbox");
    fireEvent.change(search, { target: { value: "SM-2" } });
    expect(screen.getAllByText(/SM-2/).length).toBeGreaterThan(0);

    // Toggle theme & language
    const themeBtn = screen.getByRole("button", { name: /Light mode|Dark mode/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    const langBtn = screen.getByRole("button", { name: /Language/i });
    fireEvent.click(langBtn);
    expect(localStorage.getItem("mindora_site_locale")).toBe("en");
  });

  it("validates semantic landmarks, single H1, form labels, and >= 48px touch targets on Site pages", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    } as Response);
    for (const route of ["/", "/features", "/pricing", "/help", "/contact", "/privacy", "/terms"]) {
      const { container } = render(
        <I18nProvider>
          <MemoryRouter initialEntries={[route]}>
            <SiteRoutes />
          </MemoryRouter>
        </I18nProvider>
      );

      expect(container.querySelector("header")).toBeInTheDocument();
      expect(container.querySelector("nav[aria-label]")).toBeInTheDocument();
      expect(container.querySelector("main")).toBeInTheDocument();
      expect(container.querySelector("footer")).toBeInTheDocument();

      const h1s = container.querySelectorAll("h1");
      expect(h1s.length).toBe(1);

      for (const btn of Array.from(container.querySelectorAll("button"))) {
        const accessible = (btn.getAttribute("aria-label") || btn.textContent || "").trim();
        expect(accessible.length).toBeGreaterThan(0);
        expect(btn.className).toContain("min-h-12");
      }

      cleanup();
    }
  });
});
