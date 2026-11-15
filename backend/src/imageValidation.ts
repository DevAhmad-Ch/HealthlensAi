import sharp from "sharp";
import type { AnalyzeRequest } from "./schemas.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 20_000_000;

export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidImageError";
  }
}

export interface ValidatedImage {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  data: string;
}

function hasExpectedSignature(
  mimeType: ValidatedImage["mimeType"],
  bytes: Buffer,
): boolean {
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  return (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  );
}

export async function validateAndSanitizeImages(
  images: AnalyzeRequest["images"],
): Promise<ValidatedImage[]> {
  const sanitized: ValidatedImage[] = [];

  for (const { mimeType, data } of images) {
    const bytes = Buffer.from(data, "base64");
    if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) {
      throw new InvalidImageError("Each image must be smaller than 5 MB.");
    }
    if (!hasExpectedSignature(mimeType, bytes)) {
      throw new InvalidImageError("An image's content does not match its declared file type.");
    }

    try {
      const input = sharp(bytes, {
        failOn: "error",
        limitInputPixels: MAX_IMAGE_PIXELS,
        animated: false,
      });
      const metadata = await input.metadata();
      const expectedFormat = {
        "image/jpeg": "jpeg",
        "image/png": "png",
        "image/webp": "webp",
      }[mimeType];
      if (metadata.format !== expectedFormat || !metadata.width || !metadata.height) {
        throw new InvalidImageError("The image is invalid or unsupported.");
      }

      const output = await sharp(bytes, {
        failOn: "error",
        limitInputPixels: MAX_IMAGE_PIXELS,
        animated: false,
      })
        .rotate()
        .resize({
          width: 2048,
          height: 2048,
          fit: "inside",
          withoutEnlargement: true,
        })
        .toFormat(expectedFormat, {
          ...(expectedFormat === "jpeg" ? { quality: 88 } : {}),
          ...(expectedFormat === "webp" ? { quality: 88 } : {}),
        })
        .toBuffer();

      sanitized.push({ mimeType, data: output.toString("base64") });
    } catch (error) {
      if (error instanceof InvalidImageError) throw error;
      throw new InvalidImageError("The image is invalid or could not be processed.");
    }
  }

  return sanitized;
}
