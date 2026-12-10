import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Verifies a Turnstile token server-side. Fails closed: without a configured
// secret we reject the report instead of letting spam through.
export async function verifyTurnstileToken(token: string): Promise<void> {
  if (!env.turnstileSecretKey) {
    throw new AppError(
      503,
      "TURNSTILE_NOT_CONFIGURED",
      "Verificação anti-robot não configurada. Adicione TURNSTILE_SECRET_KEY ao .env.",
    );
  }

  const response = await fetch(SITEVERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret: env.turnstileSecretKey,
      response: token,
    }),
  });

  if (!response.ok) {
    throw new AppError(503, "TURNSTILE_UNAVAILABLE", "Não foi possível verificar o captcha. Tente novamente.");
  }

  const result = (await response.json()) as { success?: boolean };
  if (result.success !== true) {
    throw new AppError(400, "TURNSTILE_INVALID", "Confirme que você não é um robô.");
  }
}
