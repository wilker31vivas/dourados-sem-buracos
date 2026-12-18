import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle.tsx";
import { Logo } from "../components/layout/Logo.tsx";
import { ApiError, getMe, login } from "../services/admin.ts";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already has a valid session? Skip the form and go straight to the queue.
  useEffect(() => {
    let cancelled = false;

    getMe()
      .then(() => {
        if (!cancelled) navigate("/admin/painel", { replace: true });
      })
      .catch(() => {
        // Not logged in (or API down): stay on the form and let it answer.
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Informe o e-mail e a senha.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/admin/painel", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível entrar. Verifique sua conexão e tente novamente.",
      );
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2.5 rounded-control font-display text-base leading-[1.05] font-bold tracking-tight text-foreground sm:text-lg"
        >
          <Logo className="size-9 shrink-0" />
          <span className="flex flex-col">
            <span>Dourados</span>
            <span>
              Sem <span className="text-primary">Buracos</span>
            </span>
          </span>
        </Link>
        <ThemeToggle />
      </div>

      <section className="rounded-hero border border-border bg-surface p-6 shadow-card sm:p-8">
        <p className="text-xs font-semibold tracking-widest text-muted uppercase">Dourados, MS</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground">
          Moderação
        </h1>
        <p className="mt-2 text-sm text-muted">Área restrita aos administradores.</p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-display text-sm font-semibold text-foreground">E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="min-h-12 rounded-control border border-border-control bg-canvas px-3 py-3 text-base text-foreground transition-colors placeholder:text-muted focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-display text-sm font-semibold text-foreground">Senha</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              className="min-h-12 rounded-control border border-border-control bg-canvas px-3 py-3 text-base text-foreground transition-colors placeholder:text-muted focus:border-primary"
            />
          </label>

          {error && (
            <p
              className="rounded-control border border-danger/40 bg-danger-bg px-3 py-2.5 font-display text-sm font-semibold text-danger"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 rounded-control bg-primary px-4 py-3 font-display font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </section>

      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center justify-center font-display text-sm font-semibold text-muted underline underline-offset-4"
      >
        Voltar ao início
      </Link>
    </main>
  );
}
