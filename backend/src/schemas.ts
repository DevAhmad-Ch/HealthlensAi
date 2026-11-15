import { z } from "zod";

const imageSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  data: z
    .string()
    .min(1)
    .max(7_000_000)
    .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
});

export const analyzeRequestSchema = z
  .object({
    description: z.string().trim().max(3_000).default(""),
    images: z.array(imageSchema).max(3).default([]),
  })
  .refine(
    ({ description, images }) => description.length > 0 || images.length > 0,
    "Add a short description or at least one image.",
  );

export const healthInformationSchema = z.object({
  summary: z.string().trim().min(1).max(1_200),
  possible_explanations: z.array(z.string().trim().min(1).max(400)).min(1).max(4),
  next_steps: z
    .array(
      z.object({
        step: z.string().trim().min(1).max(400),
        category: z.enum(["self_care", "clinician", "urgent_care"]),
      }),
    )
    .min(1)
    .max(5),
  questions_for_clinician: z.array(z.string().trim().min(1).max(300)).min(1).max(5),
  disclaimer: z.string().trim().min(1).max(500),
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
export type HealthInformation = z.infer<typeof healthInformationSchema>;
