import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.tsx";
import { PublicLayout } from "./components/layout/PublicLayout.tsx";
import PublicReportsPage from "./pages/PublicReportsPage.tsx";

// The landing screen is the only eager route. Everything else — and with it
// Leaflet's pin picker and the whole moderation panel — is downloaded only
// when someone actually navigates there, which keeps the first paint small
// on a slow connection.
const ReportsListPage = lazy(() => import("./pages/ReportsListPage.tsx"));
const ReportCreatePage = lazy(() => import("./pages/ReportCreatePage.tsx"));
const ReportDetailPage = lazy(() => import("./pages/ReportDetailPage.tsx"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage.tsx"));
const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage.tsx"));
const AdminQueuePage = lazy(() => import("./pages/AdminQueuePage.tsx"));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <main className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-5">
            <p className="text-muted" role="status">
              Carregando…
            </p>
          </main>
        }
      >
        <Routes>
          {/* Public screens share the layout with the footer. Admin screens
              stay outside it so the moderation panel never shows the footer. */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<PublicReportsPage />} />
            <Route path="/lista" element={<ReportsListPage />} />
            <Route path="/reportes/:id" element={<ReportDetailPage />} />
            <Route path="/reportar" element={<ReportCreatePage />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
          </Route>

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
      </Suspense>
    </BrowserRouter>
  );
}
