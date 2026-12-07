"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import {errorUtils, reservationApi} from "@/lib/api";
import {isProviderRole, normalizeRole} from "@/lib/roles";
import type {ReservationRowData} from "@/components/reservations";

export type PeriodFilter = "upcoming" | "past";

function startDateTime(r: ReservationRowData): Date | null {
  const t = (r.time || "00:00").slice(0, 8);
  const d = new Date(`${r.date}T${t.length === 5 ? `${t}:00` : t}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isUpcomingRow(r: ReservationRowData): boolean {
  const status = (r.status || "").toUpperCase();
  if (status === "COMPLETED" || status === "CANCELLED" || status === "REJECTED") {
    return false;
  }
  const dt = startDateTime(r);
  if (!dt) return status === "PENDING" || status === "CONFIRMED";
  return dt.getTime() >= Date.now();
}

function normalizeRow(raw: Record<string, unknown>): ReservationRowData {
  const serviceDetails = raw.service_details as ReservationRowData["service_details"];
  const providerDetails = raw.provider_details as ReservationRowData["provider_details"];
  const clientDetails = raw.client_details as ReservationRowData["client_details"];
  const service = raw.service as ReservationRowData["service"];
  const provider = raw.provider as ReservationRowData["provider"];
  return {
    id: raw.id as number | string,
    date: String(raw.date || ""),
    time:
      typeof raw.time === "string" ? raw.time : String(raw.time || ""),
    end_time: (raw.end_time as string | null) ?? null,
    status: String(raw.status || ""),
    service_name:
      (raw.service_name as string | null) ||
      serviceDetails?.name ||
      null,
    service: service ?? null,
    service_details: serviceDetails ?? null,
    service_names: (raw.service_names as string[] | null) ?? null,
    provider_name: (raw.provider_name as string | null) ?? null,
    provider: provider ?? null,
    provider_details: providerDetails ?? null,
    client_name:
      (raw.client_name as string | null) ??
      clientDetails?.name ??
      null,
    client_details: clientDetails ?? null,
    service_address:
      (raw.service_address as string | null) ??
      (raw.address as string | null) ??
      null,
    place_name: (raw.place_name as string | null) ?? null,
    notes: (raw.notes as string | null) ?? null,
  };
}

/**
 * Role-aware reservations list for `/reservations`.
 * CLIENT → my-reservations; PROFESSIONAL → incoming; PLACE → team.
 */
export function useReservationsList(role?: string | null) {
  const normalized = normalizeRole(role) || "CLIENT";
  const asProvider = isProviderRole(normalized);
  const asPlace = normalized === "PLACE";

  const [period, setPeriod] = useState<PeriodFilter>("upcoming");
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<ReservationRowData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let rows: Record<string, unknown>[] = [];
      if (!asProvider) {
        const res = await reservationApi.getMyReservations({filter: period});
        rows = (res.data.results || []) as Record<string, unknown>[];
      } else if (asPlace) {
        const res = await reservationApi.getTeamReservations();
        rows = (res.data.results || []) as Record<string, unknown>[];
      } else {
        const res = await reservationApi.getIncomingReservations();
        rows = (res.data.results || []) as Record<string, unknown>[];
      }
      setItems(rows.map(normalizeRow));
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [asProvider, asPlace, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    let list = items;
    if (asProvider) {
      list = list.filter((r) =>
        period === "upcoming" ? isUpcomingRow(r) : !isUpcomingRow(r),
      );
    }
    if (status) {
      list = list.filter(
        (r) => (r.status || "").toUpperCase() === status.toUpperCase(),
      );
    }
    return [...list].sort((a, b) => {
      const da = startDateTime(a)?.getTime() ?? 0;
      const db = startDateTime(b)?.getTime() ?? 0;
      return period === "upcoming" ? da - db : db - da;
    });
  }, [items, asProvider, period, status]);

  const runAction = useCallback(
    async (id: number, fn: () => Promise<unknown>) => {
      setActingId(id);
      setError(null);
      try {
        await fn();
        await load();
      } catch (err) {
        setError(errorUtils.getErrorMessage(err));
        throw err;
      } finally {
        setActingId(null);
      }
    },
    [load],
  );

  const confirm = useCallback(
    (id: number) => runAction(id, () => reservationApi.confirmReservation(id)),
    [runAction],
  );
  const reject = useCallback(
    (id: number, reason?: string) =>
      runAction(id, () => reservationApi.rejectReservation(id, reason)),
    [runAction],
  );
  const complete = useCallback(
    (id: number) => runAction(id, () => reservationApi.completeReservation(id)),
    [runAction],
  );
  const cancel = useCallback(
    (id: number, reason?: string) =>
      runAction(id, () => reservationApi.cancelReservation(id, reason)),
    [runAction],
  );

  return {
    role: normalized,
    asProvider,
    asPlace,
    period,
    setPeriod,
    status,
    setStatus,
    items: visible,
    count: visible.length,
    loading,
    error,
    actingId,
    load,
    confirm,
    reject,
    complete,
    cancel,
    perspective: (asProvider ? "provider" : "client") as "provider" | "client",
  };
}
