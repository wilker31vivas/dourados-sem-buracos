import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.js";

// Guards every admin route: no session (or an expired/revoked one) means 401
// with the standard error envelope, so the frontend can redirect to login.
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.session.adminId) {
    next(new AppError(401, "UNAUTHORIZED", "Faça login para acessar o painel de moderação."));
    return;
  }
  next();
}
