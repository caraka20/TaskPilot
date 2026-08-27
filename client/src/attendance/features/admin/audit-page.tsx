"use client";

import { useEffect, useMemo, useState } from "react";
import { FileClock, History, Search, ShieldCheck } from "lucide-react";
import { api } from "@attendance/lib/api";
import { formatDate } from "@attendance/lib/format";
import type { AuditLog } from "@attendance/types/api";
import { Badge } from "@attendance/components/ui/badge";
import { Card } from "@attendance/components/ui/card";
import { Alert, EmptyState, LoadingState } from "@attendance/components/ui/feedback";
import { Input, Select } from "@attendance/components/ui/form";
import { Page, PageHeader } from "@attendance/components/ui/page";

const actionLabels: Record<string, string> = {
  CREATE: "membuat",
  UPDATE: "memperbarui",
  DELETE: "menghapus",
  SOFT_DELETE: "menonaktifkan",
  RESET_PASSWORD: "mereset password",
  SET_RATE: "mengubah tarif",
  CREATE_BACKDATED: "mencatat absensi",
  APPROVE: "menyetujui",
  REJECT: "menolak",
  CORRECT: "mengoreksi",
  DEACTIVATE: "menonaktifkan",
  ASSIGN: "memberikan tugas",
};

const entityLabels: Record<string, string> = {
  User: "Akun user",
  Product: "Produk",
  UserProductRate: "Tarif borongan",
  DailyRate: "Tarif harian",
  WorkEntry: "Absensi",
  Payment: "Pembayaran",
  DashboardNote: "Catatan dashboard",
  TaskTemplate: "Master tugas",
  TaskAssignment: "Penugasan",
};

const attentionActions = new Set([
  "DELETE",
  "SOFT_DELETE",
  "RESET_PASSWORD",
  "SET_RATE",
  "REJECT",
  "CORRECT",
  "DEACTIVATE",
]);

export function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [query, setQuery] = useState("");
  const [entity, setEntity] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ logs: AuditLog[] }>("/admin/audit?limit=200")
      .then((result) => setLogs(result.logs))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Audit gagal dimuat."))
      .finally(() => setLoading(false));
  }, []);

  const entities = useMemo(
    () => [...new Set(logs.map((log) => log.entityType))].sort(),
    [logs],
  );

  const todaySummary = useMemo(() => {
    const todayLogs = logs.filter((log) => isToday(log.createdAt));

    return {
      total: todayLogs.length,
      attendance: todayLogs.filter((log) => log.entityType === "WorkEntry").length,
      attention: todayLogs.filter((log) => attentionActions.has(log.action)).length,
    };
  }, [logs]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return logs
      .filter((log) => {
        if (entity !== "ALL" && log.entityType !== entity) return false;

        return !term || [
          log.actor.name,
          log.actor.username,
          log.reason,
          log.action,
          log.entityType,
          log.entityId,
        ].some((value) => value?.toLowerCase().includes(term));
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [entity, logs, query]);

  return (
    <Page>
      <PageHeader
        eyebrow="Aktivitas penting"
        title="Riwayat aktivitas"
        description="Lihat absensi dan perubahan penting tanpa detail teknis yang tidak diperlukan."
      />

      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          icon={History}
          label="Aktivitas hari ini"
          value={loading ? "—" : todaySummary.total}
          tone="blue"
        />
        <SummaryCard
          icon={FileClock}
          label="Absensi hari ini"
          value={loading ? "—" : todaySummary.attendance}
          tone="emerald"
        />
        <SummaryCard
          icon={ShieldCheck}
          label="Perlu diperhatikan"
          value={loading ? "—" : todaySummary.attention}
          tone="amber"
        />
      </section>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <Input
              className="pl-10"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari user atau aktivitas…"
            />
          </div>

          <Select
            className="sm:max-w-64"
            value={entity}
            onChange={(event) => setEntity(event.target.value)}
          >
            <option value="ALL">Semua aktivitas</option>
            {entities.map((item) => (
              <option key={item} value={item}>
                {entityLabels[item] ?? item}
              </option>
            ))}
          </Select>
        </div>

        {!loading && filtered.length > 0 ? (
          <div className="border-b border-slate-100 px-4 py-2.5 text-[11px] font-semibold text-slate-500 sm:px-5">
            {filtered.length} aktivitas ditemukan
          </div>
        ) : null}

        {loading ? (
          <div className="p-4">
            <LoadingState label="Membaca aktivitas..." />
          </div>
        ) : filtered.length ? (
          <div className="divide-y divide-slate-100">
            {filtered.map((log) => {
              const needsAttention = attentionActions.has(log.action);

              return (
                <article className="flex gap-3 p-4 sm:px-5" key={log.id}>
                  <span
                    className={[
                      "mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl",
                      needsAttention
                        ? "bg-amber-50 text-amber-700"
                        : log.entityType === "WorkEntry"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-blue-50 text-blue-700",
                    ].join(" ")}
                  >
                    {needsAttention ? <ShieldCheck size={16} /> : <FileClock size={16} />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <p className="text-xs leading-5 text-slate-700">
                        <span className="font-extrabold text-slate-900">{log.actor.name}</span>{" "}
                        {activityText(log)}
                      </p>
                      {needsAttention ? (
                        <Badge>{entityLabels[log.entityType] ?? log.entityType}</Badge>
                      ) : (
                        <Badge tone="blue">{entityLabels[log.entityType] ?? log.entityType}</Badge>
                      )}
                    </div>

                    {log.reason ? (
                      <p className="mt-1 text-[11px] leading-5 text-slate-500">{log.reason}</p>
                    ) : null}

                    <p className="mt-1.5 text-[10px] font-medium text-slate-400">
                      {formatActivityDate(log.createdAt)} · @{log.actor.username}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Aktivitas tidak ditemukan"
            description="Coba ubah kata kunci atau filter aktivitas."
          />
        )}
      </Card>
    </Page>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof History;
  label: string;
  value: number | string;
  tone: "blue" | "emerald" | "amber";
}) {
  const toneClasses = {
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${toneClasses[tone]}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-black leading-none text-slate-900">{value}</p>
        <p className="mt-1 truncate text-[11px] font-semibold text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function activityText(log: AuditLog) {
  const entity = (entityLabels[log.entityType] ?? log.entityType).toLowerCase();

  if (log.entityType === "WorkEntry") {
    if (log.action === "CREATE" || log.action === "CREATE_BACKDATED") return "mencatat absensi";
    if (log.action === "APPROVE") return "menyetujui absensi";
    if (log.action === "REJECT") return "menolak absensi";
    if (log.action === "CORRECT" || log.action === "UPDATE") return "mengoreksi absensi";
  }

  return `${actionLabels[log.action] ?? log.action.toLowerCase()} ${entity}`;
}

function isToday(value: string) {
  const date = new Date(value);
  const today = new Date();

  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function formatActivityDate(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const time = formatDate(value, { hour: "2-digit", minute: "2-digit" });

  if (isSameDay(date, today)) return `Hari ini, ${time}`;
  if (isSameDay(date, yesterday)) return `Kemarin, ${time}`;

  return formatDate(value, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}
