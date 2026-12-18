type ErrorStateProps = {
  message: string;
  // Without a retry action it becomes a plain, non-blocking notice.
  onRetry?: () => void;
  retryLabel?: string;
};

// Centered error card with a retry. The whole card is the alert so screen
// readers announce the message as soon as it replaces the content. The tinted
// danger pair is used instead of the default reds so it stays legible in both
// themes (red-700 on the dark background fails AA).
export function ErrorState({ message, onRetry, retryLabel = "Tentar novamente" }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-card border border-danger/40 bg-danger-bg p-6 text-center"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mx-auto size-7 text-danger"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4 3 20h18Z" />
        <path d="M12 10v4M12 17.2v.1" />
      </svg>
      <p className="mt-2 font-display text-sm font-semibold text-danger">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-5 py-2.5 font-display text-sm font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
