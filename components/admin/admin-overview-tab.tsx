"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { formatInrFromPaisa } from "./admin-types";

interface OverviewData {
  counts: {
    applications: Record<string, number>;
    listings: Record<string, number>;
    enquiries: Record<string, number>;
    bookings: Record<string, number>;
    payments: Record<string, number>;
    verifiedRevenuePaisa: number;
  };
  placeholdersPendingBusinessSignOff: {
    cities: number;
    packages: number;
    commissionRules: number;
    listings: number;
    legalDocuments: number;
    virtualAddressServices: number;
  };
  recentAudit: Array<{
    id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    summary: string;
    createdAt: string;
  }>;
}

export function AdminOverviewTab() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview");
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Failed to load overview.");
      } else {
        setData(json);
      }
    } catch {
      setError("Network error loading overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setError(json.message || "Failed to load overview.");
        } else {
          setData(json);
        }
      })
      .catch(() => {
        if (active) setError("Network error loading overview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="p-8 text-xs font-mono text-[#F6EAD8]/70">Loading overview counts...</div>;
  }
  if (error || !data) {
    return (
      <div className="p-6 bg-red-950/60 border border-red-400/50 text-xs text-red-100">
        {error || "Unable to load overview."}
      </div>
    );
  }

  const sumMap = (m: Record<string, number>) =>
    Object.values(m).reduce((acc, v) => acc + v, 0);

  const ph = data.placeholdersPendingBusinessSignOff;
  const totalPlaceholders =
    ph.cities +
    ph.packages +
    ph.commissionRules +
    ph.listings +
    ph.legalDocuments +
    ph.virtualAddressServices;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2
            className="text-2xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Operations Overview
          </h2>
          <p className="text-xs text-[#F6EAD8]/70 mt-1">
            Live queue counts, placeholder readiness checklist, and recent audit activity.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3 py-2 border border-[#F6EAD8]/25 text-xs font-mono text-[#F6EAD8]/85 hover:border-[#C59B6D] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Placeholder Alert */}
      {totalPlaceholders > 0 && (
        <div className="p-5 bg-[#320700] border border-[#C59B6D]/60 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
            <AlertTriangle className="w-4 h-4" />
            <span>Business Decisions Pending Sign-Off ({totalPlaceholders} Placeholder Records)</span>
          </div>
          <p className="text-xs text-[#F6EAD8]/80 font-light">
            Update these configurable records in Admin before public launch:
          </p>
          <div className="flex flex-wrap gap-3 text-[11px] font-mono text-[#F6EAD8]/90 pt-1">
            <span>Cities: {ph.cities}</span>
            <span>• Packages: {ph.packages}</span>
            <span>• Commission Rules: {ph.commissionRules}</span>
            <span>• Sample Listings: {ph.listings}</span>
            <span>• Virtual Address Confirmations: {ph.virtualAddressServices}</span>
            <span>• Legal Docs: {ph.legalDocuments}</span>
          </div>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]">
            Partner Applications
          </span>
          <div className="text-3xl font-mono text-[#F6EAD8]">
            {sumMap(data.counts.applications)}
          </div>
          <div className="text-[11px] text-[#F6EAD8]/65">
            Submitted: {data.counts.applications.SUBMITTED ?? 0} • Approved:{" "}
            {data.counts.applications.APPROVED ?? 0}
          </div>
        </div>

        <div className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]">
            Workspace Listings
          </span>
          <div className="text-3xl font-mono text-[#F6EAD8]">
            {sumMap(data.counts.listings)}
          </div>
          <div className="text-[11px] text-[#F6EAD8]/65">
            Published: {data.counts.listings.PUBLISHED ?? 0} • Paused:{" "}
            {data.counts.listings.PAUSED ?? 0}
          </div>
        </div>

        <div className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]">
            Customer Enquiries
          </span>
          <div className="text-3xl font-mono text-[#F6EAD8]">
            {sumMap(data.counts.enquiries)}
          </div>
          <div className="text-[11px] text-[#F6EAD8]/65">
            New: {data.counts.enquiries.NEW ?? 0} • Won: {data.counts.enquiries.WON ?? 0}
          </div>
        </div>

        <div className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]">
            Booking Requests
          </span>
          <div className="text-3xl font-mono text-[#F6EAD8]">
            {sumMap(data.counts.bookings)}
          </div>
          <div className="text-[11px] text-[#F6EAD8]/65">
            New: {data.counts.bookings.NEW ?? 0} • Confirmed:{" "}
            {data.counts.bookings.CONFIRMED ?? 0}
          </div>
        </div>

        <div className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]">
            Verified Payments
          </span>
          <div className="text-2xl font-mono text-[#F6EAD8]">
            {formatInrFromPaisa(data.counts.verifiedRevenuePaisa)}
          </div>
          <div className="text-[11px] text-[#F6EAD8]/65">
            Total Txns: {sumMap(data.counts.payments)}
          </div>
        </div>
      </div>

      {/* Recent Audit Log */}
      <div className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-6 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D]">
          Recent Audit Trail
        </h3>
        {data.recentAudit.length === 0 ? (
          <p className="text-xs text-[#F6EAD8]/65">No audit entries recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#F6EAD8]/10 text-xs">
            {data.recentAudit.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[#C59B6D] mr-2">{log.action}</span>
                  <span className="text-[#F6EAD8]/90">{log.summary}</span>
                </div>
                <div className="text-[11px] font-mono text-[#F6EAD8]/60 shrink-0">
                  {log.actorEmail} ({log.actorRole}) • {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
