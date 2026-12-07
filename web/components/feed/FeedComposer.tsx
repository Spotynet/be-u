"use client";

/**
 * Full-width feed create banner — avatar + soft prompt, calm action row.
 * Opens existing create routes; only shows types the flow supports.
 */

import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {useRouter} from "next/navigation";
import {
  FilmIcon,
  HeartIcon,
  PhotoIcon,
  PlusIcon,
  Square2StackIcon,
} from "@heroicons/react/24/outline";
import {Avatar} from "@/components/ui/Avatar";
import {isProviderRole} from "@/lib/roles";
import {loginHref} from "@/lib/authGate";

type Props = {
  user?: {
    name?: string | null;
    firstName?: string | null;
    avatar?: string | null;
    role?: string | null;
  } | null;
  isAuthenticated: boolean;
};

type ActionId = "photo" | "carousel" | "video" | "pet" | "create";

type ActionDef = {
  id: ActionId;
  label: string;
  path: string;
  Icon: typeof PhotoIcon;
};

const ACTION_CLASS: Record<string, string> = {
  base: "nabbi-feed-composer__action",
};

function truncateName(name: string, max = 16): string {
  const t = name.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export const FeedComposer = forwardRef<HTMLElement, Props>(
  function FeedComposer({user, isAuthenticated}, ref) {
    const router = useRouter();
    const provider = isProviderRole(user?.role);
    const [focusIdx, setFocusIdx] = useState(0);
    const actionRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const go = useCallback(
      (path: string) => {
        if (!isAuthenticated) {
          router.push(loginHref(path));
          return;
        }
        router.push(path);
      },
      [isAuthenticated, router],
    );

    const first =
      (user?.firstName || "").trim() ||
      (user?.name || "").trim().split(/\s+/)[0] ||
      "";
    const greeting = first
      ? `¿Qué quieres compartir hoy, ${truncateName(first)}?`
      : "¿Qué quieres compartir hoy?";

    const actions: ActionDef[] = [
      {
        id: "photo",
        label: "Foto",
        path: "/posts/create/photo",
        Icon: PhotoIcon,
      },
      ...(provider
        ? [
            {
              id: "carousel" as const,
              label: "Carrusel",
              path: "/posts/create/carousel",
              Icon: Square2StackIcon,
            },
            {
              id: "video" as const,
              label: "Video",
              path: "/posts/create/video",
              Icon: FilmIcon,
            },
          ]
        : [
            {
              id: "pet" as const,
              label: "Adopción",
              path: "/posts/create/pet-adoption",
              Icon: HeartIcon,
            },
          ]),
      {
        id: "create",
        label: "Crear",
        path: "/posts/create",
        Icon: PlusIcon,
      },
    ];

    const onToolbarKey = (e: KeyboardEvent<HTMLDivElement>) => {
      if (!actions.length) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const next = (focusIdx + dir + actions.length) % actions.length;
        setFocusIdx(next);
        actionRefs.current[next]?.focus();
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        setFocusIdx(0);
        actionRefs.current[0]?.focus();
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        const last = actions.length - 1;
        setFocusIdx(last);
        actionRefs.current[last]?.focus();
      }
    };

    return (
      <section
        ref={ref as never}
        className="nabbi-feed-composer"
        role="region"
        aria-label="Crear publicación">
        <div className="nabbi-feed-composer__tier1">
          <Avatar
            src={user?.avatar}
            name={user?.name || "Tú"}
            size="feed"
            className="nabbi-feed-composer__av"
          />
          <button
            type="button"
            className="nabbi-feed-composer__input"
            aria-haspopup="dialog"
            aria-label="Crear publicación. Abre el editor de publicaciones"
            onClick={() => go("/posts/create")}>
            <span className="nabbi-feed-composer__placeholder">{greeting}</span>
          </button>
        </div>

        <div className="nabbi-feed-composer__rule" aria-hidden />

        <div
          className="nabbi-feed-composer__tier2"
          role="toolbar"
          aria-label="Tipos de publicación"
          onKeyDown={onToolbarKey}>
          {actions.map((a, i) => {
            const Icon = a.Icon;
            return (
              <button
                key={a.id}
                ref={(el) => {
                  actionRefs.current[i] = el;
                }}
                type="button"
                className={ACTION_CLASS.base}
                tabIndex={focusIdx === i ? 0 : -1}
                aria-label={a.label}
                onFocus={() => setFocusIdx(i)}
                onClick={() => go(a.path)}>
                <Icon
                  className="nabbi-feed-composer__action-icon"
                  aria-hidden
                  strokeWidth={1.75}
                />
                <span className="nabbi-feed-composer__action-label">
                  {a.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  },
);
