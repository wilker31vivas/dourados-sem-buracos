function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function requirePort(name: string): number {
  const raw = requireEnv(name);
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Environment variable ${name} must be a TCP port`);
  }
  return port;
}

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

// Express `trust proxy` takes a hop count (not `true`, which trusts every
// proxy and lets clients spoof X-Forwarded-For). Defaults to one reverse proxy.
function optionalPositiveInt(name: string, fallback: number): number {
  const raw = optionalEnv(name);
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`Environment variable ${name} must be a positive integer`);
  }
  return value;
}

// CLIENT_URL may hold a comma-separated list of origins (e.g. local dev over
// localhost and over the LAN IP when testing from a phone).
function requireOrigins(name: string): string[] {
  const raw = requireEnv(name);
  const origins = raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  if (origins.length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return origins;
}

export const env = {
  databaseUrl: requireEnv("DATABASE_URL"),
  // Neon exposes a direct (non-pooled) URL for migrations and admin tasks.
  databaseUrlUnpooled: process.env.DATABASE_URL_UNPOOLED?.trim() || undefined,
  port: requirePort("PORT"),
  clientUrls: requireOrigins("CLIENT_URL"),
  // Number of reverse-proxy hops in front of Express. 1 covers a single PaaS
  // proxy (Render, Railway, Fly); use 2 if Cloudflare also proxies the API.
  trustProxy: optionalPositiveInt("TRUST_PROXY", 1),
  // Optional: photo uploads fail with CLOUDINARY_NOT_CONFIGURED until set.
  cloudinary: {
    cloudName: optionalEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: optionalEnv("CLOUDINARY_API_KEY"),
    apiSecret: optionalEnv("CLOUDINARY_API_SECRET"),
  },
  // Optional: report creation fails with TURNSTILE_NOT_CONFIGURED until set.
  turnstileSecretKey: optionalEnv("TURNSTILE_SECRET_KEY"),
  // Signs the admin session cookie (phase 3). Required so a missing/empty
  // value fails at boot instead of silently generating weak sessions.
  sessionSecret: requireEnv("SESSION_SECRET"),
  // Cookie `secure` only works over https; local dev runs on plain http.
  isProduction: process.env.NODE_ENV === "production",
  // Tests use an in-memory session store so the suite stays database-free.
  isTest: process.env.NODE_ENV === "test",
};
