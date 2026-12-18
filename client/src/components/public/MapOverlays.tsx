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
  onLocate: () => void;
  locating: boolean;
  locateError: string | null;
};

const SECONDARY_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-border-control bg-surface px-5 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised";
const PRIMARY_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control bg-primary px-4 py-2.5 font-display text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover";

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

function LocateIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`size-5 ${spinning ? "animate-spin" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {spinning ? (
        <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      ) : (
        <path d="M21 3 3.8 10.2l7.1 2.9 2.9 7.1L21 3Z" />
      )}
    </svg>
  );
}

// All visual states drawn on top of the map: the geolocation button, the list
// link that is always available, the loading cover, refresh pill, API error,
// empty viewport and broken basemap. Pure presentation, so the map component
// stays about markers.
export function MapOverlays({
  status,
  reportCount,
  error,
  tilesBroken,
  onRetry,
  onRetryTiles,
  onShowList,
  onLocate,
  locating,
  locateError,
}: MapOverlaysProps) {
  return (
    <>
      {/* 44px touch target, top-left like the reference design. */}
      <button
        type="button"
        onClick={onLocate}
        disabled={locating}
        aria-label={locating ? "Localizando…" : "Usar minha localização"}
        title="Usar minha localização"
        className="absolute top-2 left-2 z-[1000] inline-flex size-11 items-center justify-center rounded-control border border-border-control bg-surface text-foreground shadow-card transition-colors hover:bg-surface-raised disabled:opacity-70"
      >
        <LocateIcon spinning={locating} />
      </button>

      {onShowList && (
        <button
          type="button"
          onClick={onShowList}
          className="absolute top-2 right-2 z-[1000] inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3 font-display text-sm font-semibold text-foreground shadow-card transition-colors hover:bg-surface-raised"
        >
          <span className="inline-flex items-center gap-1.5">
            <ListIcon />
            Ver em lista
          </span>
        </button>
      )}

      {locateError && (
        <p
          role="alert"
          className="absolute inset-x-2 bottom-7 z-[1000] rounded-control border border-danger/40 bg-danger-bg px-3 py-2 text-center text-sm font-medium text-danger shadow-card"
        >
          {locateError}
        </p>
      )}

      {status === "loading" && reportCount === 0 && (
        <div
          role="status"
          className="absolute inset-0 z-[1000] flex items-center justify-center bg-canvas/85"
        >
          <span className="sr-only">Carregando reportes no mapa…</span>
          <div aria-hidden="true" className="h-full w-full animate-pulse bg-skeleton/70" />
        </div>
      )}

      {status === "loading" && reportCount > 0 && (
        <p
          role="status"
          className="absolute top-16 right-2 z-[1000] rounded-control border border-border bg-surface px-3 py-1.5 font-display text-xs font-semibold text-muted shadow-card"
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
          className="absolute inset-x-2 bottom-8 z-[1000] rounded-hero border border-sev-med-fg/40 bg-sev-med-bg p-4 text-center"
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
