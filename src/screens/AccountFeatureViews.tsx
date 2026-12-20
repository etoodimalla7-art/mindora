import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Flame,
  Hourglass,
  LifeBuoy,
  Mail,
  MessageCircle,
  MessageSquarePlus,
  Moon,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Swords,
  Trash2,
  Users,
  WifiOff,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  AppNotification,
  PaymentProvider,
  PaymentTransaction,
  SubscriptionPlan,
  SupportTicket,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  MindoraSwitch,
  PageHeader,
  PaginationBar,
  ProgressBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { PushNotifications } from "@capacitor/push-notifications";
import { isCapacitorNative } from "../utils/apiBase";
import { getNativePlatform, isFirebasePushAvailable } from "../utils/capacitorSafe";
import {
  getNotificationPermissionState,
  getOsNotificationSettingsGuide,
  markNotificationPermissionAsked,
  normalizeReminderTime,
  REMINDER_TIME_OPTIONS,
  wasNotificationPermissionAsked,
} from "../utils/localReminders";

export const SubscriptionsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    isOffline,
    backendOffline,
    fetchMySubscriptionOverview,
    startSubscriptionCheckout,
    confirmSubscriptionTransaction,
    dismissQuotaAlert,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const offlineBlocked = isOffline || backendOffline;

  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [provider, setProvider] = useState<PaymentProvider>("demo_sandbox");
  const [phoneNumber, setPhoneNumber] = useState(state.user.phone || "");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [busyTxId, setBusyTxId] = useState<string | null>(null);

  useEffect(() => {
    dismissQuotaAlert();
    if (!offlineBlocked) {
      fetchMySubscriptionOverview().catch(() => {});
    }
  }, [dismissQuotaAlert, fetchMySubscriptionOverview, offlineBlocked]);

  const quota = state.user.quotaSummary || {
    periodKey: new Date().toISOString().slice(0, 7),
    subscriptionStatus: state.settings.betaFreeMode !== false ? "beta_free" : "active",
    aiPromptsUsed: 0,
    aiPromptsLimit: 15,
    flashcardGenUsed: 0,
    flashcardGenLimit: 5,
    mockExamAiUsed: 0,
    mockExamAiLimit: 3,
    credits: state.user.credits || 0,
    expiresAt: state.user.subscriptionExpiresAt,
  };

  const nativePlatform = getNativePlatform();
  const betaFree = state.settings.betaFreeMode !== false;
  const isIosNative = nativePlatform === "ios" || betaFree;
  const pendingTxs = isIosNative
    ? []
    : (state.paymentTransactions || []).filter((t) => t.status === "pending");

  const statusMeta =
    !isIosNative && quota.subscriptionStatus === "expired"
      ? {
          badge: isFr ? "Abonnement expiré" : "Subscription Expired",
          cls: "bg-rose-600 text-white",
          desc: isFr
            ? "Votre formule payante est arrivée à échéance. Renouvelez ci-dessous ou gagnez des crédits via Contribute."
            : "Your paid plan has expired. Renew below or earn credits by sharing study notes.",
        }
      : isIosNative || (quota.subscriptionStatus === "beta_free" && state.user.subscriptionTier === "Starter")
        ? {
            badge: isFr ? "Bêta v1 · Accès Gratuit" : "Beta v1 · Free Access",
            cls: "bg-emerald-600 text-white",
            desc: isIosNative
              ? isFr
                ? "Bêta v1.0 iOS : tous les outils de révision sont accessibles gratuitement pendant la Bêta, sans achat requis."
                : "iOS Beta v1.0: all study features are free to access during Beta, with no in-app purchase required."
              : isFr
                ? "Profitez des quotas mensuels offerts pendant la Bêta v1 ou passez à un forfait supérieur pour multiplier vos générations IA."
                : "Enjoy free monthly AI quotas during Beta v1, or upgrade to unlock higher monthly limits and bonus credits.",
          }
        : {
            badge: isFr ? "Abonnement Actif" : "Active Plan",
            cls: "bg-indigo-600 text-white",
            desc: isFr
              ? `Votre forfait ${state.user.subscriptionTier} est actif${quota.expiresAt ? ` jusqu'au ${quota.expiresAt.slice(0, 10)}` : ""}.`
              : `Your ${state.user.subscriptionTier} plan is active${quota.expiresAt ? ` until ${quota.expiresAt.slice(0, 10)}` : ""}.`,
          };

  const handleOpenCheckout = (plan: SubscriptionPlan) => {
    setCheckoutError(null);
    setProvider(isIosNative || plan.priceMonthlyXaf === 0 ? "demo_sandbox" : "mtn_momo");
    setPhoneNumber(state.user.phone || "");
    setCheckoutPlan(plan);
  };

  const handleSubmitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan || submitting || offlineBlocked) return;
    setSubmitting(true);
    setCheckoutError(null);
    const res = await startSubscriptionCheckout({
      planId: checkoutPlan.id,
      provider,
      phoneNumber: provider === "demo_sandbox" ? undefined : phoneNumber.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setCheckoutError(res.error || "Checkout failed.");
      return;
    }
    setCheckoutPlan(null);
  };

  const handleTxAction = async (tx: PaymentTransaction, action: "confirm" | "cancel") => {
    if (busyTxId || offlineBlocked) return;
    setBusyTxId(tx.id);
    await confirmSubscriptionTransaction(tx.id, action);
    setBusyTxId(null);
  };

  const quotaBars = [
    {
      id: "ai_chat",
      label: isFr ? "Messages Tuteur IA (mois)" : "AI Tutor Prompts (monthly)",
      used: quota.aiPromptsUsed,
      limit: quota.aiPromptsLimit,
      color: "indigo" as const,
    },
    {
      id: "flashcards",
      label: isFr ? "Générations Fiches & PDF IA" : "AI Flashcard & PDF Generations",
      used: quota.flashcardGenUsed,
      limit: quota.flashcardGenLimit,
      color: "amber" as const,
    },
    {
      id: "mock_exam_ai",
      label: isFr ? "Examens Blancs & Quiz IA" : "AI Mock Exams & Quizzes",
      used: quota.mockExamAiUsed,
      limit: quota.mockExamAiLimit,
      color: "emerald" as const,
    },
  ];

  const txStatusBadge = (status: PaymentTransaction["status"]) => {
    switch (status) {
      case "succeeded":
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            {isFr ? "Réussi" : "Succeeded"}
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="h-3 w-3" />
            {isFr ? "En attente" : "Pending"}
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {isFr ? "Remboursé" : "Refunded"}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            <XCircle className="h-3 w-3" />
            {isFr ? "Échoué" : "Failed"}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-[env(safe-area-inset-bottom)]">
      <PageHeader
        title={s.profile.subscriptions}
        subtitle={
          isFr
            ? `Forfait : ${state.user.subscriptionTier} · ${state.user.credits} crédits disponibles · Période ${quota.periodKey}`
            : `Plan: ${state.user.subscriptionTier} · ${state.user.credits} credits available · Period ${quota.periodKey}`
        }
        onBack={goBack}
      />

      {/* Guiding Principle N°1 Banner */}
      <MindoraCard className="border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
              {isFr ? "Où suis-je ? Quotas, Crédits & Abonnement" : "Where am I? Quotas, Credits & Plans"}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {isIosNative
                ? isFr
                  ? "Consultez votre consommation IA du mois et gagnez des crédits bonus en partageant vos cours (Bêta v1 gratuite sur iOS)."
                  : "Track your monthly AI usage and earn bonus credits by sharing study notes (free iOS Beta v1 access)."
                : isFr
                  ? "Consultez votre consommation IA du mois, confirmez un paiement Mobile Money en attente, ou passez au forfait supérieur."
                  : "Track your monthly AI usage, complete pending Mobile Money payments, or upgrade your plan."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/documents/contribute")}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-[#131824] dark:text-[#818CF8]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isFr ? "Gagner des crédits (+Contribute)" : "Earn Credits (+Contribute)"}</span>
          </button>
        </div>
      </MindoraCard>

      {offlineBlocked && (
        <MindoraCard className="border-amber-300 bg-amber-50/90 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                {isFr ? "Paiements indisponibles hors-ligne" : "Payments unavailable offline"}
              </p>
              <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-300">
                {isFr
                  ? "Votre appareil ou le serveur est hors-ligne. Reconnectez-vous à Internet pour souscrire ou confirmer un paiement."
                  : "Your device or server is offline. Reconnect to the internet before starting or confirming a payment."}
              </p>
            </div>
          </div>
        </MindoraCard>
      )}

      {/* Current Plan + Monthly Quotas Overview */}
      <MindoraCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${statusMeta.cls}`}>
              {statusMeta.badge}
            </span>
            <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
              {state.user.subscriptionTier}
              {betaFree && state.user.subscriptionTier === "Starter"
                ? isFr
                  ? " · Bêta v1"
                  : " · Beta v1"
                : ""}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{statusMeta.desc}</p>
          </div>
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 px-4 py-3 text-center dark:border-emerald-800 dark:bg-emerald-950/30">
            <p className="font-mono text-2xl font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
              {state.user.credits}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
              {s.common.credits}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {quotaBars.map((item) => {
            const pct = item.limit > 0 ? Math.min(100, Math.round((item.used / item.limit) * 100)) : 100;
            const exhausted = item.used >= item.limit;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-[#2D3748] dark:bg-[#0A0E1A]"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      exhausted ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {item.used}/{item.limit}
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar
                    value={pct}
                    colorClass={
                      exhausted
                        ? "bg-rose-600 dark:bg-rose-500"
                        : item.color === "amber"
                          ? "bg-amber-500 dark:bg-amber-400"
                          : item.color === "emerald"
                            ? "bg-emerald-600 dark:bg-emerald-400"
                            : "bg-indigo-600 dark:bg-[#818CF8]"
                    }
                  />
                </div>
                {exhausted && (
                  <p className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    {state.user.credits > 0
                      ? isFr
                        ? "Quota atteint · utilise vos crédits"
                        : "Quota reached · using credits"
                      : isFr
                        ? "Quota atteint · upgradez"
                        : "Quota reached · upgrade needed"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </MindoraCard>

      {/* Pending Payment Confirmation Banner */}
      {pendingTxs.length > 0 && (
        <MindoraCard className="border-amber-300 bg-amber-50/80 p-5 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1 space-y-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {isFr ? "Paiement en attente de confirmation" : "Payment Awaiting Confirmation"}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {isFr
                    ? "Validez la demande sandbox Mobile Money ci-dessous ou annulez la transaction."
                    : "Confirm the Mobile Money sandbox request below or cancel the transaction."}
                </p>
              </div>
              {pendingTxs.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white p-3.5 dark:border-amber-900/60 dark:bg-[#131824]"
                >
                  <div className="text-xs">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {tx.planName} · {tx.amountXaf.toLocaleString()} XAF
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {tx.reference} · {tx.provider === "mtn_momo" ? "MTN MoMo" : "Orange Money"}
                      {tx.phoneNumber ? ` (${tx.phoneNumber})` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={offlineBlocked || busyTxId === tx.id}
                      onClick={() => handleTxAction(tx, "cancel")}
                      className="btn-interactive min-h-[44px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:text-slate-300"
                    >
                      {isFr ? "Annuler" : "Cancel"}
                    </button>
                    <button
                      type="button"
                      disabled={offlineBlocked || busyTxId === tx.id}
                      onClick={() => handleTxAction(tx, "confirm")}
                      className="btn-interactive min-h-[44px] rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {busyTxId === tx.id
                        ? "..."
                        : isFr
                          ? "Simuler confirmation paiement"
                          : "Confirm Sandbox Payment"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </MindoraCard>
      )}

      {/* Plans Grid (Full Parity Mobile & Web) */}
      <div className="grid gap-4 md:grid-cols-3">
        {state.settings.subscriptionPlans.map((plan) => {
          const features = isFr ? plan.featuresFr : plan.featuresEn;
          const isCurrent =
            state.user.subscriptionTier === plan.name && quota.subscriptionStatus !== "expired";
          return (
            <MindoraCard
              key={plan.id}
              className={`flex flex-col justify-between gap-4 ${
                isCurrent ? "ring-2 ring-indigo-500 dark:ring-[#818CF8]" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {isFr ? plan.nameFr : plan.name}
                  </h2>
                  {isCurrent ? (
                    <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                      {isFr ? "Actuel" : "Current"}
                    </span>
                  ) : (
                    plan.badge && (
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                        {plan.badge}
                      </span>
                    )
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                    {isIosNative || plan.priceMonthlyXaf === 0
                      ? isFr
                        ? "Gratuit"
                        : "Free"
                      : `${plan.priceMonthlyXaf.toLocaleString()} XAF`}
                  </span>
                  {!isIosNative && plan.priceMonthlyXaf > 0 && (
                    <span className="text-xs text-slate-500 dark:text-[#94A3B8]">
                      / {isFr ? "mois" : "month"}
                    </span>
                  )}
                </div>
                {(isIosNative || (betaFree && plan.priceMonthlyXaf > 0)) && (
                  <p className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {isIosNative
                      ? isFr
                        ? "Inclus gratuitement pendant la Bêta v1 iOS"
                        : "Included free during iOS Beta v1"
                      : isFr
                        ? "Mode test/sandbox disponible sans carte réelle"
                        : "Sandbox / Demo test checkout enabled"}
                  </p>
                )}
                <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={offlineBlocked || (isCurrent && plan.priceMonthlyXaf === 0)}
                onClick={() => handleOpenCheckout(plan)}
                className={`btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                  isCurrent
                    ? "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    : "bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>
                  {isCurrent
                    ? quota.subscriptionStatus === "expired"
                      ? isFr
                        ? "Renouveler"
                        : "Renew"
                      : isFr
                        ? "Recharger / Renouveler"
                        : "Top up / Renew"
                    : plan.priceMonthlyXaf === 0
                      ? isFr
                        ? "Activer Découverte"
                        : "Switch to Starter"
                      : isFr
                        ? `Choisir ${plan.nameFr}`
                        : `Upgrade to ${plan.name}`}
                </span>
              </button>
            </MindoraCard>
          );
        })}
      </div>

      {/* Transaction History */}
      <MindoraCard className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Historique des paiements" : "Payment History"}
          </h3>
          <span className="font-mono text-xs text-slate-500">
            {(state.paymentTransactions || []).length}
          </span>
        </div>
        {(state.paymentTransactions || []).length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-[#94A3B8]">
            {isFr
              ? "Aucune transaction enregistrée pour le moment."
              : "No transactions recorded yet."}
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-[#2D3748]">
            {state.paymentTransactions.slice(0, 10).map((tx) => (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {tx.planName} · {tx.amountXaf > 0 ? `${tx.amountXaf.toLocaleString()} XAF` : isFr ? "Gratuit" : "Free"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {tx.reference} · {tx.provider} · {tx.createdAt.slice(0, 10)}
                  </p>
                </div>
                {txStatusBadge(tx.status)}
              </div>
            ))}
          </div>
        )}
      </MindoraCard>

      {/* Checkout Modal (0 <select>, BottomSheetPicker + Safe-Area + dvh) */}
      <ResponsiveModal
        open={Boolean(checkoutPlan)}
        onClose={() => !submitting && setCheckoutPlan(null)}
        title={
          checkoutPlan
            ? isIosNative
              ? isFr
                ? `Activer : ${checkoutPlan.nameFr}`
                : `Activate: ${checkoutPlan.name}`
              : isFr
                ? `Souscrire : ${checkoutPlan.nameFr}`
                : `Checkout: ${checkoutPlan.name}`
            : ""
        }
        subtitle={
          checkoutPlan
            ? isIosNative
              ? isFr
                ? "Bêta v1 · Accès gratuit (0 XAF)"
                : "Beta v1 · Free Access"
              : `${checkoutPlan.priceMonthlyXaf.toLocaleString()} XAF / ${isFr ? "mois" : "month"}`
            : undefined
        }
      >
        {checkoutPlan && (
          <form onSubmit={handleSubmitCheckout} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {isIosNative
                  ? isFr
                    ? "Bêta v1.0 iOS : activation instantanée sans paiement ni moyen externe requis."
                    : "iOS Beta v1.0: instant sandbox activation with no external payment required."
                  : isFr
                    ? "Mode Sandbox transparent : utilisez Démo instantanée ou testez le flux MTN MoMo / Orange Money en attente."
                    : "Transparent Sandbox Checkout: choose instant Demo activation or test the pending MTN MoMo / Orange Money flow."}
              </span>
            </div>

            {!isIosNative && (
              <BottomSheetPicker
                label={isFr ? "Moyen de paiement" : "Payment Method"}
                sheetTitle={isFr ? "Choisir un moyen de paiement" : "Choose Payment Method"}
                value={provider}
                options={[
                  {
                    value: "demo_sandbox",
                    label: isFr ? "Activation Démo Instantanée (Sandbox)" : "Instant Demo Activation (Sandbox)",
                  },
                  {
                    value: "mtn_momo",
                    label: "MTN Mobile Money (Sandbox)",
                  },
                  {
                    value: "orange_money",
                    label: "Orange Money (Sandbox)",
                  },
                ]}
                onSelect={(val) => setProvider(val as PaymentProvider)}
              />
            )}

            {!isIosNative && (provider === "mtn_momo" || provider === "orange_money") && checkoutPlan.priceMonthlyXaf > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isFr ? "Numéro Mobile Money (Cameroun)" : "Mobile Money Phone Number"}
                </label>
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="677001122"
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
            )}

            {checkoutError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {checkoutError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="btn-interactive min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-[#2D3748] dark:text-slate-300"
              >
                {s.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || offlineBlocked}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {submitting
                  ? "..."
                  : provider === "demo_sandbox"
                    ? isFr
                      ? "Activer maintenant"
                      : "Activate Now"
                    : isFr
                      ? "Initier le paiement"
                      : "Initiate Payment"}
              </button>
            </div>
          </form>
        )}
      </ResponsiveModal>
    </div>
  );
};

function getNotificationMeta(n: AppNotification) {
  switch (n.type || n.category) {
    case "SESSION_REMINDER":
    case "PLANNER":
      return {
        icon: CalendarClock,
        tone: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300",
      };
    case "EXAM_COUNTDOWN":
    case "EXAM":
      return {
        icon: Hourglass,
        tone: "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
      };
    case "STREAK_PROTECTION":
      return {
        icon: Flame,
        tone: "bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300",
      };
    case "ACHIEVEMENT_UNLOCKED":
    case "ACHIEVEMENT":
      return {
        icon: Award,
        tone: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
      };
    case "BATTLE_CHALLENGE":
    case "BATTLE":
      return {
        icon: Swords,
        tone: "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300",
      };
    case "GROUP_MESSAGE":
    case "COMMUNITY":
      return {
        icon: Users,
        tone: "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300",
      };
    case "DM_MESSAGE":
    case "SOCIAL":
      return {
        icon: MessageCircle,
        tone: "bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300",
      };
    case "WEEKLY_REPORT":
      return {
        icon: BarChart3,
        tone: "bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300",
      };
    default:
      return {
        icon: Bell,
        tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      };
  }
}

type NotifFilterTab = "all" | "battles" | "friends" | "system" | "revisions" | "community";

function getNotificationTab(n: AppNotification): Exclude<NotifFilterTab, "all"> {
  if (n.type === "BATTLE_CHALLENGE" || n.category === "BATTLE") return "battles";
  if (n.type === "DM_MESSAGE" || n.category === "SOCIAL") return "friends";
  if (
    n.type === "GROUP_MESSAGE" ||
    n.category === "COMMUNITY"
  ) {
    return "community";
  }
  if (
    n.type === "SESSION_REMINDER" ||
    n.type === "EXAM_COUNTDOWN" ||
    n.type === "STREAK_PROTECTION" ||
    n.category === "PLANNER" ||
    n.category === "EXAM" ||
    n.category === "FLASHCARD"
  ) {
    return "revisions";
  }
  return "system";
}

function getNotificationDayGroup(createdAt: string, isFr: boolean): { key: string; label: string } {
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) {
    const raw = (createdAt || "").slice(0, 10) || "other";
    return { key: raw, label: raw };
  }
  const key = parsed.toISOString().slice(0, 10);
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  if (key === todayKey) return { key, label: isFr ? "Aujourd'hui" : "Today" };
  if (key === yesterdayKey) return { key, label: isFr ? "Hier" : "Yesterday" };
  return {
    key,
    label: parsed.toLocaleDateString(isFr ? "fr-FR" : "en-US", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  };
}

export const NotificationsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    markNotificationRead,
    markNotificationUnread,
    markAllNotificationsRead,
    clearAllNotifications,
    updateNotificationPrefs,
    localReminderMode,
    triggerStudyReminderTest,
    registerNotificationDevice,
    runNotificationDispatchCheck,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const dailyReminderEnabled = state.notificationPrefs.dailyStudyReminderEnabled !== false;
  const dailyReminderTime = normalizeReminderTime(state.notificationPrefs.dailyStudyReminderTime);
  const [pushStatus, setPushStatus] = useState<string>(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const [showSettingsGuide, setShowSettingsGuide] = useState(false);
  const [checking, setChecking] = useState(false);
  const [activeTab, setActiveTab] = useState<NotifFilterTab>("all");
  const settingsGuide = getOsNotificationSettingsGuide(isFr);

  useEffect(() => {
    runNotificationDispatchCheck(false);
    getNotificationPermissionState()
      .then((perm) => {
        if (perm === "granted") setPushStatus("granted");
        else if (perm === "denied") setPushStatus("denied");
      })
      .catch(() => {});
    if (isCapacitorNative()) {
      isFirebasePushAvailable()
        .then((ready) => {
          if (!ready) {
            setPushStatus((prev) => (prev === "denied" ? "denied" : "unconfigured"));
            return;
          }
          return PushNotifications.checkPermissions().then((perm) => {
            if (perm.receive === "granted") setPushStatus("granted");
            else if (perm.receive === "denied") setPushStatus("denied");
            else setPushStatus("default");
          });
        })
        .catch(() => {});
    }
  }, [runNotificationDispatchCheck]);

  const handleEnablePush = async () => {
    if (pushStatus === "denied") {
      // Never re-prompt in a loop when already denied; guide user to OS settings
      setShowSettingsGuide(true);
      return;
    }
    try {
      if (isCapacitorNative()) {
        const pushPlatform = getNativePlatform() === "ios" ? "ios" : "android";
        const ready = await isFirebasePushAvailable();
        if (!ready) {
          await registerNotificationDevice(undefined, pushPlatform);
          const localPerm = await getNotificationPermissionState();
          setPushStatus(localPerm === "denied" ? "denied" : "unconfigured");
          return;
        }
        const prePerm = await PushNotifications.checkPermissions().catch(() => null);
        if (prePerm?.receive === "denied") {
          setPushStatus("denied");
          setShowSettingsGuide(true);
          return;
        }
        markNotificationPermissionAsked();
        const ok = await registerNotificationDevice(undefined, pushPlatform);
        const perm = await PushNotifications.checkPermissions().catch(() => null);
        if (perm?.receive === "denied") {
          setPushStatus("denied");
        } else {
          setPushStatus(perm?.receive === "granted" || ok ? "granted" : "default");
        }
        return;
      }
      if (typeof Notification !== "undefined" && Notification.requestPermission) {
        if (Notification.permission === "denied") {
          setPushStatus("denied");
          setShowSettingsGuide(true);
          return;
        }
        if (wasNotificationPermissionAsked() && Notification.permission === "default") {
          setShowSettingsGuide(true);
          return;
        }
        markNotificationPermissionAsked();
        const perm = await Notification.requestPermission();
        setPushStatus(perm);
        if (perm === "granted") {
          await registerNotificationDevice(undefined, "web");
        }
        return;
      }
      await registerNotificationDevice(undefined, "web");
      setPushStatus("granted");
    } catch {
      await registerNotificationDevice(undefined, "web");
    }
  };

  const tabDefinitions: Array<{ id: NotifFilterTab; label: string }> = [
    { id: "all", label: isFr ? "Tout" : "All" },
    { id: "battles", label: isFr ? "Défis" : "Battles" },
    { id: "friends", label: isFr ? "Amis" : "Friends" },
    { id: "revisions", label: isFr ? "Révisions" : "Study" },
    { id: "community", label: isFr ? "Communauté" : "Community" },
    { id: "system", label: isFr ? "Système" : "System" },
  ];

  const unreadByTab = React.useMemo(() => {
    const counts: Record<NotifFilterTab, number> = {
      all: 0,
      battles: 0,
      friends: 0,
      revisions: 0,
      community: 0,
      system: 0,
    };
    for (const n of state.notifications) {
      if (!n.read) {
        counts.all += 1;
        counts[getNotificationTab(n)] += 1;
      }
    }
    return counts;
  }, [state.notifications]);

  const filteredNotifications = React.useMemo(
    () =>
      activeTab === "all"
        ? state.notifications
        : state.notifications.filter((n) => getNotificationTab(n) === activeTab),
    [state.notifications, activeTab]
  );

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [notifPage, setNotifPage] = useState(1);
  const NOTIFS_PAGE_SIZE = 15;
  const notifTotalPages = Math.max(1, Math.ceil(filteredNotifications.length / NOTIFS_PAGE_SIZE));
  const safeNotifPage = Math.min(notifPage, notifTotalPages);
  const pagedNotifications = filteredNotifications.slice(
    (safeNotifPage - 1) * NOTIFS_PAGE_SIZE,
    safeNotifPage * NOTIFS_PAGE_SIZE
  );

  const groupedByDay = React.useMemo(() => {
    const groups: Array<{ key: string; label: string; items: AppNotification[] }> = [];
    for (const n of pagedNotifications) {
      const g = getNotificationDayGroup(n.createdAt, isFr);
      const last = groups[groups.length - 1];
      if (last && last.key === g.key) {
        last.items.push(n);
      } else {
        groups.push({ key: g.key, label: g.label, items: [n] });
      }
    }
    return groups;
  }, [pagedNotifications, isFr]);

  const handleDispatchRefresh = async () => {
    setChecking(true);
    await runNotificationDispatchCheck(false);
    setChecking(false);
  };

  return (
    <PullToRefresh onRefresh={handleDispatchRefresh} className="space-y-6">
      <PageHeader
        title={s.profile.notifications}
        subtitle={
          isFr
            ? `${unreadByTab.all} non lue(s) · Rappels, duels, amis, communauté et système`
            : `${unreadByTab.all} unread · Study reminders, battles, friends, community & system`
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDispatchRefresh}
              disabled={checking}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
              <span>{isFr ? "Actualiser" : "Check"}</span>
            </button>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              disabled={unreadByTab.all === 0}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isFr ? "Tout marquer comme lu" : "Mark all as read"}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              disabled={state.notifications.length === 0}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isFr ? "Effacer tout" : "Clear all"}</span>
            </button>
          </div>
        }
      />

      {pushStatus === "denied" ? (
        <MindoraCard className="flex flex-col justify-between gap-4 border-amber-300 bg-amber-50/80 p-4 sm:flex-row sm:items-center dark:border-amber-800 dark:bg-amber-950/35">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-amber-950 dark:text-amber-100">
                {isFr
                  ? "Notifications bloquées dans les paramètres"
                  : "Notifications are blocked in device settings"}
              </p>
              <p className="mt-0.5 text-xs text-amber-900 dark:text-amber-200">
                {settingsGuide.summary}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSettingsGuide(true)}
            className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-[#0A0E1A]"
          >
            <span>{settingsGuide.buttonLabel}</span>
          </button>
        </MindoraCard>
      ) : (
        pushStatus !== "granted" && (
          <MindoraCard className="flex flex-col justify-between gap-4 border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {isFr
                    ? "Activer les notifications push en temps réel"
                    : "Enable real-time push notifications"}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {isFr
                    ? "Recevez vos rappels 15 min avant chaque séance, alertes J-7/J-3/J-1, défis et messages."
                    : "Receive 15-min session reminders, J-7/J-3/J-1 exam countdowns, battles, and messages."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnablePush}
              className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>{isFr ? "Activer les push" : "Enable Push"}</span>
            </button>
          </MindoraCard>
        )
      )}

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label={isFr ? "Catégories de notifications" : "Notification categories"}
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {tabDefinitions.map((tab) => {
          const active = activeTab === tab.id;
          const unreadCount = unreadByTab[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setNotifPage(1);
              }}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white dark:border-[#818CF8] dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              }`}
            >
              <span>{tab.label}</span>
              {unreadCount > 0 && (
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-bold tabular-nums ${
                    active
                      ? "bg-white text-indigo-700 dark:bg-[#0A0E1A] dark:text-[#818CF8]"
                      : "bg-rose-600 text-white"
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {filteredNotifications.length === 0 ? (
        <EmptyState
          illustration="notifications"
          title={
            activeTab === "all"
              ? isFr
                ? "Tu es à jour !"
                : "You're all caught up!"
              : isFr
                ? "Aucune alerte dans cette catégorie"
                : "No alerts in this category"
          }
          description={
            activeTab === "all"
              ? isFr
                ? "Aucune alerte en attente. Vos prochains rappels de révision, défis, amis et messages apparaîtront ici."
                : "No pending alerts. Your upcoming study reminders, peer battles, friends, and messages will appear here."
              : isFr
                ? "Essayez un autre onglet ou revenez à la vue Tout pour voir l'ensemble de vos notifications."
                : "Try another tab or return to All to view your complete notification history."
          }
          action={
            activeTab !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("all");
                  setNotifPage(1);
                }}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Voir toutes les notifications" : "Show all notifications"}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-5">
          {groupedByDay.map((group) => (
            <section key={group.key} className="space-y-3" aria-label={group.label}>
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[#94A3B8]">
                {group.label}
              </h2>
              {group.items.map((n) => {
                const meta = getNotificationMeta(n);
                const Icon = meta.icon;
                const timeLabel = !Number.isNaN(Date.parse(n.createdAt))
                  ? new Date(n.createdAt).toLocaleTimeString(isFr ? "fr-FR" : "en-US", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : n.createdAt;
                return (
                  <MindoraCard
                    key={n.id}
                    onClick={() => {
                      if (!n.read) markNotificationRead(n.id);
                      if (n.targetRoute) navigate(n.targetRoute);
                    }}
                    className={`rounded-2xl p-4 transition ${
                      !n.read
                        ? "border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/25"
                        : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            {!n.read && (
                              <span
                                aria-label={isFr ? "Non lue" : "Unread"}
                                className="h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400"
                              />
                            )}
                            <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                              {isFr ? n.titleFr : n.title}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-slate-600 tabular-nums dark:text-[#94A3B8]">
                            {timeLabel}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700 break-words dark:text-slate-300">
                          {isFr ? n.bodyFr : n.body}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          {n.targetRoute ? (
                            <span className="text-xs font-semibold text-indigo-700 dark:text-[#818CF8]">
                              {isFr ? "Ouvrir →" : "Open →"}
                            </span>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (n.read) markNotificationUnread(n.id);
                              else markNotificationRead(n.id);
                            }}
                            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-slate-200 dark:hover:bg-[#1E2433]"
                          >
                            {n.read
                              ? isFr
                                ? "Marquer non lu"
                                : "Mark unread"
                              : isFr
                                ? "Marquer lu"
                                : "Mark read"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </MindoraCard>
                );
              })}
            </section>
          ))}
          <PaginationBar
            page={safeNotifPage}
            totalItems={filteredNotifications.length}
            pageSize={NOTIFS_PAGE_SIZE}
            onPageChange={setNotifPage}
          />
        </div>
      )}

      <ResponsiveModal
        open={showSettingsGuide}
        onClose={() => setShowSettingsGuide(false)}
        title={settingsGuide.title}
        subtitle={settingsGuide.summary}
      >
        <div className="space-y-4">
          <ol className="space-y-2.5 text-sm text-slate-700 dark:text-[#E2E8F0]">
            {settingsGuide.steps.map((step, idx) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 font-mono text-xs font-bold text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]">
                  {idx + 1}
                </span>
                <span className="pt-0.5 leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSettingsGuide(false)}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "J'ai compris" : "Got it"}
            </button>
          </div>
        </div>
      </ResponsiveModal>

      <MindoraCard className="space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Préférences d'alertes par type" : "Alert Preferences by Type"}
        </h2>
        <div className="space-y-3 border-b border-slate-100 pb-4 dark:border-[#2D3748]">
          <MindoraSwitch
            label={isFr ? "Rappel quotidien de révision (hors-ligne)" : "Daily Local Study Reminder (Offline)"}
            description={
              dailyReminderEnabled
                ? isFr
                  ? `Chaque jour à ${dailyReminderTime} (${localReminderMode === "native" ? (getNativePlatform() === "ios" ? "iOS natif" : "Android natif") : "Fallback interne"})`
                  : `Daily at ${dailyReminderTime} (${localReminderMode === "native" ? (getNativePlatform() === "ios" ? "Native iOS" : "Native Android") : "In-app fallback"})`
                : isFr
                  ? "Désactivé"
                  : "Disabled"
            }
            checked={dailyReminderEnabled}
            onChange={(checked) =>
              updateNotificationPrefs({
                ...state.notificationPrefs,
                dailyStudyReminderEnabled: checked,
                dailyStudyReminderTime: dailyReminderTime,
              })
            }
          />
          {dailyReminderEnabled && (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <div className="flex-1 sm:max-w-xs">
                <BottomSheetPicker
                  label={isFr ? "Heure du rappel" : "Reminder Time"}
                  sheetTitle={isFr ? "Choisir l'heure du rappel" : "Select Reminder Time"}
                  value={dailyReminderTime}
                  options={REMINDER_TIME_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: opt.label,
                    subtitle: isFr ? opt.subtitleFr : opt.subtitleEn,
                  }))}
                  onSelect={(nextTime) =>
                    updateNotificationPrefs({
                      ...state.notificationPrefs,
                      dailyStudyReminderEnabled: true,
                      dailyStudyReminderTime: nextTime,
                    })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => triggerStudyReminderTest()}
                className="btn-interactive inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{isFr ? "Tester" : "Test"}</span>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          {(
            [
              ["studyReminders", isFr ? "Rappels de séances (15 min avant)" : "Study session reminders (15 min before)"],
              ["examCountdown", isFr ? "Compte à rebours examen (J-7, J-3, J-1)" : "Exam countdown alerts (J-7, J-3, J-1)"],
              ["streakProtection", isFr ? "Protection de série (23h sans activité)" : "Streak protection (23h inactivity alert)"],
              ["achievementAlerts", isFr ? "Succès & badges débloqués" : "Unlocked achievements & badges"],
              ["battleChallenges", isFr ? "Défis & quiz battles" : "Peer quiz battle challenges"],
              ["groupMessages", isFr ? "Messages des groupes d'étude" : "Study group messages"],
              ["dmMessages", isFr ? "Messages privés (DM)" : "Direct messages (DM)"],
              ["weeklyReport", isFr ? "Bilan hebdomadaire (dimanche soir)" : "Weekly progress report (Sunday evening)"],
              ["flashcardDueAlerts", isFr ? "Alertes fiches SM-2 dues" : "Due SM-2 flashcard alerts"],
            ] as const
          ).map(([key, label]) => (
            <MindoraSwitch
              key={key}
              label={label}
              checked={state.notificationPrefs[key] ?? true}
              onChange={(checked) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  [key]: checked,
                })
              }
            />
          ))}
        </div>

        <div className="border-t border-slate-200 pt-4 dark:border-[#2D3748]">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Moon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isFr ? "Heures calmes (Ne pas déranger)" : "Quiet Hours (Do Not Disturb)"}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "Suspend l'envoi de notifications push pendant cette plage horaire."
              : "Silences push notifications during your scheduled rest window."}
          </p>
          <div className="mt-3 space-y-3">
            <MindoraSwitch
              label={isFr ? "Activer les heures calmes" : "Enable quiet hours"}
              checked={Boolean(state.notificationPrefs.quietHoursEnabled)}
              onChange={(checked) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  quietHoursEnabled: checked,
                })
              }
            />
            {state.notificationPrefs.quietHoursEnabled && (
              <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFr ? "Début" : "Start"}
                  <input
                    type="time"
                    value={state.notificationPrefs.quietHoursStart || "22:00"}
                    onChange={(e) =>
                      updateNotificationPrefs({
                        ...state.notificationPrefs,
                        quietHoursStart: e.target.value,
                      })
                    }
                    className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFr ? "Fin" : "End"}
                  <input
                    type="time"
                    value={state.notificationPrefs.quietHoursEnd || "07:00"}
                    onChange={(e) =>
                      updateNotificationPrefs({
                        ...state.notificationPrefs,
                        quietHoursEnd: e.target.value,
                      })
                    }
                    className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </MindoraCard>

      <ConfirmActionModal
        open={confirmClearAll}
        onClose={() => setConfirmClearAll(false)}
        onConfirm={() => {
          clearAllNotifications();
          setConfirmClearAll(false);
        }}
        title={isFr ? "Effacer toutes les notifications ?" : "Clear all notifications?"}
        description={
          isFr
            ? "Toutes les alertes actuelles de votre centre de notifications seront supprimées."
            : "All current alerts in your notification center will be permanently cleared."
        }
        confirmLabel={isFr ? "Effacer tout" : "Clear all"}
        cancelLabel={s.common.cancel}
      />
    </PullToRefresh>
  );
};

export const SupportView: React.FC = () => {
  const { state, goBack, navigate, createSupportTicket, refreshSupportPublic } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicket["category"]>("CONTENT");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [faqQuery, setFaqQuery] = useState("");
  const [faqCategory, setFaqCategory] = useState<string>("All");
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  React.useEffect(() => {
    refreshSupportPublic();
  }, [refreshSupportPublic]);

  const filteredFaqs = state.faqEntries
    .filter((f) => f.isPublished)
    .filter((f) => faqCategory === "All" || f.category === faqCategory)
    .filter((f) => {
      if (!faqQuery.trim()) return true;
      const needle = faqQuery.trim().toLowerCase();
      return `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`
        .toLowerCase()
        .includes(needle);
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const activeContacts = state.supportContacts
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim() || submitting) return;
    setSubmitting(true);
    const id = await createSupportTicket(subject, category, message);
    setSubmitting(false);
    if (id) {
      setSubject("");
      setMessage("");
      setShowNew(false);
      navigate(`/support/${id}`);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={s.profile.support}
        subtitle={
          isFr
            ? "Contactez directement l'équipe MINDORA sur WhatsApp, par e-mail ou parcourez la FAQ."
            : "Reach the MINDORA team in one click on WhatsApp, email, phone, or browse the FAQ."
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/profile/feedback")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap shrink-0 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>{isFr ? "Envoyer un feedback" : "Send Feedback"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouveau ticket" : "New Ticket"}</span>
            </button>
          </div>
        }
      />

      {/* Quick Feedback Banner */}
      <MindoraCard className="flex flex-col justify-between gap-3 border-indigo-200 bg-indigo-50/60 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/25">
        <div className="min-w-0 space-y-0.5">
          <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
            {isFr ? "Signaler un bug ou proposer une amélioration" : "Report a bug or suggest a feature"}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {isFr
              ? "Votre retour aide directement l'équipe MINDORA à améliorer l'application."
              : "Your feedback goes straight to the MINDORA team to improve the app."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/profile/feedback")}
          className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>{isFr ? "Envoyer un feedback" : "Send Feedback"}</span>
        </button>
      </MindoraCard>

      {/* Section 1: Direct Admin Contacts */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Contacter un responsable directement" : "Direct Admin Contacts"}
        </h2>
        {activeContacts.length === 0 ? (
          <MindoraCard className="p-4 text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "Aucun contact direct configuré pour le moment."
              : "No direct support contacts configured yet."}
          </MindoraCard>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeContacts.map((contact) => {
              const waDigits = contact.whatsapp.replace(/\D/g, "");
              const telHref = contact.phone.replace(/\s+/g, "");
              const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                isFr
                  ? `Bonjour ${contact.name}, j'ai besoin d'aide sur MINDORA (${state.user.email || "étudiant"}).`
                  : `Hello ${contact.name}, I need help with MINDORA (${state.user.email || "student"}).`
              )}`;
              return (
                <MindoraCard key={contact.id} className="flex flex-col justify-between gap-4">
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {contact.name}
                    </p>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {isFr ? contact.roleFr : contact.role}
                    </p>
                    <p className="mt-1.5 break-all text-xs text-slate-500 dark:text-slate-400">
                      {contact.phone} · {contact.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {waDigits && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span>Email</span>
                      </a>
                    )}
                    {telHref && (
                      <a
                        href={`tel:${telHref}`}
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{isFr ? "Appeler" : "Call"}</span>
                      </a>
                    )}
                  </div>
                </MindoraCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Searchable & Categorized FAQ Accordion */}
      <MindoraCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Questions fréquentes (FAQ)" : "Frequently Asked Questions"}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "All", label: s.common.all },
                { id: "GCE", label: "GCE" },
                { id: "Bac", label: "Bac" },
                { id: "Payments", label: isFr ? "Paiements" : "Payments" },
                { id: "Technical", label: isFr ? "Technique" : "Technical" },
                { id: "Account", label: isFr ? "Compte" : "Account" },
                { id: "AI", label: "IA" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFaqCategory(cat.id)}
                className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  faqCategory === cat.id
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          enterKeyHint="search"
          value={faqQuery}
          onChange={(e) => setFaqQuery(e.target.value)}
          placeholder={
            isFr
              ? "Rechercher dans la FAQ (GCE, Bac, Paiements, Hors-ligne...)"
              : "Search FAQ (GCE, Bac, Payments, Offline...)"
          }
          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        {filteredFaqs.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            {isFr ? "Aucune question ne correspond à votre recherche." : "No FAQ matches your query."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
                        {faq.category}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {isFr ? faq.questionFr : faq.questionEn}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-indigo-600 dark:text-[#818CF8]" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                          {isFr ? faq.answerFr : faq.answerEn}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </MindoraCard>

      {showNew && (
        <MindoraCard>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isFr ? "Objet de votre demande" : "Ticket subject"}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <BottomSheetPicker
              label={isFr ? "Catégorie" : "Category"}
              sheetTitle={isFr ? "Catégorie du ticket" : "Ticket Category"}
              value={category}
              options={[
                { value: "CONTENT", label: isFr ? "Contenu / Annales" : "Content / Past Papers" },
                { value: "TECHNICAL", label: isFr ? "Problème technique" : "Technical Issue" },
                { value: "BILLING", label: isFr ? "Abonnement et crédits" : "Billing & Credits" },
                { value: "AI_REPORT", label: isFr ? "Signalement Tuteur IA" : "AI Response Review" },
                { value: "OTHER", label: isFr ? "Autre" : "Other" },
              ]}
              onSelect={(val) => setCategory(val as SupportTicket["category"])}
            />
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isFr ? "Décrivez votre besoin..." : "Describe your question or issue..."}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submitting ? s.common.loading : s.common.submit}
              </button>
            </div>
          </form>
        </MindoraCard>
      )}

      {/* Section 3: Support Tickets */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Mes tickets d'assistance" : "My Support Tickets"}
        </h2>
        {state.supportTickets.length === 0 ? (
          <EmptyState
            illustration="learn"
            title={isFr ? "Aucun ticket de support" : "No support tickets"}
            description={
              isFr
                ? "Besoin d'aide sur un sujet, un bug ou une réponse IA ? Créez un ticket ou contactez un responsable sur WhatsApp."
                : "Need help with syllabus content, a bug, or an AI answer? Open a ticket or message us on WhatsApp."
            }
            action={
              <button
                type="button"
                onClick={() => setShowNew(true)}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Ouvrir un ticket" : "Create Ticket"}
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {state.supportTickets.map((t) => (
              <MindoraCard
                key={t.id}
                onClick={() => navigate(`/support/${t.id}`)}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3">
                  <LifeBuoy className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {t.subject}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.category} · {t.replies.length} {isFr ? "messages" : "replies"} · {t.updatedAt}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {t.status}
                </span>
              </MindoraCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const TicketDetailView: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const { state, goBack, replySupportTicket } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const ticket = state.supportTickets.find((t) => t.id === ticketId);
  const [reply, setReply] = useState("");

  if (!ticket) return <PageHeader title="Ticket not found" onBack={goBack} />;

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    replySupportTicket(ticket.id, reply);
    setReply("");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={ticket.subject}
        subtitle={`${ticket.category} · ${ticket.status}`}
        onBack={goBack}
      />

      <div className="space-y-3">
        {ticket.replies.map((r) => (
          <MindoraCard
            key={r.id}
            className={
              r.isStaff
                ? "border-indigo-200 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20"
                : ""
            }
          >
            <p className="text-xs font-semibold text-slate-500">
              {r.author} · {r.createdAt}
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">
              {r.message}
            </p>
          </MindoraCard>
        ))}
      </div>

      <form onSubmit={handleReply} className="flex flex-wrap gap-2 sm:flex-nowrap">
        <input
          type="text"
          enterKeyHint="send"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder={isFr ? "Ajouter une réponse..." : "Write a reply..."}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="min-h-[44px] w-full shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:w-auto"
        >
          {isFr ? "Envoyer" : "Reply"}
        </button>
      </form>
    </div>
  );
};
