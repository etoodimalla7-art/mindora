import React, { useEffect, useState } from "react";
import { Activity, AlertTriangle, Database, FileText, Radio, RefreshCw, Server, Users } from "lucide-react";
import { apiRequest, getWsBaseUrl, loadSession } from "../lib/api";
import { useI18n } from "../i18n";
import { DashboardSkeleton, ErrorBanner, useToast } from "../components/UiFeedback";

interface AdminStats {
  users: { total: number; active: number; admins: number; new_this_week: number };
  documents: { total: number; pending: number; approved: number };
  papers: { total: number; published: number; draft: number };
  activity: { sessions_today: number; uploads_today: number };
}

interface HealthOut {
  overall: string;
  services: Array<{ name: string; status: string; latency_ms?: number; detail?: string }>;
  version?: string;
}

interface LiveActivitySnapshot {
  generated_at: string;
  active_users: { last_5m: number; last_1h: number; last_24h: number };
  active_sessions: number;
  exams_in_progress: number;
  documents_pending: number;
  questions_pending: number;
  tickets_open: number;
  alerts: Array<{ id: string; severity: string; code: string; count: number; message: string }>;
  recent_events: Array<{ type: string; actor?: string; target?: string; at?: string }>;
}

interface LiveEvent {
  type: string;
  payload: unknown;
  at: string;
}

