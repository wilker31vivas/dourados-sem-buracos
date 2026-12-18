// Simple inline traffic-cone mark (no image request on slow connections).
// Decorative on purpose: the visible brand name next to it is the accessible
// label, so the SVG is hidden from assistive tech.
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 34"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M14.3 4.6C15 2.7 17 2.7 17.7 4.6L24 25.5H8L14.3 4.6Z"
        fill="var(--color-primary)"
        strokeLinejoin="round"
      />
      {/* Reflective bands, clipped to the cone silhouette by geometry. */}
      <path d="M12.4 10h7.2l1.1 4H11.3l1.1-4Z" fill="#FFFFFF" />
      <path d="M10.2 18h11.6l1.1 4H9.1l1.1-4Z" fill="#FFFFFF" />
      <rect x="4" y="25.5" width="24" height="5.5" rx="2.75" fill="var(--color-primary)" />
    </svg>
  );
}
