"use client";

import {useState} from "react";
import Link from "next/link";
import {BookmarkIcon} from "@heroicons/react/24/outline";
import {BookmarkIcon as BookmarkSolid} from "@heroicons/react/24/solid";
import {Avatar} from "@/components/ui/Avatar";
import type {Favorite} from "../hooks/useFavorites";

type Props = {
  favorite: Favorite;
  saved?: boolean;
  onToggle?: () => void;
  toggling?: boolean;
  className?: string;
};

/**
 * Pinterest-style saved post tile for Favoritos › Publicaciones.
 */
export function SavedPostTile({
  favorite,
  saved = true,
  onToggle,
  toggling = false,
  className = "",
}: Props) {
  const [aspect, setAspect] = useState<number | null>(null);
  const cover = favorite.favorite_image || null;
  const caption =
    favorite.favorite_caption || favorite.favorite_name || "";
  const author =
    favorite.favorite_author_name || "Publicación";
  const href = `/post/${favorite.content_object_id}`;
  const authorHref = favorite.favorite_author_public_profile_id
    ? `/profile/${favorite.favorite_author_public_profile_id}`
    : null;

  return (
    <article
      className={["nabbi-saved-post", className].filter(Boolean).join(" ")}>
      <div className="nabbi-saved-post__media">
        <Link
          href={href}
          className="nabbi-saved-post__link"
          aria-label={`Ver publicación de ${author}`}>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt=""
              className="nabbi-saved-post__img"
              loading="lazy"
              decoding="async"
              style={
                aspect
                  ? {aspectRatio: String(aspect)}
                  : {aspectRatio: "3 / 4"}
              }
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) {
                  setAspect(img.naturalWidth / img.naturalHeight);
                }
              }}
            />
          ) : (
            <div className="nabbi-saved-post__textfall">
              <p className="nabbi-saved-post__textfall-body">
                {caption || "Publicación guardada"}
              </p>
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
                ? "Quitar de guardados"
                : "Guardar publicación"
            }
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggle();
            }}
            className={
              saved
                ? "nabbi-saved-post__fav is-on"
                : "nabbi-saved-post__fav"
            }>
            {saved ? (
              <BookmarkSolid className="h-4 w-4" aria-hidden />
            ) : (
              <BookmarkIcon className="h-4 w-4" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      <div className="nabbi-saved-post__meta">
        {cover && caption ? (
          <p className="nabbi-saved-post__caption">{caption}</p>
        ) : null}
        <div className="nabbi-saved-post__author">
          <Avatar
            src={favorite.favorite_author_photo || undefined}
            name={author}
            size="xs"
          />
          {authorHref ? (
            <Link href={authorHref} className="nabbi-saved-post__author-name">
              {author}
            </Link>
          ) : (
            <span className="nabbi-saved-post__author-name">{author}</span>
          )}
        </div>
      </div>
    </article>
  );
}
