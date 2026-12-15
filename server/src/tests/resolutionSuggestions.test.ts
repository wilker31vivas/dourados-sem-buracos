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
  markReportResolved,
  reportExists,
  updateReportStatusFromPending,
} from "../repositories/adminRepository.js";
import {
  acceptResolutionSuggestion,
  dismissResolutionSuggestion,
  findSuggestionsByStatus,
  insertResolutionSuggestion,
} from "../repositories/resolutionSuggestionRepository.js";
import { deleteUploadedPhoto, uploadReportPhoto } from "../services/cloudinaryService.js";

// Same no-database style as the other suites: repositories and Cloudinary are
// stubs, sessions use the in-memory store and rate limits are off.
vi.mock("../repositories/adminRepository.js", () => ({
  findAdminByEmail: vi.fn(),
  findAdminById: vi.fn(),
  findApprovedNearby: vi.fn(),
  findReportById: vi.fn(),
  findReportStatus: vi.fn(),
  findReportsByStatus: vi.fn(),
  markReportResolved: vi.fn(),
  reportExists: vi.fn(),
  updateReportStatusFromPending: vi.fn(),
}));

vi.mock("../repositories/resolutionSuggestionRepository.js", () => ({
  acceptResolutionSuggestion: vi.fn(),
  dismissResolutionSuggestion: vi.fn(),
  findSuggestionsByStatus: vi.fn(),
  insertResolutionSuggestion: vi.fn(),
}));

vi.mock("../services/cloudinaryService.js", () => ({
  deleteUploadedPhoto: vi.fn(),
  uploadReportPhoto: vi.fn(),
}));

const REPORT_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const SUGGESTION_ID = "11111111-2222-4333-8444-555555555555";
const ADMIN = { id: "99999999-8888-4777-8666-555555555555", email: "admin@ruas.com" };
const PASSWORD = "senha-segura-123";

// A minimal valid 1x1 PNG so multipart bodies pass the mimetype filter.
const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

let passwordHash: string;

