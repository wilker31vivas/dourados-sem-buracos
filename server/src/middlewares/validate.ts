import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../errors/AppError.js";

type RequestPart = "body" | "params" | "query";

// Validates a request part with a Zod schema, throwing a 400 AppError with the
// first issue's message (pt-BR) so the central error middleware formats it.
export function validate(part: RequestPart, schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const first = result.error.issues[0];
      const message = first?.message ?? "Dados inválidos.";
      next(new AppError(400, "VALIDATION_ERROR", message));
      return;
    }
    // Replace with the parsed value so downstream code gets coerced types.
    req[part] = result.data as never;
    next();
  };
}
