import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  verifyPassword,
  writeAuditLog,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/security";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { success: false, message: "Database is not configured." },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const ipHash = hashIp(ip);

    const rate = checkRateLimit(`admin_login:${ipHash}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many login attempts. Try again in ${rate.retryAfterSeconds}s.`,
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Valid email and password are required." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.adminUser.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      await writeAuditLog({
        actor: { email, role: "UNAUTHENTICATED" },
        action: "ADMIN_LOGIN_FAILED",
        entityType: "AdminUser",
        entityId: email,
        summary: `Failed admin login attempt for ${email}`,
        ipAddress: ip,
      });
      return NextResponse.json(
        { success: false, message: "Invalid credentials." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await writeAuditLog({
        actor: { id: user.id, email: user.email, role: user.role },
        action: "ADMIN_LOGIN_FAILED",
        entityType: "AdminUser",
        entityId: user.id,
        summary: `Invalid password attempt for ${user.email}`,
        ipAddress: ip,
      });
      return NextResponse.json(
        { success: false, message: "Invalid credentials." },
        { status: 401 }
      );
    }

    const session = await createAdminSession({
      userId: user.id,
      ipHash,
      userAgent: request.headers.get("user-agent") || undefined,
    });

    await writeAuditLog({
      actor: { id: user.id, email: user.email, role: user.role },
      action: "ADMIN_LOGIN_SUCCESS",
      entityType: "AdminUser",
      entityId: user.id,
      summary: `${user.email} (${user.role}) signed in to Tatva Admin`,
      ipAddress: ip,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set(ADMIN_SESSION_COOKIE, session.cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: session.expiresAt,
    });

    return response;
  } catch (err) {
    console.error("Admin login error:", err);
    return NextResponse.json(
      { success: false, message: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
