"use client";

/**
 * Category filter sticky row: cascade CategoryDropdown + trailing.
 * Consumes useCategoryFilter state via props (no duplicated filter state).
 */

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import type {CategoryNode} from "@/constants/categories";
import {CategoryDropdown} from "./CategoryDropdown";

export type CategoryBarProps = {
  categories: CategoryNode[];
  categoriesLoading?: boolean;
  selectedCategoryId: string | null;
  selectedSubcategoryIds: string[];
  hasSubcategoryFilter: boolean;
  subcategoryFilterEnabled: boolean;
  mode?: "single" | "multi";
  onSelectCategory: (id: string | null, opts?: {debounce?: boolean}) => void;
  onSelectCategoryWithSub: (
    categoryId: string | null,
    subcategoryId?: string | null,
  ) => void;
  onToggleSubcategory: (id: string) => void;
  onClearSubcategories: () => void;
  onAnnounce?: (label: string) => void;
  /** Notify parent of sticky block height. */
  onStickyHeightChange?: (h: number) => void;
  /** Trailing control in the primary row (e.g. Crear post). */
  trailing?: ReactNode;
};

const ROOT: Record<string, string> = {
  base: "nabbi-catbar",
  skel: "nabbi-catbar nabbi-catbar--skel",
};

export const CategoryBar = memo(function CategoryBar({
  categories,
  categoriesLoading = false,
  selectedCategoryId,
  selectedSubcategoryIds,
  subcategoryFilterEnabled,
  onSelectCategory,
  onSelectCategoryWithSub,
  onAnnounce,
  onStickyHeightChange,
  trailing,
}: CategoryBarProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const primaryRef = useRef<HTMLDivElement | null>(null);
  const announceTimer = useRef<number | null>(null);

  const announce = useCallback(
    (label: string) => {
      if (!onAnnounce) return;
      if (announceTimer.current) window.clearTimeout(announceTimer.current);
      announceTimer.current = window.setTimeout(() => {
        onAnnounce(label);
        announceTimer.current = null;
      }, 300);
    },
    [onAnnounce],
  );

  useEffect(
    () => () => {
      if (announceTimer.current) window.clearTimeout(announceTimer.current);
    },
    [],
  );

  useEffect(() => {
    const primary = primaryRef.current?.offsetHeight ?? 56;
    onStickyHeightChange?.(primary);
  }, [onStickyHeightChange, categoriesLoading]);

  const selectCategory = useCallback(
    (id: string | null) => {
      onSelectCategory(id);
      const label =
        id == null || id === ""
          ? "Todas"
          : (categories.find((c) => c.id === id)?.name ?? id);
      announce(label);
    },
    [onSelectCategory, categories, announce],
  );

  const selectWithSub = useCallback(
    (catId: string | null, subId?: string | null) => {
      onSelectCategoryWithSub(catId, subId);
      const cat = catId ? categories.find((c) => c.id === catId) : null;
      const sub =
        cat && subId ? cat.children?.find((s) => s.id === subId) : null;
      announce(
        sub && cat ? `${cat.name}, ${sub.name}` : cat?.name ?? "Todas",
      );
    },
    [onSelectCategoryWithSub, categories, announce],
  );

  if (categoriesLoading) {
    return (
      <div className={ROOT.skel} aria-hidden>
        <div className="nabbi-catbar__skel-row">
          <span
            className="nabbi-catbar__skel-pill"
            style={{"--skel-w": "168px"} as CSSProperties}
          />
        </div>
      </div>
    );
  }

  if (!categories.length) return null;

  return (
    <div ref={rootRef} className={ROOT.base}>
      <div ref={primaryRef} className="nabbi-catbar__primary">
        <div className="nabbi-catbar__primary-main">
          <CategoryDropdown
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            selectedSubcategoryIds={selectedSubcategoryIds}
            subcategoryFilterEnabled={subcategoryFilterEnabled}
            onSelectCategory={selectCategory}
            onSelectCategoryWithSub={selectWithSub}
          />
        </div>
        {trailing ? (
          <div className="nabbi-catbar__trailing">{trailing}</div>
        ) : null}
      </div>
    </div>
  );
});
