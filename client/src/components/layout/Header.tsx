import { Link } from "react-router-dom";
import { ThemeToggle } from "../ThemeToggle.tsx";
import { Logo } from "./Logo.tsx";

// Shared public header: logo + wordmark ("Buracos" in the primary colour) and
// the light/dark toggle. Sticky with a translucent canvas background so it
// stays readable over the hero image and over scrolled content.
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/95 supports-[backdrop-filter]:bg-canvas/80 supports-[backdrop-filter]:backdrop-blur-md">
      <div className="mx-auto flex min-h-16 w-full max-w-page items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2.5 rounded-control font-display text-base leading-[1.05] font-bold tracking-tight text-foreground sm:gap-3 sm:text-xl"
        >
          <Logo className="size-9 shrink-0 sm:size-10" />
          <span className="flex flex-col">
            <span>Dourados</span>
            <span>
              Sem <span className="text-primary">Buracos</span>
            </span>
          </span>
        </Link>

        <ThemeToggle />
      </div>
    </header>
  );
}
