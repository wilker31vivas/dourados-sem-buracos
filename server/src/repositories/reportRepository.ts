import { pool } from "../db/pool.js";
import type { CreateReportInput } from "../schemas/report.js";

export type NewReportPhoto = {
  url: string;
  publicId: string;
};

export type CreatedReport = {
  id: string;
};

// Inserts the report (always pending) and its photo rows in one transaction so
// we never store a report without its photos or photos without a report.
export async function insertReportWithPhotos(
  input: CreateReportInput,
  photos: NewReportPhoto[],
): Promise<CreatedReport> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const reportResult = await client.query<{ id: string }>(
      `INSERT INTO reports (address_text, neighborhood, location, severity, status, description)
       VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography, $5, 'pending', $6)
       RETURNING id`,
      [
        input.address_text,
        input.neighborhood,
        input.lng,
        input.lat,
        input.severity,
        input.description?.trim() || null,
      ],
    );

    const reportId = reportResult.rows[0]?.id;
    if (!reportId) {
      throw new Error("Report insert returned no id");
    }

    for (const photo of photos) {
      await client.query(
        `INSERT INTO report_photos (report_id, url, public_id, kind)
         VALUES ($1, $2, $3, 'report')`,
        [reportId, photo.url, photo.publicId],
      );
    }

    await client.query("COMMIT");
    return { id: reportId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
