"use client";

/**
 * Explorar filters shell:
 * left ≥1000 | card 760–999 | sheet <760 | side (w<900 && vh≤500).
 * Modal sheet/side: swipe, pushState back, inert, visualViewport.
 */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {createPortal} from "react-dom";
import {
  AdjustmentsHorizontalIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronUpIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type {ExploreResultsApi} from "@/features/explore";
import {
  ExploreAppliedChips,
  type FilterSectionId,
} from "./ExploreAppliedChips";
import {ExploreFilterFields} from "./ExploreFilterFields";

export type FiltersVariant = "left" | "card" | "sheet" | "side";

const LS_KEY = "nabbi:explore-filters:v1";
const SWIPE_PX = 96;
const SWIPE_VEL = 0.6; /* px/ms */

export function filtersVariantFromWidth(
  w: number,
  vh: number = typeof window !== "undefined" ? window.innerHeight : 800,
): FiltersVariant {
  if (w >= 1000) return "left";
  if (w < 900 && vh <= 500) return "side";
  /* Card only when it won't cover >60% of a narrow map (~336/w). */
  if (w < 760) return "sheet";
  if (w < 1000) return "card";
  return "left";
}

function readWideExpanded(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v === "0" || v === "false") return false;
    if (v === "1" || v === "true") return true;
  } catch {
    /* ignore */
  }
  return true;
}

