-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PartnerApplicationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED', 'APPROVED', 'REJECTED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'INITIATED', 'PAID', 'FAILED', 'REFUNDED', 'MANUALLY_VERIFIED');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'PAUSED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'ASSIGNED', 'CONTACTED', 'QUALIFIED', 'OPTIONS_SHARED', 'WON', 'CLOSED', 'LOST', 'SPAM');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('NEW', 'AVAILABILITY_CHECK', 'AWAITING_CUSTOMER', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'DECLINED');

-- CreateEnum
CREATE TYPE "VerticalType" AS ENUM ('VIRTUAL_ADDRESS', 'COWORKING', 'MEETING_ROOM', 'PRIVATE_OFFICE', 'INTERIOR_DESIGN');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'OPS_MANAGER', 'FINANCE', 'REVIEWER', 'VIEWER');

-- CreateEnum
CREATE TYPE "PackageTier" AS ENUM ('FOUNDING', 'STANDARD', 'PREMIUM');

-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'ANNUAL', 'ONE_TIME', 'CUSTOM');

-- CreateEnum
CREATE TYPE "CommissionBasis" AS ENUM ('GROSS', 'NET', 'OTHER');

-- CreateEnum
CREATE TYPE "CommissionRateType" AS ENUM ('PERCENTAGE', 'FIXED');

-- CreateEnum
CREATE TYPE "LedgerStatus" AS ENUM ('ACCRUED', 'SETTLED', 'REVERSED', 'WAIVED');

-- CreateEnum
CREATE TYPE "StorageDriver" AS ENUM ('S3_PRIVATE', 'LOCAL_PRIVATE');

-- CreateEnum
CREATE TYPE "ScanStatus" AS ENUM ('PENDING', 'CLEAN', 'INFECTED', 'FAILED', 'SKIPPED_NO_SCANNER');

-- CreateEnum
CREATE TYPE "PrivateDocumentCategory" AS ENUM ('PARTNER_KYC', 'OWNERSHIP_OR_LEASE', 'COMPLIANCE_NOC', 'PARTNER_PHOTO_PRIVATE', 'OTHER');

-- CreateEnum
CREATE TYPE "PublicMediaKind" AS ENUM ('LISTING_PHOTO', 'FLOOR_PLAN', 'HERO_IMAGE');

-- CreateEnum
CREATE TYPE "PromotionType" AS ENUM ('FEATURED_PLACEMENT', 'DISCOUNT', 'LAUNCH_OFFER');

