import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const SEED_CITIES: Array<{
  slug: string;
  name: string;
  state: string;
  country: string;
  regionLabel: string;
  tagline: string;
  description: string;
  heroImage: string;
  localities: string[];
}> = [
  {
    slug: "mumbai",
    name: "Mumbai",
    state: "Maharashtra",
    country: "India",
    regionLabel: "Maharashtra • Financial Capital",
    tagline: "BKC, Nariman Point, Lower Parel & Worli",
    description:
      "Commercial addresses, coworking floors, executive boardrooms, and private suites across Mumbai's prime districts.",
    heroImage: "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg",
    localities: ["Bandra Kurla Complex (BKC)", "Lower Parel", "Worli", "Nariman Point"],
  },
  {
    slug: "delhi-ncr",
    name: "Delhi NCR",
    state: "Delhi / Haryana / Uttar Pradesh",
    country: "India",
    regionLabel: "Delhi, Gurugram & Noida",
    tagline: "Delhi, Gurugram & Noida Commercial Corridors",
    description:
      "Business addresses, meeting rooms, and enterprise wings spanning New Delhi, Gurugram, and Noida.",
    heroImage: "/gallery/Vastu/Screenshot_20261006_163650_Instagram.jpg",
    localities: ["Delhi", "Gurugram", "Noida"],
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    country: "India",
    regionLabel: "Karnataka • Tech & Design Hub",
    tagline: "Indiranagar, Koramangala & CBD",
    description:
      "Workspace addresses, coworking floors, boardrooms, and private offices across Bengaluru.",
    heroImage: "/gallery/lumen%20project/Screenshot_20261006_163539_Instagram.jpg",
    localities: ["Indiranagar", "Koramangala", "Lavelle Road / CBD"],
  },
  {
    slug: "hyderabad",
    name: "Hyderabad",
    state: "Telangana",
    country: "India",
    regionLabel: "Telangana • Enterprise Corridor",
    tagline: "HITEC City & Banjara Hills",
    description:
      "Commercial corridors in HITEC City, Financial District, and Banjara Hills.",
    heroImage: "/gallery/CYAN/Screenshot_20261006_163552_Instagram.jpg",
    localities: ["HITEC City", "Banjara Hills"],
  },
  {
    slug: "chennai",
    name: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    regionLabel: "Tamil Nadu • Southern Commercial Hub",
    tagline: "Guindy, OMR & CBD",
    description:
      "Executive workspaces and business addresses across Guindy and arterial Chennai.",
    heroImage: "/gallery/Chaitya%20777/Screenshot_20261006_163750_Instagram.jpg",
    localities: ["Guindy", "OMR", "Nungambakkam"],
  },
  {
    slug: "pune",
    name: "Pune",
    state: "Maharashtra",
    country: "India",
    regionLabel: "Maharashtra • Engineering & Boutique Hub",
    tagline: "Koregaon Park & Baner",
    description:
      "Quiet coworking spaces, meeting rooms, and managed suites across Pune.",
    heroImage: "/gallery/Vistaar/Screenshot_20261006_163728_Instagram.jpg",
    localities: ["Koregaon Park", "Baner"],
  },
  {
    slug: "kolkata",
    name: "Kolkata",
    state: "West Bengal",
    country: "India",
    regionLabel: "West Bengal • Eastern Commercial Hub",
    tagline: "Park Street & Salt Lake Sector V",
    description:
      "Business addresses and commercial workspaces in central Kolkata and Salt Lake Sector V.",
    heroImage: "/gallery/BCR/Screenshot_20261006_163811_Instagram.jpg",
    localities: ["Park Street", "Salt Lake Sector V"],
  },
  {
    slug: "ahmedabad",
    name: "Ahmedabad",
    state: "Gujarat",
    country: "India",
    regionLabel: "Gujarat • Western Enterprise Hub",
    tagline: "SG Highway & Prahlad Nagar",
    description:
      "Commercial addresses and managed offices along SG Highway and Prahlad Nagar.",
    heroImage: "/gallery/Aakaar/Screenshot_20261006_163719_Instagram.jpg",
    localities: ["SG Highway", "Prahlad Nagar"],
  },
];

