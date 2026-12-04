"use client";

import React, { useEffect, useState } from "react";
import { Download, Search } from "lucide-react";
import {
  BOOKING_STATUSES,
  BOOKING_TRANSITIONS,
  ENQUIRY_STATUSES,
  ENQUIRY_TRANSITIONS,
  getStatusLabel,
  getStatusTone,
} from "@/lib/workflows";
import { statusBadgeClass } from "./admin-types";

interface EnquiryRow {
  id: string;
  referenceId: string;
  vertical: string;
  sourcePage: string;
  fullName: string;
  email: string;
  phone: string;
  companyName: string | null;
  citySlug: string | null;
  spaceName: string | null;
  status: string;
  internalNotes: string | null;
  emailDelivered: boolean;
  createdAt: string;
  candidateProperties: Array<{
    listing: { id: string; slug: string; title: string; microMarket: string };
  }>;
}

interface BookingRow {
  id: string;
  referenceId: string;
  vertical: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  companyName: string | null;
  requestedDate: string | null;
  durationLabel: string | null;
  quotedAmount: string | null;
  status: string;
  internalNotes: string | null;
  spaceListing: { id: string; title: string } | null;
  createdAt: string;
}

interface ListingOption {
  id: string;
  title: string;
  microMarket: string;
}

export function AdminEnquiriesTab() {
  const [subTab, setSubTab] = useState<"enquiries" | "bookings">("enquiries");
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [listings, setListings] = useState<ListingOption[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [msg, setMsg] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});

  const load = async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());

    const [resE, resB, resL] = await Promise.all([
      fetch(`/api/admin/enquiries?${params.toString()}`),
      fetch(`/api/admin/bookings?${params.toString()}`),
      fetch("/api/admin/listings"),
    ]);
    const [dE, dB, dL] = await Promise.all([resE.json(), resB.json(), resL.json()]);
    if (resE.ok && dE.success) setEnquiries(dE.items);
    if (resB.ok && dB.success) setBookings(dB.items);
    if (resL.ok && dL.success) setListings(dL.items);
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());

    Promise.all([
      fetch(`/api/admin/enquiries?${params.toString()}`).then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch(`/api/admin/bookings?${params.toString()}`).then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch("/api/admin/listings").then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
    ]).then(([eRes, bRes, lRes]) => {
      if (!active) return;
      if (eRes.ok && eRes.d.success) setEnquiries(eRes.d.items);
      if (bRes.ok && bRes.d.success) setBookings(bRes.d.items);
      if (lRes.ok && lRes.d.success) setListings(lRes.d.items);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab, statusFilter]);

  const patchEnquiry = async (id: string, body: Record<string, unknown>) => {
    setMsg("");
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg(data.message || "Enquiry update failed.");
      return;
    }
    setMsg(`Updated enquiry ${data.item.referenceId} (${data.item.status}).`);
    await load();
  };

  const patchBooking = async (id: string, body: Record<string, unknown>) => {
    setMsg("");
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg(data.message || "Booking update failed.");
      return;
    }
    setMsg(`Updated booking ${data.item.referenceId} (${data.item.status}).`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSubTab("enquiries");
              setStatusFilter("");
            }}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer ${
              subTab === "enquiries"
                ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                : "bg-[#320700] text-[#F6EAD8]/80 border-[#F6EAD8]/20"
            }`}
          >
            Customer Enquiries ({enquiries.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab("bookings");
              setStatusFilter("");
            }}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer ${
              subTab === "bookings"
                ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                : "bg-[#320700] text-[#F6EAD8]/80 border-[#F6EAD8]/20"
            }`}
          >
            Booking Requests ({bookings.length})
          </button>
        </div>

        <a
          href={`/api/admin/${subTab}?format=csv${statusFilter ? `&status=${encodeURIComponent(statusFilter)}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className="px-4 py-2 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs font-mono uppercase tracking-wider font-semibold inline-flex items-center gap-2 self-start"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export {subTab === "enquiries" ? "Enquiries" : "Bookings"} CSV</span>
        </a>
      </div>

      {/* Search + Status */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#C59B6D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") load();
            }}
            placeholder="Search reference ID, name, email, company..."
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          {(subTab === "enquiries" ? ENQUIRY_STATUSES : BOOKING_STATUSES).map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 border border-[#F6EAD8]/25 text-xs font-mono uppercase text-[#F6EAD8] cursor-pointer"
        >
          Filter
        </button>
      </div>

      {msg && (
        <div className="p-3 bg-[#320700] border border-[#C59B6D]/50 text-xs text-[#C59B6D] font-mono">
          {msg}
        </div>
      )}

      {subTab === "enquiries" ? (
        <div className="space-y-4">
          {enquiries.map((e) => {
            const nextStatuses =
              ENQUIRY_TRANSITIONS[e.status as keyof typeof ENQUIRY_TRANSITIONS] || [];
            const noteVal = noteDrafts[e.id] ?? e.internalNotes ?? "";

            return (
              <div
                key={e.id}
                className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#C59B6D]">{e.referenceId}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${statusBadgeClass(
                          getStatusTone(ENQUIRY_STATUSES, e.status)
                        )}`}
                      >
                        {getStatusLabel(ENQUIRY_STATUSES, e.status)}
                      </span>
                      <span className="text-[10px] font-mono text-[#F6EAD8]/65">{e.vertical}</span>
                    </div>
                    <div className="text-base text-[#F6EAD8] font-medium">
                      {e.fullName} {e.companyName ? `— ${e.companyName}` : ""}
                    </div>
                    <div className="text-xs text-[#F6EAD8]/75">
                      {e.email} • {e.phone} • City: {e.citySlug || "Unspecified"}{" "}
                      {e.spaceName ? `• Space: ${e.spaceName}` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {nextStatuses.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => patchEnquiry(e.id, { status: next })}
                        className="px-2.5 py-1 bg-[#4A0A00] border border-[#C59B6D]/45 hover:bg-[#C59B6D] hover:text-[#320700] text-[10px] font-mono uppercase transition-colors cursor-pointer"
                      >
                        → {getStatusLabel(ENQUIRY_STATUSES, next)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Candidate Listings */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-[10px] uppercase text-[#C59B6D]">
                    Candidate Listings:
                  </span>
                  {(e.candidateProperties || []).map((cl) => (
                    <span
                      key={cl.listing.id}
                      className="px-2 py-0.5 bg-[#4A0A00] border border-[#F6EAD8]/20 text-[11px] inline-flex items-center gap-2"
                    >
                      <span>{cl.listing.title}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patchEnquiry(e.id, { removeCandidateListingId: cl.listing.id })
                        }
                        className="text-red-300 hover:text-red-100 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <select
                    value={linkDrafts[e.id] || ""}
                    onChange={(ev) =>
                      setLinkDrafts((prev) => ({ ...prev, [e.id]: ev.target.value }))
                    }
                    className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-2 py-1 text-[11px] text-[#F6EAD8]"
                  >
                    <option value="">Link listing...</option>
                    {listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({l.microMarket})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const lid = linkDrafts[e.id];
                      if (lid) patchEnquiry(e.id, { addCandidateListingId: lid });
                    }}
                    className="px-2.5 py-1 bg-[#C59B6D] text-[#320700] text-[10px] font-mono uppercase font-semibold cursor-pointer"
                  >
                    Link
                  </button>
                </div>

                {/* Internal Notes */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(ev) =>
                      setNoteDrafts((prev) => ({ ...prev, [e.id]: ev.target.value }))
                    }
                    placeholder="Internal concierge notes..."
                    className="flex-1 bg-[#4A0A00]/80 border border-[#F6EAD8]/20 px-3 py-1.5 text-xs text-[#F6EAD8]"
                  />
                  <button
                    type="button"
                    onClick={() => patchEnquiry(e.id, { internalNotes: noteVal })}
                    className="px-3 py-1.5 border border-[#F6EAD8]/25 text-[11px] font-mono uppercase text-[#F6EAD8] cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const nextStatuses =
              BOOKING_TRANSITIONS[b.status as keyof typeof BOOKING_TRANSITIONS] || [];
            const noteVal = noteDrafts[b.id] ?? b.internalNotes ?? "";

            return (
              <div
                key={b.id}
                className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#C59B6D]">{b.referenceId}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${statusBadgeClass(
                          getStatusTone(BOOKING_STATUSES, b.status)
                        )}`}
                      >
                        {getStatusLabel(BOOKING_STATUSES, b.status)}
                      </span>
                      <span className="text-[10px] font-mono text-[#F6EAD8]/65">{b.vertical}</span>
                    </div>
                    <div className="text-base text-[#F6EAD8] font-medium">
                      {b.customerName} {b.companyName ? `— ${b.companyName}` : ""}
                    </div>
                    <div className="text-xs text-[#F6EAD8]/75">
                      {b.customerEmail} • {b.customerPhone}{" "}
                      {b.spaceListing ? `• ${b.spaceListing.title}` : ""}
                      {b.durationLabel ? ` • ${b.durationLabel}` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {nextStatuses.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => patchBooking(b.id, { status: next })}
                        className="px-2.5 py-1 bg-[#4A0A00] border border-[#C59B6D]/45 hover:bg-[#C59B6D] hover:text-[#320700] text-[10px] font-mono uppercase transition-colors cursor-pointer"
                      >
                        → {getStatusLabel(BOOKING_STATUSES, next)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(ev) =>
                      setNoteDrafts((prev) => ({ ...prev, [b.id]: ev.target.value }))
                    }
                    placeholder="Availability check & booking notes..."
                    className="flex-1 bg-[#4A0A00]/80 border border-[#F6EAD8]/20 px-3 py-1.5 text-xs text-[#F6EAD8]"
                  />
                  <button
                    type="button"
                    onClick={() => patchBooking(b.id, { internalNotes: noteVal })}
                    className="px-3 py-1.5 border border-[#F6EAD8]/25 text-[11px] font-mono uppercase text-[#F6EAD8] cursor-pointer"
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
