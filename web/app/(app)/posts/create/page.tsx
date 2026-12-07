"use client";

import Link from "next/link";
import {ChevronRightIcon} from "@heroicons/react/24/outline";
import {PageHeaderRow, StackLayout} from "@/components/layout";
import {usePageHeader} from "@/components/shell/usePageHeader";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {formatsForRole} from "@/constants/postFormats";
import {isProviderRole, roleLabelEs} from "@/lib/roles";

export default function CreatePostHubPage() {
  usePageHeader({title: "Crear publicación"});
  const {user} = useAuth();
  const formats = formatsForRole(user?.role, {
    isStaff: !!(user?.isStaff || user?.isSuperuser),
  });
  const provider = isProviderRole(user?.role);

  return (
    <StackLayout>
      <div className="nabbi-create-hub">
        <PageHeaderRow
          title="Crear publicación"
          description={
            provider
              ? "Elige cómo quieres mostrar tu trabajo en el feed."
              : "Elige un formato para compartir en el feed."
          }
        />

        <section className="nabbi-create-hub__panel" aria-label="Formatos">
          {formats.length === 0 ? (
            <p className="nabbi-create-hub__empty">
              No hay formatos disponibles
              {user?.role ? ` para ${roleLabelEs(user.role)}` : ""}.
            </p>
          ) : (
            <ul className="nabbi-create-hub__grid" role="list">
              {formats.map((f) => (
                <li key={f.id} className="nabbi-create-hub__cell">
                  <Link
                    href={f.href}
                    className={`nabbi-create-tile nabbi-create-tile--${f.accent}`}>
                    <span className="nabbi-create-tile__icon" aria-hidden>
                      <f.Icon />
                    </span>
                    <span className="nabbi-create-tile__copy">
                      <span className="nabbi-create-tile__title-row">
                        <span className="nabbi-create-tile__title">
                          {f.title}
                        </span>
                        {f.badge ? (
                          <span className="nabbi-create-tile__badge">
                            {f.badge}
                          </span>
                        ) : null}
                      </span>
                      <span className="nabbi-create-tile__desc">
                        {f.description}
                      </span>
                    </span>
                    <span className="nabbi-create-tile__go" aria-hidden>
                      <span className="nabbi-create-tile__go-label">
                        Empezar
                      </span>
                      <ChevronRightIcon />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link href="/feed" className="nabbi-create-hub__back">
          Volver al feed
        </Link>
      </div>
    </StackLayout>
  );
}
