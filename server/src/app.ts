import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { healthRouter } from "./routes/health.js";
import { neighborhoodsRouter } from "./routes/neighborhoods.js";
import { reportsRouter } from "./routes/reports.js";

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrls,
    credentials: true,
  }),
);
app.use(express.json());

app.use("/api", healthRouter);
app.use("/api", reportsRouter);
app.use("/api", neighborhoodsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
