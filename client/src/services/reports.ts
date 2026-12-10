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

  const response = await fetch(`${API_URL}/api/reports`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      body?.error.code ?? "UNKNOWN_ERROR",
      body?.error.message ?? "Não foi possível enviar o reporte. Tente novamente.",
    );
  }

  return (await response.json()) as CreatedReport;
}
