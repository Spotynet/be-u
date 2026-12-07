"use client";

/**
 * Cascading category picker (shop-style): master list + flyout box to the right
 * for subcategories. Not an in-panel accordion.
 */

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {createPortal} from "react-dom";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import {
  FEED_SUBCATEGORY_FILTER,
  type CategoryNode,
} from "@/constants/categories";
import {getCategoryIcon} from "./categoryIcons";

export type CategoryDropdownProps = {
  categories: CategoryNode[];
  selectedCategoryId: string | null;
  selectedSubcategoryIds?: string[];
  subcategoryFilterEnabled?: boolean;
  onSelectCategory: (id: string | null) => void;
  onSelectCategoryWithSub: (
    categoryId: string | null,
    subcategoryId?: string | null,
  ) => void;
  triggerRef?: (el: HTMLButtonElement | null) => void;
};

type FocusTarget =
  | {kind: "all"}
  | {kind: "cat"; id: string}
  | {kind: "sub-all"; catId: string}
  | {kind: "sub"; catId: string; subId: string};

type ShellPos = {
  top: number;
  left: number;
  maxHeight: number;
  side: "top" | "bottom";
  flip: boolean;
  stack: boolean;
  masterW: number;
  flyoutW: number;
};

const MASTER_W = 248;
const FLYOUT_W = 268;
const GAP = 8;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function focusKey(t: FocusTarget): string {
  if (t.kind === "all") return "all";
  if (t.kind === "cat") return `cat:${t.id}`;
  if (t.kind === "sub-all") return `sub-all:${t.catId}`;
  return `sub:${t.catId}:${t.subId}`;
}

const TRIGGER: Record<string, string> = {
  idle: "nabbi-catdd__trigger",
  open: "nabbi-catdd__trigger is-open",
  active: "nabbi-catdd__trigger is-active",
  both: "nabbi-catdd__trigger is-open is-active",
};

const OPTION: Record<string, string> = {
  base: "nabbi-catdd__option",
  selected: "nabbi-catdd__option is-selected",
  focused: "nabbi-catdd__option is-focused",
  both: "nabbi-catdd__option is-selected is-focused",
};

const SUB_OPT: Record<string, string> = {
  base: "nabbi-catdd__sub",
  selected: "nabbi-catdd__sub is-selected",
  focused: "nabbi-catdd__sub is-focused",
  both: "nabbi-catdd__sub is-selected is-focused",
};

