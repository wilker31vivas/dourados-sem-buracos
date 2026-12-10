import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";

export type UploadedPhoto = {
  url: string;
  publicId: string;
};

function assertCloudinaryConfigured(): void {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      503,
      "CLOUDINARY_NOT_CONFIGURED",
      "Upload de fotos não configurado. Adicione CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET ao .env.",
    );
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
}

// Streams the in-memory buffer to Cloudinary. Metadata stripping: the client
// re-encodes photos on a canvas (EXIF dropped) and Cloudinary removes
// remaining metadata by default unless keep flags are requested.
export async function uploadReportPhoto(buffer: Buffer, folder: string): Promise<UploadedPhoto> {
  assertCloudinaryConfigured();

  const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, uploadResult) => {
        if (error || !uploadResult) {
          reject(error ?? new Error("Cloudinary returned no result"));
          return;
        }
        resolve(uploadResult as Record<string, unknown>);
      },
    );
    stream.end(buffer);
  });

  const url = result["secure_url"];
  const publicId = result["public_id"];
  if (typeof url !== "string" || typeof publicId !== "string") {
    throw new AppError(502, "UPLOAD_FAILED", "Não foi possível salvar a foto. Tente novamente.");
  }

  return { url, publicId };
}

// Best-effort cleanup used when the DB insert fails after an upload.
export async function deleteUploadedPhoto(publicId: string): Promise<void> {
  assertCloudinaryConfigured();
  await cloudinary.uploader.destroy(publicId);
}
