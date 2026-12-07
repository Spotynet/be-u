"use client";

/**
 * Shared feed category filter state for page content + shell header dropdown.
 * Mounted from AppShell so PanelTopbar / MobileChromeHeader can read it.
 */

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  useCategoryFilter,
  type UseCategoryFilterResult,
} from "./hooks/useCategoryFilter";

const FeedCategoryFilterContext =
  createContext<UseCategoryFilterResult | null>(null);

export function FeedCategoryFilterProvider({
  children,
}: {
  children: ReactNode;
}) {
  const filter = useCategoryFilter({mode: "single"});
  return (
    <FeedCategoryFilterContext.Provider value={filter}>
      {children}
    </FeedCategoryFilterContext.Provider>
  );
}

export function useFeedCategoryFilter(): UseCategoryFilterResult {
  const ctx = useContext(FeedCategoryFilterContext);
  if (!ctx) {
    throw new Error(
      "useFeedCategoryFilter must be used within FeedCategoryFilterProvider",
    );
  }
  return ctx;
}

export function useFeedCategoryFilterOptional(): UseCategoryFilterResult | null {
  return useContext(FeedCategoryFilterContext);
}
