export type FeedComment = {
  id: number | string;
  content?: string;
  text?: string;
  created_at?: string;
  author?: {
    id?: number;
    username?: string;
    first_name?: string;
    profile_image?: string;
    user_image?: string;
    avatar?: string;
  };
  author_name?: string;
  author_username?: string;
  author_photo?: string;
  author_avatar?: string;
  author_image?: string;
  _optimistic?: boolean;
};

export function commentDisplayName(c: FeedComment): string {
  return (
    c.author?.username ||
    c.author_username ||
    c.author_name ||
    c.author?.first_name ||
    "Usuario"
  );
}

export function commentAvatarUrl(c: FeedComment): string | undefined {
  return (
    c.author?.profile_image ||
    c.author?.user_image ||
    c.author?.avatar ||
    c.author_photo ||
    c.author_avatar ||
    c.author_image ||
    undefined
  );
}

export function commentBody(c: FeedComment): string {
  return (c.content || c.text || "").trim();
}

export function formatCommentTime(createdAt: string | undefined): string {
  if (!createdAt) return "";
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return "Ahora";
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays === 1) return "1d";
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString("es-MX", {day: "numeric", month: "short"});
}

export function getPostCommentCount(post: any): number {
  if (Number.isFinite(post?.comments_count)) return post.comments_count;
  if (Number.isFinite(post?.commentsCount)) return post.commentsCount;
  if (Number.isFinite(post?.stats?.comments)) return post.stats.comments;
  return 0;
}
