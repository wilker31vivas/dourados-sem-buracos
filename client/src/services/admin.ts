import { ApiError, type ApiErrorBody } from "./reports.ts";

// Re-exported so admin UI code only imports from this module.
export { ApiError };

const API_URL = import.meta.env.VITE_API_URL;

export type Admin = {
  id: string;
  email: string;
};

export type Severity = "low" | "medium" | "high";
export type ReportStatus = "pending" | "open" | "resolved" | "rejected" | "duplicate";

export type AdminPhoto = {
  url: string;
  kind: string;
};

// Mirrors the backend's admin list shape: everything except reporter_contact,
// which only the detail endpoint may return.
export type AdminReportSummary = {
  id: string;
  address_text: string;
  neighborhood: string;
  severity: Severity;
  status: ReportStatus;
  description: string | null;
  reporter_name: string | null;
  created_at: string;
  approved_at: string | null;
  resolved_at: string | null;
  rejection_reason: string | null;
  duplicate_of: string | null;
  lat: number;
  lng: number;
  photos: AdminPhoto[];
};

export type AdminReportDetail = AdminReportSummary & {
  reporter_contact: string | null;
};

export type AdminNearbyReport = AdminReportSummary & {
  distance_meters: number;
};

// Shared fetch wrapper for the admin API: sends the session cookie, parses
// the standard error envelope and rethrows it as ApiError.
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      body?.error.code ?? "UNKNOWN_ERROR",
      body?.error.message ?? "Não foi possível completar a operação. Tente novamente.",
    );
  }

  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<Admin> {
  const { admin } = await request<{ admin: Admin }>("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return admin;
}

export async function logout(): Promise<void> {
  await request<{ ok: boolean }>("/api/admin/logout", { method: "POST" });
}

export async function getMe(): Promise<Admin> {
  const { admin } = await request<{ admin: Admin }>("/api/admin/me");
  return admin;
}

export async function listAdminReports(
  status: ReportStatus = "pending",
): Promise<AdminReportSummary[]> {
  const { reports } = await request<{ reports: AdminReportSummary[] }>(
    `/api/admin/reports?status=${status}`,
  );
  return reports;
}

export async function getAdminReport(id: string): Promise<AdminReportDetail> {
  const { report } = await request<{ report: AdminReportDetail }>(
    `/api/admin/reports/${id}`,
  );
  return report;
}

export async function getNearbyReports(id: string): Promise<AdminNearbyReport[]> {
  const { reports } = await request<{ reports: AdminNearbyReport[] }>(
    `/api/admin/reports/${id}/nearby`,
  );
  return reports;
}

export async function approveReport(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/admin/reports/${id}/approve`, { method: "PATCH" });
}

export async function rejectReport(id: string, reason: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/admin/reports/${id}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}

export async function markDuplicateReport(id: string, duplicateOf: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/admin/reports/${id}/duplicate`, {
    method: "PATCH",
    body: JSON.stringify({ duplicate_of: duplicateOf }),
  });
}

export async function resolveReport(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/admin/reports/${id}/resolve`, { method: "PATCH" });
}

export type SuggestionStatus = "pending" | "accepted" | "dismissed";

// Admin list row: the suggestion plus enough report context to act on it.
export type ResolutionSuggestion = {
  id: string;
  report_id: string;
  comment: string | null;
  photo_url: string | null;
  status: SuggestionStatus;
  created_at: string;
  address_text: string;
  neighborhood: string;
  severity: Severity;
  report_status: ReportStatus;
};

export async function listResolutionSuggestions(
  status: SuggestionStatus = "pending",
): Promise<ResolutionSuggestion[]> {
  const { suggestions } = await request<{ suggestions: ResolutionSuggestion[] }>(
    `/api/admin/resolution-suggestions?status=${status}`,
  );
  return suggestions;
}

// Accepting resolves the report server-side (one transaction).
export async function acceptSuggestion(id: string): Promise<void> {
  await request<{ ok: boolean }>(
    `/api/admin/resolution-suggestions/${encodeURIComponent(id)}/accept`,
    { method: "PATCH" },
  );
}

export async function dismissSuggestion(id: string): Promise<void> {
  await request<{ ok: boolean }>(
    `/api/admin/resolution-suggestions/${encodeURIComponent(id)}/dismiss`,
    { method: "PATCH" },
  );
}
