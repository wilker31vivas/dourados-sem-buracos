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
