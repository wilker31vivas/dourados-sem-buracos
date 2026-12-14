import { defineConfig } from "vitest/config";

// Tests must not depend on a developer's local .env: the required env vars
// get safe defaults so validation suites can import the app anywhere.
export default defineConfig({
  test: {
    environment: "node",
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/ruas",
      PORT: process.env.PORT ?? "3000",
      CLIENT_URL: process.env.CLIENT_URL ?? "http://localhost:5173",
      SESSION_SECRET: process.env.SESSION_SECRET ?? "test-session-secret",
    },
  },
});
