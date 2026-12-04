import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";

import { ADMIN_SESSION_COOKIE } from "@/lib/auth-constants";

export { ADMIN_SESSION_COOKIE };
const SESSION_TTL_HOURS = 24;

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "dev-only-insecure-secret-set-ADMIN_SESSION_SECRET-in-prod"
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function signToken(rawToken: string): string {
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("hex");
  return `${rawToken}.${sig}`;
}

function verifySignedToken(cookieValue: string): string | null {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("hex");

  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return rawToken;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createAdminSession(params: {
  userId: string;
  ipHash?: string;
  userAgent?: string;
}): Promise<{ cookieValue: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.adminSession.create({
    data: {
      tokenHash,
      userId: params.userId,
      expiresAt,
      ipHash: params.ipHash,
      userAgent: params.userAgent?.slice(0, 250),
    },
  });

  await prisma.adminUser.update({
    where: { id: params.userId },
    data: { lastLoginAt: new Date() },
  });

  return {
    cookieValue: signToken(rawToken),
    expiresAt,
  };
}

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!rawCookie) return null;

    const rawToken = verifySignedToken(rawCookie);
    if (!rawToken) return null;

    const tokenHash = hashSessionToken(rawToken);
    const session = await prisma.adminSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { id: true, email: true, name: true, role: true, isActive: true },
        },
      },
    });

    if (!session || session.expiresAt <= new Date() || !session.user.isActive) {
      return null;
    }

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
    };
  } catch {
    return null;
  }
}

export async function destroyAdminSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!rawCookie) return;
    const rawToken = verifySignedToken(rawCookie);
    if (!rawToken) return;
    await prisma.adminSession.deleteMany({
      where: { tokenHash: hashSessionToken(rawToken) },
    });
  } catch {
    // Ignore cleanup errors
  }
}

// =============================================================================
// ROLE-BASED ACCESS CONTROL (RBAC)
// =============================================================================

export type AdminPermission =
  | "overview:read"
  | "applications:read"
  | "applications:write"
  | "listings:read"
  | "listings:write"
  | "listings:publish"
  | "enquiries:read"
  | "enquiries:write"
  | "bookings:read"
  | "bookings:write"
  | "pricing:read"
  | "pricing:write"
  | "payments:read"
  | "payments:write"
  | "promotions:read"
  | "promotions:write"
  | "settings:read"
  | "settings:write"
  | "users:read"
  | "users:write"
  | "audit:read"
  | "files:read"
  | "export:csv";

const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SUPER_ADMIN: [
    "overview:read",
    "applications:read",
    "applications:write",
    "listings:read",
    "listings:write",
    "listings:publish",
    "enquiries:read",
    "enquiries:write",
    "bookings:read",
    "bookings:write",
    "pricing:read",
    "pricing:write",
    "payments:read",
    "payments:write",
    "promotions:read",
    "promotions:write",
    "settings:read",
    "settings:write",
    "users:read",
    "users:write",
    "audit:read",
    "files:read",
    "export:csv",
  ],
  OPS_MANAGER: [
    "overview:read",
    "applications:read",
    "applications:write",
    "listings:read",
    "listings:write",
    "listings:publish",
    "enquiries:read",
    "enquiries:write",
    "bookings:read",
    "bookings:write",
    "pricing:read",
    "payments:read",
    "promotions:read",
    "promotions:write",
    "settings:read",
    "audit:read",
    "files:read",
    "export:csv",
  ],
  FINANCE: [
    "overview:read",
    "applications:read",
    "listings:read",
    "enquiries:read",
    "bookings:read",
    "pricing:read",
    "pricing:write",
    "payments:read",
    "payments:write",
    "promotions:read",
    "audit:read",
    "export:csv",
  ],
  REVIEWER: [
    "overview:read",
    "applications:read",
    "applications:write",
    "listings:read",
    "listings:write",
    "enquiries:read",
    "enquiries:write",
    "bookings:read",
    "bookings:write",
    "files:read",
  ],
  VIEWER: [
    "overview:read",
    "applications:read",
    "listings:read",
    "enquiries:read",
    "bookings:read",
    "pricing:read",
    "payments:read",
    "promotions:read",
    "audit:read",
  ],
};

export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export async function requireAdminApi(permission?: AdminPermission): Promise<
  | { ok: true; admin: AuthenticatedAdmin }
  | { ok: false; status: 401 | 403; message: string }
> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return { ok: false, status: 401, message: "Authentication required." };
  }
  if (permission && !hasPermission(admin.role, permission)) {
    return {
      ok: false,
      status: 403,
      message: `Insufficient role permissions (${admin.role} lacks ${permission}).`,
    };
  }
  return { ok: true, admin };
}

// =============================================================================
// IMMUTABLE AUDIT LOG WRITER
// =============================================================================

export async function writeAuditLog(params: {
  actor?: { id?: string | null; email: string; role: string } | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  beforeData?: unknown;
  afterData?: unknown;
  ipAddress?: string;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: params.actor?.id ?? null,
        actorEmail: params.actor?.email ?? "system",
        actorRole: params.actor?.role ?? "SYSTEM",
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        summary: params.summary,
        beforeData: params.beforeData ? (params.beforeData as object) : undefined,
        afterData: params.afterData ? (params.afterData as object) : undefined,
        ipAddress: params.ipAddress,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
