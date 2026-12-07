"use client";

import {useEffect, useRef, useState} from "react";
import {useRouter} from "next/navigation";
import {
  PlusIcon,
  RectangleStackIcon,
} from "@heroicons/react/24/outline";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {useFeed} from "@/features/posts/hooks/useFeed";
import {useFeedCategoryFilter} from "@/features/posts/FeedCategoryFilterContext";
import {PostCard} from "@/components/posts/PostCard";
import {FeedComposer} from "@/components/feed/FeedComposer";
import {StackLayout} from "@/components/layout";
import {usePageHeader} from "@/components/shell/usePageHeader";
import {loginHref} from "@/lib/authGate";
import {postAuthorUserId} from "@/lib/posts";

export default function FeedPage() {
  const [blockedUsers, setBlockedUsers] = useState<number[]>([]);
  const [fabHidden, setFabHidden] = useState(false);
  const [liveMsg, setLiveMsg] = useState("");

  const filter = useFeedCategoryFilter();

  const {
    posts,
    loading,
    loadingMore,
    error,
    hasMore,
    toggleLike,
    toggleSave,
    loadMore,
    reload,
    patchPost,
  } = useFeed(filter.categoryParam, filter.subcategoryParam);

  const {isAuthenticated, user} = useAuth();
  const router = useRouter();

  const composerRef = useRef<HTMLElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const lastScrollY = useRef(0);
  const prevCount = useRef(0);

  usePageHeader({title: "Feed", pageOwnsTitle: true});

  const requireLogin = (next: string) => {
    router.push(loginHref(next));
  };

  const handleCreatePost = () => {
    if (!isAuthenticated) {
      requireLogin("/posts/create");
      return;
    }
    router.push("/posts/create");
  };

  const handleLike = async (id: number) => {
    if (!isAuthenticated) {
      requireLogin("/feed");
      return;
    }
    await toggleLike(id);
  };

  const handleSave = async (id: number) => {
    if (!isAuthenticated) {
      requireLogin("/feed");
      return;
    }
    await toggleSave(id);
  };

  const visiblePosts = posts.filter((post) => {
    const authorId = postAuthorUserId(post);
    return !authorId || !blockedUsers.includes(authorId);
  });

  const userName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.username ||
    "Tú";
  const userAvatar = user?.profilePicture || null;

  const canCreate = isAuthenticated;
  const hasCategory = Boolean(filter.selectedCategoryId);

  /* Infinite scroll */
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const root = document.querySelector(
      ".nabbi-shell-panel__scroll",
    ) as Element | null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) loadMore();
      },
      {root, rootMargin: "600px 0px"},
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, visiblePosts.length]);

  /* FAB hide on scroll down */
  useEffect(() => {
    const root = document.querySelector(
      ".nabbi-shell-panel__scroll",
    ) as HTMLElement | null;
    if (!root) return;
    const onScroll = () => {
      const y = root.scrollTop;
      const dy = y - lastScrollY.current;
      lastScrollY.current = y;
      if (Math.abs(dy) < 4) return;
      setFabHidden(dy > 0 && y > 80);
    };
    root.addEventListener("scroll", onScroll, {passive: true});
    return () => root.removeEventListener("scroll", onScroll);
  }, []);

  /* Live region after pagination */
  useEffect(() => {
    if (loading) return;
    const n = visiblePosts.length;
    if (prevCount.current > 0 && n > prevCount.current) {
      const added = n - prevCount.current;
      setLiveMsg(
        added === 1
          ? "1 publicación nueva cargada"
          : `${added} publicaciones nuevas cargadas`,
      );
      const t = window.setTimeout(() => setLiveMsg(""), 1200);
      prevCount.current = n;
      return () => window.clearTimeout(t);
    }
    prevCount.current = n;
  }, [visiblePosts.length, loading]);

  return (
    <StackLayout>
      <div className="nabbi-feed-root">
        <a href="#feed-list" className="nabbi-feed__skip">
          Saltar al feed
        </a>
        <h1 className="sr-only">Feed</h1>
        <div className="nabbi-feed-live" aria-live="polite">
          {liveMsg}
        </div>

        <div className="nabbi-feed">
          <div id="feed-list-top" />

          {canCreate && !loading ? (
            <FeedComposer
              ref={composerRef}
              isAuthenticated={isAuthenticated}
              user={{
                name: userName,
                firstName: user?.firstName,
                avatar: userAvatar,
                role: user?.role,
              }}
            />
          ) : null}

          <div id="feed-list" className="nabbi-feed__list">
            {loading ? (
              <>
                {canCreate ? (
                  <div
                    className="nabbi-feed-skel nabbi-feed-skel--composer"
                    aria-hidden>
                    <div className="nabbi-feed-skel__tier1">
                      <div className="nabbi-feed-skel__av" />
                      <div className="nabbi-feed-skel__pill" />
                    </div>
                    <div className="nabbi-feed-skel__actions">
                      <div className="nabbi-feed-skel__act" />
                      <div className="nabbi-feed-skel__act" />
                      <div className="nabbi-feed-skel__act" />
                    </div>
                  </div>
                ) : null}
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="nabbi-feed-skel nabbi-feed-skel--stack"
                    aria-hidden>
                    <div className="nabbi-feed-skel__row">
                      <div className="nabbi-feed-skel__av" />
                      <div className="nabbi-feed-skel__lines">
                        <div className="nabbi-feed-skel__bar nabbi-feed-skel__bar--name" />
                        <div className="nabbi-feed-skel__bar nabbi-feed-skel__bar--meta" />
                      </div>
                    </div>
                    <div className="nabbi-feed-skel__bar nabbi-feed-skel__bar--cap" />
                    <div className="nabbi-feed-skel__bar nabbi-feed-skel__bar--cap2" />
                    <div className="nabbi-feed-skel__bar nabbi-feed-skel__bar--cap3" />
                    <div className="nabbi-feed-skel__media" />
                    <div className="nabbi-feed-skel__abar" />
                  </div>
                ))}
              </>
            ) : null}

            {error ? (
              <div className="nabbi-feed-error" role="alert">
                {error}
                <button
                  type="button"
                  className="nabbi-feed-error__btn"
                  onClick={() => reload()}>
                  Reintentar
                </button>
              </div>
            ) : null}

            {!loading && !error && visiblePosts.length === 0 ? (
              <div className="nabbi-feed-empty">
                <span className="nabbi-feed-empty__icon" aria-hidden>
                  <RectangleStackIcon className="h-7 w-7" />
                </span>
                <p className="nabbi-feed-empty__title">
                  Aún no hay publicaciones
                </p>
                <p className="nabbi-feed-empty__desc">
                  {hasCategory
                    ? "Prueba otra categoría o vuelve a Todas."
                    : "Sé el primero en compartir un trabajo, tip o novedad con la comunidad."}
                </p>
                {hasCategory ? (
                  <button
                    type="button"
                    className="nabbi-btn nabbi-btn-primary"
                    onClick={() => filter.clearAll()}>
                    Ver todas
                  </button>
                ) : canCreate ? (
                  <button
                    type="button"
                    className="nabbi-btn nabbi-btn-accent"
                    onClick={handleCreatePost}>
                    Crear post
                  </button>
                ) : null}
              </div>
            ) : null}

            {visiblePosts.map((post, i) => (
              <PostCard
                key={post.id}
                post={post}
                priority={i === 0}
                onLike={handleLike}
                onSave={handleSave}
                onBlocked={(userId) =>
                  setBlockedUsers((prev) => [...prev, userId])
                }
                onCommentsCount={(id, count) =>
                  patchPost(id, {comments_count: count})
                }
              />
            ))}

            {hasMore ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div ref={sentinelRef} className="h-px w-full" aria-hidden />
                <button
                  type="button"
                  className="nabbi-btn nabbi-btn-ghost"
                  disabled={loadingMore}
                  onClick={() => loadMore()}>
                  {loadingMore ? "Cargando…" : "Cargar más"}
                </button>
              </div>
            ) : null}

            {!loading && !error && visiblePosts.length > 0 && !hasMore ? (
              <p className="nabbi-feed-end">Estás al día</p>
            ) : null}
          </div>

          {canCreate ? (
            <button
              type="button"
              className={
                fabHidden ? "nabbi-feed-fab is-hidden" : "nabbi-feed-fab"
              }
              aria-label="Crear post"
              onClick={handleCreatePost}>
              <PlusIcon className="h-6 w-6" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
    </StackLayout>
  );
}