function writeWideExpanded(open: boolean) {
  try {
    localStorage.setItem(LS_KEY, open ? "1" : "0");
  } catch {
    /* ignore */
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Props = {
  api: ExploreResultsApi;
  variant: FiltersVariant;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLeftChromeChange?: (px: number) => void;
  /** When applied chips row is visible (for map control offset). */
  onAppliedChipsChange?: (visible: boolean) => void;
  /** Expand bottom results bar from panel footer. */
  onShowList?: () => void;
};

export function ExploreFiltersPanel({
  api,
  variant,
  open,
  onOpenChange,
  onLeftChromeChange,
  onAppliedChipsChange,
  onShowList,
}: Props) {
  const panelId = useId();
  const titleId = useId();
  const pillRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const handleRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [modalMounted, setModalMounted] = useState(false);
  const [scrollSection, setScrollSection] = useState<FilterSectionId | null>(
    null,
  );
  const [sheetMaxH, setSheetMaxH] = useState<string>("min(88dvh, 720px)");
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef({
    active: false,
    startY: 0,
    startX: 0,
    dy: 0,
    dx: 0,
    t0: 0,
    axis: "y" as "y" | "x",
  });
  const historyPushed = useRef(false);
  const closingViaPop = useRef(false);
  const openRef = useRef(open);
  openRef.current = open;
  const {activeFilterCount, clearFilters} = api;

  const isModal = variant === "sheet" || variant === "side";
  const isModalRef = useRef(isModal);
  isModalRef.current = isModal;

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (variant !== "left") {
      setHydrated(true);
      return;
    }
    const pref = readWideExpanded();
    onOpenChange(pref);
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "left" || !open) {
      onLeftChromeChange?.(0);
      return;
    }
    const el = panelRef.current;
    if (!el) {
      onLeftChromeChange?.(0);
      return;
    }
    const readW = () => {
      onLeftChromeChange?.(Math.round(el.getBoundingClientRect().width));
    };
    readW();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(readW);
    ro.observe(el);
    return () => ro.disconnect();
  }, [variant, open, onLeftChromeChange]);

  const showPill = variant !== "left" || !open || !hydrated;
  const showApplied =
    showPill && activeFilterCount > 0 && variant !== "left";

  useEffect(() => {
    onAppliedChipsChange?.(showApplied);
  }, [showApplied, onAppliedChipsChange]);

  const closeModal = useCallback(
    (opts?: {fromPop?: boolean}) => {
      if (opts?.fromPop) {
        closingViaPop.current = true;
        historyPushed.current = false;
        onOpenChange(false);
        pillRef.current?.focus();
        closingViaPop.current = false;
        return;
      }
      onOpenChange(false);
      pillRef.current?.focus();
      if (historyPushed.current && !closingViaPop.current) {
        historyPushed.current = false;
        window.history.back();
      }
    },
    [onOpenChange],
  );
  const closeModalRef = useRef(closeModal);
  closeModalRef.current = closeModal;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!next && isModalRef.current) {
        closeModalRef.current();
        return;
      }
      onOpenChange(next);
      if (variant === "left") writeWideExpanded(next);
      if (next && isModalRef.current && !historyPushed.current) {
        window.history.pushState({exploreFilters: true}, "");
        historyPushed.current = true;
      }
    },
    [onOpenChange, variant],
  );

  /* Keep modal tree mounted after first open */
  useEffect(() => {
    if (open && isModal) setModalMounted(true);
  }, [open, isModal]);

  /* visualViewport → sheet max-height */
  useEffect(() => {
    if (!isModal || !open) return;
    const apply = () => {
      const vv = window.visualViewport;
      const h = vv?.height ?? window.innerHeight;
      const max = Math.min(h * 0.88, 720, h - 24);
      setSheetMaxH(`${Math.round(max)}px`);
    };
    apply();
    window.visualViewport?.addEventListener("resize", apply);
    window.addEventListener("resize", apply);
    return () => {
      window.visualViewport?.removeEventListener("resize", apply);
      window.removeEventListener("resize", apply);
    };
  }, [isModal, open]);

  /*
   * popstate: back closes sheet.
   * Empty deps on purpose — length must never change across renders (HMR-safe).
   * Reads open/isModal/closeModal via refs.
   */
  useEffect(() => {
    const onPop = () => {
      if (!isModalRef.current) return;
      if (!openRef.current || !historyPushed.current) return;
      closeModalRef.current({fromPop: true});
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* Card: Esc + outside */
  useEffect(() => {
    if (variant !== "card" || !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        pillRef.current?.focus();
      }
    };
    const onPointer = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (panelRef.current?.contains(t) || pillRef.current?.contains(t)) return;
      setOpen(false);
      pillRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [variant, open, setOpen]);

  /* Modal: Esc, focus trap, scroll lock, inert */
  useEffect(() => {
    if (!isModal || !open) return;
    const shell = document.querySelector(".nabbi-shell") as HTMLElement | null;
    const scrollEl = document.querySelector(
      ".nabbi-shell-panel__scroll",
    ) as HTMLElement | null;
    const prevBody = document.body.style.overflow;
    const prevPad = document.body.style.paddingRight;
    const sb =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (sb > 0) document.body.style.paddingRight = `${sb}px`;
    if (scrollEl) scrollEl.style.overflow = "hidden";
    shell?.setAttribute("inert", "");
    shell?.setAttribute("aria-hidden", "true");

    window.setTimeout(() => titleRef.current?.focus(), 0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModalRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      document.body.style.paddingRight = prevPad;
      if (scrollEl) scrollEl.style.overflow = "";
      shell?.removeAttribute("inert");
      shell?.removeAttribute("aria-hidden");
      document.removeEventListener("keydown", onKey);
    };
  }, [isModal, open]);

  useEffect(() => {
    if (variant === "card" && open) {
      window.setTimeout(() => titleRef.current?.focus(), 0);
    }
  }, [variant, open]);

  /* Swipe dismiss */
  const onDragStart = (e: ReactPointerEvent, axis: "y" | "x") => {
    if (!open || prefersReducedMotion()) return;
    const t = e.target as HTMLElement;
    const onHandle = Boolean(handleRef.current?.contains(t));
    const onHeader = Boolean(headerRef.current?.contains(t));
    if (!onHandle && !onHeader) return;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startX: e.clientX,
      dy: 0,
      dx: 0,
      t0: performance.now(),
      axis,
    };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onBodyPointerDown = (e: ReactPointerEvent) => {
    if (variant !== "sheet" || !open || prefersReducedMotion()) return;
    const t = e.target as HTMLElement | null;
    if (!t?.closest?.("[data-explore-filters-body]")) return;
    if (handleRef.current?.contains(t) || headerRef.current?.contains(t)) return;
    const body = panelRef.current?.querySelector(
      "[data-explore-filters-body]",
    ) as HTMLElement | null;
    if (!body || body.scrollTop > 0) return;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startX: e.clientX,
      dy: 0,
      dx: 0,
      t0: performance.now(),
      axis: "y",
    };
    setDragging(true);
  };

  const onDragMove = (e: ReactPointerEvent) => {
    if (!dragRef.current.active) return;
    const {startY, startX, axis} = dragRef.current;
    if (axis === "y") {
      const dy = Math.max(0, e.clientY - startY);
      dragRef.current.dy = dy;
      const panel = panelRef.current;
      if (panel) {
        panel.style.setProperty("--explore-sheet-dy", `${dy}px`);
        const progress = Math.min(1, dy / 280);
        const scrim = panel.parentElement?.querySelector(
          ".nabbi-explore-fsheet__scrim",
        ) as HTMLElement | null;
        if (scrim) scrim.style.opacity = String(0.45 * (1 - progress));
      }
    } else {
      const dx = Math.min(0, e.clientX - startX);
      dragRef.current.dx = dx;
      const panel = panelRef.current;
      if (panel) {
        panel.style.setProperty("--explore-sheet-dx", `${dx}px`);
        const progress = Math.min(1, Math.abs(dx) / 280);
        const scrim = panel.parentElement?.querySelector(
          ".nabbi-explore-fsheet__scrim",
        ) as HTMLElement | null;
        if (scrim) scrim.style.opacity = String(0.45 * (1 - progress));
      }
    }
  };

  const onDragEnd = () => {
    if (!dragRef.current.active) return;
    const {dy, dx, t0, axis} = dragRef.current;
    dragRef.current.active = false;
    setDragging(false);
    const dt = Math.max(1, performance.now() - t0);
    const panel = panelRef.current;
    const scrim = panel?.parentElement?.querySelector(
      ".nabbi-explore-fsheet__scrim",
    ) as HTMLElement | null;

    let shouldClose = false;
    if (axis === "y") {
      const vel = dy / dt;
      shouldClose = dy > SWIPE_PX || vel > SWIPE_VEL;
    } else {
      const vel = Math.abs(dx) / dt;
      shouldClose = Math.abs(dx) > SWIPE_PX || vel > SWIPE_VEL;
    }

    if (shouldClose) {
      closeModal();
    } else if (panel) {
      panel.style.setProperty("--explore-sheet-dy", "0px");
      panel.style.setProperty("--explore-sheet-dx", "0px");
      if (scrim) scrim.style.opacity = "";
    }
  };

  const openToSection = (section: FilterSectionId) => {
    setScrollSection(section);
    setOpen(true);
  };

  const showLeft = variant === "left" && open && hydrated;
  const showCard = variant === "card" && open;
  const showModalPortal =
    mounted && modalMounted && isModal && (variant === "sheet" || variant === "side");

  const leftPanelClass = hydrated
    ? "nabbi-explore-fpanel nabbi-explore-fpanel--left"
    : "nabbi-explore-fpanel nabbi-explore-fpanel--left is-noanim";

  const modalPanelClass =
    variant === "side"
      ? dragging
        ? "nabbi-explore-fpanel nabbi-explore-fpanel--side is-dragging"
        : open
          ? "nabbi-explore-fpanel nabbi-explore-fpanel--side is-open"
          : "nabbi-explore-fpanel nabbi-explore-fpanel--side"
      : dragging
        ? "nabbi-explore-fpanel nabbi-explore-fpanel--sheet is-dragging"
        : open
          ? "nabbi-explore-fpanel nabbi-explore-fpanel--sheet is-open"
          : "nabbi-explore-fpanel nabbi-explore-fpanel--sheet";

  const header = (
    <div ref={headerRef} className="nabbi-explore-fpanel__head">
      <div className="nabbi-explore-fpanel__head-start">
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={-1}
          className="nabbi-explore-fpanel__title">
          Filtros
        </h2>
        {activeFilterCount > 0 ? (
          <span className="nabbi-explore-fpanel__badge" aria-hidden>
            {activeFilterCount}
          </span>
        ) : null}
      </div>
      <div className="nabbi-explore-fpanel__head-end">
        {variant === "left" || variant === "card" ? (
          activeFilterCount > 0 ? (
            <button
              type="button"
              className="nabbi-explore-fpanel__reset"
              onClick={clearFilters}
              aria-label="Restablecer filtros">
              Restablecer
            </button>
          ) : null
        ) : null}
        {variant === "left" ? (
          <button
            type="button"
            className="nabbi-explore-fpanel__collapse"
            aria-label="Ocultar filtros"
            aria-expanded={true}
            aria-controls={panelId}
            onClick={() => setOpen(false)}>
            <ChevronLeftIcon className="h-4 w-4" aria-hidden />
          </button>
        ) : isModal ? (
          <button
            type="button"
            className="nabbi-explore-fpanel__close"
            aria-label="Cerrar filtros"
            onClick={() => closeModal()}>
            <XMarkIcon className="h-5 w-5" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            className="nabbi-explore-fpanel__collapse"
            aria-label="Cerrar filtros"
            aria-expanded={true}
            onClick={() => setOpen(false)}>
            <ChevronUpIcon className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );

  const fields = (
    <ExploreFilterFields
      api={api}
      liveFooter={variant === "left" || variant === "card"}
      sheetFooter={isModal}
      density={isModal ? "touch" : "default"}
      scrollToSection={scrollSection}
      onScrolledToSection={() => setScrollSection(null)}
      onShowList={
        variant === "left" || variant === "card" ? onShowList : undefined
      }
      onDone={() => {
        if (isModal) closeModal();
        else setOpen(false);
      }}
    />
  );

  return (
    <div
      className="nabbi-explore-filters-host"
      data-variant={variant}
      data-open={open ? "on" : "off"}
      data-hydrated={hydrated ? "on" : "off"}
      data-applied={showApplied ? "on" : "off"}>
      <div className="nabbi-explore-filters-toolbar">
        {showPill ? (
          <button
            ref={pillRef}
            type="button"
            className={
              activeFilterCount > 0
                ? "nabbi-explore-filters-pill is-active"
                : "nabbi-explore-filters-pill"
            }
            aria-expanded={open && variant !== "left"}
            aria-controls={panelId}
            onClick={() => setOpen(true)}>
            <AdjustmentsHorizontalIcon
              className="nabbi-explore-filters-pill__icon"
              aria-hidden
            />
            Filtros
            {activeFilterCount > 0 ? (
              <span className="nabbi-explore-filters-pill__count">
                {activeFilterCount}
              </span>
            ) : null}
            <ChevronDownIcon
              className="nabbi-explore-filters-pill__chevron h-4 w-4 opacity-70"
              aria-hidden
            />
          </button>
        ) : null}

        {showApplied ? (
          <ExploreAppliedChips api={api} onOpenSection={openToSection} />
        ) : null}
      </div>

      {showLeft ? (
        <aside
          ref={panelRef as never}
          id={panelId}
          className={leftPanelClass}
          aria-label="Filtros"
          aria-labelledby={titleId}>
          <span className="nabbi-explore-fpanel__border" aria-hidden />
          {header}
          {fields}
        </aside>
      ) : null}

      {showCard ? (
        <div
          ref={panelRef as never}
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          className="nabbi-explore-fpanel nabbi-explore-fpanel--card">
          <span className="nabbi-explore-fpanel__border" aria-hidden />
          {header}
          {fields}
        </div>
      ) : null}

      {showModalPortal
        ? createPortal(
            <div
              className={
                open
                  ? variant === "side"
                    ? "nabbi-explore-fsheet nabbi-explore-fsheet--side is-open"
                    : "nabbi-explore-fsheet is-open"
                  : variant === "side"
                    ? "nabbi-explore-fsheet nabbi-explore-fsheet--side"
                    : "nabbi-explore-fsheet"
              }
              role="presentation"
              hidden={!open}
              style={
                {
                  ["--explore-sheet-max-h" as string]: sheetMaxH,
                } as CSSProperties
              }>
              <button
                type="button"
                className="nabbi-explore-fsheet__scrim"
                tabIndex={open ? 0 : -1}
                aria-label="Cerrar filtros"
                onClick={() => closeModal()}
              />
              <div
                ref={panelRef as never}
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={modalPanelClass}
                onPointerMove={onDragMove}
                onPointerUp={onDragEnd}
                onPointerCancel={onDragEnd}
                onPointerDown={
                  variant === "sheet" ? onBodyPointerDown : undefined
                }>
                <span className="nabbi-explore-fpanel__border" aria-hidden />
                <div
                  ref={handleRef}
                  className="nabbi-explore-fsheet__handle-area"
                  onPointerDown={(e) =>
                    onDragStart(e, variant === "side" ? "x" : "y")
                  }
                  style={{touchAction: "none"}}>
                  <div className="nabbi-explore-fsheet__handle" aria-hidden />
                </div>
                <div
                  onPointerDown={(e) =>
                    onDragStart(e, variant === "side" ? "x" : "y")
                  }
                  style={{touchAction: "none"}}>
                  {header}
                </div>
                {fields}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
