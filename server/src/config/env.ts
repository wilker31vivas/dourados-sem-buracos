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

export const env = {
  databaseUrl: requireEnv("DATABASE_URL"),
  // Neon exposes a direct (non-pooled) URL for migrations and admin tasks.
  databaseUrlUnpooled: process.env.DATABASE_URL_UNPOOLED?.trim() || undefined,
  port: requirePort("PORT"),
  clientUrl: requireEnv("CLIENT_URL"),
};
