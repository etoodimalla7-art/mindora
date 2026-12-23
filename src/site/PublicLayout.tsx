import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Globe,
  Menu,
  MessageCircle,
  Smartphone,
  Star,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage } from "../types/mindora";
import { siteStrings } from "../i18n/site";
import { MindoraLogo } from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import {
  COOKIE_CONSENT_EVENT,
  getCookieConsent,
  setCookieConsent,
  trackEvent,
} from "../utils/analytics";
import { usePublicShowcase } from "./usePublicShowcase";
import { ShowcaseAssistantWidget } from "./ShowcaseAssistantWidget";

export const ApkUnavailableModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={isFr ? "APK Android en attente de build signé" : "Signed Android APK Pending Build"}
      closeLabel={isFr ? "Fermer" : "Close"}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Smartphone className="h-5 w-5" />
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {isFr
              ? "Aucun binaire APK Android signé n'est encore compilé sur ce serveur (Android SDK, Gradle et apksigner requis). Par sécurité, le serveur bloque les fichiers ZIP incomplets."
              : "No signed native Android APK binary is compiled in this server environment yet (Android SDK, Gradle & apksigner required)."}
          </p>
        </div>
        <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {isFr
              ? "MINDORA est une application mobile native (Android & iOS). Laissez votre email ou contactez le support pour recevoir le lien de téléchargement dès la publication du binaire signé."
              : "MINDORA is a native mobile app (Android & iOS). Join the release alert list or contact support to receive the signed binary link as soon as it is published."}
          </span>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isFr ? "Fermer" : "Close"}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate("/contact");
            }}
            className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
          >
            {isFr ? "Nous contacter" : "Contact Us"}
          </button>
        </div>
      </div>
    </ResponsiveModal>
  );
};

