import { getJson } from "./api.ts";

// Mirrors GET /api/stats. Only public reports (open + resolved) are counted:
// pending, rejected and duplicate reports never reach these figures.
export type PublicStats = {
  open: number;
  resolved: number;
  total: number;
  // Mean age in whole days of the reports that are still open.
  avg_open_days: number;
};

export async function getPublicStats(signal?: AbortSignal): Promise<PublicStats> {
  return getJson<PublicStats>("/api/stats", {
    signal,
    fallbackMessage: "Não foi possível carregar as estatísticas. Tente novamente.",
  });
}
