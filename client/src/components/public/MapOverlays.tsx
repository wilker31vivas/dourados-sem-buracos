import { EmptyState } from "../feedback/EmptyState.tsx";
import { ErrorState } from "../feedback/ErrorState.tsx";
import type { MapReportsStatus } from "../../hooks/useReportsByBounds.ts";

type MapOverlaysProps = {
  status: MapReportsStatus;
  reportCount: number;
  error: string | null;
  tilesBroken: boolean;
  onRetry: () => void;
  onRetryTiles: () => void;
  onShowList?: () => void;
};

const SECONDARY_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-control bg-surface px-5 py-2.5 font-display text-sm font-semibold text-ink transition-colors hover:bg-paper";
const PRIMARY_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 font-display text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong";

function ListIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M8.5 6h12M8.5 12h12M8.5 18h12" />
    </svg>
  );
}

// All visual states drawn on top of the map: the list link that is always
// available, the loading cover, refresh pill, API error, empty viewport and
// broken basemap. Pure presentation, so the map component stays about markers.
export function MapOverlays({
  status,
  reportCount,
  error,
  tilesBroken,
  onRetry,
  onRetryTiles,
  onShowList,
}: MapOverlaysProps) {
  return (
    <>
      {onShowList && (
        <button
          type="button"
          onClick={onShowList}
          className="absolute top-2 right-2 z-[1000] inline-flex min-h-11 items-center rounded-lg border border-control bg-surface px-3 font-display text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-paper"
        >
          <span className="inline-flex items-center gap-1.5">
            <ListIcon />
            Ver em lista
          </span>
        </button>
      )}

      {status === "loading" && reportCount === 0 && (
        <div
          role="status"
          className="absolute inset-0 z-[1000] flex items-center justify-center bg-paper/85"
        >
          <span className="sr-only">Carregando reportes no mapa…</span>
          <div aria-hidden="true" className="h-full w-full animate-pulse bg-skeleton/70" />
        </div>
      )}

      {status === "loading" && reportCount > 0 && (
        <p
          role="status"
          className="absolute top-16 right-2 z-[1000] rounded-lg border border-hairline bg-surface px-3 py-1.5 font-display text-xs font-semibold text-ink-muted shadow-sm"
        >
          Atualizando…
        </p>
      )}

      {status === "error" && error && (
        <div className="absolute inset-x-2 top-2 z-[1000]">
          <ErrorState message={error} onRetry={onRetry} />
        </div>
      )}

      {status === "ok" && reportCount === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center p-4">
          <div className="pointer-events-auto max-w-xs">
            <EmptyState
              title="Nenhum reporte nesta área"
              description="Mova o mapa ou amplie para ver outros pontos."
              action={
                onShowList && (
                  <button type="button" onClick={onShowList} className={SECONDARY_BUTTON}>
                    Ver em lista
                  </button>
                )
              }
            />
          </div>
        </div>
      )}

      {tilesBroken && (
        /* Amber doubles as the warning pair here: same fg/bg as severity
           "medium", so the palette stays at one warning colour. */
        <div
          role="alert"
          className="absolute inset-x-2 bottom-8 z-[1000] rounded-2xl border border-sev-med-fg/40 bg-sev-med-bg p-4 text-center"
        >
          <p className="font-display text-sm font-semibold text-sev-med-fg">
            Não foi possível carregar o mapa. Verifique sua conexão.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onRetryTiles} className={PRIMARY_BUTTON}>
              Tentar de novo
            </button>
            {onShowList && (
              <button type="button" onClick={onShowList} className={SECONDARY_BUTTON}>
                Ver em lista
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
