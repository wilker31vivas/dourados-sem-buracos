// Placeholder cards shaped like ReportCard (thumbnail left, lines right), so
// the layout does not jump when the real list arrives (important on slow
// connections).
export function ReportListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Carregando reportes…</span>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="rounded-card border border-border bg-surface p-3 shadow-card sm:p-4"
        >
          <div className="flex gap-3 sm:gap-4">
            <span className="size-24 shrink-0 animate-pulse rounded-control bg-skeleton sm:size-28" />
            <div className="min-w-0 flex-1">
              <span className="block h-5 w-40 max-w-full animate-pulse rounded-full bg-skeleton" />
              <span className="mt-2 block h-4 w-full animate-pulse rounded bg-skeleton" />
              <span className="mt-1.5 block h-4 w-2/3 animate-pulse rounded bg-skeleton" />
              <span className="mt-2.5 block h-6 w-36 max-w-full animate-pulse rounded-md bg-skeleton" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
