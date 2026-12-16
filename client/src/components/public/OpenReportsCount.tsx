import type { OpenCountStatus } from "../../hooks/useOpenReportsCount.ts";

type OpenReportsCountProps = {
  count: number | null;
  status: OpenCountStatus;
};

// Shows how many problems are still waiting on the city. Three designed
// states: a skeleton while loading, the number when known, and nothing at all
// on failure — a wrong or placeholder number would undermine the whole point.
// The figure sits in an inverted block with tabular numbers so it reads as
// the headline metric of the screen.
export function OpenReportsCount({ count, status }: OpenReportsCountProps) {
  if (status === "error") {
    return null;
  }

  if (status === "loading" || count === null) {
    return (
      <p role="status" className="inline-flex items-center">
        <span className="sr-only">Carregando total de problemas em aberto…</span>
        <span
          aria-hidden="true"
          className="block h-11 w-56 animate-pulse rounded-lg bg-skeleton"
        />
      </p>
    );
  }

  if (count === 0) {
    return (
      <p className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg bg-strong px-4 py-2 font-display text-sm font-semibold text-on-strong sm:self-auto">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M12 4 4 20h16Z" strokeLinejoin="round" />
          <path d="M8 14h8" strokeLinecap="round" />
        </svg>
        Nenhum problema em aberto
      </p>
    );
  }

  return (
    <p className="inline-flex min-h-11 items-center gap-2.5 self-start rounded-lg bg-strong px-4 py-2 font-display text-sm font-semibold text-on-strong sm:self-auto">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M12 4 4 20h16Z" strokeLinejoin="round" />
        <path d="M8 14h8" strokeLinecap="round" />
      </svg>
      <span className="text-xl font-bold tabular-nums">{count}</span>
      <span>{count === 1 ? "problema em aberto" : "problemas em aberto"}</span>
    </p>
  );
}