async function main() {
  const adminEmailRaw = process.env.ADMIN_SEED_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  const adminName = process.env.ADMIN_SEED_NAME?.trim() || "Tatva Super Admin";

  if (!adminEmailRaw || !adminPassword) {
    throw new Error(
      "ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD environment variables are required to run prisma/seed.ts (no default password is stored in code)."
    );
  }
  if (adminPassword.length < 10) {
    throw new Error("ADMIN_SEED_PASSWORD must be at least 10 characters long.");
  }

  const adminEmail = adminEmailRaw.toLowerCase();
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  // 1. Seed Super Admin (idempotent)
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
  console.log(`Super Admin ensured: ${superAdmin.email}`);

  // 2. Seed 8 Cities & Localities (idempotent, active and editable)
  for (let i = 0; i < SEED_CITIES.length; i++) {
    const c = SEED_CITIES[i];
    const cityRecord = await prisma.city.upsert({
      where: { slug: c.slug },
      update: {
        state: c.state,
        country: c.country,
      },
      create: {
        slug: c.slug,
        name: c.name,
        state: c.state,
        country: c.country,
        regionLabel: c.regionLabel,
        tagline: c.tagline,
        description: c.description,
        heroImage: c.heroImage,
        isActive: true,
        isLaunchCity: false,
        isPlaceholder: true,
        sortOrder: i + 1,
      },
    });

    for (let j = 0; j < c.localities.length; j++) {
      const locName = c.localities[j];
      const locSlug = slugify(locName);
      await prisma.locality.upsert({
        where: { cityId_slug: { cityId: cityRecord.id, slug: locSlug } },
        update: {},
        create: {
          cityId: cityRecord.id,
          slug: locSlug,
          name: locName,
          isActive: true,
          sortOrder: j + 1,
        },
      });
    }
  }
  console.log(`Cities & localities seeded (${SEED_CITIES.length} cities).`);

  // 3. Seed 3 Partner Packages (Founding, Standard, Premium) as INACTIVE placeholders with NULL fee
  const placeholderPackages = [
    {
      slug: "founding",
      name: "Founding Partner",
      tier: "FOUNDING" as const,
      billingCycle: "ANNUAL" as const,
      displayOrder: 1,
      listingLimit: 5,
      featuredSlots: 2,
      description:
        "[PLACEHOLDER — INACTIVE] Early-cohort partner package. Configure fee, tax treatment, and benefits in Admin before activating.",
      eligibilityWording: "[Placeholder] Subject to onboarding review.",
      benefits: [
        "[Placeholder] Configurable Founding tier inclusions",
      ],
    },
    {
      slug: "standard",
      name: "Standard Partner",
      tier: "STANDARD" as const,
      billingCycle: "MONTHLY" as const,
      displayOrder: 2,
      listingLimit: 3,
      featuredSlots: 0,
      description:
        "[PLACEHOLDER — INACTIVE] Standard partner listing package. Configure fee, tax treatment, and benefits in Admin before activating.",
      eligibilityWording: "[Placeholder] Subject to onboarding review.",
      benefits: [
        "[Placeholder] Configurable Standard tier inclusions",
      ],
    },
    {
      slug: "premium",
      name: "Premium Partner",
      tier: "PREMIUM" as const,
      billingCycle: "ANNUAL" as const,
      displayOrder: 3,
      listingLimit: 20,
      featuredSlots: 5,
      description:
        "[PLACEHOLDER — INACTIVE] Multi-location Premium package. Configure fee, tax treatment, and benefits in Admin before activating.",
      eligibilityWording: "[Placeholder] Subject to onboarding review.",
      benefits: [
        "[Placeholder] Configurable Premium tier inclusions",
      ],
    },
  ];

  for (const pkg of placeholderPackages) {
    const existing = await prisma.packagePlan.findUnique({ where: { slug: pkg.slug } });
    if (!existing) {
      const created = await prisma.packagePlan.create({
        data: {
          ...pkg,
          fee: null, // Null = "Enquire for pricing"
          currency: "INR",
          taxTreatment: null,
          registrationFee: false,
          visibility: "INTERNAL_ONLY",
          isActive: false, // INACTIVE placeholder until business sets pricing & benefits
          isPlaceholder: true,
          currentVersion: 1,
        },
      });
      await prisma.partnerPackageVersion.create({
        data: {
          packagePlanId: created.id,
          versionNumber: 1,
          name: created.name,
          fee: null,
          currency: "INR",
          taxTreatment: null,
          benefits: pkg.benefits,
          snapshot: created,
          changedBy: superAdmin.email,
        },
      });
    }
  }
  console.log("Partner packages seeded as INACTIVE placeholders with null fees.");

  // 4. Seed Configurable Legal Documents (placeholders pending counsel sign-off)
  const legalDocs = [
    {
      slug: "privacy-policy",
      title: "Privacy Notice & Data Protection Policy",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Explains how Tatva collects, stores, and processes enquiry, booking, and partner onboarding data.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Edit this document in **Admin → Promotions & Legal** before launch.\n\n## 1. Information We Collect\nWe collect contact details, workspace preferences, and (for partners) property/compliance files voluntarily submitted through Tatva forms.\n\n## 2. Private Storage & Retention\nPartner verification documents are stored in private, non-public storage and scanned prior to review.`,
    },
    {
      slug: "terms-of-use",
      title: "Platform Terms of Use",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Governs browsing, enquiry submission, and booking requests on Tatva.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Edit this document in **Admin → Promotions & Legal** before launch.\n\nSubmitting an enquiry or booking request does not create an automatic lease until confirmed in writing.`,
    },
    {
      slug: "partner-agreement",
      title: "Partner Listing & Onboarding Agreement",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Terms governing workspace partner applications, KYC verification, and listing publication.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Edit this document in **Admin → Promotions & Legal** before launch.\n\nVirtual address Mailing, Registered-Office, and GST uses require separate provider confirmation.`,
    },
    {
      slug: "refund-policy",
      title: "Cancellation & Refund Policy",
      summary:
        "[PLACEHOLDER LEGAL TEXT] Cancellation, rescheduling, and refund terms for partner packages and booking requests.",
      bodyMarkdown: `> **[PLACEHOLDER — PENDING LEGAL SIGN-OFF]** Edit this document in **Admin → Promotions & Legal** before launch.`,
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

  // 5. Seed Configurable App Settings (Routing & SLA placeholders)
  await prisma.appSetting.upsert({
    where: { key: "enquiry_routing" },
    update: {},
    create: {
      key: "enquiry_routing",
      label: "Enquiry & Application Email Routing",
      category: "ROUTING",
      valueJson: {
        DEFAULT: process.env.EMAIL_TO || "",
        VIRTUAL_ADDRESS: process.env.EMAIL_TO || "",
        COWORKING: process.env.EMAIL_TO || "",
        MEETING_ROOM: process.env.EMAIL_TO || "",
        PRIVATE_OFFICE: process.env.EMAIL_TO || "",
        INTERIOR_DESIGN: process.env.EMAIL_TO || "",
        PARTNER_APPLICATION: process.env.EMAIL_TO || "",
        BOOKING_REQUEST: process.env.EMAIL_TO || "",
      },
      isPlaceholder: true,
      updatedBy: superAdmin.email,
    },
  });

  await prisma.appSetting.upsert({
    where: { key: "sla_targets" },
    update: {},
    create: {
      key: "sla_targets",
      label: "Response SLA Targets (Hours)",
      category: "SLA",
      valueJson: {
        ENQUIRY_RESPONSE_HOURS: null,
        BOOKING_RESPONSE_HOURS: null,
        PARTNER_REVIEW_HOURS: null,
        NOTE: "Placeholder pending business SLA confirmation",
      },
      isPlaceholder: true,
      updatedBy: superAdmin.email,
    },
  });

  // Intentionally ZERO properties, ZERO listings, and ZERO demo partners seeded.
  console.log("Seed finished cleanly (0 properties, 0 demo partners).");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
