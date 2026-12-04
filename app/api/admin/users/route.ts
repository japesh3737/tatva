import { NextResponse } from "next/server";
import { z } from "zod";
import type { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { hashPassword, requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

const createUserSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(10, "Password must be at least 10 characters."),
  role: z.enum(["SUPER_ADMIN", "OPS_MANAGER", "FINANCE", "REVIEWER", "VIEWER"]),
});

const patchUserSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["SUPER_ADMIN", "OPS_MANAGER", "FINANCE", "REVIEWER", "VIEWER"]).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("audit:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const url = new URL(request.url);
  const entityType = url.searchParams.get("entityType")?.trim() || "";

  const [users, auditLogs] = await Promise.all([
    prisma.adminUser.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.auditLog.findMany({
      where: entityType ? { entityType } : undefined,
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
  ]);

  return NextResponse.json({ success: true, users, auditLogs });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("users:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = createUserSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid user payload." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const email = d.email.toLowerCase();
  const exists = await prisma.adminUser.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ success: false, message: "Email already exists." }, { status: 409 });
  }

  const passwordHash = await hashPassword(d.password);
  const created = await prisma.adminUser.create({
    data: {
      email,
      name: d.name,
      passwordHash,
      role: d.role as AdminRole,
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "ADMIN_USER_CREATED",
    entityType: "AdminUser",
    entityId: created.id,
    summary: `Created admin user ${created.email} with role ${created.role}`,
    afterData: created,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("users:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = patchUserSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid user update." }, { status: 400 });
  }

  const d = parsed.data;
  if (d.id === auth.admin.id && d.isActive === false) {
    return NextResponse.json(
      { success: false, message: "You cannot deactivate your own active admin account." },
      { status: 400 }
    );
  }

  const existing = await prisma.adminUser.findUnique({
    where: { id: d.id },
    select: { id: true, email: true, role: true, isActive: true },
  });
  if (!existing) {
    return NextResponse.json({ success: false, message: "User not found." }, { status: 404 });
  }

  const updated = await prisma.adminUser.update({
    where: { id: d.id },
    data: {
      ...(d.role ? { role: d.role as AdminRole } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "ADMIN_USER_UPDATED",
    entityType: "AdminUser",
    entityId: existing.id,
    summary: `Updated admin ${existing.email}: role ${existing.role}->${updated.role}, active=${updated.isActive}`,
    beforeData: existing,
    afterData: { role: updated.role, isActive: updated.isActive },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
