import { z } from "zod";

/**
 * Validation schemas for user inputs across the application.
 * All schemas sanitize and validate before processing.
 */

// Search query - sanitize to prevent XSS
export const searchQuerySchema = z
  .string()
  .max(100, "Search query too long")
  .transform((val) => val.trim().replace(/[<>&"']/g, ""));

// Station filters
export const stationFiltersSchema = z.object({
  q: searchQuerySchema.optional().default(""),
  connector: z.string().max(50).optional().default(""),
  power: z.string().max(10).optional().default(""),
  city: z.string().max(50).optional().default(""),
  state: z.string().max(50).optional().default(""),
});

// Planner trip inputs
export const tripSearchParamsSchema = z.object({
  from: z.string().max(100).min(1, "Origin is required").transform((v) => v.trim()),
  to: z.string().max(100).min(1, "Destination is required").transform((v) => v.trim()),
});

export const plannerInputsSchema = z.object({
  range: z.number().min(100).max(700),
  battery: z.number().min(10).max(100),
  reserve: z.number().min(5).max(30),
});

// Admin login
export const adminLoginSchema = z.object({
  password: z.string().min(1, "Password is required").max(100),
});

// Station form (for admin)
export const stationFormSchema = z.object({
  name: z.string().min(1).max(100).transform((v) => v.trim()),
  town: z.string().max(50),
  brand: z.string().max(50),
  kw: z.number().min(10).max(350),
  priceLabel: z.string().max(50),
  hours: z.string().max(50),
  detourKm: z.number().min(0).max(50),
});

// Utility to extract IP from request
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

// Validate and sanitize search params
export function parseSearchParams<T extends z.ZodType>(schema: T, params: Record<string, unknown>): z.infer<T> | null {
  const result = schema.safeParse(params);
  return result.success ? result.data : null;
}
