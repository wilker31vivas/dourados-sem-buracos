import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.js";

// A minimal valid 1x1 PNG so multipart bodies pass the mimetype filter.
const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const validFields = {
  address_text: "Rua Andrés, frente à casa amarela nº 2",
  neighborhood: "Centro",
  severity: "low",
  lat: "-22.2211",
  lng: "-54.8056",
  turnstile_token: "dummy-token",
};

function postReport(fields: Record<string, string>, photos: Buffer[] = []) {
  const req = request(app).post("/api/reports");
  for (const [key, value] of Object.entries(fields)) {
    req.field(key, value);
  }
  for (const photo of photos) {
    req.attach("photos", photo, "photo.png");
  }
  return req;
}

describe("POST /api/reports validation", () => {
  it("rejects a report with missing fields using the error envelope", async () => {
    const res = await request(app).post("/api/reports").field("severity", "low");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error.code", "VALIDATION_ERROR");
    expect(typeof res.body.error.message).toBe("string");
  });

  it("rejects an invalid severity", async () => {
    const res = await postReport({ ...validFields, severity: "catastrofico" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects coordinates outside valid ranges", async () => {
    const res = await postReport({ ...validFields, lat: "999" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a report without a turnstile token", async () => {
    const { turnstile_token: _omitted, ...withoutToken } = validFields;
    const res = await postReport(withoutToken, [PNG_1PX]);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a report without photos", async () => {
    const res = await postReport(validFields);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("PHOTOS_REQUIRED");
    expect(res.body.error.message).toBe("Envie ao menos uma foto do problema.");
  });

  it("rejects files that are not images", async () => {
    const res = await request(app)
      .post("/api/reports")
      .field("address_text", validFields.address_text)
      .field("neighborhood", validFields.neighborhood)
      .field("severity", validFields.severity)
      .field("lat", validFields.lat)
      .field("lng", validFields.lng)
      .field("turnstile_token", validFields.turnstile_token)
      .attach("photos", Buffer.from("%PDF-1.7 fake"), {
        filename: "doc.pdf",
        contentType: "application/pdf",
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_PHOTO_TYPE");
  });
});
