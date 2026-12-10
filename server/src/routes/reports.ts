import { Router } from "express";
import { createReportHandler } from "../controllers/reportController.js";
import { createReportLimiter } from "../middlewares/rateLimit.js";
import { uploadPhotos } from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import { createReportSchema } from "../schemas/report.js";

export const reportsRouter = Router();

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
