/**
 * Canonical main categories + subcategories for nabbi web.
 * Matches register/auth catalog and mobile ids (no invented entries).
 */

export const MAIN_CATEGORIES = [
  {id: "belleza", name: "Belleza"},
  {id: "bienestar", name: "Bienestar"},
  {id: "mascotas", name: "Mascotas"},
] as const;

export type MainCategoryId = (typeof MAIN_CATEGORIES)[number]["id"];

/** Subcategories by parent id — same set as registerConfig / mobile. */
export const SUB_CATEGORIES: Record<
  string,
  ReadonlyArray<{id: string; name: string}>
> = {
  belleza: [
    {id: "cabello", name: "Cabello"},
    {id: "pestanas", name: "Pestañas"},
    {id: "cejas", name: "Cejas"},
    {id: "maquillaje_peinado", name: "Maquillaje"},
    {id: "manos_pies", name: "Manos y pies"},
    {id: "faciales", name: "Faciales"},
    {id: "barberia", name: "Barbería"},
  ],
  bienestar: [
    {id: "spa_relajacion", name: "Spa"},
    {id: "yoga", name: "Yoga"},
    {id: "meditacion", name: "Meditación"},
    {id: "access_bar", name: "Access Bars"},
    {id: "pilates", name: "Pilates"},
    {id: "breathwork", name: "Breathwork"},
    {id: "acupuntura", name: "Acupuntura"},
    {id: "fisioterapia", name: "Fisioterapia"},
    {id: "psicoterapia_coaching", name: "Psicoterapia"},
    {id: "terapia_holistica", name: "Holística"},
    {id: "nutricion_alimentacion", name: "Nutrición"},
  ],
  mascotas: [
    {id: "estetica_mascotas", name: "Estética"},
    {id: "spa_mascotas", name: "Spa"},
    {id: "cuidadores", name: "Cuidadores"},
    {id: "paseadores", name: "Paseadores"},
    {id: "guarderias", name: "Guarderías"},
    {id: "otros", name: "Otros"},
  ],
};

export type CategoryNode = {
  id: string;
  slug: string;
  name: string;
  children?: SubcategoryNode[];
};

export type SubcategoryNode = {
  id: string;
  slug: string;
  name: string;
};

/** Posts API accepts a single `subcategory` query param — enable UI. */
export const FEED_SUBCATEGORY_FILTER = true;

export function buildCategoryTree(): CategoryNode[] {
  return MAIN_CATEGORIES.map((c) => {
    const kids = SUB_CATEGORIES[c.id] || [];
    return {
      id: c.id,
      slug: c.id,
      name: c.name,
      children: kids.map((s) => ({
        id: s.id,
        slug: s.id,
        name: s.name,
      })),
    };
  });
}

export function getCategoryById(id: string | null | undefined): CategoryNode | null {
  if (!id) return null;
  return buildCategoryTree().find((c) => c.id === id) ?? null;
}

export function getSubcategoryById(
  categoryId: string | null | undefined,
  subId: string | null | undefined,
): SubcategoryNode | null {
  if (!categoryId || !subId) return null;
  const cat = getCategoryById(categoryId);
  return cat?.children?.find((s) => s.id === subId) ?? null;
}
