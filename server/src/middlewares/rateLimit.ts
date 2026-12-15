import { rateLimit } from "express-rate-limit";

// Turns off rate limiting during tests so validation suites can run freely.
const isTest = (): boolean => process.env.NODE_ENV === "test";

// Shared response shape used by every limiter in the app.
function message() {
  return {
    error: {
      code: "RATE_LIMITED",
      message: "Muitas tentativas. Tente novamente em alguns minutos.",
    },
  };
}

// Anti-spam for report creation: keyed by IP, per README security requirements.
export const createReportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: isTest,
  message,
});

// Anti-spam for resolution suggestions ("acho que já consertaram"): looser
// than report creation (one report vs. many suggestions per report) but still
// capped per IP. Turnstile is only required by report creation, per README.
export const suggestionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: isTest,
  message,
});

// Reused by the admin login in phase 3.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: isTest,
  message,
});
