"use client";

import {useCallback, useEffect, useId, useRef, useState} from "react";
import {FilmIcon, PhotoIcon, XMarkIcon} from "@heroicons/react/24/outline";

type MediaKind = "image" | "video";

type Props = {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  kind?: MediaKind;
  label?: string;
  hint?: string;
  error?: string;
};

/**
 * Click / drag media picker with square previews and remove.
 */
export function MediaDropzone({
  files,
  onChange,
  max = 1,
  kind = "image",
  label,
  hint,
  error,
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const accept = kind === "video" ? "video/*" : "image/*";
  const HeroIcon = kind === "video" ? FilmIcon : PhotoIcon;
  const resolvedLabel =
    label || (kind === "video" ? "Video" : max > 1 ? "Imágenes" : "Imagen");

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const merge = useCallback(
    (incoming: File[]) => {
      const matched = incoming.filter((f) =>
        kind === "video"
          ? f.type.startsWith("video/")
          : f.type.startsWith("image/"),
      );
      if (!matched.length) return;
      if (max === 1) {
        onChange(matched.slice(0, 1));
        return;
      }
      onChange([...files, ...matched].slice(0, max));
    },
    [files, kind, max, onChange],
  );

  const removeAt = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  const canAdd = files.length < max;
  const emptyTitle =
    kind === "video"
      ? "Arrastra o elige un video"
      : max === 1
        ? "Arrastra o elige una imagen"
        : "Arrastra o elige imágenes";

  return (
    <div className={`nabbi-field${error ? " nabbi-field--error" : ""}`}>
      <label htmlFor={inputId} className="nabbi-field__label">
        {resolvedLabel}
        {max > 1 ? (
          <span className="nabbi-field__label-optional">
            {" "}
            ({files.length}/{max})
          </span>
        ) : null}
      </label>

      {previews.length > 0 ? (
        <div className="nabbi-media-dz__grid">
          {previews.map((src, i) => (
            <div key={`${src}-${i}`} className="nabbi-media-dz__tile">
              {kind === "video" || files[i]?.type.startsWith("video/") ? (
                <video
                  src={src}
                  className="nabbi-media-dz__img"
                  muted
                  playsInline
                  controls={false}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="nabbi-media-dz__img" />
              )}
              <button
                type="button"
                className="nabbi-media-dz__remove"
                aria-label="Quitar archivo"
                onClick={() => removeAt(i)}>
                <XMarkIcon className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {canAdd ? (
            <button
              type="button"
              className="nabbi-media-dz__add"
              onClick={() => inputRef.current?.click()}>
              <HeroIcon className="h-6 w-6" aria-hidden />
              <span>Añadir</span>
            </button>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          className={dragging ? "nabbi-media-dz is-dragging" : "nabbi-media-dz"}
          onClick={() => inputRef.current?.click()}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            merge(Array.from(e.dataTransfer.files || []));
          }}>
          <HeroIcon className="nabbi-media-dz__hero-icon" aria-hidden />
          <span className="nabbi-media-dz__title">{emptyTitle}</span>
          {hint ? <span className="nabbi-media-dz__hint">{hint}</span> : null}
        </button>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={max > 1}
        className="sr-only"
        onChange={(e) => {
          merge(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />

      {error ? (
        <p className="nabbi-field__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
