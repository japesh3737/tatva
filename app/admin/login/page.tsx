"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight, ArrowLeft } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Invalid credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#320700] text-[#F6EAD8] flex flex-col justify-center items-center px-6 py-12">
      <div className="w-full max-w-md bg-[#4A0A00] border border-[#C59B6D]/40 p-8 sm:p-10 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-[#F6EAD8]/15 pb-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
            <Lock className="w-4 h-4" />
            <span>Tatva Admin Portal</span>
          </div>
          <Link
            href="/"
            className="text-xs font-mono text-[#F6EAD8]/70 hover:text-[#C59B6D] inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Site</span>
          </Link>
        </div>

        <div>
          <h1
            className="text-3xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Operations Sign In
          </h1>
          <p className="text-xs text-[#F6EAD8]/70 mt-2 font-light">
            Role-based access with full audit logging. Only authorized Tatva staff may sign in.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-1.5"
            >
              Work Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@tatvadesign.in"
              className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 bg-red-950/70 border border-red-400/50 text-red-100 text-xs"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] disabled:opacity-70 text-xs uppercase tracking-[0.24em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{loading ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </main>
  );
}
