import { hash } from "argon2";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import {
  findAdminByEmail,
  findAdminById,
  findApprovedNearby,
  findReportById,
  findReportStatus,
  findReportsByStatus,
  reportExists,
  updateReportStatusFromPending,
} from "../repositories/adminRepository.js";
import type { ReportRow } from "../repositories/adminRepository.js";

// The whole suite runs without a database: every repository call is a stub,
// sessions use the in-memory store (NODE_ENV=test) and rate limits are off.
vi.mock("../repositories/adminRepository.js", () => ({
  findAdminByEmail: vi.fn(),
  findAdminById: vi.fn(),
  findApprovedNearby: vi.fn(),
  findReportById: vi.fn(),
  findReportStatus: vi.fn(),
  findReportsByStatus: vi.fn(),
  reportExists: vi.fn(),
  updateReportStatusFromPending: vi.fn(),
}));

const REPORT_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const TARGET_ID = "ffffffff-1111-4222-8333-444444444444";
const ADMIN = { id: "99999999-8888-4777-8666-555555555555", email: "admin@ruas.com" };
const PASSWORD = "senha-segura-123";

let passwordHash: string;

function makeReportRow(overrides: Partial<ReportRow> = {}): ReportRow {
  return {
    id: REPORT_ID,
    address_text: "Rua Andrés, frente à casa amarela nº 2",
    neighborhood: "Centro",
    severity: "high",
    status: "pending",
    description: "Buraco grande no meio da pista",
    reporter_name: "Maria",
    reporter_contact: "maria@exemplo.com",
    created_at: new Date("2026-01-10T12:00:00Z"),
    approved_at: null,
    resolved_at: null,
    rejection_reason: null,
    duplicate_of: null,
    lat: -22.2211,
    lng: -54.8056,
    photos: [{ url: "https://example.com/photo.jpg", kind: "report" }],
    ...overrides,
  };
}

