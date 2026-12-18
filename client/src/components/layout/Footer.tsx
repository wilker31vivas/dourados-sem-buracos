import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SITE, hasValidRepoUrl, isHttpUrl } from "../../config/site.ts";

// Shared footer vocabulary: small muted text, underlined links, 44px touch
// height and the global :focus-visible ring. Links wrap instead of causing
// horizontal scroll on narrow screens.
const LINK_CLASS =
  "inline-flex min-h-11 items-center underline underline-offset-2 transition-colors hover:text-foreground";

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="ml-1 size-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M5 11 11 5M6.5 5H11v4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  const repoIsUrl = hasValidRepoUrl();

  return (
    <footer className="border-t border-border text-xs text-muted">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-5">
        <p>Iniciativa cidadã independente, sem vínculo com a Prefeitura de Dourados.</p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-6">
          <nav
            aria-label="Links do rodapé"
            className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5"
          >
            <Link to="/privacidade" className={LINK_CLASS}>
              Política de Privacidade
            </Link>

            {SITE.contactEmail && (
              <a href={`mailto:${SITE.contactEmail}`} className={LINK_CLASS}>
                Contato: {SITE.contactEmail}
              </a>
            )}

            {repoIsUrl && <ExternalLink href={SITE.repoUrl}>Código-fonte</ExternalLink>}

            {isHttpUrl(SITE.githubProfile) && (
              <ExternalLink href={SITE.githubProfile}>Desenvolvido por Wilker Vivas</ExternalLink>
            )}
          </nav>

          <p className="pb-2 sm:pb-0">
            © {year} {SITE.name}
            {repoIsUrl && SITE.license && <> · Licença {SITE.license}</>}
          </p>
        </div>
      </div>
    </footer>
  );
}
