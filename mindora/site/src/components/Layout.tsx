import React, { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { CheckCircle2, Download, Mail, Menu, Moon, Sun, X } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp, FaYoutube } from "react-icons/fa6";
import { useI18n } from "../i18n";
import { subscribeNewsletter } from "../lib/api";
import { trackSiteEvent } from "../lib/analytics";

export function SiteLayout() {
  const { dict, locale, setLocale } = useI18n();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    localStorage.getItem("mindora_site_theme") === "light" ? "light" : "dark"
  );

  const [nlEmail, setNlEmail] = useState("");
  const [nlBusy, setNlBusy] = useState(false);
  const [nlDone, setNlDone] = useState<string | null>(null);
  const [nlErr, setNlErr] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("mindora_site_theme", theme);
  }, [theme]);

  useEffect(() => {
    trackSiteEvent("page_view", location.pathname || "/");
  }, [location.pathname]);

  const navLinks = [
    { to: "/", label: dict.nav.home },
    { to: "/features", label: dict.nav.features },
    { to: "/pricing", label: dict.nav.pricing },
    { to: "/help", label: dict.nav.help },
    { to: "/contact", label: dict.nav.contact },
  ];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlEmail.trim()) return;
    setNlBusy(true);
    setNlErr(null);
    setNlDone(null);
    try {
      await subscribeNewsletter({
        email: nlEmail.trim(),
        source: "footer",
        locale,
      });
      setNlDone(dict.footer.newsletterSuccess);
      setNlEmail("");
    } catch (err) {
      setNlErr(err instanceof Error ? err.message : String(err));
    } finally {
      setNlBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "var(--bg-base)", color: "var(--text-primary)" }}
    >
      {/* 3-Zone Top Bar Contract */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <img src="/logo.png" alt="MINDORA" className="w-8 h-8 rounded-lg object-cover shrink-0" />
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap shrink-0">
              {dict.brand}
            </span>
          </Link>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-5">
            {navLinks.map((n) => {
              const active = location.pathname === n.to;
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  aria-current={active ? "page" : undefined}
                  className="px-2 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
                  style={{
                    color: active ? "var(--brand)" : "var(--text-secondary)",
                  }}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Controls & Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
              aria-label="Language"
              className="px-3 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 whitespace-nowrap"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="min-w-12 min-h-12 flex items-center justify-center rounded-lg border cursor-pointer shrink-0"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <a
              href="/app-release.apk"
              download="mindora-release.apk"
              onClick={() => trackSiteEvent("apk_download", location.pathname || "/", { source: "header" })}
              className="hidden sm:inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{dict.nav.downloadApk}</span>
            </a>
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMenuOpen((v) => !v)}
              className="md:hidden min-w-12 min-h-12 flex items-center justify-center rounded-lg border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            className="md:hidden px-4 pb-4 space-y-1 border-t"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            {navLinks.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-3 min-h-12 rounded-lg text-sm font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                {n.label}
              </Link>
            ))}
            <a
              href="/app-release.apk"
              download="mindora-release.apk"
              onClick={() => trackSiteEvent("apk_download", location.pathname || "/", { source: "mobile_menu" })}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{dict.nav.downloadApk}</span>
            </a>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Rich 4-Column Footer */}
      <footer
        className="border-t py-14 mt-16"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Col 1: Brand + Social */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="MINDORA" className="w-7 h-7 rounded-md object-cover" />
              <span className="font-display font-bold text-base">{dict.brand}</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {dict.tagline}
            </p>
            <div className="flex items-center gap-2 pt-1">
              {[
                { label: "WhatsApp", icon: FaWhatsapp, to: "/contact?channel=whatsapp" },
                { label: "Instagram", icon: FaInstagram, href: "https://instagram.com" },
                { label: "YouTube", icon: FaYoutube, href: "https://youtube.com" },
                { label: "Facebook", icon: FaFacebookF, href: "https://facebook.com" },
                { label: "TikTok", icon: FaTiktok, href: "https://tiktok.com" },
              ].map((s) => {
                const Icon = s.icon;
                if (s.to) {
                  return (
                    <Link
                      key={s.label}
                      to={s.to}
                      aria-label={s.label}
                      onClick={() => trackSiteEvent("social_click", "/footer", { network: s.label })}
                      className="w-9 h-9 rounded-lg border flex items-center justify-center transition-colors hover:opacity-80"
                      style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                    >
                      <Icon className="w-4 h-4" />
                    </Link>
                  );
                }
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    onClick={() => trackSiteEvent("social_click", "/footer", { network: s.label })}
                    className="w-9 h-9 rounded-lg border flex items-center justify-center transition-colors hover:opacity-80"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
            <div className="text-xs pt-2" style={{ color: "var(--text-muted)" }}>
              {dict.footer.rights}
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <div className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
              {dict.footer.productHeading}
            </div>
            <ul className="space-y-2 text-xs" style={{ color: "var(--text-secondary)" }}>
              <li><Link to="/" className="hover:underline">{dict.nav.home}</Link></li>
              <li><Link to="/features" className="hover:underline">{dict.nav.features}</Link></li>
              <li><Link to="/pricing" className="hover:underline">{dict.nav.pricing}</Link></li>
              <li><Link to="/help" className="hover:underline">{dict.nav.help}</Link></li>
              <li><Link to="/contact" className="hover:underline">{dict.nav.contact}</Link></li>
            </ul>
          </div>

          {/* Col 3: Legal & Admin */}
          <div className="lg:col-span-2 space-y-3">
            <div className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
              {dict.footer.legalHeading}
            </div>
            <ul className="space-y-2 text-xs" style={{ color: "var(--text-secondary)" }}>
              <li><Link to="/privacy" className="hover:underline">{dict.nav.privacy}</Link></li>
              <li><Link to="/terms" className="hover:underline">{dict.nav.terms}</Link></li>
              <li>
                <a href="/app-release.apk" download="mindora-release.apk" className="hover:underline">
                  {dict.footer.apkVersion}
                </a>
              </li>
              <li>
                <a href="/admin/" className="hover:underline" style={{ color: "var(--text-muted)" }}>
                  {dict.nav.admin}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Working Newsletter Form */}
          <div className="lg:col-span-4 space-y-3">
            <div className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
              {dict.footer.newsletterHeading}
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {dict.footer.newsletterSubtitle}
            </p>
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="footer-newsletter-email" className="sr-only">
                {dict.footer.newsletterHeading}
              </label>
              <input
                id="footer-newsletter-email"
                type="email"
                required
                value={nlEmail}
                onChange={(e) => setNlEmail(e.target.value)}
                placeholder={dict.footer.newsletterPlaceholder}
                className="flex-1 px-3 min-h-12 rounded-lg border text-xs"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="submit"
                disabled={nlBusy}
                className="inline-flex items-center justify-center gap-1.5 px-4 min-h-12 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>{dict.footer.newsletterButton}</span>
              </button>
            </form>
            {nlDone && (
              <div role="status" className="text-xs flex items-center gap-1.5" style={{ color: "var(--success)" }}>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{nlDone}</span>
              </div>
            )}
            {nlErr && (
              <div role="alert" className="text-xs" style={{ color: "var(--danger)" }}>
                {nlErr}
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
