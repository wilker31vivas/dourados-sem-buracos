import multer from "multer";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.js";

export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Files are kept in memory and streamed to Cloudinary; nothing is written to
// disk, so user uploads never touch the filesystem.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PHOTO_BYTES,
    files: MAX_PHOTOS,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(400, "INVALID_PHOTO_TYPE", "Só são aceitas fotos JPEG, PNG ou WebP."));
      return;
    }
    cb(null, true);
  },
});

// Shared multer error mapping: AppErrors pass through, MulterError codes are
// translated to pt-BR, anything else bubbles to the central error handler.
function handleMulterError(error: unknown, next: NextFunction): void {
  if (!error) {
    next();
    return;
  }
  if (error instanceof AppError) {
    next(error);
    return;
  }
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? `Cada foto pode ter no máximo ${MAX_PHOTO_BYTES / (1024 * 1024)} MB.`
        : error.code === "LIMIT_FILE_COUNT"
          ? `São aceitas no máximo ${MAX_PHOTOS} fotos por reporte.`
          : "Arquivos de foto inválidos.";
    next(new AppError(400, "PHOTO_LIMIT_EXCEEDED", message));
    return;
  }
  next(error);
}

// Wraps multer, converting its errors into pt-BR AppErrors.
export function uploadPhotos(req: Request, res: Response, next: NextFunction): void {
  upload.array("photos", MAX_PHOTOS)(req, res, (error) => handleMulterError(error, next));
}

// Single optional photo for a resolution suggestion (field name "photo").
// Omitting the file is valid: the suggestion may carry only a comment.
export function uploadSuggestionPhoto(req: Request, res: Response, next: NextFunction): void {
  upload.single("photo")(req, res, (error) => handleMulterError(error, next));
}

// The declared mimetype can be spoofed, so we verify the file signature:
// JPEG starts with FFD8FF, PNG with 89504E47, WebP is "RIFF" + size + "WEBP".
export function assertRealImageType(buffer: Buffer): void {
  const isJpeg = buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length > 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length > 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    throw new AppError(400, "INVALID_PHOTO_TYPE", "O arquivo enviado não é uma foto JPEG, PNG ou WebP.");
  }
}
