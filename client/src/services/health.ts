export type HealthResponse = {
  status: "ok";
  postgis: string;
};

export async function getHealth(apiUrl: string): Promise<HealthResponse> {
  const response = await fetch(`${apiUrl}/api/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return (await response.json()) as HealthResponse;
}
