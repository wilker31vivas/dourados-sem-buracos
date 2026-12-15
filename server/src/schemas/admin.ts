import { z } from "zod";

// POST /api/admin/login — checked against the argon2 hash, so only presence
// and shape are validated here (no length policy on login). The e-mail is
// trimmed before the format check because mobile keyboards add stray spaces.
export const loginSchema = z.object({
  email: z
    .string({ error: "Informe o e-mail." })
    .trim()
    .max(254, "E-mail inválido.")
    .pipe(z.email({ error: "E-mail inválido." })),
  password: z
    .string({ error: "Informe a senha." })
    .min(1, "Informe a senha.")
    .max(512, "Senha inválida."),
});

export type LoginInput = z.infer<typeof loginSchema>;

// PATCH /api/admin/reports/:id/reject
export const rejectReportSchema = z.object({
  reason: z
    .string({ error: "Informe o motivo do rejeitamento." })
    .trim()
    .min(3, "Informe o motivo do rejeitamento (mínimo 3 caracteres).")
    .max(500, "O motivo pode ter no máximo 500 caracteres."),
});

export type RejectReportInput = z.infer<typeof rejectReportSchema>;

// PATCH /api/admin/reports/:id/duplicate
export const duplicateReportSchema = z.object({
  duplicate_of: z.uuid({ error: "Informe o reporte original." }),
});

export type DuplicateReportInput = z.infer<typeof duplicateReportSchema>;

// GET /api/admin/reports?status=… (defaults to the moderation queue)
export const adminReportsQuerySchema = z.object({
  status: z
    .enum(["pending", "open", "resolved", "rejected", "duplicate"])
    .default("pending"),
});

export type AdminReportsQuery = z.infer<typeof adminReportsQuerySchema>;

// GET /api/admin/resolution-suggestions?status=…
export const adminSuggestionsQuerySchema = z.object({
  status: z.enum(["pending", "accepted", "dismissed"]).default("pending"),
});

export type AdminSuggestionsQuery = z.infer<typeof adminSuggestionsQuerySchema>;

// PATCH /api/admin/resolution-suggestions/:id/accept | /dismiss
export const suggestionIdParamsSchema = z.object({
  id: z.uuid({ error: "ID de sugestão inválido." }),
});

export type SuggestionIdParams = z.infer<typeof suggestionIdParamsSchema>;

// reportIdParamsSchema moved to ./report.ts: the public detail endpoint and
// the admin routes validate the same :id param.
