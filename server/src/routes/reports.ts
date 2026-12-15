import { Router } from "express";
import {
  createReportHandler,
  getReportDetailHandler,
  listReportsHandler,
} from "../controllers/reportController.js";
import { createReportLimiter } from "../middlewares/rateLimit.js";
import { uploadPhotos } from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import {
  createReportSchema,
  listReportsQuerySchema,
  reportIdParamsSchema,
} from "../schemas/report.js";

export const reportsRouter = Router();

// Public reads: only open/resolved reports ever leave the database, so no
// rate limiting is needed here (creation and login are the abuse targets).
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
