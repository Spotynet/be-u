"use client";

import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {
  BookmarkIcon,
  HeartIcon,
} from "@heroicons/react/24/outline";
import {Badge} from "@/components/ui/Badge";
import {ChipRow} from "@/components/ui/ChipRow";
import {EmptyState} from "@/components/ui/EmptyState";
import {FilterChip} from "@/components/ui/FilterChip";
import {Tabs} from "@/components/ui/Tabs";
import {PageHeaderRow, StackLayout} from "@/components/layout";
import {useToast} from "@/components/ui/Toast";
import {usePageHeader} from "@/components/shell/usePageHeader";
import {FavoriteCard} from "./components/FavoriteCard";
import {FavoriteSkeleton} from "./components/FavoriteSkeleton";
import {SavedPostSkeleton} from "./components/SavedPostSkeleton";
import {SavedPostTile} from "./components/SavedPostTile";
import {
  useFavorites,
  type Favorite,
} from "./hooks/useFavorites";

type TypeFilter = "" | "PROFESSIONAL" | "PLACE";
type SortId = "recent" | "rating";
type TabId = "perfiles" | "publicaciones";

const TYPE_OPTS: {id: TypeFilter; label: string}[] = [
  {id: "", label: "Todos"},
  {id: "PROFESSIONAL", label: "Profesionales"},
  {id: "PLACE", label: "Lugares"},
];

const SORT_OPTS: {id: SortId; label: string}[] = [
  {id: "recent", label: "Recientes"},
  {id: "rating", label: "Mejor valorados"},
];

