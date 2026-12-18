import { describe, expect, it } from "vitest";
import { app } from "../app.js";
import { env } from "../config/env.js";

describe("production proxy configuration", () => {
  it("trusts a numeric hop count instead of every proxy", () => {
    expect(app.get("trust proxy")).toBe(env.trustProxy);
    expect(typeof env.trustProxy).toBe("number");
    expect(env.trustProxy).toBeGreaterThanOrEqual(1);
  });
});
