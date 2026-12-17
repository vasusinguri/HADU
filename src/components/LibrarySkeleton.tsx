import React from 'react';

export const LibrarySkeleton: React.FC = () => {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6 animate-fade-in pointer-events-none select-none">
      {/* Shelves & Sorting Bar Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-vellum-300/70 dark:border-white/10 pb-4">
        {/* Shelf Tabs Skeleton */}
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="w-20 h-7 rounded-full bg-vellum-200 dark:bg-espresso-800 animate-pulse" />
          <div className="w-24 h-7 rounded-full bg-vellum-200/70 dark:bg-espresso-800/70 animate-pulse" />
          <div className="w-24 h-7 rounded-full bg-vellum-200/70 dark:bg-espresso-800/70 animate-pulse" />
          <div className="w-24 h-7 rounded-full bg-vellum-200/70 dark:bg-espresso-800/70 animate-pulse" />
        </div>

        {/* Sort Dropdown Skeleton */}
        <div className="w-36 h-8 rounded-xl bg-vellum-200 dark:bg-espresso-800 animate-pulse" />
      </div>

      {/* Book Grid Skeleton (matches exact LibraryView auto-fill layout) */}
      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 sm:gap-6">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="flex flex-col hadu-glass rounded-2xl shadow-sm overflow-hidden animate-pulse"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            {/* Book Cover Placeholder */}
            <div className="relative aspect-[2/3] w-full bg-vellum-200 dark:bg-espresso-800 flex items-center justify-center">
              <div className="w-8 h-8 rounded-lg bg-vellum-300 dark:bg-espresso-700" />
            </div>

            {/* Book Meta Placeholder */}
            <div className="p-3.5 space-y-2">
              <div className="h-3.5 bg-vellum-200 dark:bg-espresso-800 rounded-md w-3/4" />
              <div className="h-2.5 bg-vellum-200/80 dark:bg-espresso-800/80 rounded-md w-1/2" />
              <div className="pt-2 flex items-center justify-between">
                <div className="h-2 bg-vellum-200/70 dark:bg-espresso-800/70 rounded w-1/3" />
                <div className="h-2 bg-vellum-200/70 dark:bg-espresso-800/70 rounded w-1/4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

