/** Square profile-tile skeleton matching FavoriteCard. */
export function FavoriteSkeleton({className = ""}: {className?: string}) {
  return (
    <div
      className={["nabbi-fav-profile", className].filter(Boolean).join(" ")}
      aria-busy="true"
      aria-label="Cargando"
      aria-hidden>
      <div className="nabbi-fav-profile__media">
        <div className="nabbi-fav-profile__skel-frame animate-pulse bg-background-secondary motion-reduce:animate-none" />
      </div>
      <div className="nabbi-fav-profile__meta space-y-2">
        <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
        <div className="h-3 w-1/2 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
      </div>
    </div>
  );
}
