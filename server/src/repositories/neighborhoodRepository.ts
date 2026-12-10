import { pool } from "../db/pool.js";

export async function listNeighborhoodNames(): Promise<string[]> {
  const result = await pool.query<{ name: string }>(
    "SELECT name FROM neighborhoods ORDER BY name ASC",
  );
  return result.rows.map((row) => row.name);
}

export async function neighborhoodExists(name: string): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    "SELECT EXISTS (SELECT 1 FROM neighborhoods WHERE name = $1) AS exists",
    [name],
  );
  return result.rows[0]?.exists === true;
}
