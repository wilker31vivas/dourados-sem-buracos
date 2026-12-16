import { Suspense, lazy } from "react";
import type { ReportMapProps } from "./ReportMap.tsx";

// Leaflet plus react-leaflet is roughly 140 kB: keeping it out of the main
// bundle lets the rest of the screen paint first on a slow connection.
const ReportMapChunk = lazy(() =>
  import("./ReportMap.tsx").then((module) => ({ default: module.ReportMap })),
);

type LazyReportMapProps = ReportMapProps & {
  // The fallback must match the real map height, or the page jumps when the
  // chunk finally arrives.
  fallbackClassName?: string;
};

export function LazyReportMap({
  fallbackClassName = "h-[60vh] min-h-72",
  ...mapProps
}: LazyReportMapProps) {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className={`overflow-hidden rounded-2xl border border-hairline bg-surface ${fallbackClassName}`}
        >
          <span className="sr-only">Carregando mapa…</span>
          <div aria-hidden="true" className="h-full w-full animate-pulse bg-skeleton" />
        </div>
      }
    >
      <ReportMapChunk {...mapProps} />
    </Suspense>
  );
}
