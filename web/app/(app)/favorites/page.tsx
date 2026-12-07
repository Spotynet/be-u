"use client";

import {Suspense} from "react";
import {FavoritesPage} from "@/features/favorites/FavoritesPage";
import {FavoriteSkeleton} from "@/features/favorites/components/FavoriteSkeleton";

function FavoritesFallback() {
  return (
    <div className="nabbi-page-container">
      <div className="nabbi-tpl-stack">
        <div className="nabbi-favorites">
          <div className="nabbi-page-header-row">
            <div className="min-w-0 flex-1">
              <div className="h-8 w-40 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
              <div className="mt-2 h-4 w-64 max-w-full animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none" />
            </div>
          </div>
          <div className="flex gap-1 border-b border-card-border">
            <div className="h-10 w-24 animate-pulse rounded-none bg-background-secondary motion-reduce:animate-none" />
            <div className="h-10 w-32 animate-pulse rounded-none bg-background-secondary motion-reduce:animate-none" />
          </div>
          <div className="nabbi-favorites__filters">
            <div className="flex flex-wrap gap-2">
              {Array.from({length: 5}).map((_, i) => (
                <div
                  key={i}
                  className="h-9 w-24 animate-pulse rounded-full bg-background-secondary motion-reduce:animate-none"
                />
              ))}
            </div>
          </div>
          <div
            className="nabbi-favorites-profiles"
            aria-busy="true"
            aria-label="Cargando favoritos">
            {Array.from({length: 8}).map((_, i) => (
              <FavoriteSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<FavoritesFallback />}>
      <FavoritesPage />
    </Suspense>
  );
}
