const API_URL = import.meta.env.VITE_API_URL;

export async function getNeighborhoods(): Promise<string[]> {
  const response = await fetch(`${API_URL}/api/neighborhoods`);
  if (!response.ok) {
    throw new Error(`Neighborhoods request failed with status ${response.status}`);
  }
  const body = (await response.json()) as { neighborhoods: string[] };
  return body.neighborhoods;
}
