"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ExternalLink } from "lucide-react";
import type { AdminUserInfo } from "./admin-types";
import { AdminOverviewTab } from "./admin-overview-tab";
import { AdminApplicationsTab } from "./admin-applications-tab";
import { AdminListingsTab } from "./admin-listings-tab";
import { AdminEnquiriesTab } from "./admin-enquiries-tab";
import { AdminFinanceTab } from "./admin-finance-tab";
import { AdminPromotionsSettingsTab } from "./admin-promotions-settings-tab";
import { AdminUsersAuditTab } from "./admin-users-audit-tab";

type AdminTab =
  | "overview"
  | "applications"
  | "listings"
  | "enquiries"
  | "pricing"
  | "payments"
  | "promotions"
  | "users";

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "applications", label: "Partner Applications" },
  { id: "listings", label: "Listings & Cities" },
  { id: "enquiries", label: "Enquiries & Bookings" },
  { id: "pricing", label: "Pricing & Packages" },
  { id: "payments", label: "Payments & Ledger" },
  { id: "promotions", label: "Promotions & Legal" },
  { id: "users", label: "Users & Audit" },
];

export function AdminConsole({ currentUser }: { currentUser: AdminUserInfo }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#3B0700] text-[#F6EAD8] flex flex-col">
      {/* Admin Header */}
      <header className="bg-[#2A0600] border-b border-[#F6EAD8]/15 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span
              className="text-2xl font-bold text-[#F6EAD8]"
              style={{
                fontFamily:
                  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans Devanagari', 'Mangal', serif",
              }}
            >
              तत्व
            </span>
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
                Tatva Admin Operations
              </div>
              <div className="text-xs text-[#F6EAD8]/70">
                Signed in as {currentUser.name} ({currentUser.email}) •{" "}
                <span className="text-[#C59B6D] font-mono">{currentUser.role}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="px-3 py-1.5 border border-[#F6EAD8]/25 text-xs font-mono text-[#F6EAD8]/85 hover:border-[#C59B6D] inline-flex items-center gap-1.5"
            >
              <span>Public Site</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 bg-[#4A0A00] border border-[#F6EAD8]/25 hover:border-red-400 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Module Tabs */}
      <nav
        aria-label="Admin Modules"
        className="bg-[#320700] border-b border-[#F6EAD8]/15 px-6 overflow-x-auto"
      >
        <div className="max-w-7xl mx-auto flex items-center gap-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-xs font-mono uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "border-[#C59B6D] text-[#C59B6D] bg-[#4A0A00]/60"
                    : "border-transparent text-[#F6EAD8]/75 hover:text-[#F6EAD8]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeTab === "overview" && <AdminOverviewTab />}
        {activeTab === "applications" && <AdminApplicationsTab />}
        {activeTab === "listings" && <AdminListingsTab />}
        {activeTab === "enquiries" && <AdminEnquiriesTab />}
        {activeTab === "pricing" && <AdminFinanceTab mode="pricing" />}
        {activeTab === "payments" && <AdminFinanceTab mode="payments" />}
        {activeTab === "promotions" && <AdminPromotionsSettingsTab />}
        {activeTab === "users" && <AdminUsersAuditTab currentUser={currentUser} />}
      </main>
    </div>
  );
}
