"use client";

import Link from "next/link";
import {StarIcon} from "@heroicons/react/20/solid";
import {
  HeartIcon as HeartOutline,
} from "@heroicons/react/24/outline";
import {HeartIcon as HeartSolid} from "@heroicons/react/24/solid";
import type {Favorite} from "../hooks/useFavorites";

type Props = {
  favorite: Favorite;
  /** When true, heart is filled (saved). Always true on the Favoritos page until removed. */
  saved?: boolean;
  onToggle?: () => void;
  toggling?: boolean;
  className?: string;
};

function typeLabel(t?: string): "Profesional" | "Lugar" | null {
  if (!t) return null;
  const u = t.toUpperCase();
  if (u === "PLACE") return "Lugar";
  if (u === "PROFESSIONAL") return "Profesional";
  return null;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

function profileHref(f: Favorite): string {
  if (f.public_profile_id) return `/profile/${f.public_profile_id}`;
  return "/explore";
}

/**
 * Square profile-photo tile for Favoritos › Perfiles.
 */
export function FavoriteCard({
  favorite,
  saved = true,
  onToggle,
  toggling = false,
  className = "",
}: Props) {
  const title =
    favorite.favorite_name || `Favorito #${favorite.content_object_id}`;
  const cover = favorite.favorite_image || null;
  const type = typeLabel(favorite.favorite_type);
  const rating = favorite.favorite_rating;
  const city = favorite.favorite_city;
  const href = profileHref(favorite);
  const meta = [type, city].filter(Boolean).join(" · ");

  return (
    <article
      className={["nabbi-fav-profile", className].filter(Boolean).join(" ")}>
      <div className="nabbi-fav-profile__media">
        <Link
          href={href}
          className="nabbi-fav-profile__link"
          aria-label={`Ver perfil de ${title}`}>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={title}
              className="nabbi-fav-profile__img"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="nabbi-fav-profile__fallback" aria-hidden>
              {initials(title) || "·"}
            </div>
          )}
        </Link>

        {onToggle ? (
          <button
            type="button"
            disabled={toggling}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Quitar ${title} de favoritos`
                : `Guardar ${title} en favoritos`
            }
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggle();
            }}
            className={
              saved
                ? "nabbi-fav-profile__fav is-on"
                : "nabbi-fav-profile__fav"
            }>
            {saved ? (
              <HeartSolid className="h-4 w-4" aria-hidden />
            ) : (
              <HeartOutline className="h-4 w-4" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      <div className="nabbi-fav-profile__meta">
        <div className="nabbi-fav-profile__title-row">
          <Link href={href} className="nabbi-fav-profile__name">
            {title}
          </Link>
          {rating != null &&
          !Number.isNaN(Number(rating)) &&
          Number(rating) > 0 ? (
            <span className="nabbi-fav-profile__rating">
              <StarIcon className="h-3 w-3 text-secondary" aria-hidden />
              {Number(rating).toFixed(1)}
            </span>
          ) : null}
        </div>
        {meta ? <p className="nabbi-fav-profile__sub">{meta}</p> : null}
      </div>
    </article>
  );
}
