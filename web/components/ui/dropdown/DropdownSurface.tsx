"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import {createPortal} from "react-dom";
import {XMarkIcon} from "@heroicons/react/24/outline";
import type {PopoverPos} from "./types";
import {SearchBox} from "./SearchBox";

type Props = {
  open: boolean;
  sheet: boolean;
  pos: PopoverPos | null;
  panelRef: Ref<HTMLDivElement>;
  scrollRef: Ref<HTMLDivElement>;
  sentinelRef: Ref<HTMLDivElement>;
  listId: string;
  searchId: string;
  searchRef?: Ref<HTMLInputElement>;
  showSearch: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  searchPlaceholder?: string;
  onKeyDown: (e: KeyboardEvent) => void;
  onClose: () => void;
  listRole?: "listbox";
  multiSelectable?: boolean;
  footer?: ReactNode;
  children: ReactNode;
  /** Sheet header title (e.g. "Categoría"). */
  title?: string;
  titleId?: string;
  /** Extra class on popover/sheet panel (complete static string). */
  panelClassName?: string;
  /** Inline style vars for sheet drag (runtime only). */
  sheetStyle?: CSSProperties;
  onSheetPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void;
  onSheetPointerMove?: (e: ReactPointerEvent<HTMLElement>) => void;
  onSheetPointerUp?: (e: ReactPointerEvent<HTMLElement>) => void;
};

export function DropdownSurface({
  open,
  sheet,
  pos,
  panelRef,
  scrollRef,
  sentinelRef,
  listId,
  searchId,
  searchRef,
  showSearch,
  query,
  onQueryChange,
  searchPlaceholder,
  onKeyDown,
  onClose,
  multiSelectable,
  footer,
  children,
  title,
  titleId,
  panelClassName = "",
  sheetStyle,
  onSheetPointerDown,
  onSheetPointerMove,
  onSheetPointerUp,
}: Props) {
  if (!open || typeof document === "undefined") return null;

  const search = showSearch ? (
    <SearchBox
      id={searchId}
      inputRef={searchRef}
      value={query}
      onChange={onQueryChange}
      placeholder={searchPlaceholder}
    />
  ) : null;

  const list = (
    <div
      ref={scrollRef}
      className="cd-list scroll-premium"
      id={listId}
      role="listbox"
      tabIndex={0}
      aria-multiselectable={multiSelectable || undefined}
      aria-labelledby={titleId}
      style={
        !sheet && pos
          ? {
              maxHeight: Math.max(
                80,
                pos.maxHeight - (showSearch ? 52 : 0) - (footer ? 52 : 0),
              ),
            }
          : undefined
      }>
      {children}
      <div ref={sentinelRef} className="cd-sentinel" aria-hidden="true" />
    </div>
  );

  if (sheet) {
    const sheetClass = ["cd-sheet", panelClassName].filter(Boolean).join(" ");
    return createPortal(
      <div className="cd-sheet-root" role="presentation">
        <button
          type="button"
          className="cd-sheet-backdrop"
          aria-label="Cerrar"
          onClick={onClose}
        />
        <div
          ref={panelRef}
          className={sheetClass}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          style={sheetStyle}
          onKeyDown={onKeyDown}>
          <div
            className="cd-sheet__chrome"
            onPointerDown={onSheetPointerDown}
            onPointerMove={onSheetPointerMove}
            onPointerUp={onSheetPointerUp}
            onPointerCancel={onSheetPointerUp}>
            <div className="cd-sheet__handle" aria-hidden="true" />
            {title ? (
              <div className="cd-sheet__header">
                <h2 id={titleId} className="cd-sheet__title" tabIndex={-1}>
                  {title}
                </h2>
                <button
                  type="button"
                  className="cd-sheet__close"
                  aria-label="Cerrar"
                  onClick={onClose}>
                  <XMarkIcon aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
          {search}
          {list}
          {footer}
        </div>
      </div>,
      document.body,
    );
  }

  if (!pos) return null;

  const popClass = [
    "cd-popover",
    pos.side === "top" ? "cd-popover--top" : "cd-popover--bottom",
    panelClassName,
  ]
    .filter(Boolean)
    .join(" ");

  return createPortal(
    <div
      ref={panelRef}
      className={popClass}
      style={{
        top: pos.side === "bottom" ? pos.top : undefined,
        bottom: pos.side === "top" ? window.innerHeight - pos.top : undefined,
        left: pos.left,
        width: pos.width,
        maxHeight: pos.maxHeight + (footer ? 52 : 0),
      }}
      onKeyDown={onKeyDown}>
      {search}
      {list}
      {footer}
    </div>,
    document.body,
  );
}
