import { pool } from "../db/pool.js";
import type { BBox, ListReportsQuery } from "../schemas/report.js";

export type PublicReportPhoto = {
  url: string;
};

// Raw row for the public endpoints. reporter_contact, rejection_reason and
// duplicate_of are deliberately absent: the queries below never select them.
export type PublicReportRow = {
  id: string;
  address_text: string;
  neighborhood: string;
  severity: string;
  status: string;
  description: string | null;
  reporter_name: string | null;
  created_at: Date;
  approved_at: Date | null;
  resolved_at: Date | null;
  lat: number;
  lng: number;
  photos: PublicReportPhoto[];
  days_open: number | null;
};

// Only moderated reports are ever public. pending/rejected/duplicate are
// served to nobody outside the admin panel.
const PUBLIC_STATUS_WHERE = "r.status IN ('open', 'resolved')";

// The GiST index on location accelerates the geography predicate; the city
// scale makes correctness (metres on WGS84) more than fast enough for now.
function bboxPredicate(params: unknown[], { west, south, east, north }: BBox): string {
  params.push(west, south, east, north);
  const base = params.length - 3;
  return `ST_Intersects(r.location, ST_MakeEnvelope($${base}, $${base + 1}, $${base + 2}, $${base + 3}, 4326)::geography)`;
}

// Single source for the shared WHERE of list and count, so both always agree
// on which reports are visible. Params are appended in order; placeholders are
// numbered dynamically.
function buildPublicWhere(filters: ListReportsQuery): { sql: string; params: unknown[] } {
  const clauses = [PUBLIC_STATUS_WHERE];
  const params: unknown[] = [];

  if (filters.neighborhood) {
    params.push(filters.neighborhood);
    clauses.push(`r.neighborhood = $${params.length}`);
  }
  if (filters.severity) {
    params.push(filters.severity);
    clauses.push(`r.severity = $${params.length}::report_severity`);
  }
  if (filters.status) {
    params.push(filters.status);
    clauses.push(`r.status = $${params.length}::report_status`);
  }
  if (filters.bbox) {
    clauses.push(bboxPredicate(params, filters.bbox));
  }

  return { sql: clauses.join(" AND "), params };
}

// All public columns plus photos in one query (no N+1). days_open follows the
// README formula: COALESCE(resolved_at, now()) - approved_at, in whole days,
// computed at query time so it grows on its own for open reports.
const PUBLIC_REPORT_COLUMNS = `
  SELECT
    r.id,
    r.address_text,
    r.neighborhood,
    r.severity::text AS severity,
    r.status::text AS status,
    r.description,
    r.reporter_name,
    r.created_at,
    r.approved_at,
    r.resolved_at,
    ST_Y(r.location::geometry) AS lat,
    ST_X(r.location::geometry) AS lng,
    FLOOR(EXTRACT(EPOCH FROM (COALESCE(r.resolved_at, now()) - r.approved_at)) / 86400)::int
      AS days_open,
    COALESCE(
      json_agg(json_build_object('url', p.url) ORDER BY p.created_at)
        FILTER (WHERE p.id IS NOT NULL),
      '[]'
    ) AS photos
  FROM reports r
  LEFT JOIN report_photos p ON p.report_id = r.id
`;

export async function findPublicReports(filters: ListReportsQuery): Promise<PublicReportRow[]> {
  const where = buildPublicWhere(filters);
  const limitIndex = where.params.length + 1;
  const offsetIndex = where.params.length + 2;
  const result = await pool.query<PublicReportRow>(
    `${PUBLIC_REPORT_COLUMNS}
     WHERE ${where.sql}
     GROUP BY r.id
     ORDER BY r.created_at DESC
     LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
    [...where.params, filters.limit, (filters.page - 1) * filters.limit],
  );
  return result.rows;
}

export async function countPublicReports(filters: ListReportsQuery): Promise<number> {
  const where = buildPublicWhere(filters);
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*) AS count
     FROM reports r
     WHERE ${where.sql}`,
    where.params,
  );
  // COUNT(*) comes back as a string (bigint) from pg.
  return Number(result.rows[0]?.count ?? 0);
}

export type PublicStats = {
  open: number;
  resolved: number;
  total: number;
  avg_open_days: number;
};

// City-wide aggregates over public reports only (pending/rejected/duplicate
// never count). avg_open_days is the mean age in whole days of the reports
// that are still open: now() - approved_at, floored, 0 when there are none.
export async function findPublicStats(): Promise<PublicStats> {
  const result = await pool.query<{
    open: string;
    resolved: string;
    total: string;
    avg_open_days: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'open') AS open,
       COUNT(*) FILTER (WHERE status = 'resolved') AS resolved,
       COUNT(*) AS total,
       COALESCE(
         FLOOR(
           AVG(EXTRACT(EPOCH FROM (now() - approved_at)) / 86400)
             FILTER (WHERE status = 'open')
         ),
         0
       ) AS avg_open_days
     FROM reports
     WHERE status IN ('open', 'resolved')`,
  );
  const row = result.rows[0];
  // COUNT(*) and AVG come back as strings/numeric from pg: normalize to ints.
  return {
    open: Number(row?.open ?? 0),
    resolved: Number(row?.resolved ?? 0),
    total: Number(row?.total ?? 0),
    avg_open_days: Number(row?.avg_open_days ?? 0),
  };
}

export async function findPublicReportById(id: string): Promise<PublicReportRow | null> {
  const result = await pool.query<PublicReportRow>(
    `${PUBLIC_REPORT_COLUMNS}
     WHERE r.id = $1 AND ${PUBLIC_STATUS_WHERE}
     GROUP BY r.id`,
    [id],
  );
  return result.rows[0] ?? null;
}
