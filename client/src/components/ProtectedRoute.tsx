import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { ApiError, getMe } from "../services/admin.ts";

type CheckState = "checking" | "ok" | "unauthorized" | "error";

// Wraps admin pages: checks the session once before rendering anything, so
// the moderation queue is never shown to an anonymous visitor.
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CheckState>("checking");

  useEffect(() => {
    let cancelled = false;

    getMe()
      .then(() => {
        if (!cancelled) setState("ok");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState(
          error instanceof ApiError && error.code === "UNAUTHORIZED" ? "unauthorized" : "error",
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "checking") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10 sm:px-6">
        <p className="font-display text-muted" role="status">
          Verificando a sessão…
        </p>
      </main>
    );
  }

  if (state === "unauthorized") {
    return <Navigate to="/admin" replace />;
  }

  if (state === "error") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10 sm:px-6">
        <p className="font-display font-semibold text-danger" role="alert">
          Não foi possível verificar a sessão. Verifique se a API está no ar e tente novamente.
        </p>
      </main>
    );
  }

  return <>{children}</>;
}
