import { AppError } from "../errors/AppError.js";
import { assertRealImageType, MAX_PHOTOS } from "../middlewares/upload.js";
import {
  insertReportWithPhotos,
  type NewReportPhoto,
} from "../repositories/reportRepository.js";
import {
  countPublicReports,
  findPublicReportById,
  findPublicReports,
  findPublicStats,
  type PublicReportRow,
  type PublicStats,
} from "../repositories/publicReportRepository.js";
import { neighborhoodExists } from "../repositories/neighborhoodRepository.js";
import type { CreateReportInput, ListReportsQuery } from "../schemas/report.js";
import { deleteUploadedPhoto, uploadReportPhoto } from "./cloudinaryService.js";
import { verifyTurnstileToken } from "./turnstileService.js";

export type CreateReportResult = {
  id: string;
};

type CreateReportParams = {
  input: CreateReportInput;
  photos: Express.Multer.File[];
};

const CLOUDINARY_FOLDER = "ruas-de-dourados/reports";

// Pipeline order (fail fast): photos present -> captcha -> neighborhood ->
// real file types -> Cloudinary -> single DB transaction. Zod validation and
// multer already ran in middleware before this point.
export async function createReport({
  input,
  photos,
}: CreateReportParams): Promise<CreateReportResult> {
  if (photos.length === 0) {
    throw new AppError(400, "PHOTOS_REQUIRED", "Envie ao menos uma foto do problema.");
  }
  if (photos.length > MAX_PHOTOS) {
    throw new AppError(400, "PHOTO_LIMIT_EXCEEDED", `São aceitas no máximo ${MAX_PHOTOS} fotos por reporte.`);
  }

  await verifyTurnstileToken(input.turnstile_token);

  const neighborhoodOk = await neighborhoodExists(input.neighborhood);
  if (!neighborhoodOk) {
    throw new AppError(400, "NEIGHBORHOOD_NOT_FOUND", "Bairro não reconhecido. Selecione um bairro da lista.");
  }

  for (const photo of photos) {
    assertRealImageType(photo.buffer);
  }

  const uploaded: NewReportPhoto[] = [];
  try {
    for (const photo of photos) {
      uploaded.push(await uploadReportPhoto(photo.buffer, CLOUDINARY_FOLDER));
    }
    return await insertReportWithPhotos(input, uploaded);
  } catch (error) {
    // Best-effort cleanup so failed inserts do not leave orphaned assets.
    await Promise.allSettled(uploaded.map((photo) => deleteUploadedPhoto(photo.publicId)));
    throw error;
  }
}

// --- Public read side -----------------------------------------------------

export type PublicSeverity = "low" | "medium" | "high";
export type PublicStatus = "open" | "resolved";

// Public DTO: never carries reporter_contact, rejection_reason or duplicate_of.
// Dates are serialized to ISO by JSON.stringify on the way out, same as admin.
export type PublicReport = {
  id: string;
  address_text: string;
  neighborhood: string;
  severity: PublicSeverity;
  status: PublicStatus;
  description: string | null;
  reporter_name: string | null;
  created_at: Date;
  approved_at: Date | null;
  resolved_at: Date | null;
  lat: number;
  lng: number;
  photos: { url: string }[];
  days_open: number | null;
};

export type PublicReportsPage = {
  reports: PublicReport[];
  total: number;
  page: number;
  limit: number;
  pages: number;
};

const PUBLIC_STATUSES: readonly string[] = ["open", "resolved"];

// Defense in depth: the repository already filters by status in SQL, but the
// service also refuses to map anything that is not open/resolved. That keeps
// the "pending never goes public" rule testable without a database and safe
// against a future query change.
function toPublicReport(row: PublicReportRow): PublicReport | null {
  if (!PUBLIC_STATUSES.includes(row.status)) {
    return null;
  }
  return {
    id: row.id,
    address_text: row.address_text,
    neighborhood: row.neighborhood,
    severity: row.severity as PublicSeverity,
    status: row.status as PublicStatus,
    description: row.description,
    reporter_name: row.reporter_name,
    created_at: row.created_at,
    approved_at: row.approved_at,
    resolved_at: row.resolved_at,
    lat: row.lat,
    lng: row.lng,
    photos: row.photos,
    days_open: row.days_open,
  };
}

export async function listPublicReports(query: ListReportsQuery): Promise<PublicReportsPage> {
  const [rows, total] = await Promise.all([
    findPublicReports(query),
    countPublicReports(query),
  ]);
  const reports = rows
    .map(toPublicReport)
    .filter((report): report is PublicReport => report !== null);
  return {
    reports,
    total,
    page: query.page,
    limit: query.limit,
    pages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

export type { PublicStats };

// Defensive copy: the SQL already filters to open/resolved and floors the
// average, and the service normalizes anything unexpected (negative/NaN) to
// zero so the public DTO always carries non-negative integers.
export async function getPublicStats(): Promise<PublicStats> {
  const stats = await findPublicStats();
  const toCount = (value: number): number =>
    Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;
  return {
    open: toCount(stats.open),
    resolved: toCount(stats.resolved),
    total: toCount(stats.total),
    avg_open_days: toCount(stats.avg_open_days),
  };
}

export async function getPublicReport(id: string): Promise<PublicReport> {
  const row = await findPublicReportById(id);
  const report = row ? toPublicReport(row) : null;
  if (!report) {
    // Same 404 for "does not exist" and "still under moderation": the public
    // endpoint must not reveal that a hidden report exists.
    throw new AppError(404, "REPORT_NOT_FOUND", "Reporte não encontrado.");
  }
  return report;
}
