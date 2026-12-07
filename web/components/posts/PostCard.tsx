"use client";

import {
  memo,
  useCallback,
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {
  BookmarkIcon,
  ChatBubbleOvalLeftIcon,
  HeartIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import {BookmarkIcon as BookmarkSolidIcon} from "@heroicons/react/24/solid";
import {HeartIcon as HeartSolidIcon} from "@heroicons/react/24/solid";
import {ContentActions} from "@/components/moderation/ContentActions";
import {Avatar} from "@/components/ui/Avatar";
import {FeedMedia} from "@/components/feed/FeedMedia";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {useToast} from "@/components/ui/Toast";
import {loginHref} from "@/lib/authGate";
import {
  formatCompactCount,
  postAuthorAvatar,
  postAuthorName,
  postAuthorProfileId,
  postAuthorRoleLabel,
  postAuthorUserId,
  postCreatedAt,
  postMediaUrls,
  postRelativeTime,
} from "@/lib/posts";

const FeedComments = dynamic(
  () =>
    import("@/components/feed/FeedComments").then((m) => m.FeedComments),
  {ssr: false},
);

function renderCaption(text: string) {
  const parts = text.split(/(#[\wÀ-ÿ]+)/g);
  return parts.map((part, i) => {
    if (part.startsWith("#")) {
      return (
        <span key={i} className="nabbi-feed-caption__tag">
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

type Props = {
  post: any;
  onLike?: (id: number) => Promise<void> | void;
  onSave?: (id: number) => Promise<void> | void;
  onBlocked?: (userId: number) => void;
  priority?: boolean;
  onCommentsCount?: (id: number, count: number) => void;
};

function PostCardInner({
  post,
  onLike,
  onSave,
  onBlocked,
  priority = false,
  onCommentsCount,
}: Props) {
  const {isAuthenticated, user} = useAuth();
  const router = useRouter();
  const toast = useToast();
  const nameId = useId();
  const commentBtnRef = useRef<HTMLButtonElement | null>(null);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const [liking, setLiking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [liked, setLiked] = useState(!!post.user_has_liked);
  const [saved, setSaved] = useState(!!post.user_has_saved);
  const [likes, setLikes] = useState(Number(post.likes_count) || 0);
  const [commentsCount, setCommentsCount] = useState(
    Number(post.comments_count) || 0,
  );
  /* Open section by default when the post already has comments (collapsed = 3). */
  const [commentsOpen, setCommentsOpen] = useState(
    () => (Number(post.comments_count) || 0) > 0,
  );
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [captionOpen, setCaptionOpen] = useState(false);
  const [needsClamp, setNeedsClamp] = useState(false);

  const urls = postMediaUrls(post);
  const hasMedia = urls.length > 0;
  const authorName = postAuthorName(post);
  const profileId = postAuthorProfileId(post);
  const authorUserId = postAuthorUserId(post);
  const caption = String(post.content || post.caption || "");
  const avatar = postAuthorAvatar(post);
  const roleLabel = postAuthorRoleLabel(post);
  const created = postCreatedAt(post);
  const relative = postRelativeTime(created);
  const profilePath = profileId ? `/profile/${profileId}` : null;
  const heroText = !hasMedia && caption.length > 0 && caption.length <= 140;

  const measureClamp = useCallback(
    (node: HTMLParagraphElement | null) => {
      if (!node || captionOpen) return;
      setNeedsClamp(node.scrollHeight > node.clientHeight + 1);
    },
    [captionOpen],
  );

  const requireLogin = (next: string) => {
    router.push(loginHref(next));
  };

  const openProfile = (e?: MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!profilePath) return;
    if (!isAuthenticated) {
      requireLogin(profilePath);
      return;
    }
    router.push(profilePath);
  };

  const handleLike = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onLike || liking) return;
    if (!isAuthenticated) {
      requireLogin("/feed");
      return;
    }
    const prevLiked = liked;
    const prevCount = likes;
    setLiked(!prevLiked);
    setLikes(Math.max(0, prevCount + (prevLiked ? -1 : 1)));
    setLiking(true);
    try {
      await onLike(post.id);
    } catch {
      setLiked(prevLiked);
      setLikes(prevCount);
    } finally {
      setLiking(false);
    }
  };

  const handleSave = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onSave || saving) return;
    if (!isAuthenticated) {
      requireLogin("/feed");
      return;
    }
    const prevSaved = saved;
    setSaved(!prevSaved);
    setSaving(true);
    try {
      await onSave(post.id);
    } catch {
      setSaved(prevSaved);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/post/${post.id}`
        : `/post/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({title: authorName, url});
        return;
      }
    } catch {
      /* fall through */
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  };

  const toggleComments = () => {
    if (!isAuthenticated) {
      requireLogin(`/post/${post.id}`);
      return;
    }
    setCommentsOpen((v) => {
      const next = !v;
      if (!next) {
        setCommentsExpanded(false);
        requestAnimationFrame(() => commentBtnRef.current?.focus());
      } else {
        requestAnimationFrame(() => commentInputRef.current?.focus());
      }
      return next;
    });
  };

  const likeLabel = liked
    ? `Quitar me gusta, ${likes}`
    : `Me gusta, ${likes}`;
  const saveLabel = saved
    ? "Quitar de guardados"
    : "Guardar publicación";

  const cardClass = hasMedia
    ? "nabbi-feed-card nabbi-feed-card--media"
    : "nabbi-feed-card nabbi-feed-card--text";

  const captionClass = [
    "nabbi-feed-caption",
    captionOpen ? "" : "is-clamp",
    heroText ? "is-hero" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const likeZoneClass = liked
    ? "nabbi-feed-abar__zone nabbi-feed-abar__zone--like is-liked"
    : "nabbi-feed-abar__zone nabbi-feed-abar__zone--like";
  const saveZoneClass = saved
    ? "nabbi-feed-abar__zone nabbi-feed-abar__zone--save is-saved"
    : "nabbi-feed-abar__zone nabbi-feed-abar__zone--save";

  return (
    <article className={cardClass} aria-labelledby={nameId}>
      <header className="nabbi-feed-card__head">
        <button
          type="button"
          onClick={openProfile}
          className="border-0 bg-transparent p-0"
          aria-label={
            profilePath ? `Ver perfil de ${authorName}` : undefined
          }
          disabled={!profilePath}>
          <Avatar
            src={avatar}
            name={authorName}
            size="feed"
            className="nabbi-feed-av"
          />
        </button>
        <div className="min-w-0">
          {profilePath ? (
            <Link
              id={nameId}
              href={profilePath}
              className="nabbi-feed-card__name"
              onClick={(e) => {
                if (!isAuthenticated) {
                  e.preventDefault();
                  requireLogin(profilePath);
                }
              }}>
              {authorName}
            </Link>
          ) : (
            <h3 id={nameId} className="nabbi-feed-card__name">
              {authorName}
            </h3>
          )}
          <p className="nabbi-feed-card__meta">
            {roleLabel ? <span>{roleLabel}</span> : null}
            {roleLabel && relative ? (
              <span className="nabbi-feed-card__dot" />
            ) : null}
            {created ? (
              <time
                dateTime={created}
                title={new Date(created).toLocaleString("es")}>
                {relative || new Date(created).toLocaleDateString("es")}
              </time>
            ) : null}
          </p>
        </div>
        <ContentActions
          targetType="post"
          targetId={post.id}
          authorUserId={authorUserId}
          loginNext="/feed"
          onBlocked={onBlocked}
          triggerClassName="nabbi-feed-menu"
          triggerLabel={`Opciones de la publicación de ${authorName}`}
        />
      </header>

      {caption ? (
        <div className="nabbi-feed-card__caption">
          <p ref={measureClamp} className={captionClass}>
            {renderCaption(caption)}
          </p>
          {needsClamp && !captionOpen ? (
            <button
              type="button"
              className="nabbi-feed-caption__more"
              onClick={() => setCaptionOpen(true)}>
              Ver más
            </button>
          ) : null}
        </div>
      ) : null}

      {hasMedia ? (
        <div className="nabbi-feed-card__media">
          <FeedMedia
            urls={urls}
            postType={post.post_type || post.type}
            authorName={authorName}
            alt={post.alt_text || post.media?.[0]?.caption}
            priority={priority}
          />
        </div>
      ) : null}

      <div
        className="nabbi-feed-abar"
        role="group"
        aria-label="Acciones de la publicación">
        <button
          type="button"
          className={likeZoneClass}
          aria-pressed={liked}
          aria-label={likeLabel}
          disabled={liking}
          onClick={handleLike}>
          {liked ? (
            <HeartSolidIcon className="nabbi-feed-abar__icon" aria-hidden />
          ) : (
            <HeartIcon className="nabbi-feed-abar__icon" aria-hidden />
          )}
          {likes > 0 ? (
            <span className="nabbi-feed-abar__count">
              {formatCompactCount(likes)}
            </span>
          ) : null}
        </button>

        <button
          ref={commentBtnRef}
          type="button"
          className="nabbi-feed-abar__zone nabbi-feed-abar__zone--comment"
          aria-expanded={commentsOpen}
          aria-label={`Comentar la publicación de ${authorName}${
            commentsCount ? `, ${commentsCount}` : ""
          }`}
          onClick={toggleComments}>
          <ChatBubbleOvalLeftIcon
            className="nabbi-feed-abar__icon"
            aria-hidden
          />
          {commentsCount > 0 ? (
            <span className="nabbi-feed-abar__count">
              {formatCompactCount(commentsCount)}
            </span>
          ) : null}
          <span className="nabbi-feed-abar__prompt">
            Escribe un comentario
          </span>
        </button>

        <button
          type="button"
          className={saveZoneClass}
          aria-pressed={saved}
          aria-label={saveLabel}
          disabled={saving || !onSave}
          onClick={handleSave}>
          {saved ? (
            <BookmarkSolidIcon className="nabbi-feed-abar__icon" aria-hidden />
          ) : (
            <BookmarkIcon className="nabbi-feed-abar__icon" aria-hidden />
          )}
        </button>

        <button
          type="button"
          className="nabbi-feed-abar__zone nabbi-feed-abar__zone--share"
          aria-label={`Compartir la publicación de ${authorName}`}
          onClick={handleShare}>
          <ShareIcon className="nabbi-feed-abar__icon" aria-hidden />
        </button>
      </div>

      <div className="nabbi-feed-card__comments">
        <FeedComments
          postId={post.id}
          open={commentsOpen}
          expanded={commentsExpanded}
          onExpandedChange={setCommentsExpanded}
          initialCount={commentsCount}
          authorName={authorName}
          currentUser={{
            name:
              [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
              user?.username ||
              "Tú",
            avatar: user?.profilePicture,
          }}
          inputRef={commentInputRef}
          onCountDelta={(d) => {
            setCommentsCount((c) => {
              const next = Math.max(0, c + d);
              onCommentsCount?.(post.id, next);
              return next;
            });
          }}
        />
      </div>
    </article>
  );
}

function propsEqual(a: Props, b: Props) {
  return (
    a.post?.id === b.post?.id &&
    a.priority === b.priority &&
    a.post?.likes_count === b.post?.likes_count &&
    a.post?.user_has_liked === b.post?.user_has_liked &&
    a.post?.user_has_saved === b.post?.user_has_saved &&
    a.post?.comments_count === b.post?.comments_count &&
    a.post?.content === b.post?.content &&
    a.post?.caption === b.post?.caption
  );
}

export const PostCard = memo(PostCardInner, propsEqual);