export const CategoryDropdown = memo(function CategoryDropdown({
  categories,
  selectedCategoryId,
  selectedSubcategoryIds = [],
  subcategoryFilterEnabled = FEED_SUBCATEGORY_FILTER,
  onSelectCategory,
  onSelectCategoryWithSub,
  triggerRef,
}: CategoryDropdownProps) {
  const listId = useId();
  const flyoutId = useId();
  const labelId = useId();

  const selectedSubId = selectedSubcategoryIds[0] ?? null;
  const selectedCategory =
    categories.find((c) => c.id === selectedCategoryId) ?? null;
  const selectedSub =
    selectedCategory?.children?.find((s) => s.id === selectedSubId) ?? null;

  const triggerLabel = selectedSub
    ? `${selectedCategory!.name} · ${selectedSub.name}`
    : selectedCategory
      ? selectedCategory.name
      : "Todas";
  const TriggerIcon = getCategoryIcon(
    selectedSub?.id ?? selectedCategory?.id ?? "",
  );
  const isFiltered = Boolean(selectedCategoryId);
  const hasSubFilter = Boolean(selectedSubId);
  const nestEnabled = subcategoryFilterEnabled && FEED_SUBCATEGORY_FILTER;

  const [open, setOpen] = useState(false);
  /** Category id whose flyout is visible */
  const [activeId, setActiveId] = useState<string | null>(selectedCategoryId);
  const [pos, setPos] = useState<ShellPos | null>(null);
  const [focusTarget, setFocusTarget] = useState<FocusTarget>({kind: "all"});

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeId) ?? null,
    [categories, activeId],
  );
  const activeKids = activeCategory?.children ?? [];
  const showFlyout =
    nestEnabled && Boolean(activeCategory && activeKids.length > 0);

  const setBtn = useCallback(
    (el: HTMLButtonElement | null) => {
      btnRef.current = el;
      triggerRef?.(el);
    },
    [triggerRef],
  );

  const close = useCallback(() => setOpen(false), []);

  const masterFocus = useMemo((): FocusTarget[] => {
    const out: FocusTarget[] = [{kind: "all"}];
    for (const cat of categories) out.push({kind: "cat", id: cat.id});
    return out;
  }, [categories]);

  const flyoutFocus = useMemo((): FocusTarget[] => {
    if (!showFlyout || !activeId) return [];
    const out: FocusTarget[] = [{kind: "sub-all", catId: activeId}];
    for (const sub of activeKids) {
      out.push({kind: "sub", catId: activeId, subId: sub.id});
    }
    return out;
  }, [showFlyout, activeId, activeKids]);

  const openMenu = useCallback(() => {
    const start = selectedCategoryId;
    setActiveId(start);
    if (selectedSubId && selectedCategoryId) {
      setFocusTarget({
        kind: "sub",
        catId: selectedCategoryId,
        subId: selectedSubId,
      });
    } else if (selectedCategoryId) {
      setFocusTarget({kind: "cat", id: selectedCategoryId});
    } else {
      setFocusTarget({kind: "all"});
    }
    setOpen(true);
  }, [selectedCategoryId, selectedSubId]);

  const toggle = () => {
    if (open) close();
    else openMenu();
  };

  const pickAll = useCallback(() => {
    setActiveId(null);
    onSelectCategory(null);
    close();
    btnRef.current?.focus();
  }, [onSelectCategory, close]);

  const pickCategory = useCallback(
    (catId: string) => {
      onSelectCategory(catId);
      const cat = categories.find((c) => c.id === catId);
      const hasKids = nestEnabled && (cat?.children?.length ?? 0) > 0;
      if (hasKids) {
        setActiveId(catId);
        return;
      }
      setActiveId(null);
      close();
      btnRef.current?.focus();
    },
    [onSelectCategory, categories, nestEnabled, close],
  );

  const pickSubAll = useCallback(
    (catId: string) => {
      onSelectCategoryWithSub(catId, null);
      close();
      btnRef.current?.focus();
    },
    [onSelectCategoryWithSub, close],
  );

  const pickSub = useCallback(
    (catId: string, subId: string) => {
      onSelectCategoryWithSub(catId, subId);
      close();
      btnRef.current?.focus();
    },
    [onSelectCategoryWithSub, close],
  );

  const revealFlyout = useCallback(
    (catId: string | null) => {
      if (!nestEnabled) {
        setActiveId(null);
        return;
      }
      if (!catId) {
        setActiveId(null);
        return;
      }
      const cat = categories.find((c) => c.id === catId);
      if (cat?.children?.length) setActiveId(catId);
      else setActiveId(null);
    },
    [nestEnabled, categories],
  );

  const updatePos = useCallback(() => {
    const trigger = btnRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = GAP;
    const edge = 12;
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const side: "top" | "bottom" =
      spaceBelow < 220 && spaceAbove > spaceBelow ? "top" : "bottom";
    const maxHeight = Math.max(
      200,
      Math.min(440, side === "bottom" ? spaceBelow : spaceAbove),
    );

    const masterW = MASTER_W;
    const flyoutW = FLYOUT_W;
    const spaceRight = window.innerWidth - rect.left - edge;
    const spaceLeft = rect.right - edge;
    const needCascade = masterW + gap + flyoutW;
    const stack = spaceRight < needCascade && spaceLeft < needCascade;
    const flip =
      !stack &&
      spaceRight < masterW + gap + flyoutW &&
      spaceLeft >= masterW + gap + flyoutW;

    let left = rect.left;
    if (stack) {
      left = Math.min(
        Math.max(edge, left),
        Math.max(edge, window.innerWidth - edge - masterW),
      );
    } else if (flip) {
      /* shell grows leftward; anchor so master stays near trigger */
      const total = masterW + gap + flyoutW;
      left = Math.min(
        Math.max(edge, rect.right - total),
        window.innerWidth - edge - total,
      );
    } else {
      left = Math.min(
        Math.max(edge, left),
        Math.max(edge, window.innerWidth - edge - needCascade),
      );
    }

    setPos({
      top: side === "bottom" ? rect.bottom + gap : rect.top - gap,
      left,
      maxHeight,
      side,
      flip,
      stack,
      masterW,
      flyoutW,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    updatePos();
    const onResize = () => updatePos();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, updatePos, showFlyout]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent | PointerEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t)) return;
      if (shellRef.current?.contains(t)) return;
      close();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        btnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const key = focusKey(focusTarget);
    const id = requestAnimationFrame(() => {
      optionRefs.current.get(key)?.focus();
      optionRefs.current.get(key)?.scrollIntoView({block: "nearest"});
    });
    return () => cancelAnimationFrame(id);
  }, [open, focusTarget, showFlyout]);

  const inFlyout =
    focusTarget.kind === "sub" || focusTarget.kind === "sub-all";

  const moveInList = (list: FocusTarget[], delta: number) => {
    if (!list.length) return;
    const cur = list.findIndex((t) => focusKey(t) === focusKey(focusTarget));
    const idx = cur < 0 ? 0 : cur;
    const next = Math.max(0, Math.min(list.length - 1, idx + delta));
    const target = list[next];
    setFocusTarget(target);
    if (target.kind === "all") revealFlyout(null);
    if (target.kind === "cat") revealFlyout(target.id);
  };

  const activateFocus = () => {
    const t = focusTarget;
    if (t.kind === "all") pickAll();
    else if (t.kind === "cat") pickCategory(t.id);
    else if (t.kind === "sub-all") pickSubAll(t.catId);
    else pickSub(t.catId, t.subId);
  };

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!open) openMenu();
    }
  };

  const onShellKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveInList(inFlyout ? flyoutFocus : masterFocus, 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveInList(inFlyout ? flyoutFocus : masterFocus, -1);
    } else if (e.key === "Home") {
      e.preventDefault();
      const list = inFlyout ? flyoutFocus : masterFocus;
      const t = list[0];
      if (t) {
        setFocusTarget(t);
        if (t.kind === "cat") revealFlyout(t.id);
        if (t.kind === "all") revealFlyout(null);
      }
    } else if (e.key === "End") {
      e.preventDefault();
      const list = inFlyout ? flyoutFocus : masterFocus;
      const t = list[list.length - 1];
      if (t) {
        setFocusTarget(t);
        if (t.kind === "cat") revealFlyout(t.id);
      }
    } else if (e.key === "ArrowRight") {
      if (focusTarget.kind === "cat" && nestEnabled) {
        const cat = categories.find((c) => c.id === focusTarget.id);
        if (cat?.children?.length) {
          e.preventDefault();
          setActiveId(focusTarget.id);
          setFocusTarget({kind: "sub-all", catId: focusTarget.id});
        }
      }
    } else if (e.key === "ArrowLeft") {
      if (inFlyout && activeId) {
        e.preventDefault();
        setFocusTarget({kind: "cat", id: activeId});
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activateFocus();
    } else if (e.key === "Tab") {
      close();
    }
  };

  const optionClass = (
    selected: boolean,
    focused: boolean,
    nested = false,
    extra = "",
  ) => {
    const map = nested ? SUB_OPT : OPTION;
    let base = map.base;
    if (selected && focused) base = map.both;
    else if (selected) base = map.selected;
    else if (focused) base = map.focused;
    return extra ? `${base} ${extra}` : base;
  };

  const triggerClass = open
    ? isFiltered
      ? TRIGGER.both
      : TRIGGER.open
    : isFiltered
      ? TRIGGER.active
      : TRIGGER.idle;

  const shellClass = [
    "nabbi-catdd__shell",
    pos?.side === "top" ? "nabbi-catdd__shell--top" : "nabbi-catdd__shell--bottom",
    pos?.flip ? "is-flip" : "",
    pos?.stack ? "is-stack" : "",
    showFlyout ? "has-flyout" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const shellStyle: CSSProperties | undefined = pos
    ? {
        top: pos.side === "bottom" ? pos.top : undefined,
        bottom:
          pos.side === "top" ? window.innerHeight - pos.top : undefined,
        left: pos.left,
        ["--catdd-master-w" as string]: `${pos.masterW}px`,
        ["--catdd-flyout-w" as string]: `${pos.flyoutW}px`,
        ["--catdd-max-h" as string]: `${pos.maxHeight}px`,
      }
    : undefined;

  return (
    <div className="nabbi-catdd">
      <button
        ref={setBtn}
        type="button"
        className={triggerClass}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={labelId}
        onClick={toggle}
        onKeyDown={onTriggerKeyDown}>
        <span className="nabbi-catdd__trigger-glow" aria-hidden />
        <span className="nabbi-catdd__icon-wrap">
          <TriggerIcon
            className="nabbi-catdd__icon"
            aria-hidden
            strokeWidth={1.75}
          />
          {hasSubFilter ? (
            <span className="nabbi-catdd__dot" aria-hidden />
          ) : null}
        </span>
        <span id={labelId} className="nabbi-catdd__label">
          {triggerLabel}
        </span>
        <ChevronDownIcon
          className="nabbi-catdd__chevron"
          aria-hidden
          strokeWidth={2}
        />
      </button>

      {open && pos && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={shellRef}
              className={shellClass}
              style={shellStyle}
              role="presentation"
              onKeyDown={onShellKeyDown}>
              {/* Master panel */}
              <div
                className="nabbi-catdd__panel nabbi-catdd__panel--master"
                role="presentation">
                <div className="nabbi-catdd__panel-shine" aria-hidden />
                <p className="nabbi-catdd__eyebrow">Categoría</p>
                <div
                  id={listId}
                  className="nabbi-catdd__list"
                  role="listbox"
                  aria-label="Categorías"
                  aria-activedescendant={
                    !inFlyout
                      ? `${listId}-${focusKey(focusTarget)}`
                      : undefined
                  }>
                  {(() => {
                    const selected = !selectedCategoryId;
                    const focused = focusTarget.kind === "all";
                    const Icon = getCategoryIcon("");
                    const delay = prefersReducedMotion()
                      ? undefined
                      : ({"--catdd-i": "0"} as CSSProperties);
                    return (
                      <button
                        ref={(el) => {
                          if (el) optionRefs.current.set("all", el);
                          else optionRefs.current.delete("all");
                        }}
                        type="button"
                        id={`${listId}-all`}
                        role="option"
                        aria-selected={selected}
                        tabIndex={focused ? 0 : -1}
                        className={optionClass(selected, focused)}
                        style={delay}
                        onClick={pickAll}
                        onMouseEnter={() => {
                          setFocusTarget({kind: "all"});
                          revealFlyout(null);
                        }}>
                        <span className="nabbi-catdd__option-icon">
                          <Icon aria-hidden strokeWidth={1.75} />
                        </span>
                        <span className="nabbi-catdd__option-label">Todas</span>
                        {selected ? (
                          <CheckIcon
                            className="nabbi-catdd__check"
                            aria-hidden
                            strokeWidth={2.25}
                          />
                        ) : (
                          <span className="nabbi-catdd__check-slot" aria-hidden />
                        )}
                      </button>
                    );
                  })()}

                  {categories.map((cat, idx) => {
                    const kids = cat.children || [];
                    const canNest = nestEnabled && kids.length > 0;
                    const catSelected =
                      selectedCategoryId === cat.id && !selectedSubId;
                    const catBranch = selectedCategoryId === cat.id;
                    const isActive = activeId === cat.id;
                    const focused =
                      focusTarget.kind === "cat" && focusTarget.id === cat.id;
                    const Icon = getCategoryIcon(cat.id);
                    const delay = prefersReducedMotion()
                      ? undefined
                      : ({"--catdd-i": String(idx + 1)} as CSSProperties);
                    return (
                      <button
                        key={cat.id}
                        ref={(el) => {
                          const k = `cat:${cat.id}`;
                          if (el) optionRefs.current.set(k, el);
                          else optionRefs.current.delete(k);
                        }}
                        type="button"
                        id={`${listId}-cat-${cat.id}`}
                        role="option"
                        aria-selected={catSelected}
                        aria-haspopup={canNest ? "listbox" : undefined}
                        aria-expanded={canNest ? isActive : undefined}
                        aria-controls={
                          canNest && isActive ? flyoutId : undefined
                        }
                        tabIndex={focused ? 0 : -1}
                        className={optionClass(
                          catSelected,
                          focused || isActive,
                          false,
                          [
                            catBranch ? "is-branch" : "",
                            isActive ? "is-flyout-active" : "",
                          ]
                            .filter(Boolean)
                            .join(" "),
                        )}
                        style={delay}
                        onClick={() => pickCategory(cat.id)}
                        onMouseEnter={() => {
                          setFocusTarget({kind: "cat", id: cat.id});
                          revealFlyout(cat.id);
                        }}>
                        <span className="nabbi-catdd__option-icon">
                          <Icon aria-hidden strokeWidth={1.75} />
                        </span>
                        <span className="nabbi-catdd__option-label">
                          {cat.name}
                        </span>
                        {catSelected ? (
                          <CheckIcon
                            className="nabbi-catdd__check"
                            aria-hidden
                            strokeWidth={2.25}
                          />
                        ) : canNest ? (
                          <ChevronRightIcon
                            className="nabbi-catdd__caret"
                            aria-hidden
                            strokeWidth={2}
                          />
                        ) : (
                          <span className="nabbi-catdd__check-slot" aria-hidden />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Flyout panel — separate box to the right */}
              {showFlyout && activeCategory ? (
                <div
                  id={flyoutId}
                  className="nabbi-catdd__panel nabbi-catdd__panel--flyout"
                  role="presentation">
                  <div className="nabbi-catdd__panel-shine" aria-hidden />
                  <p className="nabbi-catdd__eyebrow">{activeCategory.name}</p>
                  <div
                    className="nabbi-catdd__list nabbi-catdd__list--flyout"
                    role="listbox"
                    aria-label={`Subcategorías de ${activeCategory.name}`}
                    aria-activedescendant={
                      inFlyout
                        ? `${listId}-${focusKey(focusTarget)}`
                        : undefined
                    }>
                    {(() => {
                      const selected =
                        selectedCategoryId === activeCategory.id &&
                        !selectedSubId;
                      const focused =
                        focusTarget.kind === "sub-all" &&
                        focusTarget.catId === activeCategory.id;
                      const delay = prefersReducedMotion()
                        ? undefined
                        : ({"--catdd-i": "0"} as CSSProperties);
                      return (
                        <button
                          ref={(el) => {
                            const k = `sub-all:${activeCategory.id}`;
                            if (el) optionRefs.current.set(k, el);
                            else optionRefs.current.delete(k);
                          }}
                          type="button"
                          id={`${listId}-sub-all-${activeCategory.id}`}
                          role="option"
                          aria-selected={selected}
                          tabIndex={focused ? 0 : -1}
                          className={optionClass(selected, focused, true)}
                          style={delay}
                          onClick={() => pickSubAll(activeCategory.id)}
                          onMouseEnter={() =>
                            setFocusTarget({
                              kind: "sub-all",
                              catId: activeCategory.id,
                            })
                          }>
                          <span className="nabbi-catdd__sub-icon nabbi-catdd__sub-icon--all">
                            <span className="nabbi-catdd__sub-rail" aria-hidden />
                          </span>
                          <span className="nabbi-catdd__sub-label">
                            Todo en {activeCategory.name}
                          </span>
                          {selected ? (
                            <CheckIcon
                              className="nabbi-catdd__check"
                              aria-hidden
                              strokeWidth={2.25}
                            />
                          ) : (
                            <span className="nabbi-catdd__check-slot" aria-hidden />
                          )}
                        </button>
                      );
                    })()}

                    {activeKids.map((sub, idx) => {
                      const selected =
                        selectedCategoryId === activeCategory.id &&
                        selectedSubId === sub.id;
                      const focused =
                        focusTarget.kind === "sub" &&
                        focusTarget.catId === activeCategory.id &&
                        focusTarget.subId === sub.id;
                      const SubIcon = getCategoryIcon(sub.id);
                      const delay = prefersReducedMotion()
                        ? undefined
                        : ({"--catdd-i": String(idx + 1)} as CSSProperties);
                      return (
                        <button
                          key={sub.id}
                          ref={(el) => {
                            const k = `sub:${activeCategory.id}:${sub.id}`;
                            if (el) optionRefs.current.set(k, el);
                            else optionRefs.current.delete(k);
                          }}
                          type="button"
                          id={`${listId}-sub-${activeCategory.id}-${sub.id}`}
                          role="option"
                          aria-selected={selected}
                          tabIndex={focused ? 0 : -1}
                          className={optionClass(selected, focused, true)}
                          style={delay}
                          onClick={() => pickSub(activeCategory.id, sub.id)}
                          onMouseEnter={() =>
                            setFocusTarget({
                              kind: "sub",
                              catId: activeCategory.id,
                              subId: sub.id,
                            })
                          }>
                          <span className="nabbi-catdd__sub-icon">
                            <SubIcon aria-hidden strokeWidth={1.75} />
                          </span>
                          <span className="nabbi-catdd__sub-label">
                            {sub.name}
                          </span>
                          {selected ? (
                            <CheckIcon
                              className="nabbi-catdd__check"
                              aria-hidden
                              strokeWidth={2.25}
                            />
                          ) : (
                            <span className="nabbi-catdd__check-slot" aria-hidden />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
});
