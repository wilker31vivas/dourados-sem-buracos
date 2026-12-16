// Placeholder cards shaped like ReportCard, so the layout does not jump when
// the real list arrives (important on slow connections).
export function ReportListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Carregando reportes…</span>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="rounded-2xl border border-hairline bg-surface p-4 shadow-sm"
        >
          <div className="aspect-video w-full animate-pulse rounded-lg bg-skeleton" />
          <div className="mt-3 flex gap-2">
            <span className="h-6 w-20 animate-pulse rounded-full bg-skeleton" />
            <span className="h-6 w-24 animate-pulse rounded-full bg-skeleton" />
          </div>
          <div className="mt-3 h-4 w-1/3 animate-pulse rounded bg-skeleton" />
          <div className="mt-2 h-5 w-2/3 animate-pulse rounded bg-skeleton" />
          <div className="mt-3 h-7 w-40 animate-pulse rounded-md bg-skeleton" />
        </div>
      ))}
    </div>
  );
}
