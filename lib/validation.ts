import { z } from "zod";
import type { VerticalType } from "@prisma/client";

export const VALID_VERTICAL_SLUGS = [
  "virtual-addresses",
  "coworking-spaces",
  "meeting-rooms",
  "private-offices",
  "interior-design",
] as const;

export const VALID_SPACE_VERTICAL_SLUGS = [
  "virtual-addresses",
  "coworking-spaces",
  "meeting-rooms",
  "private-offices",
] as const;

export function slugToVerticalEnum(slug: string): VerticalType {
  switch (slug) {
    case "virtual-addresses":
      return "VIRTUAL_ADDRESS";
    case "coworking-spaces":
      return "COWORKING";
    case "meeting-rooms":
      return "MEETING_ROOM";
    case "private-offices":
      return "PRIVATE_OFFICE";
    case "interior-design":
      return "INTERIOR_DESIGN";
    default:
      return "VIRTUAL_ADDRESS";
  }
}

export function verticalEnumToSlug(v: VerticalType): (typeof VALID_VERTICAL_SLUGS)[number] {
  switch (v) {
    case "VIRTUAL_ADDRESS":
      return "virtual-addresses";
    case "COWORKING":
      return "coworking-spaces";
    case "MEETING_ROOM":
      return "meeting-rooms";
    case "PRIVATE_OFFICE":
      return "private-offices";
    case "INTERIOR_DESIGN":
      return "interior-design";
  }
}

export const enquiryPayloadSchema = z.object({
  vertical: z.enum(VALID_VERTICAL_SLUGS),
  intent: z.enum(["enquiry", "booking_request"]).optional().default("enquiry"),
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Please enter a valid work email address.").max(160),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone or WhatsApp number.")
    .max(30),
  companyName: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  microMarket: z.string().trim().max(120).optional().default(""),
  spaceSlug: z.string().trim().max(160).optional(),
  spaceName: z.string().trim().max(200).optional(),
  verticalDetails: z.record(z.string(), z.unknown()).optional().default({}),
  notes: z.string().trim().max(2000).optional().default(""),
  requestedDate: z.string().trim().max(40).optional(),
  durationLabel: z.string().trim().max(80).optional(),
  seatsOrQuantity: z.coerce.number().int().min(1).max(5000).optional(),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: "Please accept the privacy notice consent to continue.",
  }),
  honeypot: z.string().optional(),
  formLoadedAt: z.number().optional(),
  turnstileToken: z.string().optional(),
});

export const contactPayloadSchema = z.object({
  name: z.string().trim().min(2, "Your name is required.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z.string().trim().max(30).optional().default(""),
  message: z.string().trim().min(5, "Please share a brief message about your space.").max(2500),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: "Please accept the privacy notice consent to continue.",
  }),
  honeypot: z.string().optional(),
  formLoadedAt: z.number().optional(),
  turnstileToken: z.string().optional(),
});

export const partnerApplicationSchema = z.object({
  contactName: z.string().trim().min(2, "Contact name is required.").max(120),
  roleTitle: z.string().trim().max(120).optional().default(""),
  organizationName: z.string().trim().min(2, "Organization name is required.").max(160),
  email: z.string().trim().email("Valid business email is required.").max(160),
  phone: z.string().trim().min(7, "Valid phone/WhatsApp is required.").max(30),
  city: z.string().trim().min(1, "City is required.").max(80),
  propertyAddress: z.string().trim().min(5, "Property address is required.").max(300),
  verticals: z
    .array(z.enum(VALID_SPACE_VERTICAL_SLUGS))
    .min(1, "Select at least one space vertical."),
  capacitySummary: z.string().trim().min(2, "Capacity summary is required.").max(200),
  websiteUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine(
      (val) => !val || /^https?:\/\//i.test(val),
      "Website URL must start with http:// or https://"
    ),
  spaceHighlights: z.string().trim().max(2500).optional().default(""),
  packageSlug: z.string().trim().max(60).optional(),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: "Please accept the privacy notice and partner onboarding consent.",
  }),
  honeypot: z.string().optional(),
  formLoadedAt: z.number().optional(),
  turnstileToken: z.string().optional(),
});
