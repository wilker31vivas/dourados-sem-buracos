import { z } from "zod";

// Multipart fields arrive as strings, hence coercion for numbers.
const latitude = z.coerce
  .number({ message: "Latitude inválida." })
  .min(-90, "Latitude inválida.")
  .max(90, "Latitude inválida.");

const longitude = z.coerce
  .number({ message: "Longitude inválida." })
  .min(-180, "Longitude inválida.")
  .max(180, "Longitude inválida.");

export const createReportSchema = z.object({
  address_text: z
    .string({ error: "Informe o endereço." })
    .trim()
    .min(3, "Informe o endereço (mínimo 3 caracteres).")
    .max(300, "O endereço pode ter no máximo 300 caracteres."),
  neighborhood: z
    .string({ error: "Selecione o bairro." })
    .trim()
    .min(1, "Selecione o bairro.")
    .max(100, "Nome de bairro inválido."),
  severity: z.enum(["low", "medium", "high"], {
    error: "Selecione a gravidade.",
  }),
  lat: latitude,
  lng: longitude,
  description: z
    .string()
    .trim()
    .max(1000, "A descrição pode ter no máximo 1000 caracteres.")
    .optional()
    .or(z.literal("")),
  turnstile_token: z
    .string({ error: "Confirme que você não é um robô." })
    .min(1, "Confirme que você não é um robô."),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;

// GET /api/reports/:id and /api/admin/reports/:id and its subroutes.
export const reportIdParamsSchema = z.object({
  id: z.uuid({ error: "ID de reporte inválido." }),
});

export type ReportIdParams = z.infer<typeof reportIdParamsSchema>;

// POST /api/reports/:id/resolution-suggestions (multipart). Only the comment
// is validated here; whether the suggestion has a comment, a photo or both is
// decided in the service, where the uploaded file is visible.
export const createSuggestionSchema = z.object({
  comment: z
    .string()
    .trim()
    .max(500, "O comentário pode ter no máximo 500 caracteres.")
    .optional()
    .or(z.literal("")),
});

export type CreateSuggestionInput = z.infer<typeof createSuggestionSchema>;

export type BBox = { west: number; south: number; east: number; north: number };

// bbox arrives as "west,south,east,north" (Leaflet's toBBoxString order).
// Returns null for anything malformed, inverted or out of range.
function parseBBox(value: string): BBox | null {
  const parts = value.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }
  // Safe: the length check above guarantees the four coordinates exist.
  const [west, south, east, north] = parts as [number, number, number, number];
  const inRange = west >= -180 && east <= 180 && south >= -90 && north <= 90;
  if (!inRange || west >= east || south >= north) {
    return null;
  }
  return { west, south, east, north };
}

const bbox = z
  .string({ error: "Área do mapa inválida." })
  .trim()
  .refine((value) => parseBBox(value) !== null, { error: "Área do mapa inválida." })
  .transform((value) => parseBBox(value) as BBox);

// GET /api/reports — public list. status is intentionally limited to the two
// statuses that may ever be public: pending/rejected/duplicate are not
// filterable because they are not served at all.
export const listReportsQuerySchema = z.object({
  neighborhood: z
    .string()
    .trim()
    .min(1, "Bairro inválido.")
    .max(100, "Bairro inválido.")
    .optional(),
  severity: z.enum(["low", "medium", "high"], { error: "Gravidade inválida." }).optional(),
  status: z.enum(["open", "resolved"], { error: "Estado inválido." }).optional(),
  bbox: bbox.optional(),
  page: z.coerce
    .number({ message: "Página inválida." })
    .int("Página inválida.")
    .min(1, "Página inválida.")
    .default(1),
  limit: z.coerce
    .number({ message: "Limite inválido." })
    .int("Limite inválido.")
    .min(1, "Limite inválido.")
    .max(100, "Limite inválido.")
    .default(20),
});

export type ListReportsQuery = z.infer<typeof listReportsQuerySchema>;
