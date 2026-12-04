import { NextResponse } from "next/server";
import { getCurrentAdmin, hasPermission, writeAuditLog } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPrivateObjectReadStreamOrUrl } from "@/lib/private-storage";
import { getClientIp } from "@/lib/security";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
  }
  if (!hasPermission(admin.role, "files:read")) {
    return NextResponse.json({ success: false, message: "Forbidden." }, { status: 403 });
  }

  const { id } = await context.params;
  const file = await prisma.privateFile.findUnique({ where: { id } });
  if (!file) {
    return NextResponse.json({ success: false, message: "File not found." }, { status: 404 });
  }

  if (file.scanStatus === "INFECTED") {
    return NextResponse.json(
      { success: false, message: "Blocked: file is quarantined due to malware scan." },
      { status: 423 }
    );
  }

  await writeAuditLog({
    actor: admin,
    action: "PRIVATE_FILE_ACCESSED",
    entityType: "PrivateFile",
    entityId: file.id,
    summary: `Accessed private file ${file.originalName} (${file.category})`,
    ipAddress: getClientIp(request),
  });

  const obj = await getPrivateObjectReadStreamOrUrl({
    storageDriver: file.storageDriver,
    storageKey: file.storageKey,
    originalName: file.originalName,
    mimeType: file.mimeType,
  });

  if (obj.type === "signed_url") {
    return NextResponse.redirect(obj.url);
  }

  return new NextResponse(new Uint8Array(obj.buffer), {
    status: 200,
    headers: {
      "Content-Type": obj.mimeType,
      "Content-Disposition": `inline; filename="${obj.originalName.replace(/"/g, "")}"`,
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
