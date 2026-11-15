import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import request from "supertest";
import { createApp } from "../backend/src/app.js";
import type { HealthInformation } from "../backend/src/schemas.js";

const fakeResult: HealthInformation = {
  summary: "This information is general and cannot determine the cause.",
  possible_explanations: ["Several explanations are possible."],
  next_steps: [{ step: "Discuss persistent concerns with a clinician.", category: "clinician" }],
  questions_for_clinician: ["What changes should prompt follow-up?"],
  disclaimer: "This is not a diagnosis.",
};

function makeApp(maxRequests = 10) {
  return createApp({
    analyzer: {
      async analyze() {
        return fakeResult;
      },
    },
    frontendOrigins: ["http://localhost:3000"],
    rateLimitWindowMs: 60_000,
    rateLimitMaxRequests: maxRequests,
  });
}

describe("HealthLens API", () => {
  it("reports API health without exposing configuration", async () => {
    const response = await request(makeApp()).get("/api/health").expect(200);
    assert.deepEqual(response.body, { status: "ok" });
    assert.equal(response.headers["x-powered-by"], undefined);
    assert.match(response.headers["cache-control"], /no-store/);
  });

  it("returns validated informational content for a text-only request", async () => {
    const response = await request(makeApp())
      .post("/api/analyze")
      .send({ description: "A mild headache since this morning.", images: [] })
      .expect(200);
    assert.equal(response.body.summary, fakeResult.summary);
    assert.match(response.headers["cache-control"], /no-store/);
  });

  it("accepts a valid image-only request after image sanitization", async () => {
    const png = await sharp({
      create: {
        width: 8,
        height: 8,
        channels: 3,
        background: "#ffffff",
      },
    })
      .png()
      .toBuffer();
    const response = await request(makeApp())
      .post("/api/analyze")
      .send({
        description: "",
        images: [{ mimeType: "image/png", data: png.toString("base64") }],
      })
      .expect(200);
    assert.equal(response.body.summary, fakeResult.summary);
  });

  it("rejects requests with no text or images", async () => {
    const response = await request(makeApp())
      .post("/api/analyze")
      .send({ description: " ", images: [] })
      .expect(400);
    assert.match(response.headers["cache-control"], /no-store/);
  });

  it("rejects images whose bytes do not match the declared type", async () => {
    await request(makeApp())
      .post("/api/analyze")
      .send({ description: "", images: [{ mimeType: "image/png", data: Buffer.from("not png").toString("base64") }] })
      .expect(400);
  });

  it("rejects a disallowed browser origin", async () => {
    await request(makeApp())
      .post("/api/analyze")
      .set("Origin", "https://unexpected.example")
      .send({ description: "A concern", images: [] })
      .expect(403);
  });

  it("rate limits repeated analysis requests", async () => {
    const app = makeApp(1);
    await request(app).post("/api/analyze").send({ description: "A concern", images: [] }).expect(200);
    await request(app)
      .post("/api/analyze")
      .send({ description: "Another concern", images: [] })
      .expect(429);
  });
});
