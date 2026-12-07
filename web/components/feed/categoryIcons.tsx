/**
 * Slug → Heroicon mapping for category pills / explorer tiles.
 * Categories in data have no icon field — this is a documented fallback map.
 * Unknown slugs → TagIcon. Do not invent per-category art beyond this table.
 *
 * | slug                    | icon              |
 * |-------------------------|-------------------|
 * | (todas / empty)         | Squares2X2Icon    |
 * | belleza                 | SparklesIcon      |
 * | bienestar               | HeartIcon         |
 * | mascotas                | FaceSmileIcon     |
 * | cabello, barberia       | ScissorsIcon      |
 * | pestanas, cejas         | EyeIcon           |
 * | maquillaje_peinado      | PaintBrushIcon    |
 * | manos_pies              | HandRaisedIcon    |
 * | faciales                | SparklesIcon      |
 * | spa_relajacion, spa_*   | BeakerIcon        |
 * | yoga, pilates           | UserGroupIcon     |
 * | meditacion, holística…  | SunIcon           |
 * | access_bar, otros       | StarIcon          |
 * | breathwork              | CloudIcon         |
 * | acupuntura, fisio…      | BeakerIcon        |
 * | psicoterapia_*          | UsersIcon         |
 * | nutricion_*             | CakeIcon          |
 * | estetica_mascotas       | ScissorsIcon      |
 * | cuidadores, paseadores  | UserGroupIcon     |
 * | guarderias              | HomeIcon          |
 * | fallback                | TagIcon           |
 */

import type {ComponentType, SVGProps} from "react";
import {
  BeakerIcon,
  CakeIcon,
  CloudIcon,
  FaceSmileIcon,
  HandRaisedIcon,
  HeartIcon,
  HomeIcon,
  PaintBrushIcon,
  ScissorsIcon,
  SparklesIcon,
  Squares2X2Icon,
  StarIcon,
  SunIcon,
  TagIcon,
  UserGroupIcon,
  UsersIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";

export type CategoryIconComponent = ComponentType<
  SVGProps<SVGSVGElement> & {title?: string; titleId?: string}
>;

const MAP: Record<string, CategoryIconComponent> = {
  "": Squares2X2Icon,
  todas: Squares2X2Icon,
  belleza: SparklesIcon,
  bienestar: HeartIcon,
  mascotas: FaceSmileIcon,
  cabello: ScissorsIcon,
  pestanas: EyeIcon,
  cejas: EyeIcon,
  maquillaje_peinado: PaintBrushIcon,
  manos_pies: HandRaisedIcon,
  faciales: SparklesIcon,
  barberia: ScissorsIcon,
  spa_relajacion: BeakerIcon,
  spa_mascotas: BeakerIcon,
  yoga: UserGroupIcon,
  meditacion: SunIcon,
  access_bar: StarIcon,
  pilates: UserGroupIcon,
  breathwork: CloudIcon,
  acupuntura: BeakerIcon,
  fisioterapia: BeakerIcon,
  psicoterapia_coaching: UsersIcon,
  terapia_holistica: SunIcon,
  nutricion_alimentacion: CakeIcon,
  estetica_mascotas: ScissorsIcon,
  cuidadores: UserGroupIcon,
  paseadores: UserGroupIcon,
  guarderias: HomeIcon,
  otros: StarIcon,
};

export function getCategoryIcon(slug: string | null | undefined): CategoryIconComponent {
  if (!slug) return Squares2X2Icon;
  return MAP[slug] ?? TagIcon;
}
