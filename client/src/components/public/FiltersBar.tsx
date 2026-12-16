import type { NeighborhoodsStatus } from "../../hooks/useNeighborhoods.ts";
import type { PublicReportStatus, Severity } from "../../services/reports.ts";

// Filter state shared by the map and the list. Empty string means "all".
export type FiltersValue = {
  neighborhood: string;
  severity: Severity | "";
  status: PublicReportStatus | "";
};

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
const SELECT_CLASS =
  "w-full min-h-11 rounded-lg border border-control bg-surface px-3 py-2.5 font-display text-sm text-ink transition-colors hover:border-ink-muted focus:border-brand";

const LABEL_CLASS = "font-display text-xs font-semibold text-ink-muted";

const SECONDARY_BUTTON_CLASS =
  "inline-flex min-h-11 items-center rounded-lg border border-control bg-surface px-3 font-display text-xs font-semibold text-ink transition-colors hover:bg-paper";

export function FiltersBar({
  neighborhoods,
  neighborhoodsStatus,
  neighborhoodsError,
  onRetryNeighborhoods,
  value,
  onChange,
}: FiltersBarProps) {
  const isFiltered = value.neighborhood !== "" || value.severity !== "" || value.status !== "";

  return (
    <section
      aria-label="Filtros"
      className="mb-4 rounded-2xl border border-hairline bg-surface p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="filter-neighborhood" className={LABEL_CLASS}>
            Bairro
          </label>
          <select
            id="filter-neighborhood"
            value={value.neighborhood}
            onChange={(event) => onChange({ ...value, neighborhood: event.target.value })}
            disabled={neighborhoodsStatus !== "ok"}
            className={`mt-1.5 ${SELECT_CLASS}`}
          >
            <option value="">
              {neighborhoodsStatus === "loading" ? "Carregando bairros…" : "Todos os bairros"}
            </option>
            {neighborhoods.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {neighborhoodsStatus === "error" && (
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-danger" role="alert">
                {neighborhoodsError}
              </p>
              <button type="button" onClick={onRetryNeighborhoods} className={SECONDARY_BUTTON_CLASS}>
                Tentar novamente
              </button>
            </div>
          )}
        </div>

        <div>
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

        <div>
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

      {isFiltered && (
        <button
          type="button"
          onClick={() => onChange({ neighborhood: "", severity: "", status: "" })}
          className="mt-1 inline-flex min-h-11 items-center px-1 font-display text-sm font-semibold text-brand underline"
        >
          Limpar filtros
        </button>
      )}
    </section>
  );
}
