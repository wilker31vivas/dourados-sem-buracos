import { pool } from "../db/pool.js";

export type AdminCredentials = {
  id: string;
  email: string;
  password_hash: string;
};

export type AdminSummary = {
  id: string;
  email: string;
};

export type ReportPhoto = {
  url: string;
  kind: string;
};

// Raw row shared by every admin report query. reporter_contact lives here on
// purpose: the service decides per endpoint whether it may be exposed.
export type ReportRow = {
  id: string;
  address_text: string;
  neighborhood: string;
  severity: string;
  status: string;
  description: string | null;
  reporter_name: string | null;
  reporter_contact: string | null;
  created_at: Date;
  approved_at: Date | null;
  resolved_at: Date | null;
  rejection_reason: string | null;
  duplicate_of: string | null;
  lat: number;
  lng: number;
  photos: ReportPhoto[];
};

export type NearbyReportRow = ReportRow & {
  distance_meters: number;
};

// All report columns plus its photos, aggregated in a single query so a page
// of the queue never triggers N+1 lookups. Each query below appends its own
// FROM/WHERE. GROUP BY r.id is safe: every other selected column
// functionally depends on the primary key.
const REPORT_COLUMNS = `
  SELECT
    r.id,
    r.address_text,
    r.neighborhood,
    r.severity::text AS severity,
    r.status::text AS status,
    r.description,
    r.reporter_name,
    r.reporter_contact,
    r.created_at,
    r.approved_at,
    r.resolved_at,
    r.rejection_reason,
    r.duplicate_of,
    ST_Y(r.location::geometry) AS lat,
    ST_X(r.location::geometry) AS lng,
    COALESCE(
      json_agg(json_build_object('url', p.url, 'kind', p.kind) ORDER BY p.created_at)
        FILTER (WHERE p.id IS NOT NULL),
      '[]'
    ) AS photos
`;

const REPORT_FROM = `
  FROM reports r
  LEFT JOIN report_photos p ON p.report_id = r.id
`;

export async function findAdminByEmail(email: string): Promise<AdminCredentials | null> {
  const result = await pool.query<AdminCredentials>(
    "SELECT id, email, password_hash FROM admins WHERE email = $1",
    [email],
  );
  return result.rows[0] ?? null;
}

export async function findAdminById(id: string): Promise<AdminSummary | null> {
  const result = await pool.query<AdminSummary>("SELECT id, email FROM admins WHERE id = $1", [id]);
  return result.rows[0] ?? null;
}

export async function findReportsByStatus(status: string): Promise<ReportRow[]> {
  const result = await pool.query<ReportRow>(
    `${REPORT_COLUMNS}
     ${REPORT_FROM}
     WHERE r.status = $1
     GROUP BY r.id
     ORDER BY r.created_at ASC`,
    [status],
  );
  return result.rows;
}

export async function findReportById(id: string): Promise<ReportRow | null> {
  const result = await pool.query<ReportRow>(
    `${REPORT_COLUMNS}
     ${REPORT_FROM}
     WHERE r.id = $1
     GROUP BY r.id`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function reportExists(id: string): Promise<boolean> {
  const result = await pool.query<{ found: boolean }>(
    "SELECT EXISTS (SELECT 1 FROM reports WHERE id = $1) AS found",
    [id],
  );
  return result.rows[0]?.found === true;
}

// Used to tell "report does not exist" (404) apart from "already moderated"
// (409) after a guarded update matches no row.
export async function findReportStatus(id: string): Promise<string | null> {
  const result = await pool.query<{ status: string }>(
    "SELECT status::text AS status FROM reports WHERE id = $1",
    [id],
  );
  return result.rows[0]?.status ?? null;
}

// Approved reports only (approved_at is set exactly when moderation passed)
// within `radiusMeters`, nearest first. geography + ST_DWithin measures meters
// on the WGS84 spheroid — the same unit the GPS and the map use.
export async function findApprovedNearby(
  id: string,
  lat: number,
  lng: number,
  radiusMeters: number,
): Promise<NearbyReportRow[]> {
  const result = await pool.query<NearbyReportRow>(
    `${REPORT_COLUMNS},
       ST_Distance(r.location, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography) AS distance_meters
     ${REPORT_FROM}
     WHERE r.approved_at IS NOT NULL
       AND r.id <> $1
       AND ST_DWithin(r.location, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography, $4)
     GROUP BY r.id
     ORDER BY distance_meters ASC
     LIMIT 20`,
    [id, lng, lat, radiusMeters],
  );
  return result.rows;
}

// Same guarded-update idea for the resolution step: only an open report can be
// resolved, so two simultaneous clicks resolve it once and resolved_at is set
// a single time. Returns false when the row is missing or not open.
export async function markReportResolved(id: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE reports
        SET status = 'resolved',
            resolved_at = now()
      WHERE id = $1 AND status = 'open'
      RETURNING id`,
    [id],
  );
  return (result.rowCount ?? 0) > 0;
}

export type StatusUpdate = {
  status: "open" | "rejected" | "duplicate";
  rejectionReason?: string;
  duplicateOf?: string;
};

// Single guarded UPDATE: the `status = 'pending'` condition makes the
// transition atomic, so two simultaneous clicks can never both succeed.
// Returns false when the row is missing or no longer pending.
export async function updateReportStatusFromPending(
  id: string,
  update: StatusUpdate,
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE reports
        SET status = $2::report_status,
            approved_at = CASE WHEN $2 = 'open' THEN now() ELSE approved_at END,
            rejection_reason = CASE WHEN $2 = 'rejected' THEN $3 ELSE rejection_reason END,
            duplicate_of = CASE WHEN $2 = 'duplicate' THEN $4::uuid ELSE duplicate_of END
      WHERE id = $1 AND status = 'pending'
      RETURNING id`,
    [id, update.status, update.rejectionReason ?? null, update.duplicateOf ?? null],
  );
  return (result.rowCount ?? 0) > 0;
}
