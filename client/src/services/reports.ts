const API_URL = import.meta.env.VITE_API_URL;

export type ApiErrorBody = {
  error: { code: string; message: string };
};

export class ApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export type CreateReportPayload = {
  address_text: string;
  neighborhood: string;
  severity: "low" | "medium" | "high";
  lat: number;
  lng: number;
  description?: string;
  turnstile_token: string;
  photos: File[];
};

export type CreatedReport = { id: string };

export type CreateSuggestionPayload = {
  comment?: string;
  photo?: File;
};

export type CreatedSuggestion = { id: string };

export type Severity = "low" | "medium" | "high";
export type PublicReportStatus = "open" | "resolved";

export type PublicReportFilters = {
  neighborhood?: string;
  severity?: Severity;
  status?: PublicReportStatus;
  bbox?: string;
  page?: number;
  limit?: number;
};

export type PublicReportPhoto = {
  url: string;
};

// Mirrors the backend's public DTO: no reporter_contact, no rejection_reason.
export type PublicReport = {
  id: string;
  address_text: string;
  neighborhood: string;
  severity: Severity;
  status: PublicReportStatus;
  description: string | null;
  reporter_name: string | null;
  created_at: string;
  approved_at: string | null;
  resolved_at: string | null;
  lat: number;
  lng: number;
  photos: PublicReportPhoto[];
  days_open: number | null;
};

export type PublicReportsPage = {
  reports: PublicReport[];
  total: number;
  page: number;
  limit: number;
  pages: number;
};

// Shared GET helper for the public API: parses the standard error envelope
// and rethrows it as ApiError, like the admin service does.
async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      body?.error.code ?? "UNKNOWN_ERROR",
      body?.error.message ?? "Não foi possível carregar os reportes. Tente novamente.",
    );
  }
  return (await response.json()) as T;
}

export async function listPublicReports(
  filters: PublicReportFilters = {},
): Promise<PublicReportsPage> {
  const params = new URLSearchParams();
  if (filters.neighborhood) params.set("neighborhood", filters.neighborhood);
  if (filters.severity) params.set("severity", filters.severity);
  if (filters.status) params.set("status", filters.status);
  if (filters.bbox) params.set("bbox", filters.bbox);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));

  const query = params.toString();
  return getJson<PublicReportsPage>(`/api/reports${query ? `?${query}` : ""}`);
}

export async function getPublicReport(id: string): Promise<PublicReport> {
  const { report } = await getJson<{ report: PublicReport }>(
    `/api/reports/${encodeURIComponent(id)}`,
  );
  return report;
}

// Shared POST helper for multipart endpoints: parses the standard error
// envelope and rethrows it as ApiError, like the GET helper above.
async function postFormData<T>(path: string, formData: FormData, fallback: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      body?.error.code ?? "UNKNOWN_ERROR",
      body?.error.message ?? fallback,
    );
  }

  return (await response.json()) as T;
}

// Sends the report as multipart/form-data. The backend is the source of truth
// for validation; on failure we surface its pt-BR message.
export async function createReport(payload: CreateReportPayload): Promise<CreatedReport> {
  const formData = new FormData();
  formData.append("address_text", payload.address_text);
  formData.append("neighborhood", payload.neighborhood);
  formData.append("severity", payload.severity);
  formData.append("lat", String(payload.lat));
  formData.append("lng", String(payload.lng));
  if (payload.description) {
    formData.append("description", payload.description);
  }
  formData.append("turnstile_token", payload.turnstile_token);
  for (const photo of payload.photos) {
    formData.append("photos", photo);
  }

  return postFormData<CreatedReport>(
    "/api/reports",
    formData,
    "Não foi possível enviar o reporte. Tente novamente.",
  );
}

// "Acho que já consertaram": comment and/or one optional photo (already
// compressed and re-encoded by the form, so EXIF is gone before upload).
export async function createResolutionSuggestion(
  reportId: string,
  payload: CreateSuggestionPayload,
): Promise<CreatedSuggestion> {
  const formData = new FormData();
  if (payload.comment) {
    formData.append("comment", payload.comment);
  }
  if (payload.photo) {
    formData.append("photo", payload.photo);
  }

  return postFormData<CreatedSuggestion>(
    `/api/reports/${encodeURIComponent(reportId)}/resolution-suggestions`,
    formData,
    "Não foi possível enviar a sugestão. Tente novamente.",
  );
}
