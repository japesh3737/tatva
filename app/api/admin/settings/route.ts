import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

const legalPatchSchema = z.object({
  kind: z.literal("legal"),
  id: z.string().min(1),
  title: z.string().trim().min(2).max(200),
  version: z.string().trim().min(1).max(40),
  summary: z.string().trim().min(5).max(500),
  bodyMarkdown: z.string().trim().min(10).max(30000),
  isPlaceholder: z.boolean(),
});

const settingPatchSchema = z.object({
  kind: z.literal("setting"),
  id: z.string().min(1),
  valueJson: z.record(z.string(), z.unknown()),
  isPlaceholder: z.boolean(),
});

export async function GET() {
  const auth = await requireAdminApi("settings:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const [legalDocuments, appSettings] = await Promise.all([
    prisma.legalDocument.findMany({ orderBy: { slug: "asc" } }),
    prisma.appSetting.findMany({ orderBy: { key: "asc" } }),
  ]);

  return NextResponse.json({ success: true, legalDocuments, appSettings });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("settings:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const body = await request.json();
  if (body?.kind === "legal") {
    const parsed = legalPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid legal update." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const existing = await prisma.legalDocument.findUnique({ where: { id: d.id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Legal document not found." }, { status: 404 });
    }
    const updated = await prisma.legalDocument.update({
      where: { id: d.id },
      data: {
        title: d.title,
        version: d.version,
        summary: d.summary,
        bodyMarkdown: d.bodyMarkdown,
        isPlaceholder: d.isPlaceholder,
        updatedBy: auth.admin.email,
      },
    });
    await writeAuditLog({
      actor: auth.admin,
      action: "LEGAL_DOCUMENT_UPDATED",
      entityType: "LegalDocument",
      entityId: existing.id,
      summary: `Updated ${existing.slug} (${updated.version}, placeholder=${updated.isPlaceholder})`,
      beforeData: { version: existing.version, isPlaceholder: existing.isPlaceholder },
      afterData: { version: updated.version, isPlaceholder: updated.isPlaceholder },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, item: updated });
  }

  if (body?.kind === "setting") {
    const parsed = settingPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid setting update." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const existing = await prisma.appSetting.findUnique({ where: { id: d.id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Setting not found." }, { status: 404 });
    }
    const updated = await prisma.appSetting.update({
      where: { id: d.id },
      data: {
        valueJson: d.valueJson as object,
        isPlaceholder: d.isPlaceholder,
        updatedBy: auth.admin.email,
      },
    });
    await writeAuditLog({
      actor: auth.admin,
      action: "APP_SETTING_UPDATED",
      entityType: "AppSetting",
      entityId: existing.id,
      summary: `Updated setting ${existing.key}`,
      beforeData: existing.valueJson,
      afterData: updated.valueJson,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, item: updated });
  }

  return NextResponse.json({ success: false, message: "Invalid settings kind." }, { status: 400 });
}
