import React, { useRef, useState } from "react";
import {
  Award,
  BarChart3,
  Bell,
  Camera,
  Check,
  ChevronRight,
  CreditCard,
  Flame,
  Info,
  LifeBuoy,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  Swords,
  Trash2,
  Trophy,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, AppTheme, ExamStatus, SessionStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  MindoraLogo,
  PageHeader,
  ProgressBar,
  ReadinessRing,
} from "../components/MindoraComponents";

export const ProfileView: React.FC = () => {
  const { state, navigate, unreadNotificationCount, updateProfile, logout } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateProfile({ avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const initials = state.user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const menuRows = [
    { path: "/progress", icon: BarChart3, label: s.profile.progress },
    {
      path: "/achievements",
      icon: Award,
      label: s.social.achievements,
      meta: `${state.userAchievements.length}/${state.achievementsCatalog.length || 12}`,
    },
    {
      path: "/battles",
      icon: Swords,
      label: s.social.battles,
      meta: `${state.user.xp || 0} XP`,
    },
    {
      path: "/leaderboard",
      icon: Trophy,
      label: s.social.leaderboard,
    },
    ...(state.user.role === "admin"
      ? [
          {
            path: "/admin/study-groups",
            icon: Shield,
            label: isFr ? "Console Groupes Officiels" : "Official Groups Admin",
          },
        ]
      : []),
    {
      path: "/notifications",
      icon: Bell,
      label: s.profile.notifications,
      meta: unreadNotificationCount > 0 ? `${unreadNotificationCount}` : undefined,
    },
    {
      path: "/subscriptions",
      icon: CreditCard,
      label: s.profile.subscriptions,
      meta: state.user.subscriptionTier,
    },
    { path: "/support", icon: LifeBuoy, label: s.profile.support },
    { path: "/settings", icon: Settings, label: s.profile.settings },
    { path: "/about", icon: Info, label: s.profile.about },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={s.profile.title} />

      <MindoraCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              {state.user.avatarUrl ? (
                <img
                  src={state.user.avatarUrl}
                  alt={state.user.name}
                  className="h-16 w-16 rounded-2xl object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 font-display text-xl font-bold text-white">
                  {initials || "ST"}
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Upload avatar"
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-lg border border-white bg-slate-900 text-white shadow-xs dark:border-slate-900 dark:bg-indigo-500"
              >
                <Camera className="h-3 w-3" />
              </button>
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {state.user.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {state.user.email}
                {state.user.city ? ` · ${state.user.city}` : ""}
              </p>
              <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {state.user.country} · {state.user.educationSystem} · {state.user.level}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/profile/edit")}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {s.profile.editProfile}
          </button>
        </div>

        {state.user.bio && (
          <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            {state.user.bio}
          </p>
        )}

        {state.user.subjects.length > 0 && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {isFr ? "Matières : " : "Subjects: "}
            </span>
            {state.user.subjects.join(" · ")}
          </p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {state.user.credits}
            </p>
            <p className="text-[11px] text-slate-500">{s.common.credits}</p>
          </div>
          <div>
            <p className="inline-flex items-center gap-1 font-display text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              <Flame className="h-4 w-4" />
              {state.user.streakDays}d
            </p>
            <p className="text-[11px] text-slate-500">{s.home.streak}</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {(state.user.totalMinutesStudied / 60).toFixed(1)}h
            </p>
            <p className="text-[11px] text-slate-500">{s.home.studyTime}</p>
          </div>
        </div>
      </MindoraCard>

      <MindoraCard className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
        {menuRows.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.path}
              type="button"
              onClick={() => navigate(row.path)}
              className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>{row.label}</span>
              </span>
              <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
                {row.meta && <span>{row.meta}</span>}
                <ChevronRight className="h-4 w-4" />
              </span>
            </button>
          );
        })}
      </MindoraCard>

      <button
        type="button"
        onClick={() => logout()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900 dark:bg-slate-900 dark:hover:bg-rose-950/40"
      >
        <LogOut className="h-4 w-4" />
        <span>{s.profile.signOut}</span>
      </button>
    </div>
  );
};

export const EditProfileView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    updateProfile,
    verifyEmailChangeOtp,
    addCustomSubject,
    deleteCustomSubject,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const catalog = state.settings;
  const user = state.user;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || "");
  const [bio, setBio] = useState(user.bio || "");
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || "");
  const [country, setCountry] = useState(user.country);
  const [city, setCity] = useState(user.city || "");
  const [educationSystem, setEducationSystem] = useState(user.educationSystem);
  const [level, setLevel] = useState(user.level);
  const [specialty, setSpecialty] = useState(user.specialty || "");
  const [subjects, setSubjects] = useState<string[]>(user.subjects);
  const [targetExamDate, setTargetExamDate] = useState(user.targetExamDate || "");
  const [language, setLanguage] = useState<AppLanguage>(user.language);
  const [aiStyle, setAiStyle] = useState(user.aiStyle);

  const [subjectSearch, setSubjectSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingEmailChange, setPendingEmailChange] = useState<string | null>(
    user.pendingNewEmail || null
  );
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const levelOptions = catalog.educationLevels
    .filter((l) => l.systemId === educationSystem)
    .sort((a, b) => a.order - b.order);

  const toggleSubject = (subj: string) => {
    setSubjects((prev) =>
      prev.includes(subj) ? prev.filter((x) => x !== subj) : [...prev, subj]
    );
  };

  const filteredSubjects = catalog.mergedSubjects.filter((subj) =>
    subj.toLowerCase().includes(subjectSearch.trim().toLowerCase())
  );
  const exactMatch = catalog.mergedSubjects.some(
    (s) => s.toLowerCase() === subjectSearch.trim().toLowerCase()
  );

  const handleAddSubject = async () => {
    const clean = subjectSearch.trim();
    if (clean.length < 2) return;
    const ok = await addCustomSubject(clean, level);
    if (ok) {
      setSubjects((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
      setSubjectSearch("");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const res = await updateProfile({
      name,
      email,
      phone,
      bio,
      dateOfBirth,
      country,
      city,
      educationSystem,
      level,
      specialty,
      subjects,
      targetExamDate,
      language,
      aiStyle,
    });
    setSaving(false);
    if (res.ok && res.emailVerificationRequired && res.pendingEmail) {
      setPendingEmailChange(res.pendingEmail);
    } else if (res.ok) {
      navigate("/profile");
    }
  };

  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyingEmail) return;
    setVerifyingEmail(true);
    const res = await verifyEmailChangeOtp(emailOtpCode);
    setVerifyingEmail(false);
    if (res.ok) {
      setPendingEmailChange(null);
      setEmailOtpCode("");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={s.profile.editProfile}
        subtitle={
          isFr
            ? "Mettez à jour vos coordonnées, votre niveau scolaire et vos matières."
            : "Update your personal details, academic level, specialty, and subjects."
        }
        onBack={goBack}
      />

      {pendingEmailChange && (
        <MindoraCard className="border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/30">
          <form onSubmit={handleVerifyEmailChange} className="space-y-3">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {isFr
                ? `Vérification requise pour ${pendingEmailChange} — saisissez le code à 6 chiffres envoyé par e-mail :`
                : `Verify email change to ${pendingEmailChange} — enter the 6-digit code sent to that address:`}
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={emailOtpCode}
                onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="6-digit OTP"
                className="w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={verifyingEmail || emailOtpCode.length !== 6}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                {verifyingEmail ? s.common.loading : isFr ? "Confirmer l'e-mail" : "Confirm Email"}
              </button>
            </div>
          </form>
        </MindoraCard>
      )}

      <MindoraCard>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.auth.fullName}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.auth.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Téléphone" : "Phone Number"}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+237 6XX XXX XXX"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Date de naissance" : "Date of Birth"}
              </label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Biographie" : "Bio"}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">{bio.length}/200</span>
            </div>
            <textarea
              rows={2}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                isFr
                  ? "Votre objectif académique ou établissement..."
                  : "Share your exam target or academic focus..."
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Pays" : "Country"}
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {catalog.countries.map((c) => (
                  <option key={c.code} value={c.name}>
                    {isFr ? c.nameFr : c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Ville" : "City"}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={isFr ? "Ex : Yaoundé, Douala..." : "e.g. Yaoundé, Douala..."}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Système éducatif" : "Education System"}
              </label>
              <select
                value={educationSystem}
                onChange={(e) => {
                  const nextSys = e.target.value;
                  setEducationSystem(nextSys);
                  const first = catalog.educationLevels.find((l) => l.systemId === nextSys)?.name;
                  if (first) setLevel(first);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {catalog.educationSystems.map((sys) => (
                  <option key={sys.id} value={sys.id}>
                    {isFr ? sys.nameFr : sys.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Niveau / Classe" : "Level / Grade"}
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {levelOptions.map((lvl) => (
                  <option key={lvl.id} value={lvl.name}>
                    {isFr ? lvl.nameFr : lvl.name} ({lvl.source})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Spécialité" : "Specialty"}
              </label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {catalog.specialties.map((sp) => {
                  const lbl = isFr ? sp.nameFr : sp.nameEn;
                  return (
                    <option key={sp.id} value={lbl}>
                      {lbl}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.planner.examDate}
              </label>
              <input
                type="date"
                value={targetExamDate}
                onChange={(e) => setTargetExamDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Langue préférée" : "Language"}
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value={AppLanguage.EN}>English</option>
                <option value={AppLanguage.FR}>Français</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Style du Tuteur IA" : "AI Tutor Style"}
              </label>
              <select
                value={aiStyle}
                onChange={(e) => setAiStyle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {catalog.aiStyles.map((st) => (
                  <option key={st.id} value={st.id}>
                    {isFr ? st.fr : st.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subjects & Custom Subjects */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Matières actives & personnalisées" : "Subjects & Custom Subjects"}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder={
                  isFr
                    ? "Rechercher ou ajouter une matière..."
                    : "Filter or add custom subject..."
                }
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {subjectSearch.trim().length >= 2 && !exactMatch && (
                <button
                  type="button"
                  onClick={handleAddSubject}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isFr ? "Ajouter" : "Add"}</span>
                </button>
              )}
            </div>
            <div className="grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredSubjects.map((subj) => {
                const selected = subjects.includes(subj);
                const customObj = catalog.customSubjects.find(
                  (cs) => cs.name.toLowerCase() === subj.toLowerCase()
                );
                return (
                  <div
                    key={subj}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className="flex flex-1 items-center gap-2 text-left"
                    >
                      <span className="truncate">{subj}</span>
                      {customObj && (
                        <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                          {isFr ? "Perso" : "Custom"}
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-1.5">
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {customObj && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteCustomSubject(customObj.id);
                            setSubjects((prev) => prev.filter((x) => x !== customObj.name));
                          }}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={goBack}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{s.common.save}</span>
            </button>
          </div>
        </form>
      </MindoraCard>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const { state, goBack, setLanguage, setTheme, updateProfile } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={s.profile.settings} onBack={goBack} />

      <MindoraCard className="space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Apparence" : "Theme"}
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { val: AppTheme.SYSTEM, label: isFr ? "Système" : "System", icon: Monitor },
            { val: AppTheme.LIGHT, label: isFr ? "Clair" : "Light", icon: Sun },
            { val: AppTheme.DARK, label: isFr ? "Sombre" : "Dark", icon: Moon },
          ].map((item) => {
            const Icon = item.icon;
            const active = state.theme === item.val;
            return (
              <button
                key={item.val}
                type="button"
                onClick={() => setTheme(item.val)}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </MindoraCard>

      <MindoraCard className="space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Langue" : "Language"}
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { val: AppLanguage.EN, label: "English" },
            { val: AppLanguage.FR, label: "Français" },
          ].map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => setLanguage(item.val)}
              className={`rounded-xl border py-2.5 text-xs font-semibold ${
                state.language === item.val
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </MindoraCard>

      <MindoraCard className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Style du Tuteur IA" : "AI Tutor Pedagogy Style"}
        </h2>
        <select
          value={state.user.aiStyle}
          onChange={(e) => updateProfile({ aiStyle: e.target.value })}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          {state.settings.aiStyles.map((st) => (
            <option key={st.id} value={st.id}>
              {isFr ? st.fr : st.en}
            </option>
          ))}
        </select>
      </MindoraCard>
    </div>
  );
};

export const ProgressAnalyticsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    examReadinessPercent,
    subjectReadinessList,
    averageExamScore,
    totalDueFlashcards,
    totalFlashcards,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const submittedExams = state.mockExams.filter((e) => e.status === ExamStatus.SUBMITTED);
  const completedSessions = state.studyPlans.reduce(
    (acc, p) => acc + p.sessions.filter((x) => x.status === SessionStatus.COMPLETED).length,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader title={s.profile.progress} onBack={goBack} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MindoraCard className="flex items-center gap-4 p-4">
          <ReadinessRing percent={examReadinessPercent} size={74} strokeWidth={7} />
          <div>
            <p className="text-xs text-slate-500">{s.home.readiness}</p>
            <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {examReadinessPercent}%
            </p>
          </div>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-xs text-slate-500">{isFr ? "Score moyen examens" : "Avg Mock Exam"}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {averageExamScore !== null ? `${averageExamScore}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {submittedExams.length} {isFr ? "épreuves notées" : "graded exams"}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-xs text-slate-500">{s.home.sessionsDone}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {completedSessions}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {(state.user.totalMinutesStudied / 60).toFixed(1)} {s.common.hours}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-xs text-slate-500">{s.learn.flashcards}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalFlashcards - totalDueFlashcards}/{totalFlashcards}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalDueFlashcards} {isFr ? "dues aujourd'hui" : "due today"}
          </p>
        </MindoraCard>
      </div>

      {subjectReadinessList.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title={isFr ? "Aucune statistique par matière" : "No subject analytics yet"}
          description={
            isFr
              ? "Ajoutez des matières dans votre profil ou créez un planning de révision pour suivre votre progression."
              : "Add subjects in your profile or create a study plan to start tracking mastery."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/planner/create")}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              {s.planner.newPlan}
            </button>
          }
        />
      ) : (
        <MindoraCard className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {s.home.subjectProgress}
          </h2>
          <div className="space-y-4">
            {subjectReadinessList.map((item) => (
              <div key={item.subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {item.subject}
                  </span>
                  <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {item.progressPercent}%
                  </span>
                </div>
                <ProgressBar value={item.progressPercent} />
              </div>
            ))}
          </div>
        </MindoraCard>
      )}
    </div>
  );
};

export const AboutView: React.FC = () => {
  const { state, goBack, navigate } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={s.profile.about} onBack={goBack} />

      <MindoraCard className="space-y-4 p-6">
        <MindoraLogo size="md" />
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {isFr
            ? "MINDORA est un compagnon de révision bilingue (EN/FR) aligné sur les programmes du Cameroun (MINESEC, MINESUP) et les référentiels internationaux."
            : "MINDORA is a bilingual (EN/FR) exam mastery platform aligned with Cameroon MINESEC/MINESUP curricula and international academic tracks."}
        </p>
        <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Version</p>
            <p className="mt-0.5 font-mono">1.0.0</p>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              {isFr ? "Données & Confidentialité" : "Data & Privacy"}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                {isFr
                  ? "Métriques calculées sur votre travail réel"
                  : "Metrics computed strictly from real study work"}
              </span>
            </p>
          </div>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate("/support")}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
          >
            {s.profile.support}
          </button>
        </div>
      </MindoraCard>
    </div>
  );
};
