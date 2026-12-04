import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BOOKING_TRANSITIONS,
  ENQUIRY_TRANSITIONS,
  LISTING_TRANSITIONS,
  PARTNER_APPLICATION_TRANSITIONS,
  PAYMENT_TRANSITIONS,
  isValidTransition,
} from "../lib/workflows";
import { checkRateLimit, verifySpamProtection } from "../lib/security";
import { scanFileBuffer, validateUploadFile } from "../lib/private-storage";
import { computeCommissionFromRule } from "../lib/payments/gateway";
import { buildCsv } from "../lib/csv";
import { enquiryPayloadSchema, partnerApplicationSchema } from "../lib/validation";
import { isTransientDbConnectionError, withDbRetry } from "../lib/db";

describe("Section 6 Workflow Status Chains", () => {
  it("enforces Partner Application transitions", () => {
    assert.equal(isValidTransition(PARTNER_APPLICATION_TRANSITIONS, "SUBMITTED", "UNDER_REVIEW"), true);
    assert.equal(
      isValidTransition(PARTNER_APPLICATION_TRANSITIONS, "UNDER_REVIEW", "MORE_INFO_REQUIRED"),
      true
    );
    assert.equal(isValidTransition(PARTNER_APPLICATION_TRANSITIONS, "APPROVED", "DRAFT"), false);
  });

  it("enforces Payment transitions and prevents unverified shortcuts", () => {
    assert.equal(isValidTransition(PAYMENT_TRANSITIONS, "PENDING", "MANUALLY_VERIFIED"), true);
    assert.equal(isValidTransition(PAYMENT_TRANSITIONS, "REFUNDED", "PAID"), false);
  });

  it("enforces Workspace Listing transitions", () => {
    assert.equal(isValidTransition(LISTING_TRANSITIONS, "DRAFT", "PENDING_REVIEW"), true);
    assert.equal(isValidTransition(LISTING_TRANSITIONS, "APPROVED", "PUBLISHED"), true);
    assert.equal(isValidTransition(LISTING_TRANSITIONS, "PUBLISHED", "PAUSED"), true);
    assert.equal(isValidTransition(LISTING_TRANSITIONS, "DRAFT", "PUBLISHED"), false);
  });

  it("enforces Enquiry & Booking transitions", () => {
    assert.equal(isValidTransition(ENQUIRY_TRANSITIONS, "NEW", "ASSIGNED"), true);
    assert.equal(isValidTransition(ENQUIRY_TRANSITIONS, "OPTIONS_SHARED", "WON"), true);
    assert.equal(isValidTransition(BOOKING_TRANSITIONS, "NEW", "AVAILABILITY_CHECK"), true);
    assert.equal(isValidTransition(BOOKING_TRANSITIONS, "COMPLETED", "NEW"), false);
  });
});

describe("Form Validation, Spam Protection & Rate Limiting", () => {
  it("requires consentAccepted=true on enquiry and partner forms", () => {
    const badEnq = enquiryPayloadSchema.safeParse({
      vertical: "virtual-addresses",
      fullName: "Aarav",
      email: "aarav@example.com",
      phone: "+919820000000",
      consentAccepted: false,
    });
    assert.equal(badEnq.success, false);

    const badPtr = partnerApplicationSchema.safeParse({
      contactName: "Rohan",
      organizationName: "Solstice",
      email: "rohan@example.com",
      phone: "+919820000000",
      city: "mumbai",
      propertyAddress: "BKC Mumbai",
      verticals: ["private-offices"],
      capacitySummary: "40 seats",
      consentAccepted: false,
    });
    assert.equal(badPtr.success, false);
  });

  it("blocks honeypot and ultra-fast bot submissions", async () => {
    const hp = await verifySpamProtection({ honeypot: "http://spam.example" });
    assert.equal(hp.ok, false);

    const fast = await verifySpamProtection({ formLoadedAt: Date.now() - 100 });
    assert.equal(fast.ok, false);

    const ok = await verifySpamProtection({ formLoadedAt: Date.now() - 5000, honeypot: "" });
    assert.equal(ok.ok, true);
  });

  it("enforces sliding window rate limit", () => {
    const key = `test-rl-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);
  });
});

describe("Private Upload Validation & Malware Scanning", () => {
  it("validates PNG magic bytes and rejects mismatched/executable payloads", async () => {
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
      0x52,
    ]);
    const valid = validateUploadFile("photo.png", "image/png", pngHeader, "PARTNER_PHOTO");
    assert.equal(valid.ok, true);

    const fakePdf = Buffer.from("MZ-not-really-a-pdf-executable");
    const bad = validateUploadFile("doc.pdf", "application/pdf", fakePdf, "PARTNER_DOCUMENT");
    assert.equal(bad.ok, false);

    const eicar = Buffer.from(
      "%PDF-1.4 X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    );
    const scan = await scanFileBuffer(eicar, "test.pdf", "application/pdf", "abc");
    assert.equal(scan.status, "INFECTED");
  });
});

describe("Commission Rule Calculation & CSV Neutralization", () => {
  it("computes percentage commission and stores immutable rule snapshot", () => {
    const res = computeCommissionFromRule("1000.00", {
      id: "rule-1",
      name: "Standard 15%",
      vertical: null,
      partnerId: null,
      packageTier: "STANDARD",
      packagePlanId: null,
      cityId: null,
      transactionType: null,
      basis: "GROSS",
      rateType: "PERCENTAGE",
      value: "15.0000" as unknown as import("@prisma/client").Prisma.Decimal,
      currency: "INR",
      minCommission: null,
      priority: 10,
      isActive: true,
      isPlaceholder: false,
      effectiveFrom: new Date(),
      effectiveTo: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    assert.equal(res.commissionAmount, "150.00");
    assert.equal(res.netPartnerAmount, "850.00");
    assert.equal(res.appliedRuleSnapshot.ruleName, "Standard 15%");
  });

  it("neutralizes spreadsheet formula prefixes in CSV export", () => {
    const csv = buildCsv(["Name", "Formula"], [["Alice", "=SUM(A1:A2)"]]);
    assert.ok(csv.includes("'=SUM(A1:A2)"));
  });
});

describe("Neon / PostgreSQL Transient Connection Recovery", () => {
  it("retries once on SqlState(E57P01) idle connection termination and rejects permanent errors", async () => {
    assert.equal(
      isTransientDbConnectionError(
        new Error('Error in PostgreSQL connection: SqlState(E57P01) terminating connection due to administrator command')
      ),
      true
    );
    assert.equal(isTransientDbConnectionError(new Error("Unique constraint failed on slug")), false);

    let attempts = 0;
    const result = await withDbRetry(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error("SqlState(E57P01): terminating connection due to administrator command");
      }
      return "recovered";
    }, 1);

    assert.equal(attempts, 2);
    assert.equal(result, "recovered");
  });
});
