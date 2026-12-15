import type { PublicReportStatus, Severity } from "../../services/reports.ts";

// Filter state shared by the map and the list. Empty string means "all".
export type FiltersValue = {
  neighborhood: string;
  severity: Severity | "";
  status: PublicReportStatus | "";
};

type FiltersBarProps = {
  neighborhoods: string[];
  neighborhoodsError: string | null;
  value: FiltersValue;
  onChange: (value: FiltersValue) => void;
};

const SELECT_CLASS =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none";

export function FiltersBar({ neighborhoods, neighborhoodsError, value, onChange }: FiltersBarProps) {
  const isFiltered = value.neighborhood !== "" || value.severity !== "" || value.status !== "";

  return (
    <section aria-label="Filtros" className="mb-3 rounded-xl border border-neutral-200 bg-white p-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="filter-neighborhood" className="text-xs font-medium text-neutral-600">
            Bairro
          </label>
          <select
            id="filter-neighborhood"
            value={value.neighborhood}
            onChange={(event) => onChange({ ...value, neighborhood: event.target.value })}
            disabled={neighborhoods.length === 0}
            className={`mt-1 ${SELECT_CLASS}`}
          >
            <option value="">
              {neighborhoodsError ??
                (neighborhoods.length === 0 ? "Carregando bairros…" : "Todos os bairros")}
            </option>
            {neighborhoods.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-severity" className="text-xs font-medium text-neutral-600">
            Gravidade
          </label>
          <select
            id="filter-severity"
            value={value.severity}
            onChange={(event) =>
              onChange({ ...value, severity: event.target.value as Severity | "" })
            }
            className={`mt-1 ${SELECT_CLASS}`}
          >
            <option value="">Todas</option>
            <option value="low">Leve</option>
            <option value="medium">Moderado</option>
            <option value="high">Grave</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-status" className="text-xs font-medium text-neutral-600">
            Situação
          </label>
          <select
            id="filter-status"
            value={value.status}
            onChange={(event) =>
              onChange({ ...value, status: event.target.value as PublicReportStatus | "" })
            }
            className={`mt-1 ${SELECT_CLASS}`}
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
          className="mt-2 text-sm font-medium text-neutral-600 underline"
        >
          Limpar filtros
        </button>
      )}
    </section>
  );
}