async function loginAsAdmin() {
  const agent = request.agent(app);
  vi.mocked(findAdminByEmail).mockResolvedValue({ ...ADMIN, password_hash: passwordHash });
  const res = await agent
    .post("/api/admin/login")
    .send({ email: ADMIN.email, password: PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

function postSuggestion(fields: Record<string, string>, photo?: Buffer) {
  const req = request(app).post(`/api/reports/${REPORT_ID}/resolution-suggestions`);
  for (const [key, value] of Object.entries(fields)) {
    req.field(key, value);
  }
  if (photo) {
    req.attach("photo", photo, "photo.png");
  }
  return req;
}

beforeAll(async () => {
  passwordHash = await hash(PASSWORD);
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /api/reports/:id/resolution-suggestions visibility", () => {
  // Hidden reports (pending/rejected/duplicate) and missing ones must be
  // indistinguishable: 404, never 403, so the endpoint cannot confirm that a
  // report under moderation exists.
  it("answers 404 for reports that are not public", async () => {
    for (const status of [null, "pending", "rejected", "duplicate"] as const) {
      vi.mocked(findReportStatus).mockResolvedValue(status);

      const res = await postSuggestion({ comment: "Já asfaltaram." });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("REPORT_NOT_FOUND");
    }
    expect(insertResolutionSuggestion).not.toHaveBeenCalled();
  });

  it("answers 409 when the report is already resolved", async () => {
    vi.mocked(findReportStatus).mockResolvedValue("resolved");

    const res = await postSuggestion({ comment: "Já asfaltaram." });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("REPORT_ALREADY_RESOLVED");
    expect(insertResolutionSuggestion).not.toHaveBeenCalled();
  });
});

describe("POST /api/reports/:id/resolution-suggestions validation", () => {
  beforeEach(() => {
    vi.mocked(findReportStatus).mockResolvedValue("open");
  });

  it("rejects a suggestion with neither comment nor photo", async () => {
    const res = await postSuggestion({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("SUGGESTION_EMPTY");
    expect(insertResolutionSuggestion).not.toHaveBeenCalled();
  });

  it("rejects a comment longer than 500 characters", async () => {
    const res = await postSuggestion({ comment: "x".repeat(501) });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(insertResolutionSuggestion).not.toHaveBeenCalled();
  });

  it("rejects an invalid report id before touching the database", async () => {
    const res = await request(app)
      .post("/api/reports/not-a-uuid/resolution-suggestions")
      .field("comment", "Já asfaltaram.");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(findReportStatus).not.toHaveBeenCalled();
  });

  it("rejects files that are not images", async () => {
    const res = await request(app)
      .post(`/api/reports/${REPORT_ID}/resolution-suggestions`)
      .field("comment", "Consertaram.")
      .attach("photo", Buffer.from("%PDF-1.7 fake"), {
        filename: "doc.pdf",
        contentType: "application/pdf",
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_PHOTO_TYPE");
    expect(uploadReportPhoto).not.toHaveBeenCalled();
  });
});

describe("POST /api/reports/:id/resolution-suggestions creation", () => {
  beforeEach(() => {
    vi.mocked(findReportStatus).mockResolvedValue("open");
  });

  it("creates a comment-only suggestion on an open report", async () => {
    vi.mocked(insertResolutionSuggestion).mockResolvedValue({ id: SUGGESTION_ID });

    const res = await postSuggestion({ comment: "  Já asfaltaram na terça.  " });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: SUGGESTION_ID });
    expect(insertResolutionSuggestion).toHaveBeenCalledWith(
      REPORT_ID,
      "Já asfaltaram na terça.",
      null,
    );
    expect(uploadReportPhoto).not.toHaveBeenCalled();
  });

  it("uploads an optional photo and stores its URL", async () => {
    vi.mocked(uploadReportPhoto).mockResolvedValue({
      url: "https://res.cloudinary.com/demo/solution.jpg",
      publicId: "ruas/solution",
    });
    vi.mocked(insertResolutionSuggestion).mockResolvedValue({ id: SUGGESTION_ID });

    const res = await postSuggestion({ comment: "Consertaram." }, PNG_1PX);

    expect(res.status).toBe(201);
    expect(uploadReportPhoto).toHaveBeenCalledWith(expect.any(Buffer), "ruas-de-dourados/suggestions");
    expect(insertResolutionSuggestion).toHaveBeenCalledWith(
      REPORT_ID,
      "Consertaram.",
      "https://res.cloudinary.com/demo/solution.jpg",
    );
  });

  it("cleans up the uploaded photo when the insert fails", async () => {
    vi.mocked(uploadReportPhoto).mockResolvedValue({
      url: "https://res.cloudinary.com/demo/solution.jpg",
      publicId: "ruas/solution",
    });
    vi.mocked(insertResolutionSuggestion).mockRejectedValue(new Error("db down"));

    const res = await postSuggestion({ comment: "Consertaram." }, PNG_1PX);

    expect(res.status).toBe(500);
    expect(deleteUploadedPhoto).toHaveBeenCalledWith("ruas/solution");
  });
});

describe("resolution suggestions without a session", () => {
  const invalidId = "not-a-uuid";

  it("rejects every suggestion admin endpoint with 401 UNAUTHORIZED", async () => {
    const responses = await Promise.all([
      request(app).get("/api/admin/resolution-suggestions"),
      request(app).patch(`/api/admin/resolution-suggestions/${invalidId}/accept`),
      request(app).patch(`/api/admin/resolution-suggestions/${invalidId}/dismiss`),
      request(app).patch(`/api/admin/reports/${invalidId}/resolve`),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    }
    expect(findSuggestionsByStatus).not.toHaveBeenCalled();
    expect(markReportResolved).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/resolution-suggestions", () => {
  it("lists suggestions with their report context", async () => {
    vi.mocked(findSuggestionsByStatus).mockResolvedValue([
      {
        id: SUGGESTION_ID,
        report_id: REPORT_ID,
        comment: "Já asfaltaram.",
        photo_url: null,
        status: "pending",
        created_at: new Date("2026-01-12T12:00:00Z"),
        address_text: "Rua Andrés, frente à casa amarela nº 2",
        neighborhood: "Centro",
        severity: "high",
        report_status: "open",
      },
    ]);
    const agent = await loginAsAdmin();

    const res = await agent.get("/api/admin/resolution-suggestions");

    expect(res.status).toBe(200);
    expect(res.body.suggestions).toHaveLength(1);
    expect(res.body.suggestions[0].id).toBe(SUGGESTION_ID);
    expect(findSuggestionsByStatus).toHaveBeenCalledWith("pending");
  });

  it("defaults to pending and validates the status filter", async () => {
    vi.mocked(findSuggestionsByStatus).mockResolvedValue([]);
    const agent = await loginAsAdmin();

    const invalid = await agent.get("/api/admin/resolution-suggestions?status=qualquer");

    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    expect(findSuggestionsByStatus).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/admin/resolution-suggestions/:id/accept | /dismiss", () => {
  it("accepts a suggestion (which resolves its report in the same transaction)", async () => {
    vi.mocked(acceptResolutionSuggestion).mockResolvedValue("accepted");
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/resolution-suggestions/${SUGGESTION_ID}/accept`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(acceptResolutionSuggestion).toHaveBeenCalledWith(SUGGESTION_ID);
  });

  it("answers 404 for an unknown suggestion and 409 for one already handled", async () => {
    const agent = await loginAsAdmin();

    vi.mocked(acceptResolutionSuggestion).mockResolvedValue("suggestion_not_found");
    const missing = await agent.patch(`/api/admin/resolution-suggestions/${SUGGESTION_ID}/accept`);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("SUGGESTION_NOT_FOUND");

    vi.mocked(acceptResolutionSuggestion).mockResolvedValue("suggestion_not_pending");
    const handled = await agent.patch(`/api/admin/resolution-suggestions/${SUGGESTION_ID}/accept`);
    expect(handled.status).toBe(409);
    expect(handled.body.error.code).toBe("SUGGESTION_ALREADY_HANDLED");
  });

  it("answers 409 when the report is no longer open", async () => {
    vi.mocked(acceptResolutionSuggestion).mockResolvedValue("report_not_open");
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/resolution-suggestions/${SUGGESTION_ID}/accept`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INVALID_STATUS_TRANSITION");
  });

  it("dismisses a pending suggestion without touching the report", async () => {
    vi.mocked(dismissResolutionSuggestion).mockResolvedValue("dismissed");
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/resolution-suggestions/${SUGGESTION_ID}/dismiss`);

    expect(res.status).toBe(200);
    expect(dismissResolutionSuggestion).toHaveBeenCalledWith(SUGGESTION_ID);
    expect(acceptResolutionSuggestion).not.toHaveBeenCalled();
  });

  it("answers 404 when dismissing a suggestion that does not exist", async () => {
    vi.mocked(dismissResolutionSuggestion).mockResolvedValue("suggestion_not_found");
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/resolution-suggestions/${SUGGESTION_ID}/dismiss`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("SUGGESTION_NOT_FOUND");
  });
});

describe("PATCH /api/admin/reports/:id/resolve", () => {
  it("marks an open report as resolved", async () => {
    vi.mocked(markReportResolved).mockResolvedValue(true);
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/reports/${REPORT_ID}/resolve`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(markReportResolved).toHaveBeenCalledWith(REPORT_ID);
  });

  it("answers 409 when the report is not open", async () => {
    vi.mocked(markReportResolved).mockResolvedValue(false);
    vi.mocked(findReportStatus).mockResolvedValue("resolved");
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/reports/${REPORT_ID}/resolve`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INVALID_STATUS_TRANSITION");
  });

  it("answers 404 when the report does not exist", async () => {
    vi.mocked(markReportResolved).mockResolvedValue(false);
    vi.mocked(findReportStatus).mockResolvedValue(null);
    const agent = await loginAsAdmin();

    const res = await agent.patch(`/api/admin/reports/${REPORT_ID}/resolve`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("REPORT_NOT_FOUND");
  });
});
