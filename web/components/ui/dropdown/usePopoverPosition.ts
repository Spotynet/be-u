"use client";

import {useCallback, useLayoutEffect, useState, type RefObject} from "react";
import type {PopoverPlacement, PopoverPos} from "./types";

type Args = {
  open: boolean;
  sheet: boolean;
  placement?: PopoverPlacement;
  triggerRef: RefObject<HTMLElement | null>;
  onScrolledAway?: () => void;
  /** Gap from trigger. Default 6. */
  offset?: number;
  /** Keep panel ≥12px from viewport edges when set. */
  edgePadding?: number;
  /** Preferred panel width (clamped by min/max). Default = trigger width. */
  preferredWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Cap for available-space maxHeight. Default 320. */
  maxHeightCap?: number;
};

export function usePopoverPosition({
  open,
  sheet,
  placement = "auto",
  triggerRef,
  onScrolledAway,
  offset = 6,
  edgePadding = 0,
  preferredWidth,
  minWidth = 220,
  maxWidth,
  maxHeightCap = 320,
}: Args) {
  const [pos, setPos] = useState<PopoverPos | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const viewportW = window.innerWidth;
    const edge = edgePadding;
    const spaceBelow = viewportH - rect.bottom - 16 - edge;
    const spaceAbove = rect.top - 16 - edge;
    let side: "top" | "bottom" = "bottom";
    if (placement === "top") side = "top";
    else if (placement === "bottom") side = "bottom";
    else side = spaceBelow < 160 && spaceAbove > spaceBelow ? "top" : "bottom";

    const available = side === "bottom" ? spaceBelow : spaceAbove;
    const dvhCap =
      typeof window !== "undefined" ? window.innerHeight * 0.6 : maxHeightCap;
    const maxHeight = Math.max(
      120,
      Math.min(maxHeightCap, dvhCap, available),
    );
    let width = Math.max(preferredWidth ?? rect.width, minWidth);
    if (maxWidth != null) width = Math.min(width, maxWidth);

    let left = rect.left;
    if (edge > 0) {
      left = Math.min(
        Math.max(edge, left),
        Math.max(edge, viewportW - edge - width),
      );
    }

    setPos({
      top: side === "bottom" ? rect.bottom + offset : rect.top - offset,
      left,
      width,
      maxHeight,
      side,
    });

    if (
      rect.bottom < 0 ||
      rect.top > viewportH ||
      rect.right < 0 ||
      rect.left > viewportW
    ) {
      onScrolledAway?.();
    }
  }, [
    placement,
    triggerRef,
    onScrolledAway,
    offset,
    edgePadding,
    preferredWidth,
    minWidth,
    maxWidth,
    maxHeightCap,
  ]);

  useLayoutEffect(() => {
    if (!open || sheet) return;
    updatePosition();
    let raf = 0;
    const onScrollOrResize = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        updatePosition();
      });
    };
    window.addEventListener("resize", onScrollOrResize, {passive: true});
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, sheet, updatePosition]);

  return {pos, updatePosition};
}
