import { z } from "zod";
import { supabase } from "./supabase";

export const PARTNER_INTERESTS = [
  "network",
  "station",
  "fleet",
  "api",
  "equipment",
  "other",
] as const;

export type PartnerInterest = (typeof PARTNER_INTERESTS)[number];

// Limits match the checks in supabase/migrations/20261224000001_partner_enquiries.sql.
export const partnerEnquirySchema = z.object({
  interest: z.enum(PARTNER_INTERESTS),
  name: z.string().trim().min(1, "Enter your name.").max(100, "Use 100 characters or fewer."),
  company: z.string().trim().max(120, "Use 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "Use 254 characters or fewer.")
    .email("Enter an email address like name@company.com."),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[\d\s()-]{7,20})?$/, "Enter a phone number with 7 to 20 digits."),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more, at least 10 characters.")
    .max(2000, "Use 2,000 characters or fewer."),
});

export type PartnerEnquiry = z.infer<typeof partnerEnquirySchema>;

/** Saves the enquiry. Returns false unless the database confirmed the insert. */
export async function submitPartnerEnquiry(enquiry: PartnerEnquiry): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from("partner_enquiries").insert({
      ...enquiry,
      company: enquiry.company || null,
      phone: enquiry.phone || null,
    });
    if (error) console.error("Partner enquiry was not saved:", error.message);
    return !error;
  } catch (error) {
    console.error("Partner enquiry was not saved:", error);
    return false;
  }
}
