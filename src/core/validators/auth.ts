import { z } from "zod";

export const createFamilySchema = z.object({
  displayName: z.string().trim().min(2, "Family name is too short").max(60),
  keyword: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Keyword needs at least 3 characters")
    .max(30)
    .regex(/^[a-z0-9-]+$/, "Use only letters, numbers, and hyphens"),
  password: z.string().min(4, "Password needs at least 4 characters").max(100),
  memberName: z.string().trim().min(1, "Enter your name").max(40),
  role: z.enum(["member", "elder"]).default("member"),
  city: z.string().trim().max(40).optional(),
  preferredLang: z.string().default("en-IN"),
});

export const joinFamilySchema = z.object({
  keyword: z.string().trim().toLowerCase().min(1, "Enter family keyword"),
  password: z.string().min(1, "Enter family password"),
  memberName: z.string().trim().min(1, "Enter your name").max(40),
  role: z.enum(["member", "elder"]).default("member"),
  city: z.string().trim().max(40).optional(),
  preferredLang: z.string().default("en-IN"),
});