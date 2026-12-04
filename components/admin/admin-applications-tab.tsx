"use client";

import React, { useEffect, useState } from "react";
import { Download, FileLock2, Search } from "lucide-react";
import {
  PARTNER_APPLICATION_STATUSES,
  PARTNER_APPLICATION_TRANSITIONS,
  PAYMENT_STATUSES,
  getStatusLabel,
  getStatusTone,
} from "@/lib/workflows";
import { statusBadgeClass } from "./admin-types";

interface PartnerFileItem {
  id: string;
  category: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: string;
  scanEngine: string | null;
}

interface ApplicationItem {
  id: string;
  referenceId: string;
  organizationName: string;
  contactName: string;
  roleTitle: string | null;
  email: string;
  phone: string;
  citySlug: string;
  propertyAddress: string;
  verticals: string[];
  capacitySummary: string;
  status: string;
  paymentStatus: string;
  reviewNotes: string | null;
  requestedInfoNote: string | null;
  emailDelivered: boolean;
  createdAt: string;
  privateDocuments: PartnerFileItem[];
}

export function AdminApplicationsTab() {
  const [items, setItems] = useState<ApplicationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/admin/applications?${params.toString()}`);
    const data = await res.json();
    if (res.ok && data.success) {
      setItems(data.items);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());
    fetch(`/api/admin/applications?${params.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (active && ok && data.success) setItems(data.items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const updateApplication = async (
    id: string,
    payload: { status?: string; paymentStatus?: string; reviewNotes?: string; requestedInfoNote?: string }
  ) => {
    setMessage("");
    const res = await fetch(`/api/admin/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMessage(data.message || "Update failed.");
      return;
    }
    setMessage(`Updated ${data.item.referenceId} (${data.item.status}).`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2
            className="text-2xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Partner Applications
          </h2>
          <p className="text-xs text-[#F6EAD8]/70 mt-1">
            Review, request info, approve, reject, or hold applications. Private files open only through authenticated endpoints.
          </p>
        </div>

        <a
          href={`/api/admin/applications?format=csv${statusFilter ? `&status=${encodeURIComponent(statusFilter)}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className="px-4 py-2 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs font-mono uppercase tracking-wider font-semibold inline-flex items-center gap-2 self-start"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#C59B6D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") load();
            }}
            placeholder="Search reference ID, org, contact, email..."
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          {PARTNER_APPLICATION_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 border border-[#F6EAD8]/25 text-xs font-mono uppercase text-[#F6EAD8] hover:border-[#C59B6D] cursor-pointer"
        >
          Search
        </button>
      </div>

      {message && (
        <div className="p-3 bg-[#320700] border border-[#C59B6D]/50 text-xs text-[#C59B6D] font-mono">
          {message}
        </div>
      )}

      {loading ? (
        <div className="text-xs font-mono text-[#F6EAD8]/70">Loading partner applications...</div>
      ) : items.length === 0 ? (
        <div className="p-8 bg-[#320700]/60 border border-[#F6EAD8]/15 text-xs text-[#F6EAD8]/70 text-center">
          No partner applications match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const nextStatuses =
              PARTNER_APPLICATION_TRANSITIONS[
                item.status as keyof typeof PARTNER_APPLICATION_TRANSITIONS
              ] || [];
            const noteVal = noteDrafts[item.id] ?? item.reviewNotes ?? "";

            return (
              <div
                key={item.id}
                className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#C59B6D]">{item.referenceId}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${statusBadgeClass(
                          getStatusTone(PARTNER_APPLICATION_STATUSES, item.status)
                        )}`}
                      >
                        {getStatusLabel(PARTNER_APPLICATION_STATUSES, item.status)}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${statusBadgeClass(
                          getStatusTone(PAYMENT_STATUSES, item.paymentStatus)
                        )}`}
                      >
                        Pay: {getStatusLabel(PAYMENT_STATUSES, item.paymentStatus)}
                      </span>
                    </div>
                    <h3 className="text-lg text-[#F6EAD8] font-medium">
                      {item.organizationName} — {item.contactName}
                    </h3>
                    <p className="text-xs text-[#F6EAD8]/75">
                      {item.email} • {item.phone} • City: {item.citySlug} • {item.propertyAddress}
                    </p>
                    <p className="text-xs text-[#F6EAD8]/65">
                      Capacity: {item.capacitySummary} • Verticals:{" "}
                      {Array.isArray(item.verticals) ? item.verticals.join(", ") : ""}
                    </p>
                  </div>

                  {/* Allowed Next Workflow Transitions */}
                  <div className="flex flex-wrap gap-2">
                    {nextStatuses.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() =>
                          updateApplication(item.id, {
                            status: next,
                            reviewNotes: noteVal,
                            ...(next === "MORE_INFO_REQUIRED"
                              ? { requestedInfoNote: noteVal || "Please share additional KYC/floorplan details." }
                              : {}),
                          })
                        }
                        className="px-3 py-1.5 bg-[#4A0A00] border border-[#C59B6D]/45 hover:bg-[#C59B6D] hover:text-[#320700] text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        → {getStatusLabel(PARTNER_APPLICATION_STATUSES, next)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Private Uploaded Files */}
                {item.privateDocuments?.length > 0 && (
                  <div className="p-3 bg-[#4A0A00]/60 border border-[#F6EAD8]/10 space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#C59B6D] flex items-center gap-1.5">
                      <FileLock2 className="w-3.5 h-3.5" />
                      <span>
                        Private Files ({item.privateDocuments.length}) — Admin-Authenticated Access Only
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {item.privateDocuments.map((f) => (
                        <a
                          key={f.id}
                          href={`/api/admin/files/${f.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-[#320700] border border-[#F6EAD8]/20 hover:border-[#C59B6D] text-[11px] font-mono text-[#F6EAD8] inline-flex items-center gap-2"
                        >
                          <span>{f.originalName}</span>
                          <span className="text-[#C59B6D]">[{f.scanStatus}]</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Review Notes */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Internal review note / info request message..."
                    className="flex-1 bg-[#4A0A00]/80 border border-[#F6EAD8]/20 text-[#F6EAD8] px-3 py-1.5 text-xs focus:outline-none focus:border-[#C59B6D]"
                  />
                  <button
                    type="button"
                    onClick={() => updateApplication(item.id, { reviewNotes: noteVal })}
                    className="px-3 py-1.5 border border-[#F6EAD8]/25 text-[11px] font-mono uppercase text-[#F6EAD8] hover:border-[#C59B6D] cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
