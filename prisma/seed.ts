import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient, VerticalType } from "@prisma/client";
import { CITIES } from "../lib/spaces";

const prisma = new PrismaClient();

interface LegacySpaceJson {
  slug: string;
  name: string;
  vertical: string;
  city: string;
  cityName: string;
  microMarket: string;
  addressLine: string;
  summary: string;
  pricingNote: string;
  capacityLabel: string;
  availabilityLabel: string;
  featured: boolean;
  highlights: string[];
  amenities: string[];
  specs: Record<string, string>;
  images: string[];
}

function mapLegacyVertical(v: string): VerticalType {
  switch (v) {
    case "virtual-addresses":
      return "VIRTUAL_ADDRESS";
    case "coworking-spaces":
      return "COWORKING";
    case "meeting-rooms":
      return "MEETING_ROOM";
    case "private-offices":
      return "PRIVATE_OFFICE";
    default:
      return "VIRTUAL_ADDRESS";
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function main() {
  console.log("Seeding Tatva PostgreSQL database...");

  // 1. Seed initial Super Admin user (editable in Admin -> Users & Audit)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@tatvadesign.in").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMeImmediately!2026";
  const adminName = process.env.SEED_ADMIN_NAME || "Tatva Super Admin";

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  const superAdmin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });
  console.log(`Admin user ensured: ${superAdmin.email} (SUPER_ADMIN)`);

  // 2. Seed Cities & Localities (clearly marked as placeholders pending business confirmation)
  const cityMap = new Map<string, string>();
  const localityMap = new Map<string, string>();

  for (let i = 0; i < CITIES.length; i++) {
    const c = CITIES[i];
    const cityRecord = await prisma.city.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        name: c.name,
        regionLabel: c.regionLabel,
        tagline: c.tagline,
        description: c.description,
        heroImage: c.heroImage,
        isActive: true,
        isLaunchCity: false, // Pending business confirmation of launch cities
        isPlaceholder: true,
        sortOrder: i + 1,
      },
    });
    cityMap.set(c.slug, cityRecord.id);

    for (let j = 0; j < c.microMarkets.length; j++) {
      const mm = c.microMarkets[j];
      const locSlug = slugify(mm);
      const loc = await prisma.locality.upsert({
        where: { cityId_slug: { cityId: cityRecord.id, slug: locSlug } },
        update: {},
        create: {
          cityId: cityRecord.id,
          slug: locSlug,
          name: mm,
          isActive: true,
          sortOrder: j + 1,
        },
      });
      localityMap.set(`${c.slug}:${mm}`, loc.id);
    }
  }

  // 3. Seed Configurable Partner Packages (Founding, Standard, Premium — placeholders, zero hardcoded live prices)
  const defaultPackages = [
    {
      slug: "founding",
      name: "Founding Partner",
      tier: "FOUNDING" as const,
      billingCycle: "ANNUAL" as const,
      priceInrPaisa: null, // Admin configures once business confirms pricing
      listingLimit: 5,
      featuredSlots: 2,
      description:
        "[PLACEHOLDER] Early-cohort partner plan with priority onboarding and featured placement. Price and benefits configurable in Admin -> Pricing & Packages.",
      benefits: [
        "[Placeholder] Priority concierge onboarding & verification",
        "[Placeholder] Up to 5 active workspace listings",
        "[Placeholder] 2 featured placement slots",
        "[Placeholder] Founding commission tier (configurable in Commission Rules)",
      ],
    },
    {
      slug: "standard",
      name: "Standard Partner",
      tier: "STANDARD" as const,
      billingCycle: "MONTHLY" as const,
      priceInrPaisa: null,
      listingLimit: 3,
      featuredSlots: 0,
      description:
        "[PLACEHOLDER] Core directory & lead routing plan for verified workspace operators. Price and benefits configurable in Admin -> Pricing & Packages.",
      benefits: [
        "[Placeholder] Standard directory listing across city & vertical pages",
        "[Placeholder] Up to 3 active workspace listings",
        "[Placeholder] Vertical-tagged enquiry & booking request routing",
      ],
    },
    {
      slug: "premium",
      name: "Premium Partner",
      tier: "PREMIUM" as const,
      billingCycle: "ANNUAL" as const,
      priceInrPaisa: null,
      listingLimit: 20,
      featuredSlots: 5,
      description:
        "[PLACEHOLDER] Multi-location operator tier with featured placement and dedicated concierge support. Price and benefits configurable in Admin -> Pricing & Packages.",
      benefits: [
        "[Placeholder] Up to 20 active workspace listings",
        "[Placeholder] 5 featured placement slots across homepage & city pages",
        "[Placeholder] Priority enquiry & booking request escalation",
        "[Placeholder] Optional Tatva Interior Studio fit-out consultation",
      ],
    },
  ];

  for (const pkg of defaultPackages) {
    await prisma.packagePlan.upsert({
      where: { slug: pkg.slug },
      update: {},
      create: {
        ...pkg,
        currency: "INR",
        isActive: true,
        isPlaceholder: true,
      },
    });
  }

  // 4. Seed Placeholder Commission Rule (admin-editable; applied snapshot stored on every Payment/Ledger)
  const existingRuleCount = await prisma.commissionRule.count();
  if (existingRuleCount === 0) {
    await prisma.commissionRule.createMany({
      data: [
        {
          name: "[PLACEHOLDER] Founding Partner Default Commission (0% Pending Confirmation)",
          packageTier: "FOUNDING",
          rateType: "PERCENTAGE",
          rateBasisPoints: 0,
          priority: 10,
          isActive: true,
          isPlaceholder: true,
          notes: "Placeholder rule until business confirms Founding package commission terms.",
        },
        {
          name: "[PLACEHOLDER] Standard Marketplace Default Rule (Pending Confirmation)",
          rateType: "PERCENTAGE",
          rateBasisPoints: 0,
          priority: 100,
          isActive: true,
          isPlaceholder: true,
          notes: "Global fallback placeholder rule. Update rate in Admin -> Pricing & Packages before live billing.",
        },
      ],
    });
  }

  // 5. Seed Placeholder Legal Documents (Privacy, Terms, Partner Agreement, Refund Policy)
  const legalDocs = [
    {
      slug: "privacy-policy",
      title: "Privacy Notice & Data Protection Policy",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Explains how Tatva collects, stores, and processes enquiry, booking, and partner onboarding data.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Replace this text in **Admin → Settings & Legal** before public launch.\n\n## 1. Information We Collect\nWhen you send an enquiry, request a booking, or submit a partner application on Tatva, we collect the contact details, workspace preferences, and (for partners) property/compliance files you voluntarily provide.\n\n## 2. How We Use Your Data\n- To generate a tracked reference ID and route your request to the appropriate Tatva team.\n- To verify partner property submissions and prepare compliance documentation.\n- To maintain operational audit logs and prevent automated spam.\n\n## 3. Private File Storage\nPartner documents and property photos uploaded during onboarding are stored in private, non-public storage and scanned prior to review.\n\n## 4. Contact & Deletion Requests\nWrite to concierge@tatvadesign.in for access, correction, or deletion requests.`,
    },
    {
      slug: "terms-of-use",
      title: "Platform Terms of Use",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Governs browsing, enquiry submission, and booking requests on Tatva Workspaces & Interior Studio.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Replace this text in **Admin → Settings & Legal** before public launch.\n\n## 1. Marketplace Role\nTatva connects businesses with curated virtual address providers, coworking operators, meeting rooms, private offices, and interior architecture services.\n\n## 2. Quotes & Availability\nSubmitting an enquiry or booking request does not create an automatic lease or confirmed reservation until verified and confirmed in writing.\n\n## 3. Virtual Address Compliance\nMailing address use, registered-office use, and GST registration use are separate services subject to provider confirmation and statutory KYC verification.`,
    },
    {
      slug: "partner-agreement",
      title: "Partner Listing & Onboarding Agreement",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Terms governing workspace partner applications, KYC verification, commission rules, and listing moderation.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Replace this text in **Admin → Settings & Legal** before public launch.\n\n## 1. Verification & Moderation\nAll partner applications and workspace listings undergo manual review. Listings go live only after admin approval and publication.\n\n## 2. Virtual Address Disclosures\nPartners offering virtual addresses must confirm separately whether Mailing Address, Registered Office, and GST Registration uses are supported.\n\n## 3. Commercials & Packages\nApplicable package fees and commission rules are locked per transaction at the time of settlement.`,
    },
    {
      slug: "refund-policy",
      title: "Cancellation & Refund Policy",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Cancellation, rescheduling, and refund terms for partner packages and workspace booking requests.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Replace this text in **Admin → Settings & Legal** before public launch.\n\n## 1. Payment Verification\nPayments are settled against verified invoices or manual bank/UPI references confirmed by Tatva Finance.\n\n## 2. Refunds & Adjustments\nRefund eligibility depends on the specific workspace provider policy or partner package agreement once finalized by legal counsel.`,
    },
  ];

  for (const doc of legalDocs) {
    await prisma.legalDocument.upsert({
      where: { slug: doc.slug },
      update: {},
      create: {
        ...doc,
        version: "v1.0-placeholder",
        isPlaceholder: true,
        updatedBy: superAdmin.email,
      },
    });
  }

  // 6. Seed Configurable App Settings (Routing, SLAs, Analytics)
  const defaultSettings = [
    {
      key: "enquiry_routing",
      label: "Enquiry & Application Email Routing",
      category: "ROUTING",
      valueJson: {
        DEFAULT: process.env.EMAIL_TO || "concierge@tatvadesign.in",
        VIRTUAL_ADDRESS: process.env.EMAIL_TO || "concierge@tatvadesign.in",
        COWORKING: process.env.EMAIL_TO || "concierge@tatvadesign.in",
        MEETING_ROOM: process.env.EMAIL_TO || "concierge@tatvadesign.in",
        PRIVATE_OFFICE: process.env.EMAIL_TO || "concierge@tatvadesign.in",
        INTERIOR_DESIGN: process.env.EMAIL_TO || "realhrishikeshmishra@gmail.com",
        PARTNER_APPLICATION: process.env.EMAIL_TO || "concierge@tatvadesign.in",
        BOOKING_REQUEST: process.env.EMAIL_TO || "concierge@tatvadesign.in",
      },
    },
    {
      key: "sla_targets",
      label: "Response SLA Targets (Hours)",
      category: "SLA",
      valueJson: {
        ENQUIRY_RESPONSE_HOURS: 24,
        BOOKING_RESPONSE_HOURS: 12,
        PARTNER_REVIEW_HOURS: 48,
        NOTE: "Placeholder SLA values pending business confirmation",
      },
    },
  ];

  for (const s of defaultSettings) {
    await prisma.appSetting.upsert({
      where: { key: s.key },
      update: {},
      create: {
        ...s,
        isPlaceholder: true,
        updatedBy: superAdmin.email,
      },
    });
  }

  // 7. Import sample listings from lib/spaces-data.json into admin-managed DB tables
  // Marked clearly with isPlaceholder: true and isPricePlaceholder: true so Admin can replace/pause/edit them.
  const jsonPath = path.join(process.cwd(), "lib", "spaces-data.json");
  if (fs.existsSync(jsonPath)) {
    const raw = fs.readFileSync(jsonPath, "utf8");
    const legacySpaces = JSON.parse(raw) as LegacySpaceJson[];

    const samplePartner = await prisma.partner.upsert({
      where: { code: "PTR-SAMPLE-001" },
      update: {},
      create: {
        code: "PTR-SAMPLE-001",
        organizationName: "[PLACEHOLDER] Tatva Seeded Sample Partner",
        primaryContactName: "Sample Operations Desk",
        email: "concierge@tatvadesign.in",
        phone: "+91 89284 66820",
        status: "ACTIVE",
        notes: "Seeded from spaces-data.json. Replace with real verified partners before launch.",
      },
    });

    const now = new Date();
    for (const item of legacySpaces) {
      const existing = await prisma.workspaceListing.findUnique({
        where: { slug: item.slug },
      });
      if (existing) continue;

      const cityId = cityMap.get(item.city);
      if (!cityId) continue;

      const localityId = localityMap.get(`${item.city}:${item.microMarket}`) ?? null;
      const verticalEnum = mapLegacyVertical(item.vertical);

      const prop = await prisma.property.create({
        data: {
          partnerId: samplePartner.id,
          cityId,
          localityId,
          name: item.name,
          slug: `${item.slug}-prop`,
          addressLine: item.addressLine,
          summary: item.summary,
          highlights: item.highlights,
          amenities: item.amenities,
          isPlaceholder: true,
        },
      });

      const listing = await prisma.workspaceListing.create({
        data: {
          slug: item.slug,
          title: item.name,
          partnerId: samplePartner.id,
          propertyId: prop.id,
          cityId,
          localityId,
          vertical: verticalEnum,
          microMarket: item.microMarket,
          addressLine: item.addressLine,
          summary: item.summary,
          pricingLabel: item.pricingNote,
          priceUnit: "CUSTOM_QUOTE",
          isPricePlaceholder: true,
          isPlaceholder: true,
          capacityLabel: item.capacityLabel,
          availabilityLabel: item.availabilityLabel,
          featured: item.featured,
          highlights: item.highlights,
          amenities: item.amenities,
          specs: item.specs,
          publicImages: item.images,
          status: "PUBLISHED",
          approvedAt: now,
          approvedById: superAdmin.id,
          publishedAt: now,
          moderationNotes: "Initial seed from spaces-data.json (placeholder inventory).",
        },
      });

      if (verticalEnum === "VIRTUAL_ADDRESS") {
        await prisma.virtualAddressService.create({
          data: {
            listingId: listing.id,
            mailingAddressAvailable: true,
            mailingAddressConfirmedByProvider: false, // Pending real provider confirmation
            mailingNotes: "Mail & courier receipt at front desk (provider confirmation pending).",
            registeredOfficeAvailable: true,
            registeredOfficeConfirmedByProvider: false,
            registeredOfficeNotes: "MCA/ROC registered-office use (separate provider confirmation pending).",
            gstRegistrationAvailable: true,
            gstConfirmedByProvider: false,
            gstNotes: "GST / APOB documentation kit (separate provider confirmation pending).",
            mailForwardingIncluded: true,
            scanAlertsIncluded: true,
            nocRentAgreementIncluded: true,
            utilityBillIncluded: true,
            isPlaceholder: true,
          },
        });
      }

      if (verticalEnum === "MEETING_ROOM") {
        await prisma.meetingRoom.create({
          data: {
            listingId: listing.id,
            propertyId: prop.id,
            name: item.name,
            roomType: "EXECUTIVE_BOARDROOM",
            seatCapacity: 12,
            avEquipment: ["4K Display", "Video Conferencing", "Wireless Casting"],
            isAvailable: true,
          },
        });
      }
    }
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
