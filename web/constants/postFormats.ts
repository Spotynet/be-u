/**
 * Web create-post catalog — every format with a working create API.
 * Tips omitted (no create endpoint). Review omitted (mobile stub).
 */

import type {ComponentType, SVGProps} from "react";
import {
  ArrowsRightLeftIcon,
  ChartBarIcon,
  FilmIcon,
  HeartIcon,
  PhotoIcon,
  Squares2X2Icon,
  Square2StackIcon,
} from "@heroicons/react/24/outline";
import {normalizeRole} from "@/lib/roles";

export type PostFormatId =
  | "video"
  | "photo"
  | "before_after"
  | "mosaic"
  | "carousel"
  | "pet_adoption"
  | "poll";

export type PostFormatAccent =
  | "coral"
  | "teal"
  | "amber"
  | "violet"
  | "rose"
  | "blue";

export type PostFormatDef = {
  id: PostFormatId;
  title: string;
  description: string;
  href: string;
  roles: Array<"CLIENT" | "PROFESSIONAL" | "PLACE" | "ADMIN">;
  accent: PostFormatAccent;
  badge?: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export const POST_FORMATS: PostFormatDef[] = [
  {
    id: "photo",
    title: "Foto",
    description: "Una imagen con descripción para el feed",
    href: "/posts/create/photo",
    roles: ["CLIENT", "PROFESSIONAL", "PLACE"],
    accent: "teal",
    Icon: PhotoIcon,
  },
  {
    id: "carousel",
    title: "Carrusel",
    description: "Hasta 5 fotos; desliza para verlas",
    href: "/posts/create/carousel",
    roles: ["PROFESSIONAL", "PLACE"],
    accent: "violet",
    badge: "Hasta 5",
    Icon: Square2StackIcon,
  },
  {
    id: "video",
    title: "Video",
    description: "Clip corto estilo stories",
    href: "/posts/create/video",
    roles: ["PROFESSIONAL", "PLACE"],
    accent: "coral",
    badge: "24 h",
    Icon: FilmIcon,
  },
  {
    id: "before_after",
    title: "Antes / Después",
    description: "Muestra la transformación en dos fotos",
    href: "/posts/create/before-after",
    roles: ["PROFESSIONAL", "PLACE"],
    accent: "amber",
    Icon: ArrowsRightLeftIcon,
  },
  {
    id: "mosaic",
    title: "Mosaico",
    description: "Galería creativa de hasta 4 fotos",
    href: "/posts/create/mosaic",
    roles: ["PROFESSIONAL", "PLACE"],
    accent: "coral",
    badge: "Hasta 4",
    Icon: Squares2X2Icon,
  },
  {
    id: "pet_adoption",
    title: "Adoptar mascotas",
    description: "Publica una mascota en busca de hogar",
    href: "/posts/create/pet-adoption",
    roles: ["CLIENT", "PROFESSIONAL", "PLACE"],
    accent: "rose",
    Icon: HeartIcon,
  },
  {
    id: "poll",
    title: "Encuesta",
    description: "Pregunta con varias opciones",
    href: "/posts/create/poll",
    roles: ["ADMIN"],
    accent: "blue",
    Icon: ChartBarIcon,
  },
];

export function formatsForRole(
  role?: string | null,
  opts?: {isStaff?: boolean},
): PostFormatDef[] {
  const r = normalizeRole(role) || "CLIENT";
  return POST_FORMATS.filter((f) => {
    if (f.roles.some((allowed) => allowed === r)) return true;
    if (f.id === "poll" && opts?.isStaff) return true;
    return false;
  });
}
