import { NextResponse } from "next/server";
import { z } from "zod";
import type { ListingStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { hasPermission, requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";
import { LISTING_TRANSITIONS, isValidTransition } from "@/lib/workflows";

const patchListingSchema = z.object({
  status: z
    .enum([
      "DRAFT",
      "PENDING_REVIEW",
      "APPROVED",
      "PUBLISHED",
      "PAUSED",
      "REJECTED",
      "ARCHIVED",
    ])
    .optional(),
  title: z.string().trim().min(3).max(200).optional(),
  pricingLabel: z.string().trim().max(120).optional(),
  basePricePaisa: z.number().int().nonnegative().nullable().optional(),
  isPricePlaceholder: z.boolean().optional(),
  isPlaceholder: z.boolean().optional(),
  featured: z.boolean().optional(),
  expiresAt: z.string().nullable().optional(),
  moderationNotes: z.string().max(2000).optional(),
  virtualAddressService: z
    .object({
      mailingAddressAvailable: z.boolean(),
      mailingAddressConfirmedByProvider: z.boolean(),
      mailingNotes: z.string().nullable().optional(),
      registeredOfficeAvailable: z.boolean(),
      registeredOfficeConfirmedByProvider: z.boolean(),
      registeredOfficeNotes: z.string().nullable().optional(),
      gstRegistrationAvailable: z.boolean(),
      gstConfirmedByProvider: z.boolean(),
      gstNotes: z.string().nullable().optional(),
      isPlaceholder: z.boolean().optional(),
    })
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("listings:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.workspaceListing.findUnique({
    where: { id },
    include: { virtualAddressService: true },
  });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
  }

  const parsed = patchListingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid listing update." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    data.status &&
    !isValidTransition(LISTING_TRANSITIONS, existing.status, data.status as ListingStatus)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid listing status transition: ${existing.status} → ${data.status}`,
      },
      { status: 400 }
    );
  }

  if (
    data.status &&
    ["APPROVED", "PUBLISHED", "PAUSED", "ARCHIVED"].includes(data.status) &&
    !hasPermission(auth.admin.role, "listings:publish")
  ) {
    return NextResponse.json(
      { success: false, message: "Your role cannot publish, pause, or archive listings." },
      { status: 403 }
    );
  }

  const now = new Date();
  let approvedAt = existing.approvedAt;
  let approvedById = existing.approvedById;
  let publishedAt = existing.publishedAt;

  if (data.status === "APPROVED") {
    approvedAt = now;
    approvedById = auth.admin.id;
  } else if (data.status === "PUBLISHED") {
    if (!approvedAt) {
      approvedAt = now;
      approvedById = auth.admin.id;
    }
    publishedAt = now;
  }

  const updated = await prisma.workspaceListing.update({
    where: { id },
    data: {
      ...(data.status ? { status: data.status as ListingStatus } : {}),
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.pricingLabel !== undefined ? { pricingLabel: data.pricingLabel } : {}),
      ...(data.basePricePaisa !== undefined ? { basePricePaisa: data.basePricePaisa } : {}),
      ...(data.isPricePlaceholder !== undefined
        ? { isPricePlaceholder: data.isPricePlaceholder }
        : {}),
      ...(data.isPlaceholder !== undefined ? { isPlaceholder: data.isPlaceholder } : {}),
      ...(data.featured !== undefined ? { featured: data.featured } : {}),
      ...(data.moderationNotes !== undefined ? { moderationNotes: data.moderationNotes } : {}),
      ...(data.expiresAt !== undefined
        ? { expiresAt: data.expiresAt ? new Date(data.expiresAt) : null }
        : {}),
      approvedAt,
      approvedById,
      publishedAt,
      ...(data.virtualAddressService
        ? {
            virtualAddressService: {
              upsert: {
                create: {
                  ...data.virtualAddressService,
                  providerConfirmedBy: auth.admin.email,
                  providerConfirmedAt: now,
                },
                update: {
                  ...data.virtualAddressService,
                  providerConfirmedBy: auth.admin.email,
                  providerConfirmedAt: now,
                },
              },
            },
          }
        : {}),
    },
    include: {
      city: { select: { id: true, slug: true, name: true } },
      partner: { select: { id: true, code: true, organizationName: true } },
      virtualAddressService: true,
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "LISTING_UPDATED",
    entityType: "WorkspaceListing",
    entityId: existing.id,
    summary: `Listing "${existing.title}": status ${existing.status} -> ${updated.status}${
      existing.featured !== updated.featured ? `, featured=${updated.featured}` : ""
    }`,
    beforeData: {
      status: existing.status,
      featured: existing.featured,
      pricingLabel: existing.pricingLabel,
    },
    afterData: {
      status: updated.status,
      featured: updated.featured,
      pricingLabel: updated.pricingLabel,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
