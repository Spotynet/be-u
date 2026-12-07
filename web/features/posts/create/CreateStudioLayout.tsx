"use client";

import type {FormEvent, ReactNode} from "react";
import Link from "next/link";
import {PageHeaderRow, StackLayout} from "@/components/layout";
import {usePageHeader} from "@/components/shell/usePageHeader";

type Props = {
  title: string;
  description?: string;
  /** Large media / preview pane (left on desktop). */
  stage?: ReactNode;
  children: ReactNode;
  submitting?: boolean;
  submitLabel?: string;
  submitDisabled?: boolean;
  error?: string | null;
  onSubmit: (e: FormEvent) => void;
  showFormatsLink?: boolean;
};

/**
 * Premium create studio: page header + optional media stage + fields + sticky CTA.
 */
export function CreateStudioLayout({
  title,
  description,
  stage,
  children,
  submitting = false,
  submitLabel = "Publicar en el feed",
  submitDisabled = false,
  error,
  onSubmit,
  showFormatsLink = true,
}: Props) {
  usePageHeader({title});

  return (
    <StackLayout>
      <form className="nabbi-create-studio" onSubmit={onSubmit}>
        <PageHeaderRow
          title={title}
          description={description}
          actions={
            showFormatsLink ? (
              <Link href="/posts/create" className="nabbi-create-studio__back">
                Todos los formatos
              </Link>
            ) : null
          }
        />

        <div
          className={
            stage
              ? "nabbi-create-studio__layout nabbi-create-studio__layout--split"
              : "nabbi-create-studio__layout"
          }>
          {stage ? (
            <div className="nabbi-create-studio__stage">{stage}</div>
          ) : null}
          <div className="nabbi-create-studio__fields">
            {children}
            {error ? (
              <p className="nabbi-create-studio__error" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <div className="nabbi-create-studio__bar">
          <button
            type="submit"
            className="nabbi-btn nabbi-btn-accent nabbi-create-studio__publish"
            disabled={submitting || submitDisabled}>
            {submitting ? "Publicando…" : submitLabel}
          </button>
        </div>
      </form>
    </StackLayout>
  );
}
