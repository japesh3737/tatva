import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  destroyAdminSession,
  getCurrentAdmin,
  writeAuditLog,
} from "@/lib/auth";
import { getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  await destroyAdminSession();

  if (admin) {
    await writeAuditLog({
      actor: admin,
      action: "ADMIN_LOGOUT",
      entityType: "AdminUser",
      entityId: admin.id,
      summary: `${admin.email} signed out`,
      ipAddress: getClientIp(request),
    });
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
