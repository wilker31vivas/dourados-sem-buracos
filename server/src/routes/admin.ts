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
  resolveReportHandler,
} from "../controllers/adminController.js";
import {
  acceptSuggestionHandler,
  dismissSuggestionHandler,
  listSuggestionsHandler,
} from "../controllers/resolutionSuggestionController.js";
import { loginLimiter } from "../middlewares/rateLimit.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { validate } from "../middlewares/validate.js";
import {
  adminReportsQuerySchema,
  adminSuggestionsQuerySchema,
  duplicateReportSchema,
  loginSchema,
  rejectReportSchema,
  suggestionIdParamsSchema,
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

// open → resolved (manual resolution, without a suggestion).
adminRouter.patch(
  "/admin/reports/:id/resolve",
  requireAuth,
  validate("params", reportIdParamsSchema),
  resolveReportHandler,
);

adminRouter.get(
  "/admin/resolution-suggestions",
  requireAuth,
  validate("query", adminSuggestionsQuerySchema),
  listSuggestionsHandler,
);

adminRouter.patch(
  "/admin/resolution-suggestions/:id/accept",
  requireAuth,
  validate("params", suggestionIdParamsSchema),
  acceptSuggestionHandler,
);

adminRouter.patch(
  "/admin/resolution-suggestions/:id/dismiss",
  requireAuth,
  validate("params", suggestionIdParamsSchema),
  dismissSuggestionHandler,
);