-- CreateEnum
CREATE TYPE "PlacementSlot" AS ENUM ('HOMEPAGE_FEATURED', 'VERTICAL_TOP', 'CITY_TOP');

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'REVIEWER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminSession" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "actorEmail" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "beforeData" JSONB,
    "afterData" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "City" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "regionLabel" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "heroImage" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isLaunchCity" BOOLEAN NOT NULL DEFAULT false,
    "isPlaceholder" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "City_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Locality" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pincode" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Locality_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackagePlan" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tier" "PackageTier" NOT NULL,
    "billingCycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "fee" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "taxTreatment" TEXT,
    "registrationFee" BOOLEAN NOT NULL DEFAULT false,
    "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "listingLimit" INTEGER NOT NULL DEFAULT 1,
    "featuredSlots" INTEGER NOT NULL DEFAULT 0,
    "benefits" JSONB NOT NULL DEFAULT '[]',
    "description" TEXT NOT NULL DEFAULT '',
    "eligibilityWording" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isPlaceholder" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveTo" TIMESTAMP(3),
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PackagePlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartnerPackageVersion" (
    "id" TEXT NOT NULL,
    "packagePlanId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "fee" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "taxTreatment" TEXT,
    "benefits" JSONB NOT NULL DEFAULT '[]',
    "snapshot" JSONB NOT NULL,
    "changedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerPackageVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Partner" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "legalEntityName" TEXT,
    "primaryContactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "roleTitle" TEXT,
    "cityId" TEXT,
    "addressLine" TEXT,
    "websiteUrl" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "deletedAt" TIMESTAMP(3),
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Partner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartnerApplication" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "partnerId" TEXT,
    "packagePlanId" TEXT,
    "contactName" TEXT NOT NULL,
    "roleTitle" TEXT,
    "organizationName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "citySlug" TEXT NOT NULL,
    "propertyAddress" TEXT NOT NULL,
    "verticals" JSONB NOT NULL DEFAULT '[]',
    "capacitySummary" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "spaceHighlights" TEXT,
    "status" "PartnerApplicationStatus" NOT NULL DEFAULT 'SUBMITTED',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "assignedAdminId" TEXT,
    "reviewNotes" TEXT,
    "requestedInfoNote" TEXT,
    "consentAccepted" BOOLEAN NOT NULL DEFAULT false,
    "consentTimestamp" TIMESTAMP(3),
    "privacyPolicyVersion" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "emailDelivered" BOOLEAN NOT NULL DEFAULT false,
    "emailError" TEXT,
    "emailAttemptedAt" TIMESTAMP(3),
    "sourceIpHash" TEXT,
    "deletedAt" TIMESTAMP(3),
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Property" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT,
    "cityId" TEXT NOT NULL,
    "localityId" TEXT,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL,
    "pincode" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "mapUrl" TEXT,
    "mapEnabled" BOOLEAN NOT NULL DEFAULT false,
    "workspaceType" "VerticalType",
    "description" TEXT NOT NULL,
    "highlights" JSONB NOT NULL DEFAULT '[]',
    "amenities" JSONB NOT NULL DEFAULT '[]',
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceListing" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "partnerId" TEXT,
    "propertyId" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "localityId" TEXT,
    "vertical" "VerticalType" NOT NULL,
    "microMarket" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "pricingLabel" TEXT NOT NULL DEFAULT 'Enquire for pricing',
    "baseRate" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "priceUnit" TEXT NOT NULL DEFAULT 'CUSTOM_QUOTE',
    "capacityLabel" TEXT NOT NULL,
    "availabilityLabel" TEXT NOT NULL,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "featuredUntil" TIMESTAMP(3),
    "highlights" JSONB NOT NULL DEFAULT '[]',
    "amenities" JSONB NOT NULL DEFAULT '[]',
    "specs" JSONB NOT NULL DEFAULT '{}',
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "publishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "moderationNotes" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkspaceListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpaceUnit" (
    "id" TEXT NOT NULL,
    "listingId" TEXT,
    "propertyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unitType" TEXT NOT NULL,
    "capacity" INTEGER,
    "count" INTEGER NOT NULL DEFAULT 1,
    "seatingConfiguration" TEXT,
    "availabilityNote" TEXT,
    "hourlyRate" DECIMAL(12,2),
    "dailyRate" DECIMAL(12,2),
    "weeklyRate" DECIMAL(12,2),
    "monthlyRate" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "specs" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpaceUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VirtualAddressService" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "listingId" TEXT,
    "mailHandlingRules" TEXT,
    "forwardingFee" DECIMAL(12,2),
    "collectionFee" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "forwardingFrequency" TEXT,
    "exclusions" TEXT,
    "operatingHours" TEXT,
    "collectionHours" TEXT,
    "mailingAvailable" BOOLEAN NOT NULL DEFAULT false,
    "mailingConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "mailingConfirmedBy" TEXT,
    "mailingConfirmedAt" TIMESTAMP(3),
    "mailingFee" DECIMAL(12,2),
    "mailingNotes" TEXT,
    "registeredOfficeAvailable" BOOLEAN NOT NULL DEFAULT false,
    "registeredOfficeConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "registeredOfficeConfirmedBy" TEXT,
    "registeredOfficeConfirmedAt" TIMESTAMP(3),
    "registeredOfficeFee" DECIMAL(12,2),
    "registeredOfficeNotes" TEXT,
    "gstUseAvailable" BOOLEAN NOT NULL DEFAULT false,
    "gstUseConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "gstUseConfirmedBy" TEXT,
    "gstUseConfirmedAt" TIMESTAMP(3),
    "gstUseFee" DECIMAL(12,2),
    "gstUseNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VirtualAddressService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingRoom" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "listingId" TEXT,
    "name" TEXT NOT NULL,
    "roomType" TEXT NOT NULL,
    "minCapacity" INTEGER NOT NULL DEFAULT 1,
    "maxCapacity" INTEGER NOT NULL,
    "facilities" JSONB NOT NULL DEFAULT '[]',
    "hourlyRate" DECIMAL(12,2),
    "dailyRate" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "bookingRequirements" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MeetingRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicMedia" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT,
    "listingId" TEXT,
    "kind" "PublicMediaKind" NOT NULL DEFAULT 'LISTING_PHOTO',
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'image/jpeg',
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivateFile" (
    "id" TEXT NOT NULL,
    "partnerApplicationId" TEXT,
    "partnerId" TEXT,
    "propertyId" TEXT,
    "listingId" TEXT,
    "category" "PrivateDocumentCategory" NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageDriver" "StorageDriver" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "scanStatus" "ScanStatus" NOT NULL DEFAULT 'PENDING',
    "scanEngine" TEXT,
    "scanDetails" TEXT,
    "scannedAt" TIMESTAMP(3),
    "uploadedByEmail" TEXT,
    "deletedAt" TIMESTAMP(3),
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrivateFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "vertical" "VerticalType" NOT NULL,
    "sourcePage" TEXT NOT NULL DEFAULT '/enquire',
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "companyName" TEXT,
    "cityId" TEXT,
    "citySlug" TEXT,
    "microMarket" TEXT,
    "spaceListingId" TEXT,
    "spaceSlug" TEXT,
    "spaceName" TEXT,
    "requirements" JSONB NOT NULL DEFAULT '{}',
    "notes" TEXT,
    "consentToContact" BOOLEAN NOT NULL DEFAULT false,
    "consentTimestamp" TIMESTAMP(3),
    "privacyPolicyVersion" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedAdminId" TEXT,
    "internalNotes" TEXT,
    "emailDelivered" BOOLEAN NOT NULL DEFAULT false,
    "emailError" TEXT,
    "emailAttemptedAt" TIMESTAMP(3),
    "sourceIpHash" TEXT,
    "deletedAt" TIMESTAMP(3),
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnquiryCandidateListing" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "propertyId" TEXT,
    "note" TEXT,
    "addedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnquiryCandidateListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingRequest" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "enquiryId" TEXT,
    "partnerId" TEXT,
    "spaceListingId" TEXT,
    "spaceUnitId" TEXT,
    "meetingRoomId" TEXT,
    "packagePlanId" TEXT,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "companyName" TEXT,
    "vertical" "VerticalType" NOT NULL,
    "requestedDate" TIMESTAMP(3),
    "startTime" TEXT,
    "endTime" TEXT,
    "durationLabel" TEXT,
    "timeZone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "attendees" INTEGER,
    "quotedAmount" DECIMAL(12,2),
    "confirmedValue" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "notes" TEXT,
    "consentToContact" BOOLEAN NOT NULL DEFAULT false,
    "consentTimestamp" TIMESTAMP(3),
    "privacyPolicyVersion" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'NEW',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedAdminId" TEXT,
    "internalNotes" TEXT,
    "emailDelivered" BOOLEAN NOT NULL DEFAULT false,
    "emailError" TEXT,
    "deletedAt" TIMESTAMP(3),
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vertical" "VerticalType",
    "partnerId" TEXT,
    "packageTier" "PackageTier",
    "packagePlanId" TEXT,
    "cityId" TEXT,
    "transactionType" TEXT,
    "basis" "CommissionBasis" NOT NULL DEFAULT 'GROSS',
    "rateType" "CommissionRateType" NOT NULL DEFAULT 'PERCENTAGE',
    "value" DECIMAL(12,4) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "minCommission" DECIMAL(12,2),
    "priority" INTEGER NOT NULL DEFAULT 100,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPlaceholder" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveTo" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "payerName" TEXT,
    "payerEmail" TEXT,
    "partnerApplicationId" TEXT,
    "partnerId" TEXT,
    "bookingRequestId" TEXT,
    "packagePlanId" TEXT,
    "commissionRuleId" TEXT,
    "appliedPackageSnapshot" JSONB,
    "appliedCommissionSnapshot" JSONB,
    "purpose" TEXT NOT NULL DEFAULT 'PARTNER_PACKAGE',
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "gatewayProvider" TEXT NOT NULL DEFAULT 'MANUAL',
    "gatewayOrderId" TEXT,
    "gatewayPaymentId" TEXT,
    "manualReference" TEXT,
    "paymentMethod" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "refundAmount" DECIMAL(12,2),
    "refundDetails" TEXT,
    "refundedAt" TIMESTAMP(3),
    "recordedByAdminId" TEXT,
    "verifiedByAdminId" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionLedger" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "commissionRuleId" TEXT,
    "appliedRuleSnapshot" JSONB NOT NULL,
    "grossAmount" DECIMAL(12,2) NOT NULL,
    "commissionAmount" DECIMAL(12,2) NOT NULL,
    "netPartnerAmount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "LedgerStatus" NOT NULL DEFAULT 'ACCRUED',
    "settledAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Promotion" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "code" TEXT,
    "promoType" "PromotionType" NOT NULL DEFAULT 'FEATURED_PLACEMENT',
    "placementSlot" "PlacementSlot" NOT NULL DEFAULT 'HOMEPAGE_FEATURED',
    "priority" INTEGER NOT NULL DEFAULT 100,
    "propertyId" TEXT,
    "listingId" TEXT,
    "cityId" TEXT,
    "packagePlanId" TEXT,
    "discountPercent" DECIMAL(5,2),
    "discountFlat" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPlaceholder" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Promotion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegalDocument" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT 'v1.0-placeholder',
    "summary" TEXT NOT NULL,
    "bodyMarkdown" TEXT NOT NULL,
    "isPlaceholder" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LegalDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppSetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "valueJson" JSONB NOT NULL,
    "isPlaceholder" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");

-- CreateIndex
CREATE INDEX "AdminSession_userId_idx" ON "AdminSession"("userId");

-- CreateIndex
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_idx" ON "AuditLog"("actorUserId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "City_slug_key" ON "City"("slug");

-- CreateIndex
CREATE INDEX "City_isActive_sortOrder_idx" ON "City"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "Locality_cityId_idx" ON "Locality"("cityId");

-- CreateIndex
CREATE UNIQUE INDEX "Locality_cityId_slug_key" ON "Locality"("cityId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "PackagePlan_slug_key" ON "PackagePlan"("slug");

-- CreateIndex
CREATE INDEX "PackagePlan_isActive_displayOrder_idx" ON "PackagePlan"("isActive", "displayOrder");

-- CreateIndex
CREATE INDEX "PartnerPackageVersion_packagePlanId_idx" ON "PartnerPackageVersion"("packagePlanId");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerPackageVersion_packagePlanId_versionNumber_key" ON "PartnerPackageVersion"("packagePlanId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Partner_code_key" ON "Partner"("code");

-- CreateIndex
CREATE INDEX "Partner_cityId_idx" ON "Partner"("cityId");

-- CreateIndex
CREATE INDEX "Partner_status_verificationStatus_idx" ON "Partner"("status", "verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerApplication_referenceId_key" ON "PartnerApplication"("referenceId");

-- CreateIndex
CREATE INDEX "PartnerApplication_status_createdAt_idx" ON "PartnerApplication"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PartnerApplication_partnerId_idx" ON "PartnerApplication"("partnerId");

-- CreateIndex
CREATE INDEX "PartnerApplication_packagePlanId_idx" ON "PartnerApplication"("packagePlanId");

-- CreateIndex
CREATE INDEX "PartnerApplication_assignedAdminId_idx" ON "PartnerApplication"("assignedAdminId");

-- CreateIndex
CREATE INDEX "PartnerApplication_email_idx" ON "PartnerApplication"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Property_slug_key" ON "Property"("slug");

-- CreateIndex
CREATE INDEX "Property_partnerId_idx" ON "Property"("partnerId");

-- CreateIndex
CREATE INDEX "Property_cityId_idx" ON "Property"("cityId");

-- CreateIndex
CREATE INDEX "Property_localityId_idx" ON "Property"("localityId");

-- CreateIndex
CREATE INDEX "Property_status_createdAt_idx" ON "Property"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceListing_slug_key" ON "WorkspaceListing"("slug");

-- CreateIndex
CREATE INDEX "WorkspaceListing_partnerId_idx" ON "WorkspaceListing"("partnerId");

-- CreateIndex
CREATE INDEX "WorkspaceListing_propertyId_idx" ON "WorkspaceListing"("propertyId");

-- CreateIndex
CREATE INDEX "WorkspaceListing_cityId_idx" ON "WorkspaceListing"("cityId");

-- CreateIndex
CREATE INDEX "WorkspaceListing_localityId_idx" ON "WorkspaceListing"("localityId");

-- CreateIndex
CREATE INDEX "WorkspaceListing_status_vertical_cityId_idx" ON "WorkspaceListing"("status", "vertical", "cityId");

-- CreateIndex
CREATE INDEX "WorkspaceListing_status_createdAt_idx" ON "WorkspaceListing"("status", "createdAt");

-- CreateIndex
CREATE INDEX "WorkspaceListing_featured_status_idx" ON "WorkspaceListing"("featured", "status");

-- CreateIndex
CREATE INDEX "SpaceUnit_listingId_idx" ON "SpaceUnit"("listingId");

-- CreateIndex
CREATE INDEX "SpaceUnit_propertyId_idx" ON "SpaceUnit"("propertyId");

-- CreateIndex
CREATE UNIQUE INDEX "VirtualAddressService_propertyId_key" ON "VirtualAddressService"("propertyId");

-- CreateIndex
CREATE UNIQUE INDEX "VirtualAddressService_listingId_key" ON "VirtualAddressService"("listingId");

-- CreateIndex
CREATE INDEX "VirtualAddressService_propertyId_idx" ON "VirtualAddressService"("propertyId");

-- CreateIndex
CREATE INDEX "VirtualAddressService_listingId_idx" ON "VirtualAddressService"("listingId");

-- CreateIndex
CREATE INDEX "MeetingRoom_propertyId_idx" ON "MeetingRoom"("propertyId");

-- CreateIndex
CREATE INDEX "MeetingRoom_listingId_idx" ON "MeetingRoom"("listingId");

-- CreateIndex
CREATE INDEX "PublicMedia_propertyId_idx" ON "PublicMedia"("propertyId");

-- CreateIndex
CREATE INDEX "PublicMedia_listingId_idx" ON "PublicMedia"("listingId");

-- CreateIndex
CREATE UNIQUE INDEX "PrivateFile_storageKey_key" ON "PrivateFile"("storageKey");

-- CreateIndex
CREATE INDEX "PrivateFile_partnerApplicationId_idx" ON "PrivateFile"("partnerApplicationId");

-- CreateIndex
CREATE INDEX "PrivateFile_partnerId_idx" ON "PrivateFile"("partnerId");

-- CreateIndex
CREATE INDEX "PrivateFile_propertyId_idx" ON "PrivateFile"("propertyId");

-- CreateIndex
CREATE INDEX "PrivateFile_listingId_idx" ON "PrivateFile"("listingId");

-- CreateIndex
CREATE INDEX "PrivateFile_scanStatus_idx" ON "PrivateFile"("scanStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Enquiry_referenceId_key" ON "Enquiry"("referenceId");

-- CreateIndex
CREATE INDEX "Enquiry_cityId_idx" ON "Enquiry"("cityId");

-- CreateIndex
CREATE INDEX "Enquiry_spaceListingId_idx" ON "Enquiry"("spaceListingId");

-- CreateIndex
CREATE INDEX "Enquiry_assignedAdminId_idx" ON "Enquiry"("assignedAdminId");

-- CreateIndex
CREATE INDEX "Enquiry_status_createdAt_idx" ON "Enquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_vertical_createdAt_idx" ON "Enquiry"("vertical", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_email_idx" ON "Enquiry"("email");

-- CreateIndex
CREATE INDEX "EnquiryCandidateListing_enquiryId_idx" ON "EnquiryCandidateListing"("enquiryId");

-- CreateIndex
CREATE INDEX "EnquiryCandidateListing_listingId_idx" ON "EnquiryCandidateListing"("listingId");

-- CreateIndex
CREATE INDEX "EnquiryCandidateListing_propertyId_idx" ON "EnquiryCandidateListing"("propertyId");

-- CreateIndex
CREATE UNIQUE INDEX "EnquiryCandidateListing_enquiryId_listingId_key" ON "EnquiryCandidateListing"("enquiryId", "listingId");

-- CreateIndex
CREATE UNIQUE INDEX "BookingRequest_referenceId_key" ON "BookingRequest"("referenceId");

-- CreateIndex
CREATE INDEX "BookingRequest_enquiryId_idx" ON "BookingRequest"("enquiryId");

-- CreateIndex
CREATE INDEX "BookingRequest_partnerId_idx" ON "BookingRequest"("partnerId");

-- CreateIndex
CREATE INDEX "BookingRequest_spaceListingId_idx" ON "BookingRequest"("spaceListingId");

-- CreateIndex
CREATE INDEX "BookingRequest_assignedAdminId_idx" ON "BookingRequest"("assignedAdminId");

-- CreateIndex
CREATE INDEX "BookingRequest_status_createdAt_idx" ON "BookingRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CommissionRule_partnerId_idx" ON "CommissionRule"("partnerId");

-- CreateIndex
CREATE INDEX "CommissionRule_packagePlanId_idx" ON "CommissionRule"("packagePlanId");

-- CreateIndex
CREATE INDEX "CommissionRule_cityId_idx" ON "CommissionRule"("cityId");

-- CreateIndex
CREATE INDEX "CommissionRule_vertical_packageTier_isActive_idx" ON "CommissionRule"("vertical", "packageTier", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_referenceId_key" ON "Payment"("referenceId");

-- CreateIndex
CREATE INDEX "Payment_partnerApplicationId_idx" ON "Payment"("partnerApplicationId");

-- CreateIndex
CREATE INDEX "Payment_partnerId_idx" ON "Payment"("partnerId");

-- CreateIndex
CREATE INDEX "Payment_bookingRequestId_idx" ON "Payment"("bookingRequestId");

-- CreateIndex
CREATE INDEX "Payment_packagePlanId_idx" ON "Payment"("packagePlanId");

-- CreateIndex
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CommissionLedger_paymentId_idx" ON "CommissionLedger"("paymentId");

-- CreateIndex
CREATE INDEX "CommissionLedger_commissionRuleId_idx" ON "CommissionLedger"("commissionRuleId");

-- CreateIndex
CREATE INDEX "CommissionLedger_status_createdAt_idx" ON "CommissionLedger"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Promotion_code_key" ON "Promotion"("code");

-- CreateIndex
CREATE INDEX "Promotion_propertyId_idx" ON "Promotion"("propertyId");

-- CreateIndex
CREATE INDEX "Promotion_listingId_idx" ON "Promotion"("listingId");

-- CreateIndex
CREATE INDEX "Promotion_cityId_idx" ON "Promotion"("cityId");

-- CreateIndex
CREATE INDEX "Promotion_status_isActive_startsAt_endsAt_idx" ON "Promotion"("status", "isActive", "startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "LegalDocument_slug_key" ON "LegalDocument"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "AppSetting_key_key" ON "AppSetting"("key");

-- AddForeignKey
ALTER TABLE "AdminSession" ADD CONSTRAINT "AdminSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Locality" ADD CONSTRAINT "Locality_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerPackageVersion" ADD CONSTRAINT "PartnerPackageVersion_packagePlanId_fkey" FOREIGN KEY ("packagePlanId") REFERENCES "PackagePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partner" ADD CONSTRAINT "Partner_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerApplication" ADD CONSTRAINT "PartnerApplication_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerApplication" ADD CONSTRAINT "PartnerApplication_packagePlanId_fkey" FOREIGN KEY ("packagePlanId") REFERENCES "PackagePlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerApplication" ADD CONSTRAINT "PartnerApplication_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_localityId_fkey" FOREIGN KEY ("localityId") REFERENCES "Locality"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceListing" ADD CONSTRAINT "WorkspaceListing_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceListing" ADD CONSTRAINT "WorkspaceListing_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceListing" ADD CONSTRAINT "WorkspaceListing_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceListing" ADD CONSTRAINT "WorkspaceListing_localityId_fkey" FOREIGN KEY ("localityId") REFERENCES "Locality"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceListing" ADD CONSTRAINT "WorkspaceListing_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpaceUnit" ADD CONSTRAINT "SpaceUnit_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpaceUnit" ADD CONSTRAINT "SpaceUnit_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VirtualAddressService" ADD CONSTRAINT "VirtualAddressService_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VirtualAddressService" ADD CONSTRAINT "VirtualAddressService_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingRoom" ADD CONSTRAINT "MeetingRoom_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingRoom" ADD CONSTRAINT "MeetingRoom_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicMedia" ADD CONSTRAINT "PublicMedia_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicMedia" ADD CONSTRAINT "PublicMedia_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_partnerApplicationId_fkey" FOREIGN KEY ("partnerApplicationId") REFERENCES "PartnerApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_spaceListingId_fkey" FOREIGN KEY ("spaceListingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryCandidateListing" ADD CONSTRAINT "EnquiryCandidateListing_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryCandidateListing" ADD CONSTRAINT "EnquiryCandidateListing_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryCandidateListing" ADD CONSTRAINT "EnquiryCandidateListing_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_spaceListingId_fkey" FOREIGN KEY ("spaceListingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_spaceUnitId_fkey" FOREIGN KEY ("spaceUnitId") REFERENCES "SpaceUnit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_meetingRoomId_fkey" FOREIGN KEY ("meetingRoomId") REFERENCES "MeetingRoom"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_packagePlanId_fkey" FOREIGN KEY ("packagePlanId") REFERENCES "PackagePlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionRule" ADD CONSTRAINT "CommissionRule_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionRule" ADD CONSTRAINT "CommissionRule_packagePlanId_fkey" FOREIGN KEY ("packagePlanId") REFERENCES "PackagePlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionRule" ADD CONSTRAINT "CommissionRule_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_partnerApplicationId_fkey" FOREIGN KEY ("partnerApplicationId") REFERENCES "PartnerApplication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_bookingRequestId_fkey" FOREIGN KEY ("bookingRequestId") REFERENCES "BookingRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_packagePlanId_fkey" FOREIGN KEY ("packagePlanId") REFERENCES "PackagePlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_commissionRuleId_fkey" FOREIGN KEY ("commissionRuleId") REFERENCES "CommissionRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_recordedByAdminId_fkey" FOREIGN KEY ("recordedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_verifiedByAdminId_fkey" FOREIGN KEY ("verifiedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionLedger" ADD CONSTRAINT "CommissionLedger_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionLedger" ADD CONSTRAINT "CommissionLedger_commissionRuleId_fkey" FOREIGN KEY ("commissionRuleId") REFERENCES "CommissionRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promotion" ADD CONSTRAINT "Promotion_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promotion" ADD CONSTRAINT "Promotion_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "WorkspaceListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promotion" ADD CONSTRAINT "Promotion_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promotion" ADD CONSTRAINT "Promotion_packagePlanId_fkey" FOREIGN KEY ("packagePlanId") REFERENCES "PackagePlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