export const PublicNavbar: React.FC<{ heroOverlay?: boolean }> = ({ heroOverlay = false }) => {
  const { state, navigate, setLanguage, currentPath } = useMindora();
  const copy = siteStrings(state.language);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isTransparent = heroOverlay && !scrolled && !mobileOpen;

  usePublicShowcase(state.language, true);
  const isFr = state.language === AppLanguage.FR;

  const navLinks = [
    { path: "/features", label: copy.nav.features },
    { path: "/how-it-works", label: copy.nav.howItWorks },
    { path: "/reviews", label: copy.reviews.title },
    { path: "/news", label: isFr ? "Actualités" : "News" },
    { path: "/faq", label: copy.nav.help },
    { path: "/contact", label: copy.nav.contact },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        isTransparent
          ? "border-b border-white/10 bg-[#0B1020]/55 text-white backdrop-blur-md"
          : "border-b border-slate-200/90 bg-white/92 text-slate-900 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0B1020]/92 dark:text-slate-100"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark only */}
        <button
          type="button"
          onClick={() => handleNav("/")}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="MINDORA Home"
        >
          <MindoraLogo size="sm" lightText={isTransparent} />
        </button>

        {/* Zone 2: Concise single-line nav links with crisp active bar */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-5 lg:flex xl:gap-6"
        >
          {navLinks.map((link) => {
            const active = currentPath.split("?")[0] === link.path;
            return (
              <button
                key={link.path}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => handleNav(link.path)}
                className={`relative inline-flex h-16 shrink-0 items-center whitespace-nowrap text-[13.5px] font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:transition-opacity ${
                  isTransparent
                    ? active
                      ? "text-white after:bg-white after:opacity-100"
                      : "text-slate-300 hover:text-white after:bg-white after:opacity-0 hover:after:opacity-35"
                    : active
                      ? "text-indigo-600 after:bg-indigo-600 after:opacity-100 dark:text-indigo-400 dark:after:bg-indigo-400"
                      : "text-slate-600 hover:text-slate-950 after:bg-slate-400 after:opacity-0 hover:after:opacity-40 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language toggle + subtle Admin + Primary Download CTA */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN)
            }
            aria-label={state.language === AppLanguage.FR ? "Switch to English" : "Passer en français"}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition ${
              isTransparent
                ? "border-white/20 bg-white/8 text-white hover:bg-white/15"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{state.language === AppLanguage.FR ? "FR" : "EN"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav("/admin")}
            className={`hidden h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 text-xs font-medium opacity-75 transition hover:opacity-100 sm:inline-flex ${
              isTransparent
                ? "text-slate-200 hover:text-white"
                : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            Admin
          </button>

          <button
            type="button"
            onClick={() => handleNav("/download")}
            className={`hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-xs font-semibold shadow-xs transition sm:inline-flex ${
              isTransparent
                ? "bg-white text-slate-950 hover:bg-slate-100"
                : "bg-[#4F46E5] text-white hover:bg-[#4338CA]"
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{copy.nav.download}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? copy.nav.closeMenu : copy.nav.openMenu}
            aria-expanded={mobileOpen}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition lg:hidden ${
              isTransparent
                ? "border-white/20 text-white hover:bg-white/10"
                : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="border-t border-slate-200 bg-white px-4 py-4 text-slate-900 shadow-lg dark:border-slate-800 dark:bg-[#0B1020] dark:text-slate-100 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const active = currentPath.split("?")[0] === link.path;
                return (
                  <button
                    key={link.path}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => handleNav(link.path)}
                    className={`flex h-11 items-center rounded-xl px-3.5 text-left text-sm font-semibold transition ${
                      active
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleNav("/admin")}
                  className="h-11 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleNav("/download")}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] text-xs font-semibold text-white hover:bg-[#4338CA]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{copy.nav.download}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </header>
  );
};

export const PublicFooter: React.FC = () => {
  const { state, navigate, setLanguage, subscribeNewsletter } = useMindora();
  const showcase = usePublicShowcase(state.language, false);
  const copy = siteStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const about = showcase.about || state.aboutMetadata;
  const socialCfg = showcase.settings?.socialLinks;
  const primaryContact = state.supportContacts[0];
  const whatsappUrl =
    socialCfg?.whatsapp ||
    about?.socialLinks.whatsapp ||
    (primaryContact?.whatsapp ? `https://wa.me/${primaryContact.whatsapp.replace(/\D/g, "")}` : "https://wa.me/237655001122");

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusErr, setStatusErr] = useState<string | null>(null);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    setStatusMsg(null);
    setStatusErr(null);
    const res = await subscribeNewsletter(email.trim(), "footer");
    setSubmitting(false);
    if (res.ok) {
      trackEvent("newsletter_signup", { source: "footer" });
      setEmail("");
      setStatusMsg(res.alreadySubscribed ? copy.footer.newsletterExists : copy.footer.newsletterSuccess);
    } else {
      setStatusErr(res.error || "Error");
    }
  };

  const socialItems = [
    {
      name: "WhatsApp",
      href: whatsappUrl,
      hoverClass: "hover:text-emerald-400 hover:border-emerald-400/40",
      svg: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.78 14.12c-.24.68-1.4 1.3-1.94 1.38-.49.08-1.12.11-1.81-.11-.42-.13-.96-.31-1.64-.61-2.89-1.25-4.78-4.16-4.92-4.35-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36h.57c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.75 1.24 1.61 2.01 1.11.99 2.04 1.29 2.34 1.44.3.15.47.12.64-.07.17-.19.74-.86.94-1.16.2-.29.4-.24.67-.14.27.1 1.73.81 2.03.96.3.15.49.22.56.34.07.12.07.7-.17 1.38z" />
        </svg>
      ),
    },
    {
      name: "Instagram",
      href: socialCfg?.instagram || about?.socialLinks.instagram || "https://instagram.com/mindora.cm",
      hoverClass: "hover:text-pink-400 hover:border-pink-400/40",
      svg: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
        </svg>
      ),
    },
    {
      name: "YouTube",
      href: socialCfg?.youtube || about?.socialLinks.youtube || "https://youtube.com/@mindora_cm",
      hoverClass: "hover:text-red-400 hover:border-red-400/40",
      svg: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z" />
        </svg>
      ),
    },
    {
      name: "Facebook",
      href: socialCfg?.facebook || about?.socialLinks.facebook || "https://facebook.com/mindora.cm",
      hoverClass: "hover:text-blue-400 hover:border-blue-400/40",
      svg: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8.8h2.9l.4-3.4h-3.3V7.6c0-1 .3-1.7 1.7-1.7h1.8V2.8c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.7v2.4H7v3.4h2.8V22h3.7z" />
        </svg>
      ),
    },
    {
      name: "TikTok",
      href: socialCfg?.tiktok || about?.socialLinks.tiktok || "https://tiktok.com/@mindora.cm",
      hoverClass: "hover:text-cyan-400 hover:border-cyan-400/40",
      svg: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.96a6.33 6.33 0 0 0-.96-.08 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.81a8.26 8.26 0 0 0 4.81 1.54V6.9c-.35 0-.69-.07-1.04-.21z" />
        </svg>
      ),
    },
    {
      name: "X",
      href: socialCfg?.x || "https://x.com/mindora_cm",
      hoverClass: "hover:text-white hover:border-white/40",
      svg: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
  ];

  return (
    <footer className="border-t border-slate-800/80 bg-[#0B1020] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Top row: Brand + Tagline + Social Icons */}
        <div className="flex flex-col justify-between gap-8 border-b border-slate-800/80 pb-12 lg:flex-row lg:items-center">
          <div className="max-w-md space-y-3">
            <MindoraLogo size="md" lightText />
            <p className="text-sm leading-relaxed text-slate-400">{copy.footer.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {socialItems.map((item) => (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.name}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90 text-slate-400 transition ${item.hoverClass}`}
              >
                {item.svg}
              </a>
            ))}
          </div>
        </div>

        {/* Middle row: 4 balanced link columns + Newsletter */}
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Col 1: Product */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              {copy.footer.columns.product}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => navigate("/features")} className="hover:text-white">
                  {copy.footer.links.features}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/pricing")} className="hover:text-white">
                  {copy.footer.links.pricing}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/download")} className="hover:text-white">
                  {copy.footer.links.download}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/how-it-works")} className="hover:text-white">
                  {copy.nav.howItWorks}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/about?section=roadmap")} className="hover:text-white">
                  {copy.footer.links.roadmap}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/news")} className="hover:text-white">
                  {isFr ? "Actualités" : "News"}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/about?section=changelog")} className="hover:text-white">
                  {copy.footer.links.changelog}
                </button>
              </li>
            </ul>
          </div>

          {/* Col 2: Resources */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              {copy.footer.columns.resources}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => navigate("/help")} className="hover:text-white">
                  {copy.footer.links.help}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/faq")} className="hover:text-white">
                  {copy.footer.links.faq}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/features")} className="hover:text-white">
                  {copy.footer.links.documentation}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/login")} className="hover:text-white">
                  {copy.nav.signIn}
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              {copy.footer.columns.legal}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => navigate("/privacy")} className="hover:text-white">
                  {copy.footer.links.privacy}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/terms")} className="hover:text-white">
                  {copy.footer.links.terms}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/cookies")} className="hover:text-white">
                  {copy.footer.links.cookies}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("/about")} className="hover:text-white">
                  {copy.footer.links.legalNotice}
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Contact */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              {copy.footer.columns.contact}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => navigate("/contact")} className="hover:text-white">
                  {copy.footer.links.contactPage}
                </button>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{copy.footer.links.whatsappSupport}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${primaryContact?.email || "support@mindora.cm"}`}
                  className="break-all hover:text-white"
                >
                  {primaryContact?.email || "support@mindora.cm"}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${(primaryContact?.phone || "+237655001122").replace(/\s+/g, "")}`}
                  className="font-mono text-xs tabular-nums hover:text-white"
                >
                  {primaryContact?.phone || "+237 655 00 11 22"}
                </a>
              </li>
            </ul>
          </div>

          {/* Cols 9-12: Newsletter + Store Badges */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-4">
            <h3 className="font-display text-sm font-semibold text-white">
              {copy.footer.newsletterTitle}
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">{copy.footer.newsletterDesc}</p>
            <form onSubmit={handleNewsletter} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.footer.newsletterPlaceholder}
                aria-label={copy.footer.newsletterPlaceholder}
                className="h-11 flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-11 shrink-0 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-60"
              >
                {copy.footer.newsletterSubmit}
              </button>
            </form>
            {statusMsg && (
              <p className="flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{statusMsg}</span>
              </p>
            )}
            {statusErr && <p className="text-xs text-rose-400">{statusErr}</p>}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {showcase.settings?.playStoreUrl?.trim() ? (
                <a
                  href={showcase.settings.playStoreUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("apk_download_click", { store: "google_play", source: "footer" })}
                  className="min-h-[52px] rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-left transition hover:border-indigo-400/70 hover:bg-slate-800/90"
                >
                  <span className="block text-[11px] font-semibold text-white">
                    {copy.footer.storePlayLabel}
                  </span>
                  <span className="block text-[10px] text-emerald-300">
                    {isFr ? "Disponible" : "Live on Store"}
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/download")}
                  className="min-h-[52px] rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-left transition hover:border-indigo-400/70 hover:bg-slate-800/90"
                >
                  <span className="block text-[11px] font-semibold text-white">
                    {copy.footer.storePlayLabel}
                  </span>
                  <span className="block text-[10px] text-slate-300">{copy.footer.storePlaySub}</span>
                </button>
              )}
              {showcase.settings?.appStoreUrl?.trim() ? (
                <a
                  href={showcase.settings.appStoreUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("apk_download_click", { store: "app_store", source: "footer" })}
                  className="min-h-[52px] rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-left transition hover:border-indigo-400/70 hover:bg-slate-800/90"
                >
                  <span className="block text-[11px] font-semibold text-white">
                    {copy.footer.storeIosLabel}
                  </span>
                  <span className="block text-[10px] text-emerald-300">
                    {isFr ? "Disponible" : "Live on Store"}
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/download")}
                  className="min-h-[52px] rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5 text-left transition hover:border-slate-600 hover:bg-slate-800/80"
                >
                  <span className="block text-[11px] font-semibold text-slate-100">
                    {copy.footer.storeIosLabel}
                  </span>
                  <span className="block text-[10px] text-slate-300">{copy.footer.storeIosSub}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>{copy.footer.copyright}</p>
          <button
            type="button"
            onClick={() =>
              setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN)
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-700"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{state.language === AppLanguage.FR ? "Français · Switch to English" : "English · Passer en Français"}</span>
          </button>
        </div>
      </div>

      <ShowcaseAssistantWidget />
      <CookieConsentBanner />
    </footer>
  );
};

const CookieConsentBanner: React.FC = () => {
  const { state, navigate, currentPath } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const [choice, setChoice] = useState<string | null>(() => getCookieConsent());

  useEffect(() => {
    const onConsentChange = () => setChoice(getCookieConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, onConsentChange);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onConsentChange);
  }, []);

  if (choice) return null;

  const saveChoice = (value: "accepted" | "essential_only") => {
    setCookieConsent(value);
    setChoice(value);
    if (value === "accepted") {
      trackEvent("pageview", { page: currentPath || "/", lang: state.language });
    }
  };

  return (
    <aside
      aria-label={isFr ? "Consentement aux cookies" : "Cookie consent"}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-4xl rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md sm:inset-x-6 sm:bottom-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1 text-xs leading-relaxed text-slate-300">
          <p className="font-display text-sm font-bold text-white">
            {isFr ? "Respect de votre vie privée" : "Your privacy matters"}
          </p>
          <p>
            {isFr
              ? "MINDORA utilise uniquement des cookies essentiels pour l'authentification et vos préférences (langue, thème), ainsi que des mesures d'audience anonymisées avec votre accord."
              : "MINDORA uses essential cookies for session security and preferences (language, theme), plus privacy-friendly analytics if you consent."}{" "}
            <button
              type="button"
              onClick={() => navigate("/cookies")}
              className="font-semibold text-indigo-400 underline hover:text-indigo-300"
            >
              {isFr ? "En savoir plus" : "Learn more"}
            </button>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => saveChoice("essential_only")}
            className="min-h-[44px] rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            {isFr ? "Essentiels uniquement" : "Essential only"}
          </button>
          <button
            type="button"
            onClick={() => saveChoice("accepted")}
            className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA]"
          >
            {isFr ? "Tout accepter" : "Accept all"}
          </button>
        </div>
      </div>
    </aside>
  );
};

export const IosNotifyModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { state, subscribeNewsletter } = useMindora();
  const copy = siteStrings(state.language);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    const res = await subscribeNewsletter(email.trim(), "ios-waitlist");
    setSubmitting(false);
    if (res.ok) {
      trackEvent("newsletter_signup", { source: "ios-modal" });
      setDone(true);
    } else {
      setErr(res.error ?? "Could not join waitlist.");
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={copy.download.iosModalTitle}
      subtitle={copy.download.iosModalDesc}
      closeLabel={copy.nav.closeMenu}
      maxWidthClass="max-w-lg"
    >
      {done ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          {copy.download.iosSuccess}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={copy.download.iosEmailPlaceholder}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          {err && <p className="text-xs text-rose-600">{err}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {copy.reviews.cancelCta}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
            >
              {copy.download.iosSubmitCta}
            </button>
          </div>
        </form>
      )}
    </ResponsiveModal>
  );
};

export const ReviewModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { state, navigate, submitReview, showToast } = useMindora();
  const copy = siteStrings(state.language);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    const res = await submitReview(rating, comment.trim());
    setSubmitting(false);
    if (res.ok) {
      showToast(copy.reviews.submittedNotice, "success");
      setComment("");
      setRating(5);
      onClose();
    } else {
      setErr(res.error ?? "Failed to submit review.");
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={copy.reviews.modalTitle}
      closeLabel={copy.nav.closeMenu}
      maxWidthClass="max-w-lg"
    >
      {!state.isAuthenticated ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.reviews.signInToReview}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {copy.reviews.cancelCta}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate("/login");
              }}
              className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
            >
              {copy.nav.signIn}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.reviews.ratingLabel}
            </label>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} stars`}
                  className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.reviews.commentLabel}
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={copy.reviews.commentPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          {err && <p className="text-xs text-rose-600">{err}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {copy.reviews.cancelCta}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
            >
              {copy.reviews.submitCta}
            </button>
          </div>
        </form>
      )}
    </ResponsiveModal>
  );
};
