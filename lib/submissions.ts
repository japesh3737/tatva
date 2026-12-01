import nodemailer from "nodemailer";

export function generateReferenceId(prefix: "ENQ" | "PTR"): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TVA-${prefix}-${y}${m}${d}-${rand}`;
}

export async function forwardToWeb3Forms(payload: Record<string, unknown>) {
  // 1. Prefer Gmail/Nodemailer if configured (matches /api/contact)
  if (
    process.env.EMAIL_USER &&
    process.env.EMAIL_PASS &&
    process.env.EMAIL_TO
  ) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });

      const lines = Object.entries(payload).map(
        ([key, val]) => `${key}: ${String(val ?? "")}`
      );

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: process.env.EMAIL_TO,
        replyTo: typeof payload.Email === "string" ? payload.Email : undefined,
        subject:
          typeof payload.subject === "string"
            ? payload.subject
            : "New Tatva Submission",
        text: lines.join("\n"),
      });

      return { delivered: true as const };
    } catch {
      return { delivered: false, reason: "mail_error" as const };
    }
  }

  // 2. Fallback to Web3Forms if access key is configured
  const accessKey =
    process.env.WEB3FORMS_ACCESS_KEY ||
    process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY;

  if (!accessKey || accessKey === "YOUR_ACCESS_KEY_HERE") {
    return { delivered: false, reason: "no_key_configured" as const };
  }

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
        ...payload,
      }),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      return { delivered: true as const };
    }
    return {
      delivered: false,
      reason: "upstream_error" as const,
      message: data.message as string | undefined,
    };
  } catch {
    return { delivered: false, reason: "network_error" as const };
  }
}
