import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Search, Shield, Trash2, UserCheck, UserX } from "lucide-react";
import { apiRequest, apiRequestWithMeta } from "../lib/api";
import { useI18n } from "../i18n";
import { ErrorBanner, TableSkeleton, useToast } from "../components/UiFeedback";

interface UserRow {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
}

const PAGE_SIZE = 20;

export function UsersPage() {
  const { dict } = useI18n();
  const { pushToast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const load = async (targetPage = page) => {
    setError(null);
    if (users.length === 0) setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("limit", String(PAGE_SIZE));
      params.set("offset", String(targetPage * PAGE_SIZE));
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (verifiedFilter) params.set("verified", verifiedFilter);

      const { data, headers } = await apiRequestWithMeta<UserRow[]>(`/admin/users?${params.toString()}`);
      setUsers(data);
      const headerTotal = Number(headers.get("X-Total-Count"));
      setTotal(Number.isFinite(headerTotal) && headerTotal >= 0 ? headerTotal : data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, roleFilter, statusFilter, verifiedFilter]);

  const selectedIds = Object.entries(selected)
    .filter(([, v]) => v)
    .map(([k]) => k);

  const toggleStatus = async (u: UserRow) => {
    setError(null);
    try {
      await apiRequest(`/admin/users/${u.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          is_active: !u.is_active,
          reason: u.is_active ? "Suspended by admin" : null,
        }),
      });
      pushToast(dict.common.successSaved);
      await load(page);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      pushToast(msg, "error");
    }
  };

  const toggleRole = async (u: UserRow) => {
    setError(null);
    try {
      await apiRequest(`/admin/users/${u.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ is_admin: !u.is_admin }),
      });
      pushToast(dict.common.successSaved);
      await load(page);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      pushToast(msg, "error");
    }
  };

  const softDeleteUser = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/users/${id}`, { method: "DELETE" });
      pushToast(dict.common.successSaved);
      await load(page);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      pushToast(msg, "error");
    }
  };

  const bulkSuspend = async () => {
    if (!selectedIds.length) return;
    await apiRequest("/admin/users/bulk-suspend", {
      method: "POST",
      body: JSON.stringify({ user_ids: selectedIds, reason: "Suspended by admin" }),
    });
    setSelected({});
    pushToast(dict.common.successSaved);
    await load(page);
  };

  const bulkPromote = async () => {
    if (!selectedIds.length) return;
    await apiRequest("/admin/users/bulk-promote", {
      method: "POST",
      body: JSON.stringify({ user_ids: selectedIds }),
    });
    setSelected({});
    pushToast(dict.common.successSaved);
    await load(page);
  };

  const bulkDelete = async () => {
    if (!selectedIds.length) return;
    await apiRequest("/admin/users/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ user_ids: selectedIds }),
    });
    setSelected({});
    pushToast(dict.common.successSaved);
    await load(page);
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{dict.users.title}</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {dict.users.subtitle}
          </p>
        </div>

        <div className="text-xs font-mono-code tabular-nums" style={{ color: "var(--text-muted)" }}>
          {total} {dict.users.totalResults}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          load(0);
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-4" style={{ color: "var(--text-muted)" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.common.search}
            className="w-full pl-9 pr-3 min-h-12 rounded-lg border text-sm outline-none"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <select
          aria-label={dict.users.role}
          value={roleFilter}
          onChange={(e) => {
            setPage(0);
            setRoleFilter(e.target.value);
          }}
          className="px-3 min-h-12 rounded-lg border text-sm"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <option value="">{dict.users.filterRoleAll}</option>
          <option value="student">Student</option>
          <option value="admin">Admin</option>
        </select>

        <select
          aria-label={dict.common.status}
          value={statusFilter}
          onChange={(e) => {
            setPage(0);
            setStatusFilter(e.target.value);
          }}
          className="px-3 min-h-12 rounded-lg border text-sm"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <option value="">{dict.users.filterStatusAll}</option>
          <option value="active">{dict.common.active}</option>
          <option value="suspended">{dict.common.inactive}</option>
        </select>

        <select
          aria-label={dict.users.verified}
          value={verifiedFilter}
          onChange={(e) => {
            setPage(0);
            setVerifiedFilter(e.target.value);
          }}
          className="px-3 min-h-12 rounded-lg border text-sm"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <option value="">{dict.users.filterVerifiedAll}</option>
          <option value="true">{dict.users.verified}</option>
          <option value="false">{dict.users.unverified}</option>
        </select>

        <button
          type="submit"
          className="px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
        >
          {dict.common.search}
        </button>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={bulkSuspend}
              className="px-3 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--warning-soft)", color: "var(--warning)" }}
            >
              {dict.users.bulkSuspend} ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={bulkPromote}
              className="px-3 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--brand-soft)", color: "var(--brand)" }}
            >
              {dict.users.bulkPromote} ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={bulkDelete}
              className="px-3 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
            >
              {dict.users.bulkDelete} ({selectedIds.length})
            </button>
          </div>
        )}
      </form>

      {error && <ErrorBanner message={error} onRetry={() => load(page)} retryLabel={dict.common.retry} />}

      {loading && users.length === 0 ? (
        <TableSkeleton rows={5} cols={6} />
      ) : (
      <div
        className="rounded-xl border overflow-x-auto"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b text-xs" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
              <th className="p-3 w-10"></th>
              <th className="p-3">{dict.users.email}</th>
              <th className="p-3">{dict.users.name}</th>
              <th className="p-3">{dict.common.status}</th>
              <th className="p-3">{dict.users.verified}</th>
              <th className="p-3">{dict.users.role}</th>
              <th className="p-3">{dict.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center" style={{ color: "var(--text-muted)" }}>
                  {dict.common.noData}
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="border-b last:border-0" style={{ borderColor: "var(--border-subtle)" }}>
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={u.email}
                      checked={!!selected[u.id]}
                      onChange={(e) => setSelected((prev) => ({ ...prev, [u.id]: e.target.checked }))}
                    />
                  </td>
                  <td className="p-3 font-medium">
                    <Link to={`/users/${u.id}`} style={{ color: "var(--brand)" }}>
                      {u.email}
                    </Link>
                  </td>
                  <td className="p-3">{u.full_name || "—"}</td>
                  <td className="p-3">
                    <span
                      className="text-xs font-mono-code font-semibold"
                      style={{ color: u.is_active ? "var(--success)" : "var(--danger)" }}
                    >
                      {u.is_active ? dict.common.active : dict.common.inactive}
                    </span>
                  </td>
                  <td className="p-3 text-xs font-mono-code" style={{ color: u.is_verified ? "var(--success)" : "var(--text-muted)" }}>
                    {u.is_verified ? dict.users.verified : dict.users.unverified}
                  </td>
                  <td className="p-3">
                    {u.is_admin ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--accent)" }}>
                        <Shield className="w-3.5 h-3.5" /> Admin
                      </span>
                    ) : (
                      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        Student
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleStatus(u)}
                        className="px-3 min-h-12 rounded-lg text-xs border cursor-pointer inline-flex items-center gap-1"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        {u.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        <span>{u.is_active ? dict.users.suspend : dict.users.unsuspend}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleRole(u)}
                        className="px-3 min-h-12 rounded-lg text-xs border cursor-pointer"
                        style={{ borderColor: "var(--border-subtle)", color: "var(--brand)" }}
                      >
                        {dict.users.promote}
                      </button>
                      <button
                        type="button"
                        aria-label={`${dict.users.softDelete} ${u.email}`}
                        onClick={() => softDeleteUser(u.id)}
                        className="min-h-12 min-w-12 flex items-center justify-center rounded-lg cursor-pointer"
                        style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="text-xs font-mono-code tabular-nums" style={{ color: "var(--text-muted)" }}>
          {dict.common.page} {page + 1} {dict.common.of} {totalPages}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{dict.common.previous}</span>
          </button>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <span>{dict.common.next}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
