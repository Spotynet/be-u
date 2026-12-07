const ASPECTS = ["3 / 4", "1 / 1", "4 / 5"] as const;

/** Varied-height placeholders for masonry loading. */
export function SavedPostSkeleton({
  index = 0,
  className = "",
}: {
  index?: number;
  className?: string;
}) {
  const aspect = ASPECTS[index % ASPECTS.length];
  return (
    <div
      className={["nabbi-saved-post", className].filter(Boolean).join(" ")}
      aria-busy="true"
      aria-label="Cargando"
      aria-hidden>
      <div
        className="nabbi-saved-post__skel-media animate-pulse bg-background-secondary motion-reduce:animate-none"
        style={{aspectRatio: aspect}}
      />
      <div className="nabbi-saved-post__meta space-y-2">
        <div className="h-3.5 w-4/5 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
          <div className="h-3 w-24 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
