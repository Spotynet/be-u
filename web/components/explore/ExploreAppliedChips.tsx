"use client";

/**
 * Removable applied-filter chips beside the Filtros pill (narrow + medium).
 */

import {XMarkIcon} from "@heroicons/react/24/outline";
import {MAIN_CATEGORIES} from "@/constants/categories";
import type {ExploreResultsApi} from "@/features/explore";

export type FilterSectionId = "tipo" | "categorias" | "ubicacion";

type Chip = {
  key: string;
  label: string;
  section: FilterSectionId;
  onRemove: () => void;
};

type Props = {
  api: ExploreResultsApi;
  onOpenSection: (section: FilterSectionId) => void;
};

export function ExploreAppliedChips({api, onOpenSection}: Props) {
  const {
    profileType,
    setProfileType,
    categories,
    setCategories,
    locationMode,
    loc,
    disableNearby,
    clearMapOverride,
    clearFilters,
  } = api;

  const chips: Chip[] = [];

  if (profileType === "PROFESSIONAL") {
    chips.push({
      key: "type-pro",
      label: "Profesionales",
      section: "tipo",
      onRemove: () => setProfileType(""),
    });
  } else if (profileType === "PLACE") {
    chips.push({
      key: "type-place",
      label: "Lugares",
      section: "tipo",
      onRemove: () => setProfileType(""),
    });
  }

  categories.forEach((id) => {
    const meta = MAIN_CATEGORIES.find((c) => c.id === id);
    chips.push({
      key: `cat-${id}`,
      label: meta?.name ?? id,
      section: "categorias",
      onRemove: () => setCategories((prev) => prev.filter((x) => x !== id)),
    });
  });

  if (locationMode === "nearby") {
    chips.push({
      key: "nearby",
      label: `Cerca de mí · ${loc.radiusKm} km`,
      section: "ubicacion",
      onRemove: () => disableNearby(),
    });
  }

  if (locationMode === "mapArea") {
    chips.push({
      key: "zona",
      label: "Zona del mapa",
      section: "ubicacion",
      onRemove: () => clearMapOverride(),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div
      className="nabbi-explore-applied"
      aria-label="Filtros aplicados"
      role="list">
      <div className="nabbi-explore-applied__track">
        {chips.map((chip) => (
          <div key={chip.key} className="nabbi-explore-applied__chip" role="listitem">
            <button
              type="button"
              className="nabbi-explore-applied__label"
              onClick={() => onOpenSection(chip.section)}>
              {chip.label}
            </button>
            <button
              type="button"
              className="nabbi-explore-applied__remove"
              aria-label={`Quitar ${chip.label}`}
              onClick={chip.onRemove}>
              <XMarkIcon className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="nabbi-explore-applied__clear"
          role="listitem"
          onClick={clearFilters}>
          Limpiar
        </button>
      </div>
    </div>
  );
}
