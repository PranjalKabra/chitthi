import { z } from "zod";
import { STICKER_OPTIONS } from "@/core/constants/letters";

const validStickers = STICKER_OPTIONS.map((s) => s.id) as [string, ...string[]];

export const createLetterSchema = z
  .object({
    subject: z.string().trim().max(80, "Subject is too long").optional(),
    body: z
      .string()
      .trim()
      .min(1, "Write at least a short line before sealing.")
      .max(5000, "Letters are limited to 5,000 characters."),
    originalLang: z.string().default("en-IN"),
    sticker: z.enum(validStickers).default("flower"),
    recipientIds: z
      .array(z.string().uuid())
      .min(1, "Choose at least one family member to send to."),
    deliveryType: z.enum(["instant", "evening_post", "milestone"]).default("instant"),
    scheduledAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a valid date & time.")
      .nullable()
      .optional(),
    milestoneLabel: z.string().trim().max(60).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if ((data.deliveryType === "milestone" || data.deliveryType === "evening_post") && !data.scheduledAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduledAt"],
        message: "Pick a date to unlock this milestone letter.",
      });
    }
  });