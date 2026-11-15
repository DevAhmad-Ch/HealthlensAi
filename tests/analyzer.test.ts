import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { analyzeRequestSchema, healthInformationSchema } from "../backend/src/schemas.js";
import { validateAndSanitizeImages } from "../backend/src/imageValidation.js";

describe("request and model-output validation", () => {
  it("accepts a text-only request and trims the description", () => {
    const result = analyzeRequestSchema.parse({ description: "  Concern  ", images: [] });
    assert.equal(result.description, "Concern");
  });

  it("rejects an oversized description", () => {
    const result = analyzeRequestSchema.safeParse({
      description: "x".repeat(3_001),
      images: [],
    });
    assert.equal(result.success, false);
  });

  it("decodes, resizes, and strips image metadata before provider processing", async () => {
    const source = await sharp({
      create: {
        width: 3_000,
        height: 100,
        channels: 3,
        background: "#ffffff",
      },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const [image] = await validateAndSanitizeImages([
      { mimeType: "image/jpeg", data: source.toString("base64") },
    ]);
    const output = Buffer.from(image.data, "base64");
    const metadata = await sharp(output).metadata();

    assert.ok(metadata.width && metadata.width <= 2_048);
    assert.equal(metadata.orientation, undefined);
  });

  it("rejects a spoofed image signature", async () => {
    await assert.rejects(() =>
      validateAndSanitizeImages([
        { mimeType: "image/png", data: Buffer.from("not an image").toString("base64") },
      ]),
    );
  });

  it("rejects model output that does not match the response contract", () => {
    const result = healthInformationSchema.safeParse({
      summary: "General information only.",
      possible_explanations: [],
      next_steps: [],
      questions_for_clinician: [],
      disclaimer: "Not a diagnosis.",
    });
    assert.equal(result.success, false);
  });
});
