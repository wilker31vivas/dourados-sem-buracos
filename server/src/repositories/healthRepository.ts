import { pool } from "../db/pool.js";

export async function getPostgisVersion(): Promise<string> {
  const result = await pool.query<{ postgis_version: string }>(
    "SELECT PostGIS_Version() AS postgis_version",
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error("PostGIS version query returned no rows");
  }
  return row.postgis_version;
}