export function DashboardPage() {
  const { dict } = useI18n();
  const { pushToast } = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [health, setHealth] = useState<HealthOut | null>(null);
  const [live, setLive] = useState<LiveActivitySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [wsOk, setWsOk] = useState(false);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (manual = false) => {
    setError(null);
    if (!stats) setLoading(true);
    try {
      const [s, h, l] = await Promise.all([
        apiRequest<AdminStats>("/admin/stats"),
        apiRequest<HealthOut>("/admin/system/health").catch(() => null),
        apiRequest<LiveActivitySnapshot>("/admin/activity/live").catch(() => null),
      ]);
      setStats(s);
      setHealth(h);
      if (l) setLive(l);
      if (manual) pushToast(dict.common.successSaved, "info");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      if (manual) pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const timer = window.setInterval(() => {
      loadData();
    }, 30000);

    const session = loadSession();
    let ws: WebSocket | null = null;
    if (session?.accessToken && typeof WebSocket !== "undefined") {
      try {
        ws = new WebSocket(
          `${getWsBaseUrl()}/admin/events?token=${encodeURIComponent(session.accessToken)}`
        );
        ws.onopen = () => setWsOk(true);
        ws.onclose = () => setWsOk(false);
        ws.onmessage = (msg) => {
          try {
            const parsed = JSON.parse(msg.data);
            if (parsed.type === "ping" || parsed.type === "pong") return;
            setEvents((prev) => [
              { type: parsed.type, payload: parsed.payload, at: new Date().toLocaleTimeString() },
              ...prev.slice(0, 19),
            ]);
          } catch {
            // ignore malformed frame
          }
        };
      } catch {
        setWsOk(false);
      }
    }
    return () => {
      window.clearInterval(timer);
      ws?.close();
    };
  }, []);

  const cards = stats
    ? [
        { label: dict.dashboard.totalUsers, value: stats.users.total, icon: Users, color: "var(--brand)" },
        { label: dict.dashboard.activeUsers, value: stats.users.active, icon: Activity, color: "var(--success)" },
        { label: dict.dashboard.pendingDocs, value: live?.documents_pending ?? stats.documents.pending, icon: FileText, color: "var(--warning)" },
        { label: dict.dashboard.publishedPapers, value: stats.papers.published, icon: Database, color: "var(--info)" },
        { label: dict.dashboard.sessionsToday, value: stats.activity.sessions_today, icon: Server, color: "var(--accent)" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{dict.dashboard.title}</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {dict.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="inline-flex items-center gap-2 px-3 min-h-12 rounded-lg text-xs font-medium border"
            style={{
              backgroundColor: wsOk ? "var(--success-soft)" : "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: wsOk ? "var(--success)" : "var(--text-secondary)",
            }}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{wsOk ? dict.dashboard.wsConnected : dict.dashboard.wsDisconnected}</span>
          </div>
          <button
            type="button"
            onClick={() => loadData(true)}
            className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{dict.common.refresh}</span>
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => loadData(true)} retryLabel={dict.common.retry} />}

      {loading && !stats ? <DashboardSkeleton /> : null}

      {live?.active_users && (
        <section
          aria-label={dict.dashboard.autoRefreshHint}
          className="p-5 rounded-xl border space-y-4"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-code" style={{ color: "var(--text-muted)" }}>
            <span>{dict.dashboard.autoRefreshHint}</span>
            <span>
              {dict.dashboard.lastUpdated}: {new Date(live.generated_at).toLocaleTimeString()}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: dict.dashboard.live5m, value: live.active_users?.last_5m ?? 0 },
              { label: dict.dashboard.live1h, value: live.active_users?.last_1h ?? 0 },
              { label: dict.dashboard.live24h, value: live.active_users?.last_24h ?? 0 },
              { label: dict.dashboard.activeSessions, value: live.active_sessions ?? 0 },
              { label: dict.dashboard.examsInProgress, value: live.exams_in_progress ?? 0 },
              { label: dict.dashboard.pendingQuestions, value: live.questions_pending ?? 0 },
              { label: dict.dashboard.openTickets, value: live.tickets_open ?? 0 },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-lg border"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {item.label}
                </div>
                <div className="text-xl font-bold font-mono-code tabular-nums mt-1">{item.value}</div>
              </div>
            ))}
          </div>

          {live.alerts.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: "var(--warning)" }}>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{dict.dashboard.alertsTitle}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {live.alerts.map((al) => (
                  <div
                    key={al.id}
                    className="p-3 rounded-lg border text-xs"
                    style={{
                      backgroundColor: al.severity === "critical" ? "var(--danger-soft)" : "var(--warning-soft)",
                      borderColor: al.severity === "critical" ? "var(--danger)" : "var(--warning)",
                      color: al.severity === "critical" ? "var(--danger)" : "var(--warning)",
                    }}
                  >
                    {al.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="p-5 rounded-xl border"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                  {c.label}
                </span>
                <Icon className="w-4 h-4" style={{ color: c.color }} />
              </div>
              <div className="text-2xl font-bold font-mono-code tabular-nums">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div
          className="p-5 rounded-xl border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-semibold mb-4">{dict.dashboard.systemHealth}</h2>
          <div className="space-y-3">
            {(health?.services || []).map((svc) => (
              <div
                key={svc.name}
                className="flex items-center justify-between p-3 rounded-lg border"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <div>
                  <div className="text-sm font-medium capitalize">{svc.name}</div>
                  {svc.detail && (
                    <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {svc.detail}
                    </div>
                  )}
                </div>
                <span
                  className="text-xs font-mono-code font-semibold uppercase"
                  style={{ color: svc.status === "ok" ? "var(--success)" : "var(--warning)" }}
                >
                  {svc.status}
                  {svc.latency_ms ? ` · ${svc.latency_ms.toFixed(1)}ms` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          className="p-5 rounded-xl border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-semibold mb-4">{dict.dashboard.liveEvents}</h2>
          {events.length === 0 && (!live?.recent_events || live.recent_events.length === 0) ? (
            <div className="text-sm py-8 text-center" style={{ color: "var(--text-muted)" }}>
              {dict.common.noData}
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {events.map((ev, idx) => (
                <div
                  key={`ws-${idx}`}
                  className="p-2.5 rounded-lg border text-xs flex items-start justify-between gap-2"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <span className="font-mono-code font-semibold" style={{ color: "var(--brand)" }}>
                      {ev.type}
                    </span>
                    <div className="mt-0.5 truncate max-w-xs" style={{ color: "var(--text-secondary)" }}>
                      {JSON.stringify(ev.payload)}
                    </div>
                  </div>
                  <span className="font-mono-code" style={{ color: "var(--text-muted)" }}>{ev.at}</span>
                </div>
              ))}
              {(live?.recent_events || []).map((ev, idx) => (
                <div
                  key={`snap-${idx}`}
                  className="p-2.5 rounded-lg border text-xs flex items-start justify-between gap-2"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <span className="font-mono-code font-semibold" style={{ color: "var(--info)" }}>
                      {ev.type}
                    </span>
                    <div className="mt-0.5 truncate max-w-xs" style={{ color: "var(--text-secondary)" }}>
                      {ev.actor || "system"} {ev.target ? `→ ${ev.target}` : ""}
                    </div>
                  </div>
                  <span className="font-mono-code" style={{ color: "var(--text-muted)" }}>
                    {ev.at ? new Date(ev.at).toLocaleTimeString() : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
