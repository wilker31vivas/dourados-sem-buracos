// Single entry point for the API: base URL, the standard error envelope and
// one GET helper. Every service module goes through here so a failed request
// always surfaces as the same ApiError, no matter which screen started it.

export const API_URL = import.meta.env.VITE_API_URL ?? "";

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

type GetJsonOptions = {
  // Lets callers cancel in-flight requests (component unmount, filter change).
  signal?: AbortSignal;
  // pt-BR message used when the server does not provide one.
  fallbackMessage?: string;
};

const DEFAULT_FALLBACK = "Não foi possível carregar os dados. Tente novamente.";

export async function getJson<T>(path: string, options: GetJsonOptions = {}): Promise<T> {
  const { signal, fallbackMessage = DEFAULT_FALLBACK } = options;
  const response = await fetch(`${API_URL}${path}`, { signal });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(body?.error.code ?? "UNKNOWN_ERROR", body?.error.message ?? fallbackMessage);
  }
  return (await response.json()) as T;
}

// User-facing pt-BR message for anything thrown by a service. Non-API failures
// (offline, DNS, timeout) have no server message, so they get the fallback.
export function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
