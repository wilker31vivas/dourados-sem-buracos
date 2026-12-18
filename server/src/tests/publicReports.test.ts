import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import {
  countPublicReports,
  findPublicReportById,
  findPublicReports,
  findPublicStats,
} from "../repositories/publicReportRepository.js";
import type { PublicReportRow } from "../repositories/publicReportRepository.js";

// Same style as admin.test.ts: no database, repository calls are stubs.
vi.mock("../repositories/publicReportRepository.js", () => ({
  countPublicReports: vi.fn(),
  findPublicReportById: vi.fn(),
  findPublicReports: vi.fn(),
  findPublicStats: vi.fn(),
}));

const REPORT_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

function makeRow(overrides: Partial<PublicReportRow> = {}): PublicReportRow {
  return {
    id: REPORT_ID,
    address_text: "Rua Andrés, frente à casa amarela nº 2",
    neighborhood: "Centro",
    severity: "high",
    status: "open",
    description: "Buraco grande no meio da pista",
    reporter_name: "Maria",
    created_at: new Date("2026-01-10T12:00:00Z"),
    approved_at: new Date("2026-01-11T12:00:00Z"),
    resolved_at: null,
    lat: -22.2211,
    lng: -54.8056,
    photos: [{ url: "https://example.com/photo.jpg" }],
    days_open: 147,
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/reports validation", () => {
  it("rejects a malformed bbox", async () => {
    const res = await request(app).get("/api/reports?bbox=1,2,3");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(findPublicReports).not.toHaveBeenCalled();
  });

  it("rejects an inverted bbox", async () => {
    const res = await request(app).get("/api/reports?bbox=10,10,5,5");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects an unknown severity", async () => {
    const res = await request(app).get("/api/reports?severity=catastrofico");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  // pending/rejected/duplicate are not filterable because they are not public.
  it("rejects a status outside the public ones", async () => {
    const res = await request(app).get("/api/reports?status=pending");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(findPublicReports).not.toHaveBeenCalled();
  });

  it("rejects out-of-range pagination", async () => {
    const zeroPage = await request(app).get("/api/reports?page=0");
    const hugeLimit = await request(app).get("/api/reports?limit=500");

    expect(zeroPage.status).toBe(400);
    expect(hugeLimit.status).toBe(400);
    expect(zeroPage.body.error.code).toBe("VALIDATION_ERROR");
    expect(hugeLimit.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("defaults to page 1 with limit 20", async () => {
    vi.mocked(findPublicReports).mockResolvedValue([]);
    vi.mocked(countPublicReports).mockResolvedValue(0);

    const res = await request(app).get("/api/reports");

    expect(res.status).toBe(200);
    expect(findPublicReports).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 20 }),
    );
  });
});

describe("GET /api/reports (list)", () => {
  it("returns the public shape with days_open and pagination metadata", async () => {
    vi.mocked(findPublicReports).mockResolvedValue([makeRow({ status: "resolved", days_open: 30 })]);
    vi.mocked(countPublicReports).mockResolvedValue(41);

    const res = await request(app).get("/api/reports?neighborhood=Centro&severity=high");

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(41);
    expect(res.body.page).toBe(1);
    expect(res.body.pages).toBe(3);
    expect(res.body.reports).toHaveLength(1);
    const report = res.body.reports[0];
    expect(report.id).toBe(REPORT_ID);
    expect(report.status).toBe("resolved");
    expect(report.days_open).toBe(30);
    expect(report.photos).toEqual([{ url: "https://example.com/photo.jpg" }]);
    expect(findPublicReports).toHaveBeenCalledWith(
      expect.objectContaining({ neighborhood: "Centro", severity: "high" }),
    );
  });

  // The SQL already filters by status; this pins the second layer: even a
  // repository row that somehow is not public never reaches the response.
  it("drops any row that is not open or resolved", async () => {
    vi.mocked(findPublicReports).mockResolvedValue([
      makeRow(),
      makeRow({ status: "pending" }),
      makeRow({ status: "rejected" }),
    ]);
    vi.mocked(countPublicReports).mockResolvedValue(3);

    const res = await request(app).get("/api/reports");

    expect(res.status).toBe(200);
    expect(res.body.reports).toHaveLength(1);
    expect(res.body.reports[0].status).toBe("open");
  });

  it("never leaks personal or moderation data", async () => {
    const leakyRow = Object.assign(makeRow(), {
      reporter_contact: "maria@exemplo.com",
      rejection_reason: "foto ilegível",
      duplicate_of: REPORT_ID,
    });
    vi.mocked(findPublicReports).mockResolvedValue([leakyRow]);
    vi.mocked(countPublicReports).mockResolvedValue(1);

    const res = await request(app).get("/api/reports");

    expect(res.status).toBe(200);
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain("maria@exemplo.com");
    expect(serialized).not.toContain("foto ilegível");
    expect(res.body.reports[0]).not.toHaveProperty("reporter_contact");
    expect(res.body.reports[0]).not.toHaveProperty("rejection_reason");
  });
});

describe("GET /api/stats", () => {
  it("returns open, resolved, total and avg_open_days as numbers", async () => {
    vi.mocked(findPublicStats).mockResolvedValue({
      open: 12,
      resolved: 63,
      total: 75,
      avg_open_days: 12,
    });

    const res = await request(app).get("/api/stats");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ open: 12, resolved: 63, total: 75, avg_open_days: 12 });
    expect(findPublicStats).toHaveBeenCalledTimes(1);
  });

  it("returns zeroed stats when the repository has no public reports", async () => {
    vi.mocked(findPublicStats).mockResolvedValue({
      open: 0,
      resolved: 0,
      total: 0,
      avg_open_days: 0,
    });

    const res = await request(app).get("/api/stats");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ open: 0, resolved: 0, total: 0, avg_open_days: 0 });
  });

  it("normalizes unexpected repository values to non-negative integers", async () => {
    vi.mocked(findPublicStats).mockResolvedValue({
      open: -3,
      resolved: Number.NaN,
      total: 4.9,
      avg_open_days: 7.8,
    });

    const res = await request(app).get("/api/stats");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ open: 0, resolved: 0, total: 4, avg_open_days: 7 });
  });

  it("uses the standard error envelope when the repository fails", async () => {
    vi.mocked(findPublicStats).mockRejectedValue(new Error("db down"));

    const res = await request(app).get("/api/stats");

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(res.body)).not.toContain("db down");
  });
});

