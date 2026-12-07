"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {favoriteApi, postApi, errorUtils} from "@/lib/api";
import {broadcastFavoritesChange} from "@/features/favorites/hooks/useFavorites";

type FeedState = {
  posts: any[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  totalCount: number;
};

export function useFeed(category?: string, subcategory?: string) {
  const [state, setState] = useState<FeedState>({
    posts: [],
    loading: true,
    loadingMore: false,
    error: null,
    hasMore: false,
    totalCount: 0,
  });
  const pageRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);
  const categoryRef = useRef(category);
  const subcategoryRef = useRef(subcategory);
  categoryRef.current = category;
  subcategoryRef.current = subcategory;

  const loadPage = useCallback(async (page: number, append: boolean) => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    if (append) {
      setState((s) => ({...s, loadingMore: true, error: null}));
    } else {
      setState((s) => ({
        ...s,
        loading: true,
        error: null,
        posts: [],
        hasMore: false,
      }));
      pageRef.current = 1;
    }

    try {
      const res = await postApi.getPosts({
        category: categoryRef.current || undefined,
        subcategory: subcategoryRef.current || undefined,
        page,
      });
      if (ac.signal.aborted) return;
      const results = (res.data.results || []).filter(
        (p: any) => (p.post_type || p.type) !== "poll",
      );
      const count = Number(res.data.count) || results.length;
      setState((s) => {
        const next = append ? [...s.posts, ...results] : results;
        return {
          posts: next,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: next.length < count && results.length > 0,
          totalCount: count,
        };
      });
      pageRef.current = page;
    } catch (err) {
      if (ac.signal.aborted) return;
      setState((s) => ({
        ...s,
        loading: false,
        loadingMore: false,
        error: errorUtils.getErrorMessage(err),
        posts: append ? s.posts : [],
        hasMore: false,
      }));
    }
  }, []);

  useEffect(() => {
    loadPage(1, false);
    return () => abortRef.current?.abort();
  }, [category, subcategory, loadPage]);

  const loadMore = useCallback(async () => {
    if (state.loading || state.loadingMore || !state.hasMore) return;
    await loadPage(pageRef.current + 1, true);
  }, [state.loading, state.loadingMore, state.hasMore, loadPage]);

  const toggleLike = async (postId: number) => {
    const snapshot: {liked: boolean; count: number} = {
      liked: false,
      count: 0,
    };
    let captured = false;
    setState((s) => ({
      ...s,
      posts: s.posts.map((p) => {
        if (p.id !== postId) return p;
        const wasLiked = !!p.user_has_liked;
        snapshot.liked = wasLiked;
        snapshot.count = p.likes_count || 0;
        captured = true;
        return {
          ...p,
          user_has_liked: !wasLiked,
          likes_count: Math.max(0, (p.likes_count || 0) + (wasLiked ? -1 : 1)),
        };
      }),
    }));
    try {
      const res = await postApi.likePost(postId);
      const liked = res.data?.liked ?? res.data?.user_has_liked;
      if (typeof liked === "boolean") {
        setState((s) => ({
          ...s,
          posts: s.posts.map((p) => {
            if (p.id !== postId) return p;
            const wasLiked = !!p.user_has_liked;
            const delta = liked === wasLiked ? 0 : liked ? 1 : -1;
            return {
              ...p,
              user_has_liked: liked,
              likes_count: Math.max(0, (p.likes_count || 0) + delta),
            };
          }),
        }));
      }
      return res.data;
    } catch (err) {
      if (captured) {
        setState((s) => ({
          ...s,
          posts: s.posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  user_has_liked: snapshot.liked,
                  likes_count: snapshot.count,
                }
              : p,
          ),
        }));
      }
      throw err;
    }
  };

  const toggleSave = async (postId: number) => {
    let snapshot: boolean | null = null;
    setState((s) => ({
      ...s,
      posts: s.posts.map((p) => {
        if (p.id !== postId) return p;
        const wasSaved = !!p.user_has_saved;
        snapshot = wasSaved;
        return {...p, user_has_saved: !wasSaved};
      }),
    }));
    try {
      const res = await favoriteApi.toggleFavorite({
        content_type: "post",
        object_id: postId,
      });
      const saved =
        typeof res.data?.is_favorited === "boolean"
          ? res.data.is_favorited
          : null;
      if (saved != null) {
        setState((s) => ({
          ...s,
          posts: s.posts.map((p) =>
            p.id === postId ? {...p, user_has_saved: saved} : p,
          ),
        }));
      }
      broadcastFavoritesChange();
      return res.data;
    } catch (err) {
      if (snapshot != null) {
        const snap = snapshot;
        setState((s) => ({
          ...s,
          posts: s.posts.map((p) =>
            p.id === postId ? {...p, user_has_saved: snap} : p,
          ),
        }));
      }
      throw err;
    }
  };

  const patchPost = useCallback((postId: number, patch: Record<string, unknown>) => {
    setState((s) => ({
      ...s,
      posts: s.posts.map((p) => (p.id === postId ? {...p, ...patch} : p)),
    }));
  }, []);

  return {
    posts: state.posts,
    loading: state.loading,
    loadingMore: state.loadingMore,
    error: state.error,
    hasMore: state.hasMore,
    totalCount: state.totalCount,
    reload: () => loadPage(1, false),
    loadMore,
    toggleLike,
    toggleSave,
    patchPost,
    setPosts: (updater: (prev: any[]) => any[]) =>
      setState((s) => ({...s, posts: updater(s.posts)})),
  };
}
