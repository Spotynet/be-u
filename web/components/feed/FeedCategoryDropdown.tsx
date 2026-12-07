"use client";

/**
 * Header-mounted cascade category dropdown. Reads shared feed filter context.
 */

import {memo, useCallback, useEffect, useRef, useState} from "react";
import {useFeedCategoryFilterOptional} from "@/features/posts/FeedCategoryFilterContext";
import {CategoryDropdown} from "./CategoryDropdown";

export const FeedCategoryDropdown = memo(function FeedCategoryDropdown({
  className = "",
}: {
  className?: string;
}) {
  const filter = useFeedCategoryFilterOptional();
  const [liveMsg, setLiveMsg] = useState("");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const announce = useCallback((label: string) => {
    if (timer.current) window.clearTimeout(timer.current);
    setLiveMsg(`Categoría: ${label}`);
    timer.current = window.setTimeout(() => {
      setLiveMsg("");
      timer.current = null;
    }, 1200);
  }, []);

  if (!filter || filter.categoriesLoading || !filter.categories.length) {
    return null;
  }

  const selectCategory = (id: string | null) => {
    filter.selectCategory(id);
    const label =
      id == null || id === ""
        ? "Todas"
        : (filter.categories.find((c) => c.id === id)?.name ?? id);
    announce(label);
  };

  const selectWithSub = (
    catId: string | null,
    subId?: string | null,
  ) => {
    filter.selectCategoryWithSub(catId, subId);
    const cat = catId
      ? filter.categories.find((c) => c.id === catId)
      : null;
    const sub =
      cat && subId ? cat.children?.find((s) => s.id === subId) : null;
    announce(sub && cat ? `${cat.name}, ${sub.name}` : cat?.name ?? "Todas");
  };

  return (
    <div
      className={["nabbi-feed-cat-slot", className].filter(Boolean).join(" ")}>
      <CategoryDropdown
        categories={filter.categories}
        selectedCategoryId={filter.selectedCategoryId}
        selectedSubcategoryIds={filter.selectedSubcategoryIds}
        subcategoryFilterEnabled={filter.subcategoryFilterEnabled}
        onSelectCategory={selectCategory}
        onSelectCategoryWithSub={selectWithSub}
      />
      <span className="sr-only" aria-live="polite">
        {liveMsg}
      </span>
    </div>
  );
});
