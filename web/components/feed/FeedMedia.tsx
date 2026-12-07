"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FilmIcon,
  PhotoIcon,
  PlayIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  Squares2X2Icon,
} from "@heroicons/react/24/outline";

type Orient = "portrait" | "landscape" | "square" | "unknown";
type Fit = "cover" | "contain";

let activeVideo: HTMLVideoElement | null = null;

function pauseOthers(except: HTMLVideoElement | null) {
  if (activeVideo && activeVideo !== except) {
    try {
      activeVideo.pause();
    } catch {
      /* ignore */
    }
  }
  activeVideo = except;
}

function orientFrom(w: number, h: number): Orient {
  if (!w || !h) return "unknown";
  const r = w / h;
  if (r < 0.95) return "portrait";
  if (r > 1.05) return "landscape";
  return "square";
}

function clampLandscapeRatio(w: number, h: number, max = 16 / 10): number {
  const r = w / h;
  return Math.min(max, Math.max(1, r));
}

/** Prefer cover when crop loses ≤12% of image area. */
function fitFor(imgW: number, imgH: number, boxRatio: number): Fit {
  if (!imgW || !imgH || !boxRatio) return "contain";
  const imgR = imgW / imgH;
  const retained = Math.min(imgR / boxRatio, boxRatio / imgR);
  return retained >= 0.88 ? "cover" : "contain";
}

function prefersReducedData(): boolean {
  if (typeof navigator === "undefined") return false;
  return Boolean(
    (navigator as Navigator & {connection?: {saveData?: boolean}}).connection
      ?.saveData,
  );
}

type Props = {
  urls: string[];
  postType?: string | null;
  authorName: string;
  alt?: string | null;
  priority?: boolean;
  /** Split layout uses tighter landscape clamp (≤4/3). */
  layout?: "stacked" | "split";
};

