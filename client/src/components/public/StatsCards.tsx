import { usePublicStats } from "../../hooks/usePublicStats.ts";
import { ErrorState } from "../feedback/ErrorState.tsx";

function WarningIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0 sm:size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0 sm:size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0 sm:size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8 12.3 2.7 2.7L16 9.5" />
    </svg>
  );
}

const CARD_CLASS =
  "flex min-h-[6.25rem] flex-col-reverse justify-end gap-2 rounded-card border border-border bg-surface p-3 text-center shadow-card sm:min-h-[7.5rem] sm:p-5";
const LABEL_CLASS = "text-xs leading-snug text-muted sm:text-sm";
const VALUE_CLASS =
  "flex flex-wrap items-center justify-center gap-x-1 font-display text-xl leading-none font-bold text-foreground tabular-nums sm:gap-x-1.5 sm:text-stat";

// City-wide numbers from GET /api/stats. Three designed states: skeletons while
// loading, an ErrorState with retry if the endpoint fails, and the three cards
// when ready. `dl` keeps label/value pairs meaningful for screen readers while
// flex-col-reverse shows the value above its label like the reference design.
export function StatsCards() {
  const { stats, status, error, reload } = usePublicStats();

  return (
    <section aria-labelledby="stats-heading" aria-busy={status === "loading"} className="mt-5">
      <h2 id="stats-heading" className="sr-only">
        Números da cidade
      </h2>

      {status === "loading" && (
        <div role="status">
          <span className="sr-only">Carregando estatísticas…</span>
          <div aria-hidden="true" className="grid grid-cols-3 gap-2 sm:gap-4">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className={CARD_CLASS}>
                <span className="mx-auto h-3 w-2/3 animate-pulse rounded bg-skeleton sm:h-3.5" />
                <span className="mx-auto flex items-center justify-center gap-2">
                  <span className="size-4 animate-pulse rounded-full bg-skeleton sm:size-6" />
                  <span className="h-7 w-14 animate-pulse rounded bg-skeleton sm:h-8 sm:w-16" />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {status === "error" && error && <ErrorState message={error} onRetry={reload} />}

      {status === "ok" && stats && (
        <>
          <dl className="grid grid-cols-3 gap-2 sm:gap-4">
            <div className={CARD_CLASS}>
              <dt className={LABEL_CLASS}>Problemas registrados</dt>
              <dd className={`${VALUE_CLASS} text-primary`}>
                <WarningIcon />
                <span className="text-foreground">{stats.total.toLocaleString("pt-BR")}</span>
              </dd>
            </div>

            <div className={CARD_CLASS}>
              <dt className={LABEL_CLASS}>Tempo médio sem solução</dt>
              <dd className={`${VALUE_CLASS} text-info`}>
                <ClockIcon />
                <span className="text-foreground">{stats.avg_open_days.toLocaleString("pt-BR")}</span>
                <span className="text-xs font-semibold text-foreground sm:text-base">
                  {stats.avg_open_days === 1 ? "dia" : "dias"}
                </span>
              </dd>
            </div>

            <div className={CARD_CLASS}>
              <dt className={LABEL_CLASS}>Resolvidos</dt>
              <dd className={`${VALUE_CLASS} text-success`}>
                <CheckIcon />
                <span className="text-foreground">{stats.resolved.toLocaleString("pt-BR")}</span>
              </dd>
            </div>
          </dl>

          <p className="mt-2 text-center text-xs text-muted sm:text-left">
            Tempo médio calculado sobre os problemas ainda em aberto.
          </p>
        </>
      )}
    </section>
  );
}
