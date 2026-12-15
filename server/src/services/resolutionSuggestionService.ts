import { AppError } from "../errors/AppError.js";
import { assertRealImageType } from "../middlewares/upload.js";
import { findReportStatus } from "../repositories/adminRepository.js";
import {
  acceptResolutionSuggestion,
  dismissResolutionSuggestion,
  findSuggestionsByStatus,
  insertResolutionSuggestion,
  type AcceptOutcome,
  type DismissOutcome,
  type SuggestionRow,
} from "../repositories/resolutionSuggestionRepository.js";
import type { CreateSuggestionInput } from "../schemas/report.js";
import { deleteUploadedPhoto, uploadReportPhoto } from "./cloudinaryService.js";

const CLOUDINARY_FOLDER = "ruas-de-dourados/suggestions";

export type CreateSuggestionParams = {
  reportId: string;
  input: CreateSuggestionInput;
  photo?: Express.Multer.File;
};

export type CreateSuggestionResult = {
  id: string;
};

// The report must be publicly visible: pending/rejected/duplicate answer the
// same 404 as a missing report so the endpoint never confirms a hidden one.
// "resolved" is public but no longer accepts suggestions.
export async function createResolutionSuggestion({
  reportId,
  input,
  photo,
}: CreateSuggestionParams): Promise<CreateSuggestionResult> {
  const status = await findReportStatus(reportId);
  if (!status || status === "pending" || status === "rejected" || status === "duplicate") {
    throw new AppError(404, "REPORT_NOT_FOUND", "Reporte não encontrado.");
  }
  if (status === "resolved") {
    throw new AppError(409, "REPORT_ALREADY_RESOLVED", "Este reporte já foi solucionado.");
  }

  const comment = input.comment?.trim() || null;
  if (!comment && !photo) {
    throw new AppError(
      400,
      "SUGGESTION_EMPTY",
      "Escreva um comentário ou envie uma foto da solução.",
    );
  }

  if (photo) {
    assertRealImageType(photo.buffer);
  }

  let uploadedUrl: string | null = null;
  let uploadedPublicId: string | null = null;
  try {
    if (photo) {
      const uploaded = await uploadReportPhoto(photo.buffer, CLOUDINARY_FOLDER);
      uploadedUrl = uploaded.url;
      uploadedPublicId = uploaded.publicId;
    }
    const created = await insertResolutionSuggestion(reportId, comment, uploadedUrl);
    return { id: created.id };
  } catch (error) {
    // Best-effort cleanup so a failed insert does not leave an orphaned photo.
    if (uploadedPublicId) {
      await Promise.allSettled([deleteUploadedPhoto(uploadedPublicId)]);
    }
    throw error;
  }
}

// --- Admin side ------------------------------------------------------------

export type AdminSuggestion = SuggestionRow;

export async function listResolutionSuggestions(status: string): Promise<AdminSuggestion[]> {
  return findSuggestionsByStatus(status);
}

function toAppError(outcome: AcceptOutcome | DismissOutcome): AppError | null {
  switch (outcome) {
    case "suggestion_not_found":
      return new AppError(404, "SUGGESTION_NOT_FOUND", "Sugestão não encontrada.");
    case "suggestion_not_pending":
      return new AppError(409, "SUGGESTION_ALREADY_HANDLED", "Esta sugestão já foi analisada.");
    case "report_not_open":
      return new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        "Este reporte não está aberto.",
      );
    default:
      return null;
  }
}

// Accepting a suggestion is what actually resolves the report: the repository
// does both in one transaction, so this can only map the outcome to HTTP.
export async function acceptSuggestion(id: string): Promise<void> {
  const error = toAppError(await acceptResolutionSuggestion(id));
  if (error) throw error;
}

export async function dismissSuggestion(id: string): Promise<void> {
  const error = toAppError(await dismissResolutionSuggestion(id));
  if (error) throw error;
}
