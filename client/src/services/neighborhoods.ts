import { getJson } from "./api.ts";

export async function getNeighborhoods(signal?: AbortSignal): Promise<string[]> {
  const body = await getJson<{ neighborhoods: string[] }>("/api/neighborhoods", {
    signal,
    fallbackMessage: "Não foi possível carregar os bairros.",
  });
  return body.neighborhoods;
}
