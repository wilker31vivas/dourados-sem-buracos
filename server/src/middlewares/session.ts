import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import { env } from "../config/env.js";
import { pool } from "../db/pool.js";

// Default cookie name from express-session; referenced again on logout when
// clearing the cookie, so it lives in one place.
export const SESSION_COOKIE_NAME = "connect.sid";

// Must match the options used when the cookie was set, otherwise the browser
// keeps the old session cookie around.
export const sessionCookieOptions: session.CookieOptions = {
  path: "/",
  httpOnly: true,
  // `secure` cookies are dropped by browsers over plain http, so it only turns
  // on in production (where the site is served over https).
  secure: env.isProduction,
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, refreshed on every request
};

const PgStore = connectPgSimple(session);

// Sessions live in Postgres so an admin stays logged in across server
// restarts and the session can be revoked by deleting the row. Tests swap in
// the default in-memory store to keep the suite database-free.
const store = env.isTest
  ? undefined
  : new PgStore({
      pool,
      tableName: "session",
      // The `session` table is created by migration 003_admin_sessions.sql.
      createTableIfMissing: false,
    });

// Used when deleting the cookie: intentionally without maxAge, because
// clearCookie relies on an epoch Expires and browsers honour Max-Age first.
// secure is narrowed to a boolean because express does not know the
// `"auto"` value that express-session allows.
export const sessionClearCookieOptions = {
  path: sessionCookieOptions.path ?? "/",
  httpOnly: sessionCookieOptions.httpOnly ?? true,
  secure: sessionCookieOptions.secure === true,
  sameSite: sessionCookieOptions.sameSite,
};

export const sessionMiddleware = session({
  store,
  secret: env.sessionSecret,
  name: SESSION_COOKIE_NAME,
  resave: false,
  // Do not set a cookie for anonymous visitors (public endpoints never need one).
  saveUninitialized: false,
  rolling: true,
  cookie: sessionCookieOptions,
});
