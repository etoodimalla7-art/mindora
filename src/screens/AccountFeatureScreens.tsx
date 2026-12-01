import React, { useState } from "react";
import {
  Bell,
  Check,
  CreditCard,
  HelpCircle,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import {
  AppBadge,
  AppEmptyState,
  AppSurface,
  ConfirmDialog,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";
import type { SubscriptionPlan } from "../types/mindora";

export const SubscriptionsScreen: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { state, confirmSubscriptionPlaceholder, cancelSubscription } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.subscriptions} onBack={onBack} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {state.activeSubscription && (
          <AppSurface highlighted className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <AppBadge label={isFr ? "Abonnement actif" : "Active Plan"} tone="success" />
              <h2 className="font-bold text-lg text-slate-900 dark:text-slate-100 pt-1">
                {state.activeSubscription.planName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {state.activeSubscription.periodEnd
                  ? `${isFr ? "Valable jusqu'au" : "Renews"} ${new Date(
                      state.activeSubscription.periodEnd
                    ).toLocaleDateString()}`
                  : "Active"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="px-4 py-2 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              {isFr ? "Résilier" : "Cancel Subscription"}
            </button>
          </AppSurface>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.plansCatalog.map((plan) => {
            const isCurrent = state.activeSubscription?.planName === plan.name;
            const isFree = plan.amountMinor === 0;
            return (
              <AppSurface
                key={plan.id}
                highlighted={plan.tier === "pro"}
                className="p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <AppBadge label={plan.tier.toUpperCase()} tone={plan.tier === "pro" ? "primary" : "neutral"} />
                    {isCurrent && <AppBadge label={isFr ? "Actif" : "Active"} tone="success" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">{plan.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{plan.description}</p>
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {isFree
                      ? isFr
                        ? "Gratuit"
                        : "Free"
                      : `${plan.amountMinor.toLocaleString()} ${plan.currency}`}
                    {!isFree && (
                      <span className="text-xs font-normal text-slate-500">/{plan.billingCycle}</span>
                    )}
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || isFree}
                  onClick={() => setPendingPlan(plan)}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold transition"
                >
                  {isCurrent
                    ? isFr
                      ? "Plan actuel"
                      : "Current Plan"
                    : isFree
                    ? isFr
                      ? "Inclus par défaut"
                      : "Included"
                    : isFr
                    ? "Choisir ce forfait"
                    : "Choose Plan"}
                </button>
              </AppSurface>
            );
          })}
        </div>
      </div>

      {/* Billing Placeholder Dialog (TODO: connect real payment gateway) */}
      {pendingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  {pendingPlan.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {pendingPlan.amountMinor.toLocaleString()} {pendingPlan.currency} / {pendingPlan.billingCycle}
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              {/* TODO: Connect production payment checkout webhook */}
              {isFr
                ? "Espace de paiement de démonstration (TODO passerelle de paiement). Active l'aperçu de l'abonnement localement sans facturation réelle."
                : "Billing checkout placeholder (TODO payment gateway integration). Preview Pro features locally with zero real charge."}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingPlan(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmSubscriptionPlaceholder(pendingPlan.code);
                  setPendingPlan(null);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isFr ? "Activer l'aperçu" : "Activate Preview"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        title={isFr ? "Résilier l'abonnement ?" : "Cancel subscription?"}
        message={
          isFr
            ? "Tu passeras au forfait gratuit à la fin de l'aperçu."
            : "Your account will revert to the Free tier immediately."
        }
        confirmLabel={s.confirm}
        cancelLabel={s.cancel}
        destructive
        onCancel={() => setCancelOpen(false)}
        onConfirm={() => {
          cancelSubscription();
          setCancelOpen(false);
        }}
      />
    </div>
  );
};

export const NotificationsScreen: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { state, markNotificationRead, updateNotificationPreferences } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const prefs = state.notificationPrefs;

  const togglePref = (key: keyof typeof prefs) => {
    updateNotificationPreferences({ ...prefs, [key]: !prefs[key] });
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.notifications} onBack={onBack} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <AppSurface className="p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            {isFr ? "Préférences d'alerte" : "Notification Preferences"}
          </h2>
          {(
            [
              { key: "enabled", label: isFr ? "Activer les notifications" : "Enable study notifications" },
              { key: "sessionReminders", label: isFr ? "Rappels de session" : "Daily session reminders" },
              { key: "examCountdown", label: isFr ? "Compte à rebours examen" : "Exam countdown milestones" },
              { key: "streakReminders", label: isFr ? "Protection de série" : "Streak protection alerts" },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800 cursor-pointer"
            >
              <span className="text-sm text-slate-700 dark:text-slate-300">{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={() => togglePref(item.key)}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>
          ))}
        </AppSurface>

        <div className="space-y-2.5">
          {state.notifications.length === 0 ? (
            <AppEmptyState
              icon={<Bell className="w-6 h-6" />}
              title={isFr ? "Aucune notification" : "You're all caught up"}
              description={isFr ? "Les alertes d'étude apparaîtront ici." : "Study alerts will appear here."}
            />
          ) : (
            state.notifications.map((n) => (
              <AppSurface
                key={n.id}
                highlighted={!n.isRead}
                onClick={() => markNotificationRead(n.id)}
                className="p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {n.title}
                    </span>
                    {!n.isRead && <AppBadge label={isFr ? "Nouveau" : "New"} tone="primary" />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
                </div>
              </AppSurface>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const SupportTicketsScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, createSupportTicket } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [modalOpen, setModalOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [desc, setDesc] = useState("");
  const [priority, setPriority] = useState("medium");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !desc.trim()) return;
    createSupportTicket(subject, desc, priority);
    setSubject("");
    setDesc("");
    setModalOpen(false);
  };

  return (
    <div className="pb-8">
      <MindoraTopBar
        title={s.support}
        onBack={onBack}
        rightContent={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? "Nouveau ticket" : "New Ticket"}</span>
          </button>
        }
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-3">
        {state.tickets.length === 0 ? (
          <AppEmptyState
            icon={<HelpCircle className="w-6 h-6" />}
            title={isFr ? "Aucun ticket de support" : "No support tickets"}
            description={
              isFr
                ? "Un problème avec un sujet ou l'application ? Ouvre un ticket d'assistance."
                : "Need help with syllabus alignment or your account? Open a support ticket."
            }
            actionLabel={isFr ? "Contacter le support" : "Create Ticket"}
            onAction={() => setModalOpen(true)}
          />
        ) : (
          state.tickets.map((tkt) => (
            <AppSurface
              key={tkt.id}
              onClick={() => onNavigate({ name: "support-detail", ticketId: tkt.id })}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <AppBadge label={tkt.status} tone="info" />
                  <AppBadge label={tkt.priority} tone={tkt.priority === "high" ? "danger" : "neutral"} />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate pt-1">
                  {tkt.subject}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{tkt.description}</p>
              </div>
              <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
            </AppSurface>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              {isFr ? "Nouveau ticket" : "New Support Ticket"}
            </h3>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isFr ? "Sujet" : "Subject"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <textarea
              rows={3}
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={isFr ? "Décris ta demande..." : "Describe your issue..."}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                {s.send}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const SupportTicketDetailScreen: React.FC<{
  ticketId: string;
  onBack: () => void;
}> = ({ ticketId, onBack }) => {
  const { state, replySupportTicket } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const ticket = state.tickets.find((t) => t.id === ticketId);
  const [reply, setReply] = useState("");

  if (!ticket) {
    return (
      <div>
        <MindoraTopBar title="Ticket" onBack={onBack} />
        <div className="p-6 text-center text-sm text-slate-500">Ticket not found.</div>
      </div>
    );
  }

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    replySupportTicket(ticket.id, reply);
    setReply("");
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={ticket.subject} onBack={onBack} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <AppSurface className="p-5 space-y-2">
          <div className="flex items-center gap-2">
            <AppBadge label={ticket.status} tone="info" />
            <AppBadge label={ticket.priority} tone="neutral" />
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap pt-1">
            {ticket.description}
          </p>
        </AppSurface>

        <div className="space-y-2.5">
          {ticket.messages.map((m) => (
            <AppSurface
              key={m.id}
              highlighted={m.isAdmin}
              className="p-4 space-y-1"
            >
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {m.isAdmin ? "MINDORA Support" : m.authorEmail || "You"}
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200">{m.body}</p>
            </AppSurface>
          ))}
        </div>

        <form onSubmit={handleReply} className="flex gap-2">
          <input
            type="text"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={isFr ? "Écrire une réponse..." : "Write a reply..."}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>{s.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
