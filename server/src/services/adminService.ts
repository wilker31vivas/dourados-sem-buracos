import { verify } from "argon2";
import { AppError } from "../errors/AppError.js";
import {
  findAdminByEmail,
  findAdminById,
  findApprovedNearby,
  findReportById,
  findReportStatus,
  findReportsByStatus,
  markReportResolved,
  reportExists,
  updateReportStatusFromPending,
  type NearbyReportRow,
  type ReportRow,
  type StatusUpdate,
} from "../repositories/adminRepository.js";
import type { LoginInput } from "../schemas/admin.js";

// A real argon2 hash of a random string. When the email does not exist we
// still run a verify against this, so both branches cost the same time and
// login cannot be used to discover which emails are registered.
const DUMMY_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$VHdqxczgqeZ6V2kK9Mx7FQ$G4jerE6xLEFt6ARnO91X/pwJBV6qHXj3VmoLKDD3k44";

export const NEARBY_RADIUS_METERS = 50;

// Privacy rule: reporter_contact is only ever exposed by the detail endpoint,
// never by a list. This mapping strips it even if a future query selects it.
export type AdminReportSummary = Omit<ReportRow, "reporter_contact">;
export type AdminReportDetail = ReportRow;
export type AdminNearbyReport = Omit<NearbyReportRow, "reporter_contact">;

function withoutContact<T extends { reporter_contact: unknown }>(
  row: T,
): Omit<T, "reporter_contact"> {
  const { reporter_contact: _contact, ...summary } = row;
  return summary;
}

// Email matching is case-insensitive in practice; normalizing here (and in
// the seed) avoids "user not found" for the same address typed differently.
export async function authenticateAdmin({
  email,
  password,
}: LoginInput): Promise<{ id: string; email: string }> {
  const admin = await findAdminByEmail(email.trim().toLowerCase());
  const valid = await verify(admin?.password_hash ?? DUMMY_HASH, password);
  if (!admin || !valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha incorretos.");
  }
  return { id: admin.id, email: admin.email };
}

export async function getAdminById(id: string): Promise<{ id: string; email: string }> {
  const admin = await findAdminById(id);
  if (!admin) {
    // The session points at a deleted admin: treat it as logged out.
    throw new AppError(401, "UNAUTHORIZED", "Faça login para acessar o painel de moderação.");
  }
  return admin;
}

export async function listModerationReports(status: string): Promise<AdminReportSummary[]> {
  const rows = await findReportsByStatus(status);
  return rows.map(withoutContact);
}

export async function getReportDetail(id: string): Promise<AdminReportDetail> {
  const report = await findReportById(id);
  if (!report) {
    throw new AppError(404, "REPORT_NOT_FOUND", "Reporte não encontrado.");
  }
  return report;
}

export async function getNearbyReports(id: string): Promise<AdminNearbyReport[]> {
  // Reuses the detail lookup so an unknown id fails with 404 before querying.
  const report = await getReportDetail(id);
  const rows = await findApprovedNearby(id, report.lat, report.lng, NEARBY_RADIUS_METERS);
  return rows.map(withoutContact);
}

export async function approveReport(id: string): Promise<void> {
  await changeStatusFromPending(id, { status: "open" });
}

// open → resolved (the resolve endpoint and the suggestion-accept path share
// the same transition rules: 404 for an unknown report, 409 for any report
// that is not currently open).
export async function resolveReport(id: string): Promise<void> {
  const updated = await markReportResolved(id);
  if (updated) {
    return;
  }

  const current = await findReportStatus(id);
  if (!current) {
    throw new AppError(404, "REPORT_NOT_FOUND", "Reporte não encontrado.");
  }
  throw new AppError(
    409,
    "INVALID_STATUS_TRANSITION",
    "Este reporte não está aberto.",
  );
}

export async function rejectReport(id: string, reason: string): Promise<void> {
  await changeStatusFromPending(id, { status: "rejected", rejectionReason: reason });
}

export async function markDuplicateReport(id: string, duplicateOf: string): Promise<void> {
  if (duplicateOf === id) {
    throw new AppError(400, "DUPLICATE_SELF", "Um reporte não pode ser duplicado de si mesmo.");
  }
  if (!(await reportExists(duplicateOf))) {
    throw new AppError(400, "DUPLICATE_TARGET_NOT_FOUND", "O reporte original indicado não existe.");
  }
  await changeStatusFromPending(id, { status: "duplicate", duplicateOf });
}

// pending → open/rejected/duplicate. Anything else (unknown id, or a report
// already moderated) is reported with the right status code for the client.
async function changeStatusFromPending(id: string, update: StatusUpdate): Promise<void> {
  const updated = await updateReportStatusFromPending(id, update);
  if (updated) {
    return;
  }

  const current = await findReportStatus(id);
  if (!current) {
    throw new AppError(404, "REPORT_NOT_FOUND", "Reporte não encontrado.");
  }
  throw new AppError(
    409,
    "INVALID_STATUS_TRANSITION",
    "Este reporte não está pendente de moderação.",
  );
}
