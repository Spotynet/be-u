"use client";

import {useEffect, useMemo, useState} from "react";
import {CustomDropdown, type DropdownOption} from "@/components/ui/CustomDropdown";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {isProviderRole} from "@/lib/roles";
import {groupSessionApi, profileCustomizationApi} from "@/lib/api";

type CustomServiceItem = {
  id: number;
  name: string;
  price: string;
  category?: string;
};

type GroupSessionItem = {
  id: number;
  date: string;
  time: string;
  service_name: string;
  service_sub_category: string | null;
  sub_category: string | null;
};

/** Encoded dropdown value: `service:12` | `session:34` */
export type LinkedPickerValue = string | null;

type Props = {
  value: LinkedPickerValue;
  onChange: (value: LinkedPickerValue) => void;
  subcategoryFilter?: string | null;
};

const SUB_TO_MAIN: Record<string, string> = {
  cabello: "belleza",
  pestanas: "belleza",
  cejas: "belleza",
  maquillaje_peinado: "belleza",
  manos_pies: "belleza",
  faciales: "belleza",
  barberia: "belleza",
  spa_relajacion: "bienestar",
  yoga: "bienestar",
  meditacion: "bienestar",
  access_bar: "bienestar",
  pilates: "bienestar",
  breathwork: "bienestar",
  acupuntura: "bienestar",
  fisioterapia: "bienestar",
  psicoterapia_coaching: "bienestar",
  terapia_holistica: "bienestar",
  nutricion_alimentacion: "bienestar",
  estetica_mascotas: "mascotas",
  spa_mascotas: "mascotas",
  cuidadores: "mascotas",
  paseadores: "mascotas",
  guarderias: "mascotas",
  otros: "mascotas",
};

export function parseLinkedPicker(value: LinkedPickerValue): {
  linkedServiceId: number | null;
  linkedGroupSessionId: number | null;
} {
  if (!value) return {linkedServiceId: null, linkedGroupSessionId: null};
  if (value.startsWith("service:")) {
    const id = Number(value.slice("service:".length));
    return {
      linkedServiceId: Number.isFinite(id) ? id : null,
      linkedGroupSessionId: null,
    };
  }
  if (value.startsWith("session:")) {
    const id = Number(value.slice("session:".length));
    return {
      linkedServiceId: null,
      linkedGroupSessionId: Number.isFinite(id) ? id : null,
    };
  }
  return {linkedServiceId: null, linkedGroupSessionId: null};
}

/**
 * PRO/PLACE: pick a custom service or upcoming group session for booking deep-link.
 */
export function LinkedItemPicker({
  value,
  onChange,
  subcategoryFilter,
}: Props) {
  const {user} = useAuth();
  const canLink = isProviderRole(user?.role);
  const [services, setServices] = useState<CustomServiceItem[]>([]);
  const [sessions, setSessions] = useState<GroupSessionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!canLink) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([
      profileCustomizationApi.getCustomServices().catch(() => ({data: []})),
      groupSessionApi
        .list({date_from: new Date().toISOString().slice(0, 10)})
        .catch(() => ({data: {results: []}})),
    ]).then(([svcRes, sessRes]) => {
      if (cancelled) return;
      const list = Array.isArray(svcRes.data)
        ? svcRes.data
        : (svcRes.data?.results ?? []);
      setServices(
        list.map((s: any) => ({
          id: s.id,
          name: s.name || s.service_name || "Servicio",
          price: s.price != null ? String(s.price) : "",
          category: s.category ?? "otros",
        })),
      );

      const now = new Date();
      const todayStr = now.toISOString().slice(0, 10);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const raw = sessRes.data?.results ?? [];
      setSessions(
        raw
          .filter((s: any) => {
            if ((s.remaining_slots ?? s.capacity - s.booked_slots) <= 0) return false;
            if (s.date < todayStr) return false;
            if (s.date === todayStr) {
              const [h, m] = String(s.time ?? "00:00")
                .slice(0, 5)
                .split(":")
                .map(Number);
              if ((h || 0) * 60 + (m || 0) <= nowMinutes) return false;
            }
            return true;
          })
          .map((s: any) => ({
            id: s.id,
            date: s.date,
            time: String(s.time ?? "").slice(0, 5),
            service_name: s.service_name ?? "Sesión grupal",
            service_sub_category: s.service_sub_category ?? null,
            sub_category: s.sub_category ?? null,
          })),
      );
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [canLink]);

  const requiredMain = subcategoryFilter
    ? (SUB_TO_MAIN[subcategoryFilter.toLowerCase()] ?? null)
    : null;

  const filteredServices = requiredMain
    ? services.filter(
        (s) =>
          !s.category ||
          s.category.toLowerCase() === requiredMain.toLowerCase(),
      )
    : services;

  const filteredSessions = subcategoryFilter
    ? sessions.filter(
        (s) =>
          (s.sub_category != null &&
            s.sub_category.toLowerCase() ===
              subcategoryFilter.toLowerCase()) ||
          (s.service_sub_category != null &&
            s.service_sub_category.toLowerCase() ===
              subcategoryFilter.toLowerCase()),
      )
    : sessions;

  useEffect(() => {
    if (!value) return;
    const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(value);
    if (
      linkedServiceId != null &&
      !filteredServices.some((s) => s.id === linkedServiceId)
    ) {
      onChange(null);
    }
    if (
      linkedGroupSessionId != null &&
      !filteredSessions.some((s) => s.id === linkedGroupSessionId)
    ) {
      onChange(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clear only when filter changes
  }, [subcategoryFilter]);

  const options: DropdownOption<string>[] = useMemo(() => {
    const opts: DropdownOption<string>[] = [];
    for (const s of filteredServices) {
      const price = s.price ? ` · $${s.price}` : "";
      opts.push({
        value: `service:${s.id}`,
        label: `${s.name}${price}`,
        description: "Servicio",
      });
    }
    for (const s of filteredSessions) {
      const d = s.date
        ? new Date(s.date + "T12:00:00").toLocaleDateString("es-MX", {
            weekday: "short",
            day: "numeric",
            month: "short",
          })
        : "";
      opts.push({
        value: `session:${s.id}`,
        label: `${s.service_name} · ${d} ${s.time}`.trim(),
        description: "Sesión grupal",
      });
    }
    return opts;
  }, [filteredServices, filteredSessions]);

  if (!canLink) return null;
  if (!loading && options.length === 0) return null;

  return (
    <CustomDropdown
      label="Vincular servicio o sesión"
      optionalLabel
      value={value}
      onChange={(v) => onChange(v)}
      options={options}
      placeholder={loading ? "Cargando…" : "Ninguno"}
      clearable
      searchable="auto"
      disabled={loading}
      emptyText="No hay servicios ni sesiones"
    />
  );
}