// Logs in once and returns an agent that keeps the session cookie.
async function loginAsAdmin() {
  const agent = request.agent(app);
  vi.mocked(findAdminByEmail).mockResolvedValue({
    ...ADMIN,
    password_hash: passwordHash,
  });
  const res = await agent
    .post("/api/admin/login")
    .send({ email: ADMIN.email, password: PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

beforeAll(async () => {
  passwordHash = await hash(PASSWORD);
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe("admin routes without a session", () => {
  // The id is deliberately not a UUID: a 401 (not a 400) proves requireAuth
  // runs before payload validation and leaks nothing to anonymous callers.
  const invalidId = "not-a-uuid";

  it("rejects every admin endpoint with 401 UNAUTHORIZED", async () => {
    const responses = await Promise.all([
      request(app).get("/api/admin/me"),
      request(app).get("/api/admin/reports"),
      request(app).get(`/api/admin/reports/${invalidId}`),
      request(app).get(`/api/admin/reports/${invalidId}/nearby`),
      request(app).patch(`/api/admin/reports/${invalidId}/approve`),
      request(app).patch(`/api/admin/reports/${invalidId}/reject`).send({ reason: "qualquer" }),
      request(app)
        .patch(`/api/admin/reports/${invalidId}/duplicate`)
        .send({ duplicate_of: invalidId }),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    }
  });

  it("does not set a session cookie for anonymous requests", async () => {
    const res = await request(app).get("/api/admin/me");
    expect(res.headers["set-cookie"]).toBeUndefined();
  });
});

describe("POST /api/admin/login", () => {
  it("rejects a missing body with the error envelope", async () => {
    const res = await request(app).post("/api/admin/login").send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(findAdminByEmail).not.toHaveBeenCalled();
  });

  it("rejects an invalid email", async () => {
    const res = await request(app)
      .post("/api/admin/login")
      .send({ email: "nao-e-email", password: PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("answers 401 with the same message for unknown email and wrong password", async () => {
    const unknown = await request(app)
      .post("/api/admin/login")
      .send({ email: "ninguem@existe.com", password: PASSWORD });

    vi.mocked(findAdminByEmail).mockResolvedValue({ ...ADMIN, password_hash: passwordHash });
    const wrongPassword = await request(app)
      .post("/api/admin/login")
      .send({ email: ADMIN.email, password: "outra-senha" });

    expect(unknown.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(unknown.body.error.code).toBe("INVALID_CREDENTIALS");
    // Identical answer for both cases: login cannot reveal which emails exist.
    expect(unknown.body.error.message).toBe(wrongPassword.body.error.message);
  });

  it("starts a session, hides the hash and marks the cookie HttpOnly", async () => {
    vi.mocked(findAdminByEmail).mockResolvedValue({ ...ADMIN, password_hash: passwordHash });

    const res = await request(app)
      .post("/api/admin/login")
      .send({ email: ADMIN.email, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.admin).toEqual(ADMIN);
    expect(res.body.admin).not.toHaveProperty("password_hash");

    const setCookie = res.headers["set-cookie"]?.[0] ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
  });

  it("matches the e-mail case-insensitively", async () => {
    vi.mocked(findAdminByEmail).mockResolvedValue({ ...ADMIN, password_hash: passwordHash });

    const res = await request(app)
      .post("/api/admin/login")
      .send({ email: "  ADMIN@RUAS.com ", password: PASSWORD });

    expect(res.status).toBe(200);
    expect(findAdminByEmail).toHaveBeenCalledWith("admin@ruas.com");
  });
});

describe("session lifecycle", () => {
  it("keeps /me answerable while logged in and 401 after logout", async () => {
    const agent = await loginAsAdmin();
    vi.mocked(findAdminById).mockResolvedValue(ADMIN);

    const before = await agent.get("/api/admin/me");
    expect(before.status).toBe(200);
    expect(before.body.admin).toEqual(ADMIN);

    const logout = await agent.post("/api/admin/logout");
    expect(logout.status).toBe(200);

    const after = await agent.get("/api/admin/me");
    expect(after.status).toBe(401);
    expect(after.body.error.code).toBe("UNAUTHORIZED");
  });

  it("treats a session of a deleted admin as logged out", async () => {
    const agent = await loginAsAdmin();
    vi.mocked(findAdminById).mockResolvedValue(null);

    const res = await agent.get("/api/admin/me");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });
});

describe("GET /api/admin/reports (moderation queue)", () => {
  it("lists reports without reporter_contact but with photos", async () => {
    vi.mocked(findReportsByStatus).mockResolvedValue([makeReportRow()]);
    const agent = await loginAsAdmin();

    const res = await agent.get("/api/admin/reports");

    expect(res.status).toBe(200);
    expect(res.body.reports).toHaveLength(1);
    const report = res.body.reports[0];
    expect(report.id).toBe(REPORT_ID);
    expect(report.photos).toHaveLength(1);
    // Privacy rule: contact data never leaves the detail endpoint.
    expect(report).not.toHaveProperty("reporter_contact");
    expect(JSON.stringify(res.body)).not.toContain("maria@exemplo.com");
  });

  it("defaults the queue to pending and validates the status filter", async () => {
    vi.mocked(findReportsByStatus).mockResolvedValue([]);
    const agent = await loginAsAdmin();

    await agent.get("/api/admin/reports");
    expect(findReportsByStatus).toHaveBeenCalledWith("pending");

    const invalid = await agent.get("/api/admin/reports?status=qualquer");
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("accepts an explicit status filter", async () => {
    vi.mocked(findReportsByStatus).mockResolvedValue([]);
    const agent = await loginAsAdmin();

    const res = await agent.get("/api/admin/reports?status=rejected");

    expect(res.status).toBe(200);
    expect(findReportsByStatus).toHaveBeenCalledWith("rejected");
  });
});

describe("GET /api/admin/reports/:id (detail)", () => {
  it("includes reporter_contact only here", async () => {
    vi.mocked(findReportById).mockResolvedValue(makeReportRow({ status: "open" }));
    const agent = await loginAsAdmin();

    const res = await agent.get(`/api/admin/reports/${REPORT_ID}`);

    expect(res.status).toBe(200);
    expect(res.body.report.reporter_contact).toBe("maria@exemplo.com");
  });

  it("answers 404 for an unknown report", async () => {
    vi.mocked(findReportById).mockResolvedValue(null);
    const agent = await loginAsAdmin();

    const res = await agent.get(`/api/admin/reports/${REPORT_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("REPORT_NOT_FOUND");
  });
});

describe("GET /api/admin/reports/:id/nearby", () => {
  it("queries approved reports within 50 meters and strips contact data", async () => {
    vi.mocked(findReportById).mockResolvedValue(makeReportRow());
    vi.mocked(findApprovedNearby).mockResolvedValue([
      {
        ...makeReportRow({
          id: TARGET_ID,
          status: "open",
          approved_at: new Date("2026-01-11T12:00:00Z"),
        }),
        distance_meters: 12.5,
      },
    ]);
    const agent = await loginAsAdmin();

    const res = await agent.get(`/api/admin/reports/${REPORT_ID}/nearby`);

    expect(res.status).toBe(200);
    expect(findApprovedNearby).toHaveBeenCalledWith(REPORT_ID, -22.2211, -54.8056, 50);
    expect(res.body.reports[0].distance_meters).toBe(12.5);
    expect(res.body.reports[0]).not.toHaveProperty("reporter_contact");
  });

  it("answers 404 when the source report does not exist", async () => {
    vi.mocked(findReportById).mockResolvedValue(null);
    const agent = await loginAsAdmin();

    const res = await agent.get(`/api/admin/reports/${REPORT_ID}/nearby`);

    expect(res.status).toBe(404);
    expect(findApprovedNearby).not.toHaveBeenCalled();
  });
});

describe("moderation transitions", () => {
  it("approves a pending report (pending → open)", async () => {
    vi.mocked(updateReportStatusFromPending).mockResolvedValue(true);
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/reports/${REPORT_ID}/approve`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(updateReportStatusFromPending).toHaveBeenCalledWith(REPORT_ID, { status: "open" });
  });

  it("rejects a pending report with its reason", async () => {
    vi.mocked(updateReportStatusFromPending).mockResolvedValue(true);
    const agent = await loginAsAdmin();

    const res = await agent
      .patch(`/api/admin/reports/${REPORT_ID}/reject`)
      .send({ reason: "A foto não mostra o problema na rua." });

    expect(res.status).toBe(200);
    expect(updateReportStatusFromPending).toHaveBeenCalledWith(REPORT_ID, {
      status: "rejected",
      rejectionReason: "A foto não mostra o problema na rua.",
    });
  });

  it("requires a reason to reject (even with a session)", async () => {
    const agent = await loginAsAdmin();

    const missing = await agent.patch(`/api/admin/reports/${REPORT_ID}/reject`).send({});
    const tooShort = await agent
      .patch(`/api/admin/reports/${REPORT_ID}/reject`)
      .send({ reason: "ok" });

    expect(missing.status).toBe(400);
    expect(tooShort.status).toBe(400);
    expect(updateReportStatusFromPending).not.toHaveBeenCalled();
  });

  it("marks a report as duplicate pointing at another report", async () => {
    vi.mocked(reportExists).mockResolvedValue(true);
    vi.mocked(updateReportStatusFromPending).mockResolvedValue(true);
    const agent = await loginAsAdmin();

    const res = await agent
      .patch(`/api/admin/reports/${REPORT_ID}/duplicate`)
      .send({ duplicate_of: TARGET_ID });

    expect(res.status).toBe(200);
    expect(updateReportStatusFromPending).toHaveBeenCalledWith(REPORT_ID, {
      status: "duplicate",
      duplicateOf: TARGET_ID,
    });
  });

  it("refuses duplicate_of pointing at the report itself", async () => {
    const agent = await loginAsAdmin();

    const res = await agent
      .patch(`/api/admin/reports/${REPORT_ID}/duplicate`)
      .send({ duplicate_of: REPORT_ID });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("DUPLICATE_SELF");
    expect(updateReportStatusFromPending).not.toHaveBeenCalled();
  });

  it("refuses duplicate_of pointing at a report that does not exist", async () => {
    vi.mocked(reportExists).mockResolvedValue(false);
    const agent = await loginAsAdmin();

    const res = await agent
      .patch(`/api/admin/reports/${REPORT_ID}/duplicate`)
      .send({ duplicate_of: TARGET_ID });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("DUPLICATE_TARGET_NOT_FOUND");
    expect(updateReportStatusFromPending).not.toHaveBeenCalled();
  });

  it("answers 409 when the report is no longer pending", async () => {
    vi.mocked(updateReportStatusFromPending).mockResolvedValue(false);
    vi.mocked(findReportStatus).mockResolvedValue("open");
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/reports/${REPORT_ID}/approve`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INVALID_STATUS_TRANSITION");
  });

  it("answers 404 when the report does not exist", async () => {
    vi.mocked(updateReportStatusFromPending).mockResolvedValue(false);
    vi.mocked(findReportStatus).mockResolvedValue(null);
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/reports/${REPORT_ID}/approve`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("REPORT_NOT_FOUND");
  });
});
