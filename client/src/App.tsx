import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.tsx";
import AdminLoginPage from "./pages/AdminLoginPage.tsx";
import AdminQueuePage from "./pages/AdminQueuePage.tsx";
import ReportCreatePage from "./pages/ReportCreatePage.tsx";
import { getHealth } from "./services/health.ts";

type ApiState =
  | { kind: "loading" }
  | { kind: "ok"; postgis: string }
  | { kind: "error"; message: string };

function HomePage() {
  const [state, setState] = useState<ApiState>({ kind: "loading" });

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL;
    // Empty string means same-origin: Vite's dev proxy forwards /api to the
    // backend (see vite.config.ts). Only a missing variable is a config error.
    if (apiUrl === undefined) {
      setState({ kind: "error", message: "A URL da API não está configurada." });
      return;
    }

    let cancelled = false;

    getHealth(apiUrl)
      .then((health) => {
        if (!cancelled) {
          setState({ kind: "ok", postgis: health.postgis });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ kind: "error", message: "API indisponível." });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <p className="text-sm font-medium tracking-wide text-neutral-500 uppercase">Dourados, MS</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900">Ruas de Dourados</h1>
      <p className="mt-3 text-lg text-neutral-700">Registro público de buracos e danos nas ruas.</p>
      <p className="mt-8 text-base text-neutral-900" role="status">
        {state.kind === "loading" && "Verificando a API…"}
        {state.kind === "ok" && `API disponível. PostGIS ${state.postgis}.`}
        {state.kind === "error" && state.message}
      </p>
      <Link
        to="/reportar"
        className="mt-8 inline-block rounded-lg bg-neutral-900 px-4 py-4 text-center font-semibold text-white"
      >
        🕳️ Reportar um buraco
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/reportar" element={<ReportCreatePage />} />
        <Route path="/admin" element={<AdminLoginPage />} />
        <Route
          path="/admin/painel"
          element={
            <ProtectedRoute>
              <AdminQueuePage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
