"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TurnstileWidget } from "@/components/forms/turnstile-widget";
import { trackTatvaEvent } from "@/lib/analytics";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [referenceId, setReferenceId] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const formLoadedAtRef = useRef<number>(0);
  const startedRef = useRef<boolean>(false);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    if (!consentAccepted) {
      setErrorMsg("Please accept the Privacy Notice consent checkbox.");
      setStatus("error");
      return;
    }

    const form = e.currentTarget;
    setStatus("sending");
    const raw = Object.fromEntries(new FormData(form));

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: raw.name,
          email: raw.email,
          phone: raw.phone,
          message: raw.message,
          consentAccepted,
          honeypot,
          formLoadedAt: formLoadedAtRef.current,
          turnstileToken,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setReferenceId(json.referenceId || "");
        setStatus("sent");
        trackTatvaEvent("enquiry_submit", {
          vertical: "interior-design",
          source: "contact_page",
          referenceId: json.referenceId,
        });
        form.reset();
        setConsentAccepted(false);
      } else {
        setErrorMsg(json.message || "Something went wrong. Please try again or call us.");
        setStatus("error");
      }
    } catch {
      setErrorMsg("Network error. Please try again or call us.");
      setStatus("error");
    }
  }

  const field =
    "w-full rounded-xl border border-[#F6EAD8]/20 bg-transparent px-4 py-3 placeholder:text-[#F6EAD8]/50 focus:outline-none focus:border-[#F6EAD8]";

  return (
    <form
      onSubmit={handleSubmit}
      onFocus={() => {
        if (!startedRef.current) {
          startedRef.current = true;
          trackTatvaEvent("enquiry_start", { vertical: "interior-design", source: "contact_page" });
        }
      }}
      className="mt-14 grid gap-4"
    >
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-hp">Website</label>
        <input
          id="contact-hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="contact-name" className="sr-only">
          Your name
        </label>
        <input id="contact-name" name="name" required placeholder="Your name" className={field} />
      </div>
      <div>
        <label htmlFor="contact-email" className="sr-only">
          Your email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          placeholder="Your email"
          className={field}
        />
      </div>
      <div>
        <label htmlFor="contact-phone" className="sr-only">
          Phone (optional)
        </label>
        <input
          id="contact-phone"
          name="phone"
          placeholder="Phone (optional)"
          className={field}
        />
      </div>
      <div>
        <label htmlFor="contact-message" className="sr-only">
          Tell us about your space
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          placeholder="Tell us about your space"
          className={field}
        />
      </div>

      <label className="flex items-start gap-3 text-xs text-[#F6EAD8]/85 cursor-pointer py-1">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 accent-[#C59B6D]"
        />
        <span>
          I consent to Tatva saving my enquiry and contacting me in line with the{" "}
          <Link
            href="/legal/privacy-policy"
            target="_blank"
            className="text-[#C59B6D] underline hover:text-[#F6EAD8]"
          >
            Privacy Notice
          </Link>
          .
        </span>
      </label>

      <TurnstileWidget onToken={setTurnstileToken} />

      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-xl bg-[#F6EAD8] px-6 py-3 text-[#3B0700] uppercase tracking-[0.2em] font-semibold disabled:opacity-60 cursor-pointer"
      >
        {status === "sending" ? "Sending Enquiry..." : "Send Enquiry"}
      </button>

      {status === "sent" && (
        <div role="status" className="p-4 rounded-xl border border-[#C59B6D]/50 bg-[#4A0A00] text-sm">
          Thank you! Your enquiry has been saved{referenceId ? ` (Reference ID: ${referenceId})` : ""}. We will get back to you soon.
        </div>
      )}
      {status === "error" && (
        <div role="alert" className="p-3 rounded-xl border border-red-400/60 bg-red-950/60 text-xs text-red-100">
          {errorMsg || "Something went wrong. Please try again or call us."}
        </div>
      )}
    </form>
  );
}
