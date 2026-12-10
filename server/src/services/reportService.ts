import { AppError } from "../errors/AppError.js";
import { assertRealImageType, MAX_PHOTOS } from "../middlewares/upload.js";
import {
  insertReportWithPhotos,
  type NewReportPhoto,
} from "../repositories/reportRepository.js";
import { neighborhoodExists } from "../repositories/neighborhoodRepository.js";
import type { CreateReportInput } from "../schemas/report.js";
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
