import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { sessionMiddleware } from "./middlewares/session.js";
import { adminRouter } from "./routes/admin.js";
import { healthRouter } from "./routes/health.js";
import { neighborhoodsRouter } from "./routes/neighborhoods.js";
import { reportsRouter } from "./routes/reports.js";

export const app = express();

// Behind a PaaS reverse proxy, without this req.ip is the proxy address and
// express-rate-limit rejects the X-Forwarded-For header it does not trust.
// A numeric hop count (never `true`) keeps X-Forwarded-For from being spoofed.
app.set("trust proxy", env.trustProxy);

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrls,
    credentials: true,
  }),
);
app.use(express.json());

// Before any router: admin routes read req.session, and public routes simply
// never receive a cookie (saveUninitialized: false).
app.use(sessionMiddleware);

app.use("/api", healthRouter);
app.use("/api", reportsRouter);
app.use("/api", neighborhoodsRouter);
app.use("/api", adminRouter);

app.use(notFoundHandler);
app.use(errorHandler);
