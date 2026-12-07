"use client";

/**
 * Expandable comments: collapsed shows up to PREVIEW_COUNT;
 * expanded loads/shows the rest + compose.
 */

import {useCallback, useEffect, useRef, useState} from "react";
import {PaperAirplaneIcon} from "@heroicons/react/24/outline";
import {Avatar} from "@/components/ui/Avatar";
import {postApi, errorUtils} from "@/lib/api";
import {postRelativeTime} from "@/lib/posts";
import {useToast} from "@/components/ui/Toast";

const PREVIEW_COUNT = 3;

type Props = {
  postId: number;
  /** Section open (compose + list shell). */
  open: boolean;
  /** List expanded beyond the preview. */
  expanded: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Known total from the post card (may be stale until fetch). */
  initialCount?: number;
  authorName: string;
  currentUser?: {name?: string | null; avatar?: string | null} | null;
  onCountDelta?: (delta: number) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
};

function commentName(c: Record<string, unknown>): string {
  return (
    (c.author_name as string) ||
    (c.author_display_name as string) ||
    (c.user_name as string) ||
    ((c.author as {username?: string} | undefined)?.username) ||
    "Usuario"
  );
}

export function FeedComments({
  postId,
  open,
  expanded,
  onExpandedChange,
  initialCount = 0,
  authorName,
  currentUser,
  onCountDelta,
  inputRef,
}: Props) {
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(initialCount);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const loadedPost = useRef<number | null>(null);
  const localInput = useRef<HTMLInputElement | null>(null);
  const ref = inputRef || localInput;

  const fetchPage = useCallback(
    async (pageNum: number, append: boolean) => {
      setLoading(true);
      try {
        const res = await postApi.getComments(postId, {page: pageNum});
        const results = res.data.results || [];
        const count = Number(res.data.count);
        const nextTotal = Number.isFinite(count)
          ? count
          : append
            ? undefined
            : results.length;
        if (typeof nextTotal === "number") setTotal(nextTotal);
        setItems((prev) => (append ? [...prev, ...results] : results));
        setPage(pageNum);
        return {results, count: nextTotal ?? results.length};
      } catch {
        if (!append) setItems([]);
        return {results: [] as any[], count: 0};
      } finally {
        setLoading(false);
      }
    },
    [postId],
  );

  /* Load first page when section opens (or remounts for a new post). */
  useEffect(() => {
    if (!open) return;
    if (loadedPost.current === postId) return;
    loadedPost.current = postId;
    void fetchPage(1, false);
  }, [open, postId, fetchPage]);

  useEffect(() => {
    if (open && expanded) {
      requestAnimationFrame(() => ref.current?.focus());
    }
  }, [open, expanded, ref]);

  useEffect(() => {
    setTotal(initialCount);
  }, [initialCount, postId]);

  const visible = expanded ? items : items.slice(0, PREVIEW_COUNT);
  const hiddenCount = Math.max(0, total - PREVIEW_COUNT);
  const canExpand = total > PREVIEW_COUNT || items.length > PREVIEW_COUNT;
  const hasMorePages = items.length < total;

  const expand = async () => {
    onExpandedChange?.(true);
    if (hasMorePages && items.length <= PREVIEW_COUNT) {
      /* Keep loading pages until we have more than the preview or exhaust. */
      let nextPage = page;
      let loaded = items.length;
      let knownTotal = total;
      while (loaded <= PREVIEW_COUNT && loaded < knownTotal) {
        nextPage += 1;
        const res = await fetchPage(nextPage, true);
        if (!res.results.length) break;
        loaded += res.results.length;
        knownTotal = res.count;
      }
    }
  };

  const collapse = () => {
    onExpandedChange?.(false);
  };

  const loadMore = async () => {
    if (loading || !hasMorePages) return;
    await fetchPage(page + 1, true);
  };

  const submit = async () => {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    const temp = {
      id: `tmp-${Date.now()}`,
      content,
      created_at: new Date().toISOString(),
      author_name: currentUser?.name || "Tú",
      author_photo: currentUser?.avatar,
      _optimistic: true,
    };
    setItems((prev) => [...prev, temp]);
    setTotal((t) => t + 1);
    setText("");
    onExpandedChange?.(true);
    onCountDelta?.(1);
    try {
      const res = await postApi.createComment(postId, content);
      setItems((prev) =>
        prev.map((c) => (c.id === temp.id ? res.data : c)),
      );
    } catch (err) {
      setItems((prev) => prev.filter((c) => c.id !== temp.id));
      setTotal((t) => Math.max(0, t - 1));
      onCountDelta?.(-1);
      toast.error(errorUtils.getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className={
        open ? "nabbi-feed-comments is-open" : "nabbi-feed-comments"
      }
      data-expanded={expanded ? "true" : "false"}
      aria-hidden={!open}>
      <div className="nabbi-feed-comments__inner">
        <div className="nabbi-feed-comments__list" role="list">
          {loading && items.length === 0 ? (
            <p className="nabbi-feed-card__meta">Cargando comentarios…</p>
          ) : null}

          {visible.map((c) => {
            const name = commentName(c);
            const when = postRelativeTime(c.created_at);
            return (
              <div key={c.id} className="nabbi-feed-comment" role="listitem">
                <Avatar
                  src={c.author_photo || c.author_avatar || c.author?.avatar}
                  name={name}
                  size="sm"
                  className="nabbi-feed-av"
                />
                <div className="nabbi-feed-comment__bubble">
                  <div>
                    <span className="nabbi-feed-comment__name">{name}</span>
                    {when ? (
                      <time
                        className="nabbi-feed-comment__time"
                        dateTime={c.created_at}
                        title={
                          c.created_at
                            ? new Date(c.created_at).toLocaleString("es")
                            : undefined
                        }>
                        {when}
                      </time>
                    ) : null}
                  </div>
                  <p className="nabbi-feed-comment__text">{c.content}</p>
                </div>
              </div>
            );
          })}

          {!expanded && canExpand ? (
            <button
              type="button"
              className="nabbi-feed-comments__more"
              onClick={() => void expand()}
              disabled={loading}>
              {hiddenCount > 0
                ? `Ver ${hiddenCount} comentario${hiddenCount === 1 ? "" : "s"} más`
                : "Ver más comentarios"}
            </button>
          ) : null}

          {expanded && hasMorePages ? (
            <button
              type="button"
              className="nabbi-feed-comments__more"
              onClick={() => void loadMore()}
              disabled={loading}>
              {loading ? "Cargando…" : "Cargar más comentarios"}
            </button>
          ) : null}

          {expanded && canExpand ? (
            <button
              type="button"
              className="nabbi-feed-comments__more nabbi-feed-comments__more--collapse"
              onClick={collapse}>
              Mostrar menos
            </button>
          ) : null}
        </div>

        <div className="nabbi-feed-comments__compose">
          <Avatar
            src={currentUser?.avatar}
            name={currentUser?.name || "Tú"}
            size="sm"
          />
          <input
            ref={ref as never}
            type="text"
            className="nabbi-feed-comments__input"
            placeholder={`Responder a ${authorName}…`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            aria-label={`Comentar la publicación de ${authorName}`}
          />
          <button
            type="button"
            className="nabbi-feed-comments__send"
            disabled={!text.trim() || sending}
            aria-label="Enviar comentario"
            onClick={() => void submit()}>
            <PaperAirplaneIcon className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
