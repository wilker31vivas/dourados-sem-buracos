import { BrowserRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.tsx";
import AdminLoginPage from "./pages/AdminLoginPage.tsx";
import AdminQueuePage from "./pages/AdminQueuePage.tsx";
import PublicReportsPage from "./pages/PublicReportsPage.tsx";
import ReportCreatePage from "./pages/ReportCreatePage.tsx";
import ReportDetailPage from "./pages/ReportDetailPage.tsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicReportsPage />} />
        <Route path="/reportes/:id" element={<ReportDetailPage />} />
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
