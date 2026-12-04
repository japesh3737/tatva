import { NextResponse } from "next/server";
import { z } from "zod";
import type { EnquiryStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";
import { ENQUIRY_TRANSITIONS, isValidTransition } from "@/lib/workflows";

const patchEnquirySchema = z.object({
  status: z
    .enum([
      "NEW",
      "ASSIGNED",
      "CONTACTED",
      "QUALIFIED",
      "OPTIONS_SHARED",
      "WON",
      "CLOSED",
      "LOST",
      "SPAM",
    ])
    .optional(),
  assignedAdminId: z.string().nullable().optional(),
  internalNotes: z.string().max(4000).optional(),
  addCandidateListingId: z.string().optional(),
  removeCandidateListingId: z.string().optional(),
  candidateNote: z.string().max(400).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("enquiries:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.enquiry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Enquiry not found." }, { status: 404 });
  }

  const parsed = patchEnquirySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid enquiry update." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    data.status &&
    !isValidTransition(ENQUIRY_TRANSITIONS, existing.status, data.status as EnquiryStatus)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid enquiry transition: ${existing.status} → ${data.status}`,
      },
      { status: 400 }
    );
  }

  if (data.addCandidateListingId) {
    const listingRow = await prisma.workspaceListing.findUnique({
      where: { id: data.addCandidateListingId },
      select: { propertyId: true },
    });
    await prisma.enquiryCandidateListing.upsert({
      where: {
        enquiryId_listingId: {
          enquiryId: id,
          listingId: data.addCandidateListingId,
        },
      },
      update: {
        note: data.candidateNote ?? undefined,
        addedBy: auth.admin.email,
        propertyId: listingRow?.propertyId ?? null,
      },
      create: {
        enquiryId: id,
        listingId: data.addCandidateListingId,
        propertyId: listingRow?.propertyId ?? null,
        note: data.candidateNote,
        addedBy: auth.admin.email,
      },
    });
  }

  if (data.removeCandidateListingId) {
    await prisma.enquiryCandidateListing.deleteMany({
      where: { enquiryId: id, listingId: data.removeCandidateListingId },
    });
  }

  const statusChanged = data.status && data.status !== existing.status;

  const updated = await prisma.enquiry.update({
    where: { id },
    data: {
      ...(data.status ? { status: data.status as EnquiryStatus } : {}),
      ...(statusChanged ? { statusChangedAt: new Date() } : {}),
      ...(data.assignedAdminId !== undefined ? { assignedAdminId: data.assignedAdminId } : {}),
      ...(data.internalNotes !== undefined ? { internalNotes: data.internalNotes } : {}),
    },
    include: {
      assignedAdmin: { select: { id: true, name: true, email: true } },
      spaceListing: { select: { id: true, slug: true, title: true } },
      candidateProperties: {
        include: {
          listing: { select: { id: true, slug: true, title: true, microMarket: true } },
        },
      },
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "ENQUIRY_UPDATED",
    entityType: "Enquiry",
    entityId: existing.id,
    summary: `Enquiry ${existing.referenceId}: status ${existing.status} -> ${updated.status}`,
    beforeData: {
      status: existing.status,
      assignedAdminId: existing.assignedAdminId,
    },
    afterData: {
      status: updated.status,
      assignedAdminId: updated.assignedAdminId,
      addedCandidateListingId: data.addCandidateListingId ?? null,
      removedCandidateListingId: data.removeCandidateListingId ?? null,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
