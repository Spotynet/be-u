import type {RegisterRole} from "./types";
import {
  MAIN_CATEGORIES as SHARED_MAIN,
  SUB_CATEGORIES as SHARED_SUB,
} from "@/constants/categories";

export const MAIN_CATEGORIES = SHARED_MAIN;

export const SUB_CATEGORIES: Record<string, Array<{id: string; name: string}>> =
  Object.fromEntries(
    Object.entries(SHARED_SUB).map(([k, v]) => [k, v.map((s) => ({...s}))]),
  );

/** Per-role field flags — same surface as the previous single-page register form. */
export const ROLE_FIELD_CONFIG: Record<
  RegisterRole,
  {
    usesPlaceName: boolean;
    showNameRow: boolean;
    showPhone: boolean;
    showCategory: boolean;
    showBio: boolean;
    addressAlwaysOpen: boolean;
  }
> = {
  client: {
    usesPlaceName: false,
    showNameRow: true,
    showPhone: false,
    showCategory: false,
    showBio: false,
    addressAlwaysOpen: false,
  },
  professional: {
    usesPlaceName: false,
    showNameRow: true,
    showPhone: true,
    showCategory: true,
    showBio: true,
    addressAlwaysOpen: true,
  },
  place: {
    usesPlaceName: true,
    showNameRow: false,
    showPhone: true,
    showCategory: true,
    showBio: false,
    addressAlwaysOpen: true,
  },
};

export const ROLE_OPTIONS: Array<{
  value: RegisterRole;
  title: string;
  description: string;
}> = [
  {
    value: "client",
    title: "Cliente",
    description: "Reserva servicios y descubre profesionales.",
  },
  {
    value: "professional",
    title: "Profesional",
    description: "Ofrece tus servicios y gestiona tu agenda.",
  },
  {
    value: "place",
    title: "Lugar",
    description: "Administra tu negocio y las reservas de tu espacio.",
  },
];
