import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  // Exactly one action: a link or a button, decided by the caller.
  action?: ReactNode;
};

// Empty results are not an error: they explain why and offer one next step,
// instead of leaving a blank area or two overlapping messages. Same paper and
// hairline language as the cards, with a primary icon so it reads as a designed
// state rather than a blank box.
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-border bg-surface p-6 text-center shadow-card">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mx-auto size-7 text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m16.5 16.5 4 4" />
      </svg>
      <p className="mt-2 font-display text-base font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
