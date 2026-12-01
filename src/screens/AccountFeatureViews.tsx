import React, { useState } from "react";
import {
  Bell,
  Check,
  CreditCard,
  LifeBuoy,
  Plus,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SupportTicket } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { EmptyState, MindoraCard, PageHeader } from "../components/MindoraComponents";

export const SubscriptionsView: React.FC = () => {
  const { state, goBack, activatePlanPlaceholder } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.profile.subscriptions}
        subtitle={
          isFr
            ? `Offre actuelle : ${state.user.subscriptionTier} · ${state.user.credits} crédits disponibles`
            : `Current plan: ${state.user.subscriptionTier} · ${state.user.credits} credits available`
        }
        onBack={goBack}
      />

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        {isFr
          ? "Note de démonstration : l'intégration Flutterwave / Mobile Money est simulée localement (TODO passerelle de paiement en production)."
          : "Demo billing notice: Live payment checkout (Flutterwave / Mobile Money) is stubbed as a TODO placeholder in this standalone web build."}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {state.settings.subscriptionPlans.map((plan) => {
          const isCurrent = state.user.subscriptionTier === plan.name;
          const features = isFr ? plan.featuresFr : plan.featuresEn;
          return (
            <MindoraCard
              key={plan.id}
              className={`flex flex-col justify-between gap-5 ${
                isCurrent ? "border-indigo-600 ring-1 ring-indigo-600/30 dark:border-indigo-400" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {isFr ? plan.nameFr : plan.name}
                  </h2>
                  {plan.badge && (
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                  {plan.priceMonthlyXaf === 0
                    ? isFr
                      ? "Gratuit"
                      : "Free"
                    : `${plan.priceMonthlyXaf.toLocaleString()} XAF`}
                  {plan.priceMonthlyXaf > 0 && (
                    <span className="text-xs font-normal text-slate-500">
                      /{isFr ? "mois" : "mo"} (${plan.priceMonthlyUsd})
                    </span>
                  )}
                </p>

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
                disabled={isCurrent}
                onClick={() => activatePlanPlaceholder(plan.id)}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold ${
                  isCurrent
                    ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>
                  {isCurrent
                    ? isFr
                      ? "Offre active"
                      : "Current Plan"
                    : isFr
                      ? "Activer (Démo)"
                      : "Switch Plan (Demo)"}
                </span>
              </button>
            </MindoraCard>
          );
        })}
      </div>
    </div>
  );
};

export const NotificationsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    markNotificationRead,
    markAllNotificationsRead,
    updateNotificationPrefs,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.profile.notifications}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {isFr ? "Tout marquer lu" : "Mark all read"}
          </button>
        }
      />

      {state.notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={isFr ? "Aucune notification" : "No notifications yet"}
          description={
            isFr
              ? "Vos rappels de révision, fiches SM-2 dues et alertes d'examen apparaîtront ici."
              : "Your study reminders, due SM-2 alerts, and exam milestones will appear here."
          }
        />
      ) : (
        <div className="space-y-3">
          {state.notifications.map((n) => (
            <MindoraCard
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.targetRoute) navigate(n.targetRoute);
              }}
              className={`p-4 ${!n.read ? "border-indigo-300 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Bell className={`mt-0.5 h-4 w-4 ${!n.read ? "text-indigo-600" : "text-slate-400"}`} />
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {isFr ? n.titleFr : n.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {isFr ? n.bodyFr : n.body}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{n.createdAt}</span>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}

      <MindoraCard className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Préférences d'alertes" : "Alert Preferences"}
        </h2>
        {(
          [
            ["studyReminders", isFr ? "Rappels de séances" : "Study session reminders"],
            ["flashcardDueAlerts", isFr ? "Alertes fiches SM-2 dues" : "Due SM-2 flashcard alerts"],
            ["examCountdown", isFr ? "Compte à rebours examen" : "Exam countdown milestones"],
            ["groupMessages", isFr ? "Messages des groupes d'étude" : "Study group messages"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between text-sm">
            <span className="text-slate-700 dark:text-slate-300">{label}</span>
            <input
              type="checkbox"
              checked={state.notificationPrefs[key]}
              onChange={(e) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  [key]: e.target.checked,
                })
              }
              className="h-4 w-4 accent-indigo-600"
            />
          </label>
        ))}
      </MindoraCard>
    </div>
  );
};

export const SupportView: React.FC = () => {
  const { state, goBack, navigate, createSupportTicket } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicket["category"]>("CONTENT");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
    <div className="space-y-6">
      <PageHeader
        title={s.profile.support}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Nouveau ticket" : "New Ticket"}</span>
          </button>
        }
      />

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
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicket["category"])}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="CONTENT">{isFr ? "Contenu / Annales" : "Content / Past Papers"}</option>
              <option value="TECHNICAL">{isFr ? "Problème technique" : "Technical Issue"}</option>
              <option value="BILLING">{isFr ? "Abonnement et crédits" : "Billing & Credits"}</option>
              <option value="AI_REPORT">{isFr ? "Signalement Tuteur IA" : "AI Response Review"}</option>
              <option value="OTHER">{isFr ? "Autre" : "Other"}</option>
            </select>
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
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600"
              >
                {s.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submitting ? s.common.loading : s.common.submit}
              </button>
            </div>
          </form>
        </MindoraCard>
      )}

      {state.supportTickets.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="h-6 w-6" />}
          title={isFr ? "Aucun ticket de support" : "No support tickets"}
          description={
            isFr
              ? "Besoin d'aide sur un sujet, un bug ou une réponse IA ? Créez un ticket."
              : "Need help with syllabus content, a bug, or an AI answer? Open a ticket."
          }
          action={
            <button
              type="button"
              onClick={() => setShowNew(true)}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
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

      <form onSubmit={handleReply} className="flex gap-2">
        <input
          type="text"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder={isFr ? "Ajouter une réponse..." : "Write a reply..."}
          className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          {isFr ? "Envoyer" : "Reply"}
        </button>
      </form>
    </div>
  );
};
