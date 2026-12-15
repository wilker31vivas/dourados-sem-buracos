import { Router } from "express";
import {
  approveReportHandler,
  duplicateReportHandler,
  getReportHandler,
  listReportsHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  nearbyReportsHandler,
  rejectReportHandler,
} from "../controllers/adminController.js";
import { loginLimiter } from "../middlewares/rateLimit.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { validate } from "../middlewares/validate.js";
import {
  adminReportsQuerySchema,
  duplicateReportSchema,
  loginSchema,
  rejectReportSchema,
} from "../schemas/admin.js";
import { reportIdParamsSchema } from "../schemas/report.js";

export const adminRouter = Router();

// Rate limited (5 tentativas / 15 min) to slow credential stuffing.
adminRouter.post("/admin/login", loginLimiter, validate("body", loginSchema), loginHandler);

// Idempotent: clearing a cookie that is already gone must still answer ok.
adminRouter.post("/admin/logout", logoutHandler);

// requireAuth runs before validation so an unauthenticated caller learns
// nothing about the payload shape (401, never 400).
adminRouter.get("/admin/me", requireAuth, meHandler);

adminRouter.get(
  "/admin/reports",
  requireAuth,
  validate("query", adminReportsQuerySchema),
  listReportsHandler,
);

adminRouter.get(
  "/admin/reports/:id",
  requireAuth,
  validate("params", reportIdParamsSchema),
  getReportHandler,
);

adminRouter.get(
  "/admin/reports/:id/nearby",
  requireAuth,
  validate("params", reportIdParamsSchema),
  nearbyReportsHandler,
);

adminRouter.patch(
  "/admin/reports/:id/approve",
  requireAuth,
  validate("params", reportIdParamsSchema),
  approveReportHandler,
);

adminRouter.patch(
  "/admin/reports/:id/reject",
  requireAuth,
  validate("params", reportIdParamsSchema),
  validate("body", rejectReportSchema),
  rejectReportHandler,
);

adminRouter.patch(
  "/admin/reports/:id/duplicate",
  requireAuth,
  validate("params", reportIdParamsSchema),
  validate("body", duplicateReportSchema),
  duplicateReportHandler,
);
