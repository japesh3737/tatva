import type {
  BookingStatus,
  EnquiryStatus,
  ListingStatus,
  PartnerApplicationStatus,
  PaymentStatus,
} from "@prisma/client";

export interface StatusMeta {
  value: string;
  label: string;
  tone: "neutral" | "info" | "warning" | "success" | "danger";
}

// =============================================================================
// SECTION 6 OF PDF — EXACT WORKFLOW STATUS CHAINS
// =============================================================================

export const PARTNER_APPLICATION_STATUSES: StatusMeta[] = [
  { value: "DRAFT", label: "Draft", tone: "neutral" },
  { value: "SUBMITTED", label: "Submitted", tone: "info" },
  { value: "UNDER_REVIEW", label: "Under Review", tone: "info" },
  { value: "MORE_INFO_REQUIRED", label: "More Information Required", tone: "warning" },
  { value: "APPROVED", label: "Approved", tone: "success" },
  { value: "REJECTED", label: "Rejected", tone: "danger" },
  { value: "ON_HOLD", label: "On Hold", tone: "warning" },
];

export const PARTNER_APPLICATION_TRANSITIONS: Record<
  PartnerApplicationStatus,
  PartnerApplicationStatus[]
> = {
  DRAFT: ["SUBMITTED", "ON_HOLD"],
  SUBMITTED: ["UNDER_REVIEW", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED", "ON_HOLD"],
  UNDER_REVIEW: ["MORE_INFO_REQUIRED", "APPROVED", "REJECTED", "ON_HOLD"],
  MORE_INFO_REQUIRED: ["UNDER_REVIEW", "APPROVED", "REJECTED", "ON_HOLD"],
  ON_HOLD: ["UNDER_REVIEW", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED"],
  APPROVED: ["ON_HOLD"],
  REJECTED: ["UNDER_REVIEW"],
};

export const PAYMENT_STATUSES: StatusMeta[] = [
  { value: "NOT_REQUIRED", label: "Not Required", tone: "neutral" },
  { value: "PENDING", label: "Pending", tone: "warning" },
  { value: "INITIATED", label: "Initiated", tone: "info" },
  { value: "PAID", label: "Paid", tone: "success" },
  { value: "FAILED", label: "Failed", tone: "danger" },
  { value: "REFUNDED", label: "Refunded", tone: "neutral" },
  { value: "MANUALLY_VERIFIED", label: "Manually Verified", tone: "success" },
];

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  NOT_REQUIRED: ["PENDING", "MANUALLY_VERIFIED"],
  PENDING: ["INITIATED", "MANUALLY_VERIFIED", "PAID", "FAILED", "NOT_REQUIRED"],
  INITIATED: ["PAID", "MANUALLY_VERIFIED", "FAILED", "PENDING"],
  PAID: ["REFUNDED", "MANUALLY_VERIFIED"],
  FAILED: ["PENDING", "INITIATED", "MANUALLY_VERIFIED"],
  REFUNDED: [],
  MANUALLY_VERIFIED: ["REFUNDED"],
};

export const LISTING_STATUSES: StatusMeta[] = [
  { value: "DRAFT", label: "Draft", tone: "neutral" },
  { value: "PENDING_REVIEW", label: "Pending Review", tone: "info" },
  { value: "APPROVED", label: "Approved", tone: "info" },
  { value: "PUBLISHED", label: "Published", tone: "success" },
  { value: "PAUSED", label: "Paused", tone: "warning" },
  { value: "REJECTED", label: "Rejected", tone: "danger" },
  { value: "ARCHIVED", label: "Archived", tone: "neutral" },
];

export const LISTING_TRANSITIONS: Record<ListingStatus, ListingStatus[]> = {
  DRAFT: ["PENDING_REVIEW", "ARCHIVED"],
  PENDING_REVIEW: ["APPROVED", "REJECTED", "DRAFT", "ARCHIVED"],
  APPROVED: ["PUBLISHED", "PAUSED", "ARCHIVED"],
  PUBLISHED: ["PAUSED", "ARCHIVED"],
  PAUSED: ["PUBLISHED", "APPROVED", "ARCHIVED"],
  REJECTED: ["DRAFT", "PENDING_REVIEW", "ARCHIVED"],
  ARCHIVED: ["DRAFT"],
};

export const ENQUIRY_STATUSES: StatusMeta[] = [
  { value: "NEW", label: "New", tone: "info" },
  { value: "ASSIGNED", label: "Assigned", tone: "info" },
  { value: "CONTACTED", label: "Contacted", tone: "info" },
  { value: "QUALIFIED", label: "Qualified", tone: "warning" },
  { value: "OPTIONS_SHARED", label: "Options Shared", tone: "warning" },
  { value: "WON", label: "Won", tone: "success" },
  { value: "CLOSED", label: "Closed", tone: "neutral" },
  { value: "LOST", label: "Lost", tone: "danger" },
  { value: "SPAM", label: "Spam", tone: "danger" },
];

export const ENQUIRY_TRANSITIONS: Record<EnquiryStatus, EnquiryStatus[]> = {
  NEW: ["ASSIGNED", "CONTACTED", "QUALIFIED", "SPAM", "CLOSED"],
  ASSIGNED: ["CONTACTED", "QUALIFIED", "OPTIONS_SHARED", "SPAM", "CLOSED", "LOST"],
  CONTACTED: ["QUALIFIED", "OPTIONS_SHARED", "WON", "LOST", "CLOSED", "SPAM"],
  QUALIFIED: ["OPTIONS_SHARED", "WON", "LOST", "CLOSED"],
  OPTIONS_SHARED: ["WON", "LOST", "CLOSED"],
  WON: ["CLOSED"],
  CLOSED: ["ASSIGNED", "QUALIFIED"],
  LOST: ["ASSIGNED", "QUALIFIED"],
  SPAM: ["NEW"],
};

export const BOOKING_STATUSES: StatusMeta[] = [
  { value: "NEW", label: "New", tone: "info" },
  { value: "AVAILABILITY_CHECK", label: "Availability Check", tone: "warning" },
  { value: "AWAITING_CUSTOMER", label: "Awaiting Customer", tone: "warning" },
  { value: "CONFIRMED", label: "Confirmed", tone: "success" },
  { value: "COMPLETED", label: "Completed", tone: "success" },
  { value: "CANCELLED", label: "Cancelled", tone: "neutral" },
  { value: "DECLINED", label: "Declined", tone: "danger" },
];

export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  NEW: ["AVAILABILITY_CHECK", "AWAITING_CUSTOMER", "DECLINED", "CANCELLED"],
  AVAILABILITY_CHECK: ["AWAITING_CUSTOMER", "CONFIRMED", "DECLINED", "CANCELLED"],
  AWAITING_CUSTOMER: ["CONFIRMED", "CANCELLED", "DECLINED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: ["NEW"],
  DECLINED: ["AVAILABILITY_CHECK"],
};

export function isValidTransition<T extends string>(
  map: Record<T, T[]>,
  from: T,
  to: T
): boolean {
  if (from === to) return true;
  return map[from]?.includes(to) ?? false;
}

export function getStatusLabel(list: StatusMeta[], value: string): string {
  return list.find((item) => item.value === value)?.label ?? value;
}

export function getStatusTone(list: StatusMeta[], value: string): StatusMeta["tone"] {
  return list.find((item) => item.value === value)?.tone ?? "neutral";
}
