import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { ZodError } from "zod";
import type { Analyzer } from "./analyzer.js";
import { analyzeRequestSchema } from "./schemas.js";
import {
  InvalidImageError,
  validateAndSanitizeImages,
} from "./imageValidation.js";

export interface AppOptions {
  analyzer: Analyzer;
  frontendOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  trustProxyHops?: number;
}

export function createApp(options: AppOptions) {
  const app = express();
  app.disable("x-powered-by");
  if (options.trustProxyHops) app.set("trust proxy", options.trustProxyHops);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || options.frontendOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error("Origin is not allowed."));
        }
      },
      methods: ["GET", "POST"],
      allowedHeaders: ["Content-Type"],
    }),
  );
  app.use("/api", (_request, response, next) => {
    response.setHeader("Cache-Control", "no-store, private");
    next();
  });
  app.use(express.json({ limit: "22mb", strict: true }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post(
    "/api/analyze",
    rateLimit({
      windowMs: options.rateLimitWindowMs,
      limit: options.rateLimitMaxRequests,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { error: "Too many requests. Please wait before trying again." },
    }),
    async (request, response, next) => {
      const parsed = analyzeRequestSchema.safeParse(request.body);
      if (!parsed.success) {
        response.status(400).json({ error: "Provide a description or image in the supported format." });
        return;
      }

      try {
        const images = await validateAndSanitizeImages(parsed.data.images);
        const result = await options.analyzer.analyze({
          ...parsed.data,
          images,
        });
        response.json(result);
      } catch (error) {
        if (error instanceof InvalidImageError) {
          response.status(400).json({ error: "One or more images are invalid or unsupported." });
          return;
        }
        console.error(
          "Health information request failed.",
          error instanceof Error ? error.name : "UnknownError",
        );
        next(error);
      }
    },
  );

  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    if (response.headersSent) return;
    if (error instanceof ZodError) {
      response.status(400).json({ error: "The request was not valid." });
      return;
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "type" in error &&
      error.type === "entity.too.large"
    ) {
      response.status(413).json({ error: "The request is too large. Reduce the image size and try again." });
      return;
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "type" in error &&
      error.type === "entity.parse.failed"
    ) {
      response.status(400).json({ error: "The request body must be valid JSON." });
      return;
    }
    if (error instanceof Error && error.message === "Origin is not allowed.") {
      response.status(403).json({ error: "This application origin is not allowed." });
      return;
    }
    response.status(502).json({
      error: "Health information is temporarily unavailable. Please try again later.",
    });
  };
  app.use(errorHandler);

  return app;
}