export function FavoritesPage() {
  usePageHeader({title: "Favoritos"});
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();
  const liveRef = useRef<HTMLSpanElement | null>(null);
  const profileSentinelRef = useRef<HTMLDivElement | null>(null);
  const postSentinelRef = useRef<HTMLDivElement | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const tabParam = searchParams.get("tab");
  const tab: TabId =
    tabParam === "publicaciones" ? "publicaciones" : "perfiles";

  const typeParam = (searchParams.get("type") || "").toUpperCase();
  const typeFilter: TypeFilter =
    typeParam === "PROFESSIONAL" || typeParam === "PLACE" ? typeParam : "";
  const sortParam = searchParams.get("sort") || "recent";
  const sort: SortId = sortParam === "rating" ? "rating" : "recent";

  const profiles = useFavorites({paginated: true, kind: "profile"});
  const posts = useFavorites({paginated: true, kind: "post"});

  const setParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([k, v]) => {
        if (v == null || v === "") next.delete(k);
        else next.set(k, v);
      });
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, {scroll: false});
    },
    [pathname, router, searchParams],
  );

  const filteredProfiles = useMemo(() => {
    let rows = profiles.favorites;
    if (typeFilter) {
      rows = rows.filter((f) => f.favorite_type === typeFilter);
    }
    if (sort === "rating") {
      rows = [...rows].sort(
        (a, b) => (b.favorite_rating ?? 0) - (a.favorite_rating ?? 0),
      );
    }
    return rows;
  }, [profiles.favorites, typeFilter, sort]);

  const totalCount = profiles.count + posts.count;

  const announce = (msg: string) => {
    if (liveRef.current) liveRef.current.textContent = msg;
  };

  const onRemove = async (
    fav: Favorite,
    api: {
      removeFavoriteOptimistic: (id: number) => Promise<Favorite | null>;
      restoreFavorite: (f: Favorite) => Promise<Favorite>;
    },
  ) => {
    setTogglingId(fav.id);
    try {
      const removed = await api.removeFavoriteOptimistic(fav.id);
      if (!removed) return;
      const label =
        removed.favorite_type === "POST"
          ? removed.favorite_caption || removed.favorite_name
          : removed.favorite_name;
      announce(`Quitado ${label} de favoritos`);
      toast.info("Quitado de favoritos", {
        duration: 5000,
        action: {
          label: "Deshacer",
          onClick: () => {
            void (async () => {
              try {
                await api.restoreFavorite(removed);
                announce(`${label} restaurado en favoritos`);
              } catch {
                toast.error("No pudimos restaurar el favorito.");
              }
            })();
          },
        },
      });
    } catch {
      toast.error("No pudimos quitar el favorito.");
      announce("Error al quitar de favoritos");
    } finally {
      setTogglingId(null);
    }
  };

  useEffect(() => {
    if (tab !== "perfiles") return;
    const el = profileSentinelRef.current;
    if (!el || !profiles.hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void profiles.loadMore();
      },
      {rootMargin: "200px"},
    );
    io.observe(el);
    return () => io.disconnect();
  }, [tab, profiles.hasMore, profiles.loadMore, filteredProfiles.length]);

  useEffect(() => {
    if (tab !== "publicaciones") return;
    const el = postSentinelRef.current;
    if (!el || !posts.hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void posts.loadMore();
      },
      {rootMargin: "200px"},
    );
    io.observe(el);
    return () => io.disconnect();
  }, [tab, posts.hasMore, posts.loadMore, posts.favorites.length]);

  const showFilteredEmpty =
    !profiles.loading &&
    !profiles.error &&
    profiles.favorites.length > 0 &&
    filteredProfiles.length === 0;

  const profilesPanel = (
    <>
      <div className="nabbi-favorites__filters">
        <ChipRow
          aria-label="Filtrar favoritos por tipo"
          mode="single"
          bleed={false}
          surface="background"
          className="min-w-0">
          {TYPE_OPTS.map((opt) => (
            <FilterChip
              key={opt.id || "all"}
              label={opt.label}
              selected={typeFilter === opt.id}
              selectionRole="radio"
              onClick={() => setParams({type: opt.id || null})}
            />
          ))}
        </ChipRow>
        <ChipRow
          aria-label="Ordenar perfiles"
          mode="single"
          bleed={false}
          surface="background"
          className="min-w-0">
          {SORT_OPTS.map((opt) => (
            <FilterChip
              key={opt.id}
              label={opt.label}
              selected={sort === opt.id}
              selectionRole="radio"
              onClick={() =>
                setParams({
                  sort: opt.id === "rating" ? "rating" : null,
                })
              }
            />
          ))}
        </ChipRow>
      </div>

      {profiles.loading ? (
        <div
          className="nabbi-favorites-profiles"
          aria-busy="true"
          aria-label="Cargando perfiles">
          {Array.from({length: 8}).map((_, i) => (
            <FavoriteSkeleton key={i} />
          ))}
        </div>
      ) : null}

      {!profiles.loading && profiles.error ? (
        <div className="nabbi-favorites__error" role="alert">
          <p className="nabbi-favorites__error-title">
            No pudimos cargar tus perfiles guardados.
          </p>
          <p className="nabbi-favorites__error-detail">{profiles.error}</p>
          <button
            type="button"
            onClick={() => void profiles.load()}
            className="nabbi-favorites__error-btn">
            Reintentar
          </button>
        </div>
      ) : null}

      {!profiles.loading && !profiles.error && profiles.favorites.length === 0 ? (
        <EmptyState
          icon={HeartIcon}
          title="Aún no tienes perfiles guardados"
          description="Guarda profesionales y lugares para encontrarlos rápido."
          primaryAction={{label: "Explorar", href: "/explore"}}
        />
      ) : null}

      {showFilteredEmpty ? (
        <EmptyState
          title="No hay perfiles con estos filtros"
          description="Prueba otro tipo u orden."
          primaryAction={{
            label: "Limpiar filtros",
            onClick: () => setParams({type: null, sort: null}),
          }}
          size="sm"
        />
      ) : null}

      {!profiles.loading && !profiles.error && filteredProfiles.length > 0 ? (
        <>
          <div className="nabbi-favorites-profiles">
            {filteredProfiles.map((f) => (
              <FavoriteCard
                key={f.id}
                favorite={f}
                saved
                toggling={togglingId === f.id}
                onToggle={() => void onRemove(f, profiles)}
              />
            ))}
          </div>
          {profiles.hasMore ? (
            <div className="nabbi-favorites__more">
              <div ref={profileSentinelRef} className="h-px w-full" aria-hidden />
              <button
                type="button"
                className="nabbi-btn nabbi-btn-ghost"
                disabled={profiles.loadingMore}
                onClick={() => void profiles.loadMore()}>
                {profiles.loadingMore ? "Cargando…" : "Cargar más"}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );

  const postsPanel = (
    <>
      {posts.loading ? (
        <div
          className="nabbi-favorites-masonry"
          aria-busy="true"
          aria-label="Cargando publicaciones">
          {Array.from({length: 8}).map((_, i) => (
            <SavedPostSkeleton key={i} index={i} />
          ))}
        </div>
      ) : null}

      {!posts.loading && posts.error ? (
        <div className="nabbi-favorites__error" role="alert">
          <p className="nabbi-favorites__error-title">
            No pudimos cargar tus publicaciones guardadas.
          </p>
          <p className="nabbi-favorites__error-detail">{posts.error}</p>
          <button
            type="button"
            onClick={() => void posts.load()}
            className="nabbi-favorites__error-btn">
            Reintentar
          </button>
        </div>
      ) : null}

      {!posts.loading && !posts.error && posts.favorites.length === 0 ? (
        <EmptyState
          icon={BookmarkIcon}
          title="Aún no tienes publicaciones guardadas"
          description="Usa el marcador en el feed para guardar posts aquí."
          primaryAction={{label: "Ir al feed", href: "/feed"}}
        />
      ) : null}

      {!posts.loading && !posts.error && posts.favorites.length > 0 ? (
        <>
          <div className="nabbi-favorites-masonry">
            {posts.favorites.map((f) => (
              <SavedPostTile
                key={f.id}
                favorite={f}
                saved
                toggling={togglingId === f.id}
                onToggle={() => void onRemove(f, posts)}
              />
            ))}
          </div>
          {posts.hasMore ? (
            <div className="nabbi-favorites__more">
              <div ref={postSentinelRef} className="h-px w-full" aria-hidden />
              <button
                type="button"
                className="nabbi-btn nabbi-btn-ghost"
                disabled={posts.loadingMore}
                onClick={() => void posts.loadMore()}>
                {posts.loadingMore ? "Cargando…" : "Cargar más"}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );

  return (
    <StackLayout>
      <span ref={liveRef} className="sr-only" aria-live="polite" />

      <div className="nabbi-favorites">
        <PageHeaderRow
          title="Favoritos"
          description="Perfiles y publicaciones que guardaste."
          meta={
            <Badge tone="brand" size="sm">
              {totalCount === 1 ? "1 guardado" : `${totalCount} guardados`}
            </Badge>
          }
        />

        <Tabs
          tone="brand"
          value={tab}
          onChange={(id) =>
            setParams({
              tab: id === "publicaciones" ? "publicaciones" : null,
            })
          }
          items={[
            {
              id: "perfiles",
              label:
                profiles.count > 0
                  ? `Perfiles (${profiles.count})`
                  : "Perfiles",
              content: profilesPanel,
            },
            {
              id: "publicaciones",
              label:
                posts.count > 0
                  ? `Publicaciones (${posts.count})`
                  : "Publicaciones",
              content: postsPanel,
            },
          ]}
        />
      </div>
    </StackLayout>
  );
}
