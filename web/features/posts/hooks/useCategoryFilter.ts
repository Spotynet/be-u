"use client";

/**
 * Single source of truth for Feed category + subcategory filter state.
 * Today the Feed does not sync filters to URL; keep that contract.
 * Posts API: category (single) + subcategory (single) — see postApi.getPosts.
 */

import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {
  FEED_SUBCATEGORY_FILTER,
  buildCategoryTree,
  getCategoryById,
  getSubcategoryById,
  type CategoryNode,
  type SubcategoryNode,
} from "@/constants/categories";

export type CategoryFilterMode = "single" | "multi";

export type UseCategoryFilterOptions = {
  /** Default "single" — API only accepts one subcategory. */
  mode?: CategoryFilterMode;
  /** Categories still loading from a remote source. */
  loading?: boolean;
};

export type UseCategoryFilterResult = {
  categories: CategoryNode[];
  categoriesLoading: boolean;
  selectedCategoryId: string | null;
  selectedSubcategoryIds: string[];
  selectedCategory: CategoryNode | null;
  selectedSubcategories: SubcategoryNode[];
  /** True when API + data allow a subcategory row for the selection. */
  subcategoryFilterEnabled: boolean;
  hasSubcategoryFilter: boolean;
  mode: CategoryFilterMode;
  selectCategory: (id: string | null, opts?: {debounce?: boolean}) => void;
  /** Select category and optional single subcategory in one commit. */
  selectCategoryWithSub: (
    categoryId: string | null,
    subcategoryId?: string | null,
  ) => void;
  toggleSubcategory: (id: string) => void;
  clearSubcategories: () => void;
  clearAll: () => void;
  /** Feed query values */
  categoryParam: string | undefined;
  subcategoryParam: string | undefined;
  announceLabel: string;
};

function scrollFeedToTop() {
  const scroller = document.querySelector(
    ".nabbi-shell-panel__scroll",
  ) as HTMLElement | null;
  scroller?.scrollTo({top: 0});
  document.getElementById("feed-list-top")?.scrollIntoView({block: "start"});
}

export function useCategoryFilter(
  options: UseCategoryFilterOptions = {},
): UseCategoryFilterResult {
  const mode: CategoryFilterMode =
    options.mode === "multi" ? "multi" : "single";
  const categoriesLoading = Boolean(options.loading);

  const categories = useMemo(() => buildCategoryTree(), []);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<
    string[]
  >([]);

  const debounceRef = useRef<number | null>(null);
  const pendingRef = useRef<{
    categoryId: string | null;
    subcategoryIds: string[];
  } | null>(null);

  const flush = useCallback((categoryId: string | null, subcategoryIds: string[]) => {
    setSelectedCategoryId(categoryId);
    setSelectedSubcategoryIds(subcategoryIds);
    scrollFeedToTop();
  }, []);

  const commit = useCallback(
    (
      categoryId: string | null,
      subcategoryIds: string[],
      opts?: {debounce?: boolean},
    ) => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      pendingRef.current = {categoryId, subcategoryIds};
      const apply = () => {
        debounceRef.current = null;
        pendingRef.current = null;
        flush(categoryId, subcategoryIds);
      };
      if (opts?.debounce) {
        debounceRef.current = window.setTimeout(apply, 150);
      } else {
        apply();
      }
    },
    [flush],
  );

  useEffect(
    () => () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    },
    [],
  );

  /* Fall back to Todas if selection disappears from data */
  useEffect(() => {
    if (categoriesLoading || !categories.length) return;
    if (selectedCategoryId && !getCategoryById(selectedCategoryId)) {
      commit(null, []);
      return;
    }
    if (
      selectedCategoryId &&
      selectedSubcategoryIds.length > 0 &&
      selectedSubcategoryIds.some(
        (id) => !getSubcategoryById(selectedCategoryId, id),
      )
    ) {
      commit(selectedCategoryId, []);
    }
  }, [
    categories,
    categoriesLoading,
    selectedCategoryId,
    selectedSubcategoryIds,
    commit,
  ]);

  const selectCategory = useCallback(
    (id: string | null, opts?: {debounce?: boolean}) => {
      const next = id && id.length > 0 ? id : null;
      commit(next, [], {debounce: Boolean(opts?.debounce)});
    },
    [commit],
  );

  const selectCategoryWithSub = useCallback(
    (categoryId: string | null, subcategoryId?: string | null) => {
      const next = categoryId && categoryId.length > 0 ? categoryId : null;
      const subs =
        next && subcategoryId && subcategoryId.length > 0
          ? [subcategoryId]
          : [];
      commit(next, subs);
    },
    [commit],
  );

  const toggleSubcategory = useCallback(
    (id: string) => {
      if (!FEED_SUBCATEGORY_FILTER || !selectedCategoryId) return;
      if (mode === "multi") {
        const has = selectedSubcategoryIds.includes(id);
        const next = has
          ? selectedSubcategoryIds.filter((x) => x !== id)
          : [...selectedSubcategoryIds, id];
        commit(selectedCategoryId, next);
        return;
      }
      /* single: selecting active clears back to "Todo en …" */
      if (selectedSubcategoryIds[0] === id) {
        commit(selectedCategoryId, []);
      } else {
        commit(selectedCategoryId, [id]);
      }
    },
    [commit, mode, selectedCategoryId, selectedSubcategoryIds],
  );

  const clearSubcategories = useCallback(() => {
    if (!selectedCategoryId) return;
    commit(selectedCategoryId, []);
  }, [commit, selectedCategoryId]);

  const clearAll = useCallback(() => {
    commit(null, []);
  }, [commit]);

  const selectedCategory = useMemo(
    () => getCategoryById(selectedCategoryId),
    [selectedCategoryId],
  );

  const selectedSubcategories = useMemo(() => {
    if (!selectedCategoryId) return [];
    return selectedSubcategoryIds
      .map((id) => getSubcategoryById(selectedCategoryId, id))
      .filter(Boolean) as SubcategoryNode[];
  }, [selectedCategoryId, selectedSubcategoryIds]);

  const subcategoryFilterEnabled =
    FEED_SUBCATEGORY_FILTER &&
    Boolean(selectedCategory?.children && selectedCategory.children.length > 0);

  const hasSubcategoryFilter = selectedSubcategoryIds.length > 0;

  const announceLabel = useMemo(() => {
    if (!selectedCategory) return "Todas";
    if (selectedSubcategories.length === 0) return selectedCategory.name;
    const subs = selectedSubcategories.map((s) => s.name).join(", ");
    return `${selectedCategory.name}, ${subs}`;
  }, [selectedCategory, selectedSubcategories]);

  return {
    categories,
    categoriesLoading,
    selectedCategoryId,
    selectedSubcategoryIds,
    selectedCategory,
    selectedSubcategories,
    subcategoryFilterEnabled,
    hasSubcategoryFilter,
    mode,
    selectCategory,
    selectCategoryWithSub,
    toggleSubcategory,
    clearSubcategories,
    clearAll,
    categoryParam: selectedCategoryId || undefined,
    subcategoryParam:
      FEED_SUBCATEGORY_FILTER && selectedSubcategoryIds[0]
        ? selectedSubcategoryIds[0]
        : undefined,
    announceLabel,
  };
}
