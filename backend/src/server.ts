import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createGeminiAnalyzer } from "./analyzer.js";
import { createApp } from "./app.js";

dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const port = Number(process.env.PORT ?? "8000");
const apiKey = process.env.GEMINI_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim();
const frontendOrigins = (process.env.FRONTEND_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const rateLimitWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? "60000");
const rateLimitMaxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? "10");
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? "0");

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT must be a valid TCP port.");
}
if (!apiKey) {
  throw new Error("GEMINI_API_KEY must be configured on the server.");
}
if (!model) {
  throw new Error("GEMINI_MODEL must name a model enabled for this Google AI project.");
}
if (
  frontendOrigins.length === 0 ||
  !Number.isInteger(rateLimitWindowMs) ||
  rateLimitWindowMs < 1_000 ||
  !Number.isInteger(rateLimitMaxRequests) ||
  rateLimitMaxRequests < 1 ||
  !Number.isInteger(trustProxyHops) ||
  trustProxyHops < 0 ||
  trustProxyHops > 5
) {
  throw new Error("CORS and rate-limit configuration is invalid.");
}

const app = createApp({
  analyzer: createGeminiAnalyzer(apiKey, model),
  frontendOrigins,
  rateLimitWindowMs,
  rateLimitMaxRequests,
  trustProxyHops,
});

app.listen(port, "0.0.0.0", () => {
  console.info(`HealthLens API listening on port ${port}.`);
});
