"use client";

import {useMemo} from "react";
import {
  CalendarDaysIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {Badge} from "@/components/ui/Badge";
import {ChipRow} from "@/components/ui/ChipRow";
import {EmptyState} from "@/components/ui/EmptyState";
import {FilterChip} from "@/components/ui/FilterChip";
import {PageHeaderRow, StackLayout} from "@/components/layout";
import {usePageHeader} from "@/components/shell/usePageHeader";
import {useToast} from "@/components/ui/Toast";
import {
  ReservationRow,
  RESERVATION_STATUS_CONFIG,
  reservationMonthLabel,
} from "@/components/reservations";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {useReservationsList} from "@/features/reservations/hooks/useReservationsList";

const STATUS_FILTERS = [
  {id: "", label: "Todos"},
  {id: "PENDING", label: RESERVATION_STATUS_CONFIG.PENDING.label},
  {id: "CONFIRMED", label: RESERVATION_STATUS_CONFIG.CONFIRMED.label},
  {id: "COMPLETED", label: RESERVATION_STATUS_CONFIG.COMPLETED.label},
  {id: "CANCELLED", label: RESERVATION_STATUS_CONFIG.CANCELLED.label},
  {id: "REJECTED", label: RESERVATION_STATUS_CONFIG.REJECTED.label},
] as const;

const PERIODS = [
  {id: "upcoming" as const, label: "Próximas"},
  {id: "past" as const, label: "Historial"},
];

export default function ReservationsPage() {
  usePageHeader({title: "Reservas"});
  const {user} = useAuth();
  const toast = useToast();
  const list = useReservationsList(user?.role);

  const multiMonth =
    list.items.length > 1 &&
    reservationMonthLabel(String(list.items[0].date)) !==
      reservationMonthLabel(String(list.items[list.items.length - 1].date));

  const description = useMemo(() => {
    if (list.asPlace) return "Reservas de tu lugar y equipo.";
    if (list.asProvider) return "Reservas entrantes de tus clientes.";
    return "Tus citas próximas e historial.";
  }, [list.asPlace, list.asProvider]);

  const emptyTitle =
    list.period === "upcoming"
      ? "No hay reservas próximas"
      : "No hay reservas en el historial";
  const emptyDescription = list.status
    ? "Prueba otro estado o limpia los filtros."
    : list.asProvider
      ? "Cuando te reserven, aparecerán aquí."
      : "Explora profesionales y lugares para agendar.";

  const onConfirm = async (id: number) => {
    try {
      await list.confirm(id);
      toast.success("Reserva confirmada");
    } catch {
      toast.error("No pudimos confirmar la reserva.");
    }
  };

  const onReject = async (id: number) => {
    if (!confirm("¿Rechazar esta reserva?")) return;
    try {
      await list.reject(id);
      toast.success("Reserva rechazada");
    } catch {
      toast.error("No pudimos rechazar la reserva.");
    }
  };

  const onComplete = async (id: number) => {
    try {
      await list.complete(id);
      toast.success("Reserva completada");
    } catch {
      toast.error("No pudimos completar la reserva.");
    }
  };

  return (
    <StackLayout>
      <div className="nabbi-reservations">
        <PageHeaderRow
          title="Reservas"
          description={description}
          meta={
            <Badge tone="brand" size="sm">
              {list.loading
                ? "…"
                : list.count === 1
                  ? "1 reserva"
                  : `${list.count} reservas`}
            </Badge>
          }
        />

        <div
          className="nabbi-reservations__periods"
          role="tablist"
          aria-label="Periodo">
          {PERIODS.map((p) => {
            const active = list.period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={
                  active
                    ? "nabbi-reservations__period is-active"
                    : "nabbi-reservations__period"
                }
                onClick={() => list.setPeriod(p.id)}>
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="nabbi-reservations__filters">
          <ChipRow
            aria-label="Filtrar por estado"
            mode="single"
            bleed={false}
            surface="background"
            className="min-w-0">
            {STATUS_FILTERS.map((s) => (
              <FilterChip
                key={s.id || "all"}
                label={s.label}
                selected={list.status === s.id}
                selectionRole="radio"
                onClick={() => list.setStatus(s.id)}
              />
            ))}
          </ChipRow>
        </div>

        {list.loading ? (
          <div
            className="nabbi-reservations__panel"
            aria-busy="true"
            aria-label="Cargando reservas">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="nabbi-reservations__skel">
                <div className="nabbi-reservations__skel-tile animate-pulse bg-background-secondary motion-reduce:animate-none" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
                  <div className="h-3 w-28 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
                </div>
                <div className="h-7 w-24 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        ) : null}

        {!list.loading && list.error ? (
          <div className="nabbi-reservations__error" role="alert">
            <p className="nabbi-reservations__error-title">
              No pudimos cargar tus reservas.
            </p>
            <p className="nabbi-reservations__error-detail">{list.error}</p>
            <button
              type="button"
              onClick={() => void list.load()}
              className="nabbi-reservations__error-btn">
              Reintentar
            </button>
          </div>
        ) : null}

        {!list.loading && !list.error && list.items.length === 0 ? (
          <EmptyState
            icon={CalendarDaysIcon}
            title={emptyTitle}
            description={emptyDescription}
            primaryAction={
              list.status
                ? {
                    label: "Limpiar filtros",
                    onClick: () => list.setStatus(""),
                  }
                : list.asProvider
                  ? undefined
                  : {label: "Explorar", href: "/explore"}
            }
          />
        ) : null}

        {!list.loading && !list.error && list.items.length > 0 ? (
          <div className="nabbi-reservations__panel">
            <ul className="nabbi-reservations__list" role="list">
              {list.items.map((r, i) => {
                const month = reservationMonthLabel(String(r.date));
                const prevMonth =
                  i > 0
                    ? reservationMonthLabel(String(list.items[i - 1].date))
                    : "";
                const showMonth = i === 0 || month !== prevMonth;
                const status = (r.status || "").toUpperCase();
                const id = Number(r.id);
                const busy = list.actingId === id;
                const showProviderActions =
                  list.asProvider &&
                  list.period === "upcoming" &&
                  (status === "PENDING" || status === "CONFIRMED");

                return (
                  <li key={r.id} className="nabbi-reservations__item">
                    {multiMonth && showMonth && month ? (
                      <p className="nabbi-rr-month">{month}</p>
                    ) : null}
                    <ReservationRow
                      reservation={r}
                      perspective={list.perspective}
                      last={
                        !showProviderActions && i === list.items.length - 1
                      }
                      enterIndex={i < 6 ? i : undefined}
                    />
                    {showProviderActions ? (
                      <div className="nabbi-reservations__actions">
                        {status === "PENDING" ? (
                          <>
                            <button
                              type="button"
                              className="nabbi-btn nabbi-btn-accent nabbi-reservations__action"
                              disabled={busy}
                              onClick={() => void onConfirm(id)}>
                              <CheckIcon className="h-4 w-4" aria-hidden />
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="nabbi-btn nabbi-btn-ghost nabbi-reservations__action"
                              disabled={busy}
                              onClick={() => void onReject(id)}>
                              <XMarkIcon className="h-4 w-4" aria-hidden />
                              Rechazar
                            </button>
                          </>
                        ) : null}
                        {status === "CONFIRMED" ? (
                          <button
                            type="button"
                            className="nabbi-btn nabbi-btn-ghost nabbi-reservations__action"
                            disabled={busy}
                            onClick={() => void onComplete(id)}>
                            <CheckIcon className="h-4 w-4" aria-hidden />
                            Completar
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    </StackLayout>
  );
}
