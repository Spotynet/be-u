"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import {
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {PageHeaderRow, StackLayout} from "@/components/layout";
import {StatusBadge} from "@/components/reservations";
import {usePageHeader} from "@/components/shell/usePageHeader";
import {useToast} from "@/components/ui/Toast";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {reservationApi, errorUtils} from "@/lib/api";
import {isProviderRole} from "@/lib/roles";

type ReservationDetail = {
  id: number;
  status?: string;
  date?: string;
  time?: string | null;
  notes?: string | null;
  address?: string | null;
  service_address?: string | null;
  code?: string | null;
  rejection_reason?: string | null;
  service_name?: string | null;
  service_details?: {name?: string | null} | null;
  service?: {name?: string | null} | null;
  provider_name?: string | null;
  provider?: {name?: string | null} | null;
  provider_details?: {
    name?: string | null;
    last_name?: string | null;
  } | null;
  client_name?: string | null;
  client_details?: {name?: string | null} | null;
};

export default function ReservationDetailPage() {
  const params = useParams();
  const id = Number(params?.id);
  const router = useRouter();
  const toast = useToast();
  const {user} = useAuth();
  const asProvider = isProviderRole(user?.role);

  const [reservation, setReservation] = useState<ReservationDetail | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const serviceTitle =
    reservation?.service_name ||
    reservation?.service_details?.name ||
    reservation?.service?.name ||
    "Reserva";

  usePageHeader({title: serviceTitle, pageOwnsTitle: true});

  const load = useCallback(async () => {
    if (!id || Number.isNaN(id)) {
      setError("Reserva no válida");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await reservationApi.getReservation(id);
      setReservation(res.data as ReservationDetail);
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const status = (reservation?.status || "").toUpperCase();

  const personLabel = asProvider ? "Cliente" : "Proveedor";
  const personName = asProvider
    ? reservation?.client_name ||
      reservation?.client_details?.name ||
      "—"
    : reservation?.provider_name ||
      reservation?.provider?.name ||
      [
        reservation?.provider_details?.name,
        reservation?.provider_details?.last_name,
      ]
        .filter(Boolean)
        .join(" ") ||
      "—";

  const whenLabel = useMemo(() => {
    if (!reservation?.date) return "—";
    const t = reservation.time ? String(reservation.time).slice(0, 5) : "";
    return [reservation.date, t].filter(Boolean).join(" · ");
  }, [reservation]);

  const run = async (fn: () => Promise<unknown>, ok: string, fail: string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      toast.success(ok);
      await load();
    } catch (err) {
      const msg = errorUtils.getErrorMessage(err);
      setError(msg);
      toast.error(fail);
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    if (!reservation?.id) return;
    if (!confirm("¿Cancelar esta reserva?")) return;
    void run(
      () =>
        reservationApi.cancelReservation(
          reservation.id,
          asProvider ? "PROVIDER_CANCELLED" : "CLIENT_CANCELLED",
        ),
      "Reserva cancelada",
      "No pudimos cancelar la reserva.",
    );
  };

  const canClientCancel =
    !asProvider && (status === "PENDING" || status === "CONFIRMED");
  const canProviderConfirm = asProvider && status === "PENDING";
  const canProviderReject = asProvider && status === "PENDING";
  const canProviderComplete = asProvider && status === "CONFIRMED";
  const canProviderCancel =
    asProvider && (status === "PENDING" || status === "CONFIRMED");

  return (
    <StackLayout>
      <div className="nabbi-reservations nabbi-reservations--detail">
        <PageHeaderRow
          title={loading ? "Reserva" : serviceTitle}
          description={whenLabel !== "—" ? whenLabel : undefined}
          meta={
            reservation ? (
              <StatusBadge status={reservation.status || ""} />
            ) : null
          }
          actions={
            <Link
              href="/reservations"
              className="text-sm font-bold text-primary no-underline">
              Ver todas
            </Link>
          }
        />

        {loading ? (
          <div className="nabbi-reservations__panel nabbi-reservations__detail-skel" aria-busy="true">
            <div className="h-5 w-48 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
            <div className="mt-4 h-4 w-full max-w-sm animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
            <div className="mt-2 h-4 w-2/3 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
          </div>
        ) : null}

        {!loading && error && !reservation ? (
          <div className="nabbi-reservations__error" role="alert">
            <p className="nabbi-reservations__error-title">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="nabbi-reservations__error-btn">
              Reintentar
            </button>
          </div>
        ) : null}

        {reservation && !loading ? (
          <section className="nabbi-reservations__panel nabbi-reservations__detail">
            {error ? (
              <p className="nabbi-reservations__inline-error" role="alert">
                {error}
              </p>
            ) : null}

            <dl className="nabbi-reservations__dl">
              <div>
                <dt>{personLabel}</dt>
                <dd>{personName}</dd>
              </div>
              <div>
                <dt>Fecha y hora</dt>
                <dd>{whenLabel}</dd>
              </div>
              {reservation.notes ? (
                <div>
                  <dt>Notas</dt>
                  <dd>{reservation.notes}</dd>
                </div>
              ) : null}
              {reservation.rejection_reason ? (
                <div>
                  <dt>Motivo de rechazo</dt>
                  <dd>{reservation.rejection_reason}</dd>
                </div>
              ) : null}
              {reservation.address || reservation.service_address ? (
                <div>
                  <dt>Dirección</dt>
                  <dd>
                    {reservation.address || reservation.service_address}
                  </dd>
                </div>
              ) : null}
              {reservation.code ? (
                <div>
                  <dt>Código</dt>
                  <dd className="tabular-nums">{reservation.code}</dd>
                </div>
              ) : null}
            </dl>

            <div className="nabbi-reservations__detail-actions">
              {canProviderConfirm ? (
                <button
                  type="button"
                  className="nabbi-btn nabbi-btn-accent"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => reservationApi.confirmReservation(reservation.id),
                      "Reserva confirmada",
                      "No pudimos confirmar la reserva.",
                    )
                  }>
                  <CheckIcon className="h-4 w-4" aria-hidden />
                  Confirmar
                </button>
              ) : null}
              {canProviderReject ? (
                <button
                  type="button"
                  className="nabbi-btn nabbi-btn-ghost"
                  disabled={busy}
                  onClick={() => {
                    if (!confirm("¿Rechazar esta reserva?")) return;
                    void run(
                      () => reservationApi.rejectReservation(reservation.id),
                      "Reserva rechazada",
                      "No pudimos rechazar la reserva.",
                    );
                  }}>
                  <XMarkIcon className="h-4 w-4" aria-hidden />
                  Rechazar
                </button>
              ) : null}
              {canProviderComplete ? (
                <button
                  type="button"
                  className="nabbi-btn nabbi-btn-accent"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => reservationApi.completeReservation(reservation.id),
                      "Reserva completada",
                      "No pudimos completar la reserva.",
                    )
                  }>
                  <CheckIcon className="h-4 w-4" aria-hidden />
                  Completar
                </button>
              ) : null}
              {canClientCancel || canProviderCancel ? (
                <button
                  type="button"
                  className="nabbi-btn nabbi-btn-ghost nabbi-reservations__danger"
                  disabled={busy}
                  onClick={handleCancel}>
                  {busy ? "Cancelando…" : "Cancelar reserva"}
                </button>
              ) : null}
              <button
                type="button"
                className="nabbi-btn nabbi-btn-ghost"
                onClick={() => router.push(asProvider ? "/reservations" : "/explore")}>
                {asProvider ? "Volver a reservas" : "Seguir explorando"}
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </StackLayout>
  );
}
