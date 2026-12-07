"use client";

import {memo} from "react";
import {CheckIcon} from "@heroicons/react/24/outline";

type Props = {
  id: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
  chipRef?: (el: HTMLButtonElement | null) => void;
};

const ROOT: Record<string, string> = {
  idle: "nabbi-subchip",
  selected: "nabbi-subchip is-selected",
};

export const SubcategoryChip = memo(function SubcategoryChip({
  id,
  label,
  selected,
  onSelect,
  chipRef,
}: Props) {
  return (
    <button
      ref={chipRef}
      type="button"
      role="radio"
      aria-checked={selected}
      data-sub-id={id}
      className={selected ? ROOT.selected : ROOT.idle}
      onClick={onSelect}>
      {selected ? (
        <CheckIcon className="nabbi-subchip__check" aria-hidden strokeWidth={2} />
      ) : null}
      <span className="nabbi-subchip__label">{label}</span>
    </button>
  );
});
