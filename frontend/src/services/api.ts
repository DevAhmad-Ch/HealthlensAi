import type { HealthInformation, ImageInput } from "../types";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isHealthInformation(value: unknown): value is HealthInformation {
  if (!isRecord(value)) return false;
  const steps = value.next_steps;
  return (
    typeof value.summary === "string" &&
    Array.isArray(value.possible_explanations) &&
    value.possible_explanations.every((item) => typeof item === "string") &&
    Array.isArray(steps) &&
    steps.every(
      (item) =>
        isRecord(item) &&
        typeof item.step === "string" &&
        ["self_care", "clinician", "urgent_care"].includes(String(item.category)),
    ) &&
    Array.isArray(value.questions_for_clinician) &&
    value.questions_for_clinician.every((item) => typeof item === "string") &&
    typeof value.disclaimer === "string"
  );
}

async function encodeImage(file: File): Promise<ImageInput> {
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("Each image must be smaller than 5 MB.");
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read the selected image."));
        return;
      }
      resolve(reader.result);
    };
    reader.readAsDataURL(file);
  });
  const separator = dataUrl.indexOf(",");
  if (separator < 0) throw new Error("The selected image could not be prepared.");
  return {
    mimeType: file.type,
    data: dataUrl.slice(separator + 1),
  };
}

export async function analyzeSymptoms(
  description: string,
  files: File[],
  signal: AbortSignal,
): Promise<HealthInformation> {
  const images = await Promise.all(files.map(encodeImage));
  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description, images }),
    signal,
  });

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "We could not retrieve health information. Please try again later.";
    throw new Error(message);
  }
  if (!isHealthInformation(payload)) {
    throw new Error("The server returned an unexpected response. Please try again later.");
  }
  return payload;
}
