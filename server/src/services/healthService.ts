import { AppError } from "../errors/AppError.js";
import { getPostgisVersion } from "../repositories/healthRepository.js";

export type HealthStatus = {
  status: "ok";
  postgis: string;
};

export async function checkHealth(): Promise<HealthStatus> {
  try {
    const postgis = await getPostgisVersion();
    return { status: "ok", postgis };
  } catch (error) {
    console.error(error);
    throw new AppError(503, "DB_UNAVAILABLE", "Não foi possível conectar ao banco de dados.");
  }
}
