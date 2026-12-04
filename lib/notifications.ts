import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

export function generateReferenceId(prefix: "ENQ" | "PTR" | "BKG" | "PAY"): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TVA-${prefix}-${y}${m}${d}-${rand}`;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: "smtp" | "gmail" | "web3forms" | "none";
  recipient?: string;
  error?: string;
}

const DEFAULT_ROUTING: Record<string, string> = {
  VIRTUAL_ADDRESS: process.env.EMAIL_TO || "concierge@tatvadesign.in",
  COWORKING: process.env.EMAIL_TO || "concierge@tatvadesign.in",
  MEETING_ROOM: process.env.EMAIL_TO || "concierge@tatvadesign.in",
  PRIVATE_OFFICE: process.env.EMAIL_TO || "concierge@tatvadesign.in",
  INTERIOR_DESIGN: process.env.EMAIL_TO || "realhrishikeshmishra@gmail.com",
  PARTNER_APPLICATION: process.env.EMAIL_TO || "concierge@tatvadesign.in",
  BOOKING_REQUEST: process.env.EMAIL_TO || "concierge@tatvadesign.in",
};

export async function resolveRoutingRecipient(routingKey: string): Promise<string> {
  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: "enquiry_routing" },
    });
    if (setting && typeof setting.valueJson === "object" && setting.valueJson !== null) {
      const map = setting.valueJson as Record<string, unknown>;
      const candidate = map[routingKey];
      if (typeof candidate === "string" && candidate.includes("@")) {
        return candidate.trim();
      }
      const fallback = map.DEFAULT;
      if (typeof fallback === "string" && fallback.includes("@")) {
        return fallback.trim();
      }
    }
  } catch {
    // Fallback to env/default if DB setting unavailable
  }

  return (
    DEFAULT_ROUTING[routingKey] ||
    process.env.EMAIL_TO ||
    "concierge@tatvadesign.in"
  );
}

export async function sendOperationalEmail(params: {
  routingKey: string;
  subject: string;
  replyTo?: string;
  fields: Record<string, unknown>;
}): Promise<EmailDeliveryResult> {
  const recipient = await resolveRoutingRecipient(params.routingKey);

  const lines = Object.entries(params.fields).map(
    ([key, val]) =>
      `${key}: ${typeof val === "object" && val !== null ? JSON.stringify(val) : String(val ?? "")}`
  );
  const textBody = lines.join("\n");

  // 1. Custom SMTP (SendGrid / Postmark / SES / ZeptoMail / custom SMTP)
  if (process.env.SMTP_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: recipient,
        replyTo: params.replyTo,
        subject: params.subject,
        text: textBody,
      });

      return { delivered: true, provider: "smtp", recipient };
    } catch (err) {
      return {
        delivered: false,
        provider: "smtp",
        recipient,
        error: err instanceof Error ? err.message : "SMTP delivery failed",
      };
    }
  }

  // 2. Gmail Nodemailer (preserves existing studio configuration)
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: recipient,
        replyTo: params.replyTo,
        subject: params.subject,
        text: textBody,
      });

      return { delivered: true, provider: "gmail", recipient };
    } catch (err) {
      return {
        delivered: false,
        provider: "gmail",
        recipient,
        error: err instanceof Error ? err.message : "Gmail delivery failed",
      };
    }
  }

  // 3. Web3Forms fallback if configured
  const accessKey =
    process.env.WEB3FORMS_ACCESS_KEY ||
    process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY;

  if (accessKey && accessKey !== "YOUR_ACCESS_KEY_HERE") {
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: accessKey,
          from_name: "Tatva Marketplace",
          subject: params.subject,
          ...params.fields,
        }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (res.ok && data.success) {
        return { delivered: true, provider: "web3forms", recipient };
      }
      return {
        delivered: false,
        provider: "web3forms",
        recipient,
        error: data.message || "Web3Forms upstream rejection",
      };
    } catch (err) {
      return {
        delivered: false,
        provider: "web3forms",
        recipient,
        error: err instanceof Error ? err.message : "Web3Forms network error",
      };
    }
  }

  return {
    delivered: false,
    provider: "none",
    recipient,
    error: "No SMTP/Gmail/Web3Forms credentials configured (record safely persisted in PostgreSQL).",
  };
}
