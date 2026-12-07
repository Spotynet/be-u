"use client";

/**
 * Google Maps–style Explorar: map region + overlay slots + results region.
 * Results are a sibling BELOW the map (never cover Google attribution).
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {ChevronUpIcon} from "@heroicons/react/24/outline";
import type {ExploreResultsApi} from "@/features/explore";
import {
  ExploreFiltersPanel,
  filtersVariantFromWidth,
  type FiltersVariant,
} from "./ExploreFiltersPanel";
import {ExploreMapPane} from "./ExploreMapPane";
import {ExploreResultsHeader} from "./ExploreResultsHeader";
import {ExploreResultsList} from "./ExploreResultsList";

type Props = {
  api: ExploreResultsApi;
  mapAvailable: boolean;
  onMapUnavailable: () => void;
};

type ResultsMode = "collapsed" | "expanded";
type ExploreTier = "mobile" | "compact" | "wide";

const COLLAPSED_H = 56;
const DRAG_PX = 48;

function layoutTierFromWidth(w: number): ExploreTier {
  if (w >= 1100) return "wide";
  if (w >= 760) return "compact";
  return "mobile";
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function expandedHeightPx(
  pageH: number,
  tier: ExploreTier,
  shortViewport: boolean,
): number {
  if (shortViewport) return Math.round(Math.min(pageH * 0.45, pageH - 120));
  if (tier === "mobile") {
    const dvh =
      typeof window !== "undefined"
        ? (window.visualViewport?.height ?? window.innerHeight)
        : pageH;
    return Math.round(dvh * 0.5);
  }
  return Math.min(460, Math.max(240, Math.round(pageH * 0.42)));
}

export function ExploreSplit({api, mapAvailable, onMapUnavailable}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersVariant, setFiltersVariant] = useState<FiltersVariant>("card");
  const [leftChromePx, setLeftChromePx] = useState(0);
  const [appliedChips, setAppliedChips] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [tier, setTier] = useState<ExploreTier>("compact");
  const [resultsMode, setResultsMode] = useState<ResultsMode>("collapsed");
  const [resultsH, setResultsH] = useState(`${COLLAPSED_H}px`);
  const [shortViewport, setShortViewport] = useState(false);
  const prevVariant = useRef<FiltersVariant>("card");
  const dragRef = useRef({
    active: false,
    startY: 0,
    startH: COLLAPSED_H,
    mode: "collapsed" as ResultsMode,
    dragged: false,
  });

  const computeCollapsed = useCallback(() => {
    if (tier === "mobile") {
      return `calc(${COLLAPSED_H}px + env(safe-area-inset-bottom, 0px))`;
    }
    if (shortViewport) return "48px";
    return `${COLLAPSED_H}px`;
  }, [tier, shortViewport]);

  const computeExpanded = useCallback(() => {
    const pageH = rootRef.current?.clientHeight ?? 800;
    return `${expandedHeightPx(pageH, tier, shortViewport)}px`;
  }, [tier, shortViewport]);

  const applyResultsH = useCallback(
    (mode: ResultsMode, pxOverride?: number) => {
      if (mapExpanded) {
        setResultsH("0px");
        return;
      }
      if (pxOverride != null) {
        setResultsH(`${Math.round(pxOverride)}px`);
        return;
      }
      setResultsH(mode === "expanded" ? computeExpanded() : computeCollapsed());
    },
    [mapExpanded, computeCollapsed, computeExpanded],
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const apply = () => {
      const w = el.clientWidth;
      const vh =
        window.visualViewport?.height ?? window.innerHeight ?? 800;
      setTier(layoutTierFromWidth(w));
      setFiltersVariant(filtersVariantFromWidth(w, vh));
      setShortViewport(vh <= 500);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    window.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("resize", apply);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("resize", apply);
    };
  }, []);

  useEffect(() => {
    applyResultsH(resultsMode);
  }, [resultsMode, tier, shortViewport, mapExpanded, applyResultsH]);

  useEffect(() => {
    if (!mapExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMapExpanded(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mapExpanded]);

  useEffect(() => {
    if (api.view === "lista") {
      api.setView("mapa");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const prev = prevVariant.current;
    prevVariant.current = filtersVariant;
    if (prev === "left" && filtersVariant !== "left") {
      setFiltersOpen(false);
      setLeftChromePx(0);
    }
  }, [filtersVariant]);

  useEffect(() => {
    if (resultsMode !== "expanded") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const dock = dockRef.current;
      if (!dock) return;
      if (dock.contains(document.activeElement)) {
        setResultsMode("collapsed");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [resultsMode]);

  const onLeftChromeChange = useCallback((px: number) => {
    setLeftChromePx(px);
  }, []);

  const onAppliedChipsChange = useCallback((visible: boolean) => {
    setAppliedChips(visible);
  }, []);

  const showChrome = !mapExpanded;
  const resultsExpanded = resultsMode === "expanded";
  const searchActive = Boolean(api.exploreQ);
  const showSearchEmptyBanner =
    searchActive &&
    !api.loading &&
    !api.refetching &&
    !api.error &&
    api.profiles.length === 0;

  const count = api.totalCount || api.profiles.length;
  const countLabel =
    api.loading && api.profiles.length === 0
      ? "Cargando..."
      : api.refetching
        ? "Buscando..."
        : count === 1
          ? "1 resultado"
          : `${count} resultados`;

  const toggleResults = () => {
    if (dragRef.current.dragged) {
      dragRef.current.dragged = false;
      return;
    }
    setResultsMode((m) => (m === "expanded" ? "collapsed" : "expanded"));
  };

  const showList = useCallback(() => {
    setResultsMode("expanded");
    window.setTimeout(() => {
      const heading = document.getElementById("explore-listado");
      heading?.focus();
      heading?.scrollIntoView({block: "nearest"});
    }, 80);
  }, []);

  const onDragStart = (e: ReactPointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const pageH = rootRef.current?.clientHeight ?? 800;
    const collapsed = shortViewport ? 48 : COLLAPSED_H;
    const expanded = expandedHeightPx(pageH, tier, shortViewport);
    const startH = resultsMode === "expanded" ? expanded : collapsed;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startH,
      mode: resultsMode,
      dragged: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onDragMove = (e: ReactPointerEvent) => {
    if (!dragRef.current.active) return;
    if (prefersReducedMotion()) return;
    const pageH = rootRef.current?.clientHeight ?? 800;
    const collapsed = shortViewport ? 48 : COLLAPSED_H;
    const expanded = expandedHeightPx(pageH, tier, shortViewport);
    const dy = dragRef.current.startY - e.clientY; /* up = positive */
    if (Math.abs(dy) > 4) dragRef.current.dragged = true;
    const next = Math.min(
      expanded,
      Math.max(collapsed, dragRef.current.startH + dy),
    );
    applyResultsH(resultsMode, next);
  };

  const onDragEnd = (e: ReactPointerEvent) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const dy = dragRef.current.startY - e.clientY;
    if (dy > DRAG_PX) {
      dragRef.current.dragged = true;
      setResultsMode("expanded");
    } else if (dy < -DRAG_PX) {
      dragRef.current.dragged = true;
      setResultsMode("collapsed");
    } else {
      applyResultsH(resultsMode);
    }
  };

  const narrow = tier === "mobile";
  const filtersChromeOpen = filtersVariant === "left" && filtersOpen;

  return (
    <div
      ref={rootRef}
      className="nabbi-explore-workspace nabbi-explore-workspace--mapfill"
      data-dock="off"
      data-expanded={mapExpanded ? "on" : "off"}
      data-results={resultsMode}
      data-tier={tier}
      data-narrow={narrow ? "on" : "off"}
      data-map={mapAvailable ? "on" : "off"}
      data-filters={filtersOpen ? "on" : "off"}
      data-filters-variant={filtersVariant}
      data-filters-chrome={filtersChromeOpen ? "on" : "off"}
      data-applied-chips={appliedChips ? "on" : "off"}
      style={
        {
          ["--explore-results-h" as string]: mapExpanded ? "0px" : resultsH,
        } as CSSProperties
      }>
      <a href="#explore-mapa" className="sr-only focus:not-sr-only">
        Saltar al mapa
      </a>
      <a href="#explore-listado" className="sr-only focus:not-sr-only">
        Saltar a resultados
      </a>

      <div className="nabbi-explore-map-region">
        <div id="explore-mapa" className="nabbi-explore-workspace__map">
          <ExploreMapPane
            api={api}
            visible
            onUnavailable={onMapUnavailable}
            gestureMode={
              mapExpanded || !resultsExpanded ? "greedy" : "cooperative"
            }
            expanded={mapExpanded}
            onExpandedChange={(v) => {
              setMapExpanded(v);
              if (v) setResultsMode("collapsed");
            }}
            allowExpand
            dockedPopup={narrow}
            leftChromePx={leftChromePx}
          />
        </div>
        <div className="nabbi-explore-map-fade" aria-hidden />

        <div className="nabbi-explore-overlay" aria-hidden={false}>
          <div className="nabbi-explore-slot nabbi-explore-slot--left">
            {showChrome ? (
              <div className="nabbi-explore-slot__filters">
                <ExploreFiltersPanel
                  api={api}
                  variant={filtersVariant}
                  open={filtersOpen}
                  onOpenChange={setFiltersOpen}
                  onLeftChromeChange={onLeftChromeChange}
                  onAppliedChipsChange={onAppliedChipsChange}
                  onShowList={showList}
                />
              </div>
            ) : null}
            <div className="nabbi-explore-slot__spacer" aria-hidden />
            <div
              id="explore-slot-bl"
              className="nabbi-explore-slot__bl"
              data-explore-slot="bl"
            />
          </div>

          <div
            id="explore-slot-tc"
            className="nabbi-explore-slot nabbi-explore-slot--tc"
            data-explore-slot="tc"
          />
          <div
            id="explore-slot-bc"
            className="nabbi-explore-slot nabbi-explore-slot--bc"
            data-explore-slot="bc"
          />
          <div
            id="explore-slot-tr"
            className="nabbi-explore-slot nabbi-explore-slot--tr"
            data-explore-slot="tr"
          />
        </div>

        {showSearchEmptyBanner ? (
          <div
            className="nabbi-explore-search-empty"
            role="status"
            aria-live="polite">
            <div className="nabbi-explore-search-empty__inner">
              <p className="nabbi-explore-search-empty__title">
                No encontramos resultados
              </p>
              <p className="nabbi-explore-search-empty__desc">
                Prueba otra búsqueda
                {api.activeFilterCount ? " o quita algunos filtros" : ""}.
              </p>
              {api.activeFilterCount > 0 ? (
                <button
                  type="button"
                  className="nabbi-explore-search-empty__action"
                  onClick={api.clearFilters}>
                  Limpiar filtros
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {showChrome ? (
        <div
          ref={dockRef}
          className="nabbi-explore-results-dock"
          data-state={resultsMode}>
          <aside
            id="explore-float-panel"
            className="nabbi-explore-float__panel"
            data-state={resultsMode}
            aria-label="Resultados">
            <div className="nabbi-explore-float__panel-head">
              <button
                type="button"
                className="nabbi-explore-float__handle"
                aria-expanded={resultsExpanded}
                aria-controls="explore-float-panel-body"
                aria-label={
                  resultsExpanded
                    ? "Contraer resultados"
                    : "Expandir resultados"
                }
                onClick={toggleResults}
                onPointerDown={onDragStart}
                onPointerMove={onDragMove}
                onPointerUp={onDragEnd}
                onPointerCancel={onDragEnd}>
                <span className="nabbi-explore-float__handle-bar" aria-hidden />
                <span className="nabbi-explore-float__handle-meta">
                  <span className="nabbi-explore-float__handle-count">
                    {countLabel}
                  </span>
                  <span
                    className={
                      resultsExpanded
                        ? "nabbi-explore-float__handle-chevron is-expanded"
                        : "nabbi-explore-float__handle-chevron"
                    }
                    aria-hidden>
                    <ChevronUpIcon className="nabbi-explore-float__chevron-icon" />
                  </span>
                </span>
              </button>
            </div>

            {resultsExpanded ? (
              <div className="nabbi-explore-float__panel-tools">
                <ExploreResultsHeader
                  count={count}
                  loading={api.loading && api.profiles.length === 0}
                  sort={api.sort}
                  onSort={api.setSort}
                  hasLocation={api.hasLocationForDistance}
                />
              </div>
            ) : null}

            <div
              id="explore-float-panel-body"
              className="nabbi-explore-float__panel-body"
              hidden={!resultsExpanded}>
              {resultsExpanded ? (
                <ExploreResultsList
                  api={api}
                  showMapAction={mapAvailable}
                  split={false}
                  hideHeader
                  scrollRoot=".nabbi-explore-float__panel-body"
                />
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
