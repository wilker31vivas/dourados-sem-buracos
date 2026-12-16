import { getJson } from "./api.ts";

export type HealthResponse = {
  status: "ok";
  postgis: string;
};

// The footer indicator only cares that the API answers; the message is
// replaced by the caller's own pt-BR text, so the fallback stays technical.
export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return getJson<HealthResponse>("/api/health", {
    signal,
    fallbackMessage: "Serviço indisponível.",
  });
}
