import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <p className="text-xs font-semibold tracking-widest text-ink-muted uppercase">
        Dourados, MS
      </p>
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
        Moderação
      </h1>
      <p className="mt-2 text-ink-muted">Área restrita aos administradores.</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="font-display text-sm font-semibold text-ink">E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            className="min-h-12 rounded-lg border border-control bg-surface px-3 py-3 text-base text-ink transition-colors focus:border-brand"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-display text-sm font-semibold text-ink">Senha</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            className="min-h-12 rounded-lg border border-control bg-surface px-3 py-3 text-base text-ink transition-colors focus:border-brand"
          />
        </label>

        {error && (
          <p className="font-display text-sm font-semibold text-danger" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-12 rounded-lg bg-brand px-4 py-3 font-display font-semibold text-on-brand transition-colors hover:bg-brand-strong disabled:opacity-60"
        >
          {submitting ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <Link
        to="/"
        className="mt-6 text-center font-display text-sm font-semibold text-ink-muted underline"
      >
        Voltar ao início
      </Link>
    </main>
  );
}
