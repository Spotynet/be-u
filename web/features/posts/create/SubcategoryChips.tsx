"use client";

import {useEffect, useState} from "react";
import {publicProfileApi} from "@/lib/api";
import {MAIN_CATEGORIES, SUB_CATEGORIES} from "@/constants/categories";

type Props = {
  value: string | null;
  onChange: (id: string | null) => void;
};

function labelForSubId(id: string): string {
  for (const main of MAIN_CATEGORIES) {
    const found = (SUB_CATEGORIES[main.id] || []).find(
      (s) => s.id.toLowerCase() === id.toLowerCase(),
    );
    if (found) return found.name;
  }
  return id;
}

/**
 * Horizontal chips from the author's public profile `sub_categories`.
 * Hidden when empty / loading.
 */
export function SubcategoryChips({value, onChange}: Props) {
  const [subs, setSubs] = useState<{id: string; name: string}[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    publicProfileApi
      .getMyProfile()
      .then((res) => {
        if (cancelled) return;
        const raw = res.data?.sub_categories;
        const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
        const ids = list
          .map((s: unknown) => String(s).trim().toLowerCase())
          .filter(Boolean);
        setSubs(ids.map((id: string) => ({id, name: labelForSubId(id)})));
      })
      .catch(() => {
        if (!cancelled) setSubs([]);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready || subs.length === 0) return null;

  return (
    <div className="nabbi-create-subs">
      <div className="nabbi-field__label">Subcategoría</div>
      <p className="nabbi-field__hint">Opcional: asocia esta publicación a una especialidad.</p>
      <div className="nabbi-create-subs__row" role="listbox" aria-label="Subcategoría">
        <button
          type="button"
          role="option"
          aria-selected={value == null}
          className={
            value == null
              ? "nabbi-chip nabbi-chip-active"
              : "nabbi-chip"
          }
          onClick={() => onChange(null)}>
          Ninguna
        </button>
        {subs.map((s) => {
          const selected = value?.toLowerCase() === s.id.toLowerCase();
          return (
            <button
              key={s.id}
              type="button"
              role="option"
              aria-selected={selected}
              className={selected ? "nabbi-chip nabbi-chip-active" : "nabbi-chip"}
              onClick={() => onChange(s.id)}>
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
