import React, { useEffect, useState } from "react";
import { Save, Wrench } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useI18n } from "../i18n";
import { ErrorBanner, TableSkeleton, useToast } from "../components/UiFeedback";

interface FeatureFlag {
  key: string;
  enabled: boolean;
  description: string | null;
  rollout_percentage?: number;
  environment?: string;
}

interface AppSetting {
  key: string;
  value: unknown;
  description: string | null;
}

interface MaintenanceOut {
  enabled: boolean;
  message: string;
}

interface SettingsOptionsOut {
  identity: {
    name?: string;
    tagline?: string;
    logo_url?: string;
    primary_color?: string;
  };
  languages: {
    default?: string;
    active?: string[];
  };
  education_systems: string[];
  subjects: string[];
  levels: string[];
  years: number[];
}

export function SettingsPage() {
  const { dict } = useI18n();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [rolloutDrafts, setRolloutDrafts] = useState<Record<string, number>>({});
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [maintEnabled, setMaintEnabled] = useState(false);
  const [maintMsg, setMaintMsg] = useState("");

  // Structured identity & taxonomy editors
  const [appName, setAppName] = useState("MINDORA");
  const [appTagline, setAppTagline] = useState("");
  const [appLogoUrl, setAppLogoUrl] = useState("");
  const [appPrimaryColor, setAppPrimaryColor] = useState("#6366f1");
  const [defaultLang, setDefaultLang] = useState("fr");
  const [activeLangs, setActiveLangs] = useState("fr,en");
  const [systemsCsv, setSystemsCsv] = useState("");
  const [subjectsCsv, setSubjectsCsv] = useState("");
  const [levelsCsv, setLevelsCsv] = useState("");
  const [yearsCsv, setYearsCsv] = useState("");

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    if (flags.length === 0 && settings.length === 0) setLoading(true);
    try {
      const [f, s, m, opts] = await Promise.all([
        apiRequest<FeatureFlag[]>("/admin/settings/feature-flags"),
        apiRequest<AppSetting[]>("/admin/settings"),
        apiRequest<MaintenanceOut>("/admin/settings/maintenance"),
        apiRequest<SettingsOptionsOut>("/admin/settings/options").catch(() => null),
      ]);
      setFlags(f);
      const rolls: Record<string, number> = {};
      f.forEach((item) => {
        rolls[item.key] = item.rollout_percentage ?? 100;
      });
      setRolloutDrafts(rolls);

      setSettings(s);
      const map: Record<string, string> = {};
      s.forEach((item) => {
        map[item.key] = typeof item.value === "string" ? item.value : JSON.stringify(item.value);
      });
      setDraftValues(map);
      setMaintEnabled(m.enabled);
      setMaintMsg(m.message || "");

      if (opts) {
        setAppName(String(opts.identity?.name ?? "MINDORA"));
        setAppTagline(String(opts.identity?.tagline ?? ""));
        setAppLogoUrl(String(opts.identity?.logo_url ?? ""));
        setAppPrimaryColor(String(opts.identity?.primary_color ?? "#6366f1"));
        setDefaultLang(String(opts.languages?.default ?? "fr"));
        setActiveLangs((opts.languages?.active || ["fr", "en"]).join(","));
        setSystemsCsv((opts.education_systems || []).join(", "));
        setSubjectsCsv((opts.subjects || []).join(", "));
        setLevelsCsv((opts.levels || []).join(", "));
        setYearsCsv((opts.years || []).join(", "));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateFlag = async (flag: FeatureFlag, nextEnabled: boolean, nextRollout?: number) => {
    setError(null);
    try {
      await apiRequest(`/admin/settings/feature-flags/${encodeURIComponent(flag.key)}`, {
        method: "PUT",
        body: JSON.stringify({
          enabled: nextEnabled,
          rollout_percentage: nextRollout ?? rolloutDrafts[flag.key] ?? 100,
        }),
      });
      setStatusMsg(dict.common.successSaved);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const saveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      await apiRequest("/admin/settings/maintenance", {
        method: "POST",
        body: JSON.stringify({ enabled: maintEnabled, message: maintMsg }),
      });
      setStatusMsg(dict.common.successSaved);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const patchSetting = async (key: string, value: unknown) => {
    await apiRequest(`/admin/settings/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: JSON.stringify({ value }),
    });
  };

  const saveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const langs = activeLangs.split(",").map((x) => x.trim()).filter(Boolean);
      await Promise.all([
        patchSetting("app.name", appName),
        patchSetting("app.tagline", appTagline),
        patchSetting("app.logo_url", appLogoUrl),
        patchSetting("app.primary_color", appPrimaryColor),
        patchSetting("languages.default", defaultLang),
        patchSetting("languages.active", langs),
      ]);
      setStatusMsg(dict.common.successSaved);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const saveTaxonomy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const systems = systemsCsv.split(",").map((x) => x.trim()).filter(Boolean);
      const subjects = subjectsCsv.split(",").map((x) => x.trim()).filter(Boolean);
      const levels = levelsCsv.split(",").map((x) => x.trim()).filter(Boolean);
      const years = yearsCsv
        .split(",")
        .map((x) => parseInt(x.trim(), 10))
        .filter((n) => Number.isFinite(n));
      await Promise.all([
        patchSetting("education_systems", systems),
        patchSetting("subjects", subjects),
        patchSetting("levels", levels),
        patchSetting("years", years),
      ]);
      setStatusMsg(dict.common.successSaved);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const saveSetting = async (key: string) => {
    const raw = draftValues[key] ?? "";
    let parsed: unknown = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = raw;
    }
    try {
      await patchSetting(key, parsed);
      setStatusMsg(dict.common.successSaved);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{dict.settings.title}</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {dict.settings.subtitle}
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} retryLabel={dict.common.retry} />}
      {loading && flags.length === 0 && settings.length === 0 && <TableSkeleton rows={4} cols={3} />}
      {statusMsg && (
        <div className="p-3 rounded-lg border text-sm" style={{ backgroundColor: "var(--success-soft)", borderColor: "var(--success)", color: "var(--success)" }}>
          {statusMsg}
        </div>
      )}

      <form
        onSubmit={saveMaintenance}
        className="p-5 rounded-xl border space-y-4"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: maintEnabled ? "var(--warning)" : "var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2 font-semibold">
          <Wrench className="w-4 h-4" style={{ color: "var(--warning)" }} />
          <span>{dict.settings.maintenanceMode}</span>
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={maintEnabled}
            onChange={(e) => setMaintEnabled(e.target.checked)}
          />
          <span>{dict.settings.maintenanceEnabled}</span>
        </label>

        <input
          value={maintMsg}
          onChange={(e) => setMaintMsg(e.target.value)}
          placeholder={dict.settings.maintenanceMessage}
          className="w-full px-3 min-h-12 rounded-lg border text-sm"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        />

        <button
          type="submit"
          className="px-5 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
        >
          {dict.settings.saveMaintenance}
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={saveIdentity}
          className="p-5 rounded-xl border space-y-4"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-semibold">{dict.settings.identityTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.brandName}
              </label>
              <input
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.primaryColor}
              </label>
              <input
                value={appPrimaryColor}
                onChange={(e) => setAppPrimaryColor(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.brandTagline}
              </label>
              <input
                value={appTagline}
                onChange={(e) => setAppTagline(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.defaultLanguage}
              </label>
              <select
                value={defaultLang}
                onChange={(e) => setDefaultLang(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <option value="fr">fr</option>
                <option value="en">en</option>
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.activeLanguages}
              </label>
              <input
                value={activeLangs}
                onChange={(e) => setActiveLangs(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
          >
            <Save className="w-4 h-4" />
            <span>{dict.common.save}</span>
          </button>
        </form>

        <form
          onSubmit={saveTaxonomy}
          className="p-5 rounded-xl border space-y-4"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-semibold">{dict.settings.curriculumTaxonomy}</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.systemsList}
              </label>
              <input
                value={systemsCsv}
                onChange={(e) => setSystemsCsv(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-xs font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.subjectsList}
              </label>
              <input
                value={subjectsCsv}
                onChange={(e) => setSubjectsCsv(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-xs font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.levelsList}
              </label>
              <input
                value={levelsCsv}
                onChange={(e) => setLevelsCsv(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-xs font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.settings.yearsList}
              </label>
              <input
                value={yearsCsv}
                onChange={(e) => setYearsCsv(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-xs font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
          >
            <Save className="w-4 h-4" />
            <span>{dict.common.save}</span>
          </button>
        </form>
      </div>

      <div className="p-5 rounded-xl border space-y-3" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
        <h2 className="font-semibold">{dict.settings.featureFlags}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {flags.map((f) => {
            const pct = rolloutDrafts[f.key] ?? f.rollout_percentage ?? 100;
            return (
              <div
                key={f.key}
                className="p-4 rounded-lg border space-y-3"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono-code text-xs font-semibold">{f.key}</div>
                    {f.description && (
                      <div className="text-xs" style={{ color: "var(--text-muted)" }}>{f.description}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => updateFlag(f, !f.enabled)}
                    className="px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: f.enabled ? "var(--success-soft)" : "var(--bg-surface)",
                      color: f.enabled ? "var(--success)" : "var(--text-secondary)",
                    }}
                  >
                    {f.enabled ? dict.common.active : dict.common.inactive}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-xs font-mono-code tabular-nums shrink-0" style={{ color: "var(--text-secondary)" }}>
                    {dict.settings.rolloutLabel}: {pct}%
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={pct}
                    onChange={(e) => setRolloutDrafts((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => updateFlag(f, f.enabled, pct)}
                    className="px-3 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {dict.common.save}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-5 rounded-xl border space-y-3" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
        <h2 className="font-semibold">{dict.settings.appSettings}</h2>
        <div className="space-y-2">
          {settings.map((s) => (
            <div
              key={s.key}
              className="p-3 rounded-lg border flex flex-wrap items-center gap-3"
              style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
            >
              <div className="w-48 font-mono-code text-xs font-semibold" style={{ color: "var(--brand)" }}>
                {s.key}
              </div>
              <input
                value={draftValues[s.key] ?? ""}
                onChange={(e) => setDraftValues((prev) => ({ ...prev, [s.key]: e.target.value }))}
                className="flex-1 min-w-[200px] px-3 min-h-12 rounded-lg border text-xs font-mono-code"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
              <button
                type="button"
                onClick={() => saveSetting(s.key)}
                className="inline-flex items-center gap-1.5 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--brand-soft)", color: "var(--brand)" }}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{dict.common.save}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
