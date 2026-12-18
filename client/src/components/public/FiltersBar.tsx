import type { NeighborhoodsStatus } from "../../hooks/useNeighborhoods.ts";
import type { PublicReportStatus, Severity } from "../../services/reports.ts";

// Filter state shared by the map and the list. Empty string means "all".
export type FiltersValue = {
  neighborhood: string;
  severity: Severity | "";
  status: PublicReportStatus | "";
};

export const EMPTY_FILTERS: FiltersValue = { neighborhood: "", severity: "", status: "" };

export function hasActiveFilters(value: FiltersValue): boolean {
  return value.neighborhood !== "" || value.severity !== "" || value.status !== "";
}

// Serializes the active filters for /lista links ("?neighborhood=Centro&...").
export function toFiltersQuery(value: FiltersValue): string {
  const params = new URLSearchParams();
  if (value.neighborhood !== "") params.set("neighborhood", value.neighborhood);
  if (value.severity !== "") params.set("severity", value.severity);
  if (value.status !== "") params.set("status", value.status);
  const query = params.toString();
  return query ? `?${query}` : "";
}

const SEVERITIES: Severity[] = ["low", "medium", "high"];
const STATUSES: PublicReportStatus[] = ["open", "resolved"];

// Reads and validates filters from a URL query string; unknown values are
// ignored so a hand-edited URL never sends invalid params to the API.
export function filtersFromSearchParams(params: URLSearchParams): FiltersValue {
  const rawSeverity = params.get("severity");
  const rawStatus = params.get("status");
  const neighborhood = (params.get("neighborhood") ?? "").trim().slice(0, 100);
  return {
    neighborhood,
    severity: SEVERITIES.includes(rawSeverity as Severity) ? (rawSeverity as Severity) : "",
    status: STATUSES.includes(rawStatus as PublicReportStatus)
      ? (rawStatus as PublicReportStatus)
      : "",
  };
}

type FiltersBarProps = {
  neighborhoods: string[];
  neighborhoodsStatus: NeighborhoodsStatus;
  neighborhoodsError: string | null;
  onRetryNeighborhoods: () => void;
  value: FiltersValue;
  onChange: (value: FiltersValue) => void;
};

// Height is fixed at 44px (min-h-11) so every control meets the minimum
// touch target on mobile; focus rings come from the global :focus-visible.
// Three columns even on mobile (like the reference design): the select uses
// min-w-0 so long option labels truncate instead of overflowing the card.
const SELECT_CLASS =
  "w-full min-w-0 min-h-11 rounded-control border border-border-control bg-canvas px-2.5 py-2.5 font-display text-base text-foreground transition-colors hover:border-muted focus:border-primary sm:px-3 sm:text-sm";

const LABEL_CLASS = "font-display text-xs font-semibold text-foreground sm:text-sm";

const SECONDARY_BUTTON_CLASS =
  "inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3 font-display text-xs font-semibold text-foreground transition-colors hover:bg-surface-raised";

export function FiltersBar({
  neighborhoods,
  neighborhoodsStatus,
  neighborhoodsError,
  onRetryNeighborhoods,
  value,
  onChange,
}: FiltersBarProps) {
  return (
    <section
      aria-label="Filtros"
      className="rounded-card border border-border bg-surface p-3 shadow-card sm:p-4"
    >
      <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="min-w-0">
          <label htmlFor="filter-neighborhood" className={LABEL_CLASS}>
            Bairro
          </label>
          <select
            id="filter-neighborhood"
            value={value.neighborhood}
            onChange={(event) => onChange({ ...value, neighborhood: event.target.value })}
            disabled={neighborhoodsStatus !== "ok"}
            title={value.neighborhood || undefined}
            className={`mt-1.5 ${SELECT_CLASS}`}
          >
            <option value="">
              {neighborhoodsStatus === "loading" ? "Carregando…" : "Todos"}
            </option>
            {neighborhoods.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-severity" className={LABEL_CLASS}>
            Gravidade
          </label>
          <select
            id="filter-severity"
            value={value.severity}
            onChange={(event) =>
              onChange({ ...value, severity: event.target.value as Severity | "" })
            }
            className={`mt-1.5 ${SELECT_CLASS}`}
          >
            <option value="">Todas</option>
            <option value="low">Leve</option>
            <option value="medium">Moderado</option>
            <option value="high">Grave</option>
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-status" className={LABEL_CLASS}>
            Situação
          </label>
          <select
            id="filter-status"
            value={value.status}
            onChange={(event) =>
              onChange({ ...value, status: event.target.value as PublicReportStatus | "" })
            }
            className={`mt-1.5 ${SELECT_CLASS}`}
          >
            <option value="">Todas</option>
            <option value="open">Em aberto</option>
            <option value="resolved">Resolvido</option>
          </select>
        </div>
      </div>

      {neighborhoodsStatus === "error" && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-danger" role="alert">
            {neighborhoodsError}
          </p>
          <button type="button" onClick={onRetryNeighborhoods} className={SECONDARY_BUTTON_CLASS}>
            Tentar novamente
          </button>
        </div>
      )}

      {hasActiveFilters(value) && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="mt-1 inline-flex min-h-11 items-center px-1 font-display text-sm font-semibold text-primary underline"
        >
          Limpar filtros
        </button>
      )}
    </section>
  );
}
