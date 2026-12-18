import { Router } from "express";
import {
  createReportHandler,
  getReportDetailHandler,
  getStatsHandler,
  listReportsHandler,
} from "../controllers/reportController.js";
import { createSuggestionHandler } from "../controllers/resolutionSuggestionController.js";
import { createReportLimiter, suggestionLimiter } from "../middlewares/rateLimit.js";
import { uploadPhotos, uploadSuggestionPhoto } from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import {
  createReportSchema,
  createSuggestionSchema,
  listReportsQuerySchema,
  reportIdParamsSchema,
} from "../schemas/report.js";

export const reportsRouter = Router();

// Public reads: only open/resolved reports ever leave the database, so no
// rate limiting is needed here (creation and login are the abuse targets).
reportsRouter.get("/stats", getStatsHandler);
reportsRouter.get("/reports", validate("query", listReportsQuerySchema), listReportsHandler);
reportsRouter.get("/reports/:id", validate("params", reportIdParamsSchema), getReportDetailHandler);

// Order matters: multer must parse the multipart body (text fields + files)
// before Zod validates req.body. Rate limiting comes first to reject abuse
// before any parsing work.
reportsRouter.post(
  "/reports",
  createReportLimiter,
  uploadPhotos,
  validate("body", createReportSchema),
  createReportHandler,
);

// "Acho que já consertaram": rate limited and captcha-free (README only
// requires Turnstile for report creation). The photo is optional, so multer
// must run before Zod sees the body.
reportsRouter.post(
  "/reports/:id/resolution-suggestions",
  suggestionLimiter,
  uploadSuggestionPhoto,
  validate("params", reportIdParamsSchema),
  validate("body", createSuggestionSchema),
  createSuggestionHandler,
);