export function FeedMedia({
  urls,
  postType,
  authorName,
  alt,
  priority = false,
  layout = "stacked",
}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [slide, setSlide] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [orient, setOrient] = useState<Orient>("unknown");
  const [ratio, setRatio] = useState(4 / 5);
  const [fit, setFit] = useState<Fit>("contain");
  const [ambient, setAmbient] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [reduceData, setReduceData] = useState(false);
  const labelId = useId();
  const isVideo = (postType || "").toLowerCase().includes("video");
  const isCarousel = urls.length > 1;
  const active = urls[Math.min(slide, urls.length - 1)] || "";
  const imgAlt = alt?.trim() || `Foto de ${authorName}`;
  const landMax = layout === "split" ? 4 / 3 : 16 / 10;

  const applyNatural = useCallback(
    (w: number, h: number) => {
      const o = orientFrom(w, h);
      setOrient(o);
      let boxR = 4 / 5;
      if (o === "portrait") {
        setRatio(4 / 5);
        boxR = 4 / 5;
      } else if (o === "square") {
        setRatio(1);
        boxR = 1;
      } else {
        const r = clampLandscapeRatio(w, h, landMax);
        setRatio(r);
        boxR = r;
      }
      const nextFit = fitFor(w, h, boxR);
      setFit(nextFit);
      setAmbient(nextFit === "contain" && !prefersReducedData());
    },
    [landMax],
  );

  useEffect(() => {
    setReduceData(prefersReducedData());
  }, []);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [active]);

  /* Video autoplay when visible */
  useEffect(() => {
    if (!isVideo || !videoRef.current || !rootRef.current) return;
    const video = videoRef.current;
    const reduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || prefersReducedData()) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.intersectionRatio >= 0.6) {
          pauseOthers(video);
          video.muted = true;
          setMuted(true);
          video
            .play()
            .then(() => setPlaying(true))
            .catch(() => setPlaying(false));
        } else {
          video.pause();
          setPlaying(false);
          if (activeVideo === video) activeVideo = null;
        }
      },
      {threshold: [0, 0.6, 1]},
    );
    io.observe(rootRef.current);

    const onVis = () => {
      if (document.hidden) {
        video.pause();
        setPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      if (activeVideo === video) activeVideo = null;
    };
  }, [isVideo, active]);

  const orientMod =
    orient === "portrait" || orient === "unknown"
      ? "nabbi-feed-media--portrait"
      : "nabbi-feed-media--landscape";
  const fitMod =
    fit === "cover" ? "nabbi-feed-media--cover" : "nabbi-feed-media--contain";
  const mediaClass = ["nabbi-feed-media", orientMod, fitMod].join(" ");

  const style: CSSProperties =
    orient === "landscape" || orient === "square"
      ? {aspectRatio: String(ratio)}
      : {aspectRatio: "4 / 5"};

  const showAmbient = ambient && loaded && !failed && !reduceData;

  const typeChip =
    isVideo || isCarousel ? (
      <span className="nabbi-feed-media__type" aria-hidden>
        {isVideo ? (
          <FilmIcon className="h-3.5 w-3.5" />
        ) : (
          <Squares2X2Icon className="h-3.5 w-3.5" />
        )}
      </span>
    ) : null;

  const go = (next: number) => {
    const n = (next + urls.length) % urls.length;
    setSlide(n);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({left: n * el.clientWidth, behavior: "smooth"});
    }
  };

  const ambientNode = showAmbient ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={active}
        alt=""
        className="nabbi-feed-media__ambient"
        aria-hidden
        loading="lazy"
        decoding="async"
      />
      <span className="nabbi-feed-media__tint" aria-hidden />
      <span className="nabbi-feed-media__vignette" aria-hidden />
    </>
  ) : reduceData && fit === "contain" ? (
    <span className="nabbi-feed-media__flat" aria-hidden />
  ) : null;

  if (!urls.length) return null;

  if (isVideo) {
    return (
      <div ref={rootRef} className={mediaClass} style={style}>
        {typeChip}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          ref={videoRef}
          className="nabbi-feed-video"
          src={active}
          poster={undefined}
          preload="none"
          playsInline
          loop
          muted={muted}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration) setProgress((v.currentTime / v.duration) * 100);
          }}
          onPlay={() => {
            pauseOthers(videoRef.current);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
        />
        {!playing ? (
          <button
            type="button"
            className="nabbi-feed-video__play"
            aria-label="Reproducir video"
            onClick={() => {
              const v = videoRef.current;
              if (!v) return;
              pauseOthers(v);
              v.play().catch(() => undefined);
            }}>
            <PlayIcon className="h-6 w-6" aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          className="nabbi-feed-video__mute"
          aria-label={muted ? "Activar sonido" : "Silenciar"}
          onClick={() => {
            const v = videoRef.current;
            if (!v) return;
            v.muted = !v.muted;
            setMuted(v.muted);
          }}>
          {muted ? (
            <SpeakerXMarkIcon className="h-4 w-4" aria-hidden />
          ) : (
            <SpeakerWaveIcon className="h-4 w-4" aria-hidden />
          )}
        </button>
        <div className="nabbi-feed-video__bar" aria-hidden>
          <span style={{"--p": `${progress}%`} as CSSProperties} />
        </div>
      </div>
    );
  }

  if (isCarousel) {
    const visibleDots = urls.slice(
      Math.max(0, Math.min(slide - 2, urls.length - 5)),
      Math.max(0, Math.min(slide - 2, urls.length - 5)) + 5,
    );
    const dotStart = Math.max(0, Math.min(slide - 2, urls.length - 5));

    return (
      <div
        ref={rootRef}
        className={mediaClass}
        style={style}
        role="group"
        aria-roledescription="carrusel"
        aria-label={`Carrusel de ${urls.length} fotos`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(slide + 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(slide - 1);
          }
        }}>
        {typeChip}
        <span className="nabbi-feed-media__count">
          {slide + 1}/{urls.length}
        </span>
        <div
          ref={trackRef}
          className="nabbi-feed-carousel"
          onScroll={() => {
            const el = trackRef.current;
            if (!el) return;
            const i = Math.round(el.scrollLeft / Math.max(el.clientWidth, 1));
            if (i !== slide) setSlide(i);
          }}>
          {urls.map((url, i) => (
            <div
              key={url + i}
              className="nabbi-feed-carousel__slide"
              aria-label={`${i + 1} de ${urls.length}`}>
              {i === slide && showAmbient ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt=""
                    className="nabbi-feed-media__ambient"
                    aria-hidden
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="nabbi-feed-media__tint" aria-hidden />
                  <span className="nabbi-feed-media__vignette" aria-hidden />
                </>
              ) : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={imgAlt}
                className="nabbi-feed-media__img"
                loading={priority && i === 0 ? "eager" : "lazy"}
                decoding="async"
                onLoad={(e) => {
                  if (i === 0) {
                    applyNatural(
                      e.currentTarget.naturalWidth,
                      e.currentTarget.naturalHeight,
                    );
                    setLoaded(true);
                  }
                }}
                onError={() => {
                  if (i === slide) setFailed(true);
                }}
              />
            </div>
          ))}
        </div>
        {!loaded && !failed ? (
          <div className="nabbi-feed-media__skel" aria-hidden />
        ) : null}
        {failed ? (
          <div className="nabbi-feed-media__err">
            <PhotoIcon className="h-6 w-6" aria-hidden />
            No se pudo cargar
          </div>
        ) : null}
        <button
          type="button"
          className="nabbi-feed-media__nav nabbi-feed-media__nav--prev"
          aria-label="Foto anterior"
          onClick={() => go(slide - 1)}>
          <ChevronLeftIcon className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          className="nabbi-feed-media__nav nabbi-feed-media__nav--next"
          aria-label="Foto siguiente"
          onClick={() => go(slide + 1)}>
          <ChevronRightIcon className="h-4 w-4" aria-hidden />
        </button>
        <div className="nabbi-feed-media__dots" id={labelId}>
          {visibleDots.map((_, di) => {
            const i = dotStart + di;
            return (
              <button
                key={i}
                type="button"
                aria-label={`Ir a foto ${i + 1}`}
                className={
                  i === slide
                    ? "nabbi-feed-media__dot is-on"
                    : "nabbi-feed-media__dot"
                }
                onClick={() => go(i)}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className={mediaClass} style={style}>
      {ambientNode}
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={active}
          alt={imgAlt}
          className="nabbi-feed-media__img"
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={(e) => {
            applyNatural(
              e.currentTarget.naturalWidth,
              e.currentTarget.naturalHeight,
            );
            setLoaded(true);
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="nabbi-feed-media__err">
          <PhotoIcon className="h-6 w-6" aria-hidden />
          No se pudo cargar
        </div>
      )}
      {!loaded && !failed ? (
        <div className="nabbi-feed-media__skel" aria-hidden />
      ) : null}
    </div>
  );
}
