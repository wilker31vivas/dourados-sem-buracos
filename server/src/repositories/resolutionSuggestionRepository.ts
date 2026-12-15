import { pool } from "../db/pool.js";

export type NewSuggestion = {
  id: string;
};

// Pending suggestion joined with its report so the admin list shows enough
// context (where it is, which severity) without a second query per row.
export type SuggestionRow = {
  id: string;
  report_id: string;
  comment: string | null;
  photo_url: string | null;
  status: string;
  created_at: Date;
  address_text: string;
  neighborhood: string;
  severity: string;
  report_status: string;
};

export async function insertResolutionSuggestion(
  reportId: string,
  comment: string | null,
  photoUrl: string | null,
): Promise<NewSuggestion> {
  const result = await pool.query<{ id: string }>(
    `INSERT INTO resolution_suggestions (report_id, comment, photo_url)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [reportId, comment, photoUrl],
  );
  const id = result.rows[0]?.id;
  if (!id) {
    throw new Error("Suggestion insert returned no id");
  }
  return { id };
}

export async function findSuggestionsByStatus(status: string): Promise<SuggestionRow[]> {
  const result = await pool.query<SuggestionRow>(
    `SELECT
       s.id,
       s.report_id,
       s.comment,
       s.photo_url,
       s.status,
       s.created_at,
       r.address_text,
       r.neighborhood,
       r.severity::text AS severity,
       r.status::text AS report_status
     FROM resolution_suggestions s
     JOIN reports r ON r.id = s.report_id
     WHERE s.status = $1
     ORDER BY s.created_at ASC`,
    [status],
  );
  return result.rows;
}

// Outcome of the accept transaction. "report_not_open" means the report was
// resolved (or otherwise left "open") between listing and accepting.
export type AcceptOutcome = "accepted" | "suggestion_not_found" | "suggestion_not_pending" | "report_not_open";

// Suggestion → accepted and report → resolved happen in one transaction: the
// admin action must never leave an accepted suggestion on an unresolved report
// (or vice versa) if the second UPDATE fails.
export async function acceptResolutionSuggestion(id: string): Promise<AcceptOutcome> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const suggestion = await client.query<{ report_id: string }>(
      `UPDATE resolution_suggestions
          SET status = 'accepted'
        WHERE id = $1 AND status = 'pending'
        RETURNING report_id`,
      [id],
    );
    const reportId = suggestion.rows[0]?.report_id;
    if (!reportId) {
      await client.query("ROLLBACK");
      // Distinguish "never existed" from "already handled" after the rollback.
      const existing = await client.query<{ status: string }>(
        "SELECT status FROM resolution_suggestions WHERE id = $1",
        [id],
      );
      if (existing.rows.length === 0) {
        return "suggestion_not_found";
      }
      return "suggestion_not_pending";
    }

    // Guarded on status = 'open': a report resolved in the meantime fails here
    // instead of being resolved twice, and resolved_at is set exactly once.
    const report = await client.query(
      "UPDATE reports SET status = 'resolved', resolved_at = now() WHERE id = $1 AND status = 'open' RETURNING id",
      [reportId],
    );
    if ((report.rowCount ?? 0) === 0) {
      await client.query("ROLLBACK");
      return "report_not_open";
    }

    await client.query("COMMIT");
    return "accepted";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export type DismissOutcome = "dismissed" | "suggestion_not_found" | "suggestion_not_pending";

export async function dismissResolutionSuggestion(id: string): Promise<DismissOutcome> {
  const result = await pool.query(
    `UPDATE resolution_suggestions
        SET status = 'dismissed'
      WHERE id = $1 AND status = 'pending'
      RETURNING id`,
    [id],
  );
  if ((result.rowCount ?? 0) > 0) {
    return "dismissed";
  }
  // Not pending: tell "never existed" apart from "already handled".
  const existing = await pool.query("SELECT 1 FROM resolution_suggestions WHERE id = $1", [id]);
  return existing.rows.length === 0 ? "suggestion_not_found" : "suggestion_not_pending";
}