describe("GET /api/reports/:id (detail)", () => {
  it("returns the public report with days_open", async () => {
    vi.mocked(findPublicReportById).mockResolvedValue(makeRow({ days_open: 147 }));

    const res = await request(app).get(`/api/reports/${REPORT_ID}`);

    expect(res.status).toBe(200);
    expect(res.body.report.id).toBe(REPORT_ID);
    expect(res.body.report.days_open).toBe(147);
    expect(res.body.report).not.toHaveProperty("reporter_contact");
    expect(JSON.stringify(res.body)).not.toContain("maria@exemplo.com");
  });

  it("answers 404 for an unknown report", async () => {
    vi.mocked(findPublicReportById).mockResolvedValue(null);

    const res = await request(app).get(`/api/reports/${REPORT_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("REPORT_NOT_FOUND");
  });

  // A hidden report must be indistinguishable from a missing one: 404, never
  // 403, so the endpoint cannot confirm that a pending report exists.
  it("answers 404 when the repository returns a non-public row", async () => {
    vi.mocked(findPublicReportById).mockResolvedValue(makeRow({ status: "pending" }));

    const res = await request(app).get(`/api/reports/${REPORT_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("REPORT_NOT_FOUND");
  });

  it("rejects an invalid id", async () => {
    const res = await request(app).get("/api/reports/not-a-uuid");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(findPublicReportById).not.toHaveBeenCalled();
  });
});
