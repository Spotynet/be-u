"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type {CategoryNode} from "@/constants/categories";
import {SubcategoryChip} from "./SubcategoryChip";

type Props = {
  category: CategoryNode;
  selectedSubcategoryIds: string[];
  mode: "single" | "multi";
  onToggle: (id: string) => void;
  onClear: () => void;
  /** When false, row is height-collapsed (scroll tuck). */
  expanded: boolean;
  onHeightChange?: (h: number) => void;
};

const ROOT: Record<string, string> = {
  base: "nabbi-subrow",
  open: "nabbi-subrow is-open",
  tucked: "nabbi-subrow is-tucked",
};

const VIEWPORT: Record<string, string> = {
  base: "nabbi-subrow__viewport",
  left: "nabbi-subrow__viewport is-fade-left",
  right: "nabbi-subrow__viewport is-fade-right",
  both: "nabbi-subrow__viewport is-fade-both",
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const SubcategoryRow = memo(function SubcategoryRow({
  category,
  selectedSubcategoryIds,
  mode,
  onToggle,
  onClear,
  expanded,
  onHeightChange,
}: Props) {
  const children = category.children || [];
  const allSelected = selectedSubcategoryIds.length === 0;
  const [overflow, setOverflow] = useState({left: false, right: false});
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const updateOverflow = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const {scrollLeft, scrollWidth, clientWidth} = vp;
    const max = scrollWidth - clientWidth;
    setOverflow({
      left: scrollLeft > 1,
      right: max > 1 && scrollLeft < max - 1,
    });
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const vp = viewportRef.current;
    if (!root || !vp) return;
    const measure = () => {
      updateOverflow();
      onHeightChange?.(expanded ? root.scrollHeight : 0);
    };
    measure();
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(measure);
    });
    ro.observe(root);
    ro.observe(vp);
    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        updateOverflow();
      });
    };
    vp.addEventListener("scroll", onScroll, {passive: true});
    return () => {
      ro.disconnect();
      vp.removeEventListener("scroll", onScroll);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
    };
  }, [expanded, updateOverflow, onHeightChange, children.length]);

  /* Scroll selected chip into view */
  useEffect(() => {
    const key = allSelected ? "__all__" : selectedSubcategoryIds[0];
    if (!key) return;
    const el = chipRefs.current.get(key);
    el?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [allSelected, selectedSubcategoryIds]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const ids = ["__all__", ...children.map((c) => c.id)];
    const current = allSelected
      ? "__all__"
      : selectedSubcategoryIds[0] || "__all__";
    const idx = ids.indexOf(current);
    let next = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      next = Math.min(ids.length - 1, Math.max(0, idx) + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      next = Math.max(0, (idx < 0 ? 0 : idx) - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      next = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      next = ids.length - 1;
    } else {
      return;
    }
    const id = ids[next];
    if (id === "__all__") onClear();
    else onToggle(id);
    chipRefs.current.get(id)?.focus();
  };

  if (!children.length) return null;

  const rootClass = !expanded
    ? ROOT.tucked
    : ROOT.open;

  const viewportClass =
    overflow.left && overflow.right
      ? VIEWPORT.both
      : overflow.left
        ? VIEWPORT.left
        : overflow.right
          ? VIEWPORT.right
          : VIEWPORT.base;

  return (
    <div
      ref={rootRef}
      className={rootClass}
      data-expanded={expanded ? "true" : "false"}
      aria-hidden={!expanded}>
      <div className="nabbi-subrow__inner">
        {mode === "multi" && selectedSubcategoryIds.length > 0 ? (
          <button
            type="button"
            className="nabbi-subrow__clear"
            onClick={onClear}>
            Limpiar
          </button>
        ) : null}
        <div
          ref={viewportRef}
          className={viewportClass}
          role="radiogroup"
          aria-label={`Subcategorías de ${category.name}`}
          onKeyDown={onKeyDown}>
          <SubcategoryChip
            id="__all__"
            label={`Todo en ${category.name}`}
            selected={allSelected}
            onSelect={onClear}
            chipRef={(el) => {
              if (el) chipRefs.current.set("__all__", el);
              else chipRefs.current.delete("__all__");
            }}
          />
          {children.map((sub) => {
            const selected = selectedSubcategoryIds.includes(sub.id);
            return (
              <SubcategoryChip
                key={sub.id}
                id={sub.id}
                label={sub.name}
                selected={selected}
                onSelect={() => onToggle(sub.id)}
                chipRef={(el) => {
                  if (el) chipRefs.current.set(sub.id, el);
                  else chipRefs.current.delete(sub.id);
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
});
