"use client";

/**
 * Shared filter fields for left panel / floating card / bottom sheet / side sheet.
 * Immediate apply model — each control writes state/URL right away.
 */

import {useEffect, useId, useRef} from "react";
import {
  BuildingStorefrontIcon,
  CheckIcon,
  ListBulletIcon,
  MapPinIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import {MAIN_CATEGORIES} from "@/constants/categories";
import {
  EXPLORE_RADIUS_POPOVER,
  EXPLORE_RATING_FILTER,
  type ExploreProfileType,
  type ExploreResultsApi,
} from "@/features/explore";
import type {FilterSectionId} from "./ExploreAppliedChips";

type Props = {
  api: ExploreResultsApi;
  /** Immediate model: collapse floating card/sheet. */
  onDone?: () => void;
  /** Left/card: count + optional Ver lista. */
  liveFooter?: boolean;
  /** Sheet/side: Restablecer + Ver N resultados side by side. */
  sheetFooter?: boolean;
  /** Expand bottom results bar (left/card footer). */
  onShowList?: () => void;
  /** Touch-first density for sheet/side. */
  density?: "default" | "touch";
  /** Scroll body to section after open from applied chip. */
  scrollToSection?: FilterSectionId | null;
  onScrolledToSection?: () => void;
};

export function ExploreFilterFields({
  api,
  onDone,
  liveFooter = false,
  sheetFooter = false,
  onShowList,
  density = "default",
  scrollToSection = null,
  onScrolledToSection,
}: Props) {
  const typeId = useId();
  const catId = useId();
  const locId = useId();
  const distId = useId();
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const typeRef = useRef<HTMLElement | null>(null);
  const catRef = useRef<HTMLElement | null>(null);
  const locRef = useRef<HTMLElement | null>(null);
  const {
    categories,
    setCategories,
    profileType,
    setProfileType,
    loc,
    locationMode,
    enableNearby,
    disableNearby,
    setRadiusDebounced,
    clearFilters,
    activeFilterCount,
    totalCount,
    profiles,
    loading,
    liveCount,
  } = api;

  useEffect(() => {
    if (!scrollToSection) return;
    const map: Record<FilterSectionId, HTMLElement | null> = {
      tipo: typeRef.current,
      categorias: catRef.current,
      ubicacion: locRef.current,
    };
    const el = map[scrollToSection];
    el?.scrollIntoView({block: "start", behavior: "smooth"});
    onScrolledToSection?.();
  }, [scrollToSection, onScrolledToSection]);

  const typeSel = {
    pro: profileType === "PROFESSIONAL",
    place: profileType === "PLACE",
  };
  const setTypePair = (pro: boolean, place: boolean) => {
    let next: ExploreProfileType = "";
    if (pro && !place) next = "PROFESSIONAL";
    else if (place && !pro) next = "PLACE";
    setProfileType(next);
  };

  const nearbyOn = locationMode === "nearby";
  const locating = loc.status === "locating";
  const denied = loc.permission === "denied";
  const unsupported = loc.permission === "unsupported";
  const count = totalCount || profiles.length;
  const showSkel = loading && profiles.length === 0;
  const countNoun = count === 1 ? "resultado" : "resultados";
  const liveText =
    liveCount ||
    (showSkel ? "" : count === 1 ? "1 resultado" : `${count} resultados`);

  const applyLabel =
    loading && profiles.length === 0
      ? "Ver resultados"
      : count === 0
        ? "Sin resultados"
        : count === 1
          ? "Ver 1 resultado"
          : `Ver ${count} resultados`;

  const rootClass =
    density === "touch"
      ? "nabbi-explore-ffields nabbi-explore-ffields--touch"
      : "nabbi-explore-ffields";

  return (
    <div className={rootClass}>
      <div
        ref={bodyRef}
        className="nabbi-explore-ffields__body scroll-premium"
        data-explore-filters-body="1">
        <section
          ref={typeRef as never}
          id="explore-filter-section-tipo"
          className="nabbi-explore-ffields__section"
          aria-labelledby={typeId}>
          <h3 id={typeId} className="nabbi-explore-ffields__label">
            Tipo
          </h3>
          <div
            className="nabbi-explore-ffields__type-row"
            role="group"
            aria-labelledby={typeId}>
            <button
              type="button"
              title="Profesionales"
              aria-pressed={typeSel.pro}
              onClick={() => setTypePair(!typeSel.pro, typeSel.place)}
              className={
                typeSel.pro
                  ? "nabbi-explore-ftype is-on"
                  : "nabbi-explore-ftype"
              }>
              {typeSel.pro ? (
                <CheckIcon className="nabbi-explore-ftype__icon" aria-hidden />
              ) : (
                <UserIcon className="nabbi-explore-ftype__icon" aria-hidden />
              )}
              Profesionales
            </button>
            <button
              type="button"
              title="Lugares"
              aria-pressed={typeSel.place}
              onClick={() => setTypePair(typeSel.pro, !typeSel.place)}
              className={
                typeSel.place
                  ? "nabbi-explore-ftype is-on"
                  : "nabbi-explore-ftype"
              }>
              {typeSel.place ? (
                <CheckIcon className="nabbi-explore-ftype__icon" aria-hidden />
              ) : (
                <BuildingStorefrontIcon
                  className="nabbi-explore-ftype__icon"
                  aria-hidden
                />
              )}
              Lugares
            </button>
          </div>
        </section>

        <section
          ref={catRef as never}
          id="explore-filter-section-categorias"
          className="nabbi-explore-ffields__section"
          aria-labelledby={catId}>
          <h3 id={catId} className="nabbi-explore-ffields__label">
            Categorías
          </h3>
          <div
            className="nabbi-explore-ffields__chips"
            role="group"
            aria-labelledby={catId}>
            {MAIN_CATEGORIES.map((c) => {
              const checked = categories.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() =>
                    setCategories((prev) =>
                      checked
                        ? prev.filter((x) => x !== c.id)
                        : [...prev, c.id],
                    )
                  }
                  className={
                    checked
                      ? "nabbi-explore-fchip is-on"
                      : "nabbi-explore-fchip"
                  }>
                  {checked ? (
                    <CheckIcon className="nabbi-explore-fchip__check" aria-hidden />
                  ) : null}
                  {c.name}
                </button>
              );
            })}
          </div>
        </section>

        <section
          ref={locRef as never}
          id="explore-filter-section-ubicacion"
          className="nabbi-explore-ffields__section"
          aria-labelledby={locId}>
          <h3 id={locId} className="nabbi-explore-ffields__label">
            Ubicación
          </h3>
          <button
            type="button"
            aria-pressed={nearbyOn}
            disabled={locating || unsupported}
            onClick={() => {
              if (nearbyOn) disableNearby();
              else enableNearby();
            }}
            className={
              nearbyOn ? "nabbi-explore-fchip is-on" : "nabbi-explore-fchip"
            }>
            {locating ? (
              <span className="nabbi-explore-fchip__spin" aria-hidden />
            ) : nearbyOn ? (
              <CheckIcon className="nabbi-explore-fchip__check" aria-hidden />
            ) : (
              <MapPinIcon className="nabbi-explore-fchip__check" aria-hidden />
            )}
            Cerca de mí
          </button>

          {denied ? (
            <p className="nabbi-explore-ffields__help">
              Ubicación bloqueada.{" "}
              <button
                type="button"
                className="nabbi-explore-ffields__help-link"
                onClick={() => loc.openPopover()}>
                Cómo activarla
              </button>
            </p>
          ) : null}
          {unsupported ? (
            <p className="nabbi-explore-ffields__help">
              Tu navegador no permite detectar la ubicación.
            </p>
          ) : null}

          <div
            className={
              nearbyOn
                ? "nabbi-explore-ffields__reveal is-open"
                : "nabbi-explore-ffields__reveal"
            }
            aria-hidden={!nearbyOn}>
            <div className="nabbi-explore-ffields__reveal-inner">
              <h4 id={distId} className="nabbi-explore-ffields__label">
                Distancia
              </h4>
              <div
                className="nabbi-explore-ffields__segs"
                role="radiogroup"
                aria-labelledby={distId}>
                {EXPLORE_RADIUS_POPOVER.map((r) => {
                  const selected = loc.radiusKm === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setRadiusDebounced(r)}
                      onKeyDown={(e) => {
                        const idx = EXPLORE_RADIUS_POPOVER.indexOf(r);
                        let next = -1;
                        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                          next = (idx + 1) % EXPLORE_RADIUS_POPOVER.length;
                        } else if (
                          e.key === "ArrowLeft" ||
                          e.key === "ArrowUp"
                        ) {
                          next =
                            (idx - 1 + EXPLORE_RADIUS_POPOVER.length) %
                            EXPLORE_RADIUS_POPOVER.length;
                        }
                        if (next < 0) return;
                        e.preventDefault();
                        setRadiusDebounced(EXPLORE_RADIUS_POPOVER[next]);
                        const parent = e.currentTarget.parentElement;
                        const btns =
                          parent?.querySelectorAll<HTMLButtonElement>(
                            '[role="radio"]',
                          );
                        btns?.[next]?.focus();
                      }}
                      className={
                        selected
                          ? "nabbi-explore-fseg is-on"
                          : "nabbi-explore-fseg"
                      }>
                      {selected ? (
                        <CheckIcon
                          className="nabbi-explore-fseg__check"
                          aria-hidden
                        />
                      ) : null}
                      {r} km
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {EXPLORE_RATING_FILTER ? (
          <section className="nabbi-explore-ffields__section">
            <h3 className="nabbi-explore-ffields__label">Calificación</h3>
            <p className="nabbi-explore-ffields__hint">
              Filtra los resultados cargados
            </p>
          </section>
        ) : null}
      </div>

      <div className="nabbi-explore-ffields__footer">
        {liveFooter ? (
          <div className="nabbi-explore-ffields__footer-bar">
            <p className="nabbi-explore-ffields__live" aria-live="polite">
              {showSkel ? (
                <span className="nabbi-explore-ffields__live-skel" aria-hidden />
              ) : liveCount ? (
                liveText
              ) : (
                <>
                  <span className="nabbi-explore-ffields__live-num">{count}</span>
                  {` ${countNoun}`}
                </>
              )}
            </p>
            {onShowList ? (
              <button
                type="button"
                className="nabbi-explore-ffields__list-btn"
                onClick={onShowList}>
                <ListBulletIcon
                  className="nabbi-explore-ffields__list-icon"
                  aria-hidden
                />
                Ver lista
              </button>
            ) : null}
          </div>
        ) : sheetFooter ? (
          <div className="nabbi-explore-ffields__footer-row">
            <button
              type="button"
              className="nabbi-explore-ffields__reset-btn"
              disabled={activeFilterCount === 0}
              onClick={clearFilters}>
              Restablecer
            </button>
            <button
              type="button"
              className={
                loading
                  ? "nabbi-explore-ffields__apply is-loading"
                  : "nabbi-explore-ffields__apply"
              }
              onClick={() => onDone?.()}>
              {loading ? (
                <span className="nabbi-explore-ffields__apply-spin" aria-hidden />
              ) : null}
              <span
                className={
                  loading
                    ? "nabbi-explore-ffields__apply-label is-dim"
                    : "nabbi-explore-ffields__apply-label"
                }>
                {applyLabel}
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="nabbi-explore-ffields__apply"
            onClick={() => onDone?.()}>
            Ver resultados
          </button>
        )}
      </div>
    </div>
  );
}
