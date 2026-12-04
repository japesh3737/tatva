"use client";

import React, { useEffect, useState } from "react";
import { Plus, Star } from "lucide-react";
import {
  LISTING_STATUSES,
  LISTING_TRANSITIONS,
  getStatusLabel,
  getStatusTone,
} from "@/lib/workflows";
import { statusBadgeClass } from "./admin-types";

interface ListingItem {
  id: string;
  slug: string;
  title: string;
  vertical: string;
  microMarket: string;
  addressLine: string;
  pricingLabel: string;
  status: string;
  featured: boolean;
  isPlaceholder: boolean;
  isPricePlaceholder: boolean;
  approvedAt: string | null;
  expiresAt: string | null;
  city: { id: string; slug: string; name: string };
  virtualAddressService: {
    mailingAddressAvailable: boolean;
    mailingAddressConfirmedByProvider: boolean;
    registeredOfficeAvailable: boolean;
    registeredOfficeConfirmedByProvider: boolean;
    gstRegistrationAvailable: boolean;
    gstConfirmedByProvider: boolean;
  } | null;
}

interface CityItem {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
  isLaunchCity: boolean;
  isPlaceholder: boolean;
  localities: Array<{ id: string; name: string }>;
}

export function AdminListingsTab() {
  const [items, setItems] = useState<ListingItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [msg, setMsg] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  // New listing form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [cityId, setCityId] = useState("");
  const [vertical, setVertical] = useState("VIRTUAL_ADDRESS");
  const [microMarket, setMicroMarket] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [summary, setSummary] = useState("");
  const [capacityLabel, setCapacityLabel] = useState("");
  const [availabilityLabel] = useState("Available on enquiry");
  const [newLocalityInput, setNewLocalityInput] = useState<Record<string, string>>({});

  const load = async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    const [resL, resC] = await Promise.all([
      fetch(`/api/admin/listings?${params.toString()}`),
      fetch("/api/admin/cities"),
    ]);
    const dataL = await resL.json();
    const dataC = await resC.json();
    if (resL.ok && dataL.success) {
      setItems(dataL.items);
      if (!cityId && dataL.cities?.[0]?.id) setCityId(dataL.cities[0].id);
    }
    if (resC.ok && dataC.success) {
      setCities(dataC.items);
    }
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    Promise.all([
      fetch(`/api/admin/listings?${params.toString()}`).then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch("/api/admin/cities").then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
    ]).then(([lRes, cRes]) => {
      if (!active) return;
      if (lRes.ok && lRes.d.success) {
        setItems(lRes.d.items);
        if (!cityId && lRes.d.cities?.[0]?.id) setCityId(lRes.d.cities[0].id);
      }
      if (cRes.ok && cRes.d.success) {
        setCities(cRes.d.items);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const updateListing = async (id: string, body: Record<string, unknown>) => {
    setMsg("");
    const res = await fetch(`/api/admin/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg(data.message || "Unable to update listing.");
      return;
    }
    setMsg(`Updated listing "${data.item.title}" (${data.item.status}).`);
    await load();
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        cityId,
        vertical,
        microMarket,
        addressLine,
        summary,
        capacityLabel,
        availabilityLabel,
        isPlaceholder: false,
        isPricePlaceholder: true,
        ...(vertical === "VIRTUAL_ADDRESS"
          ? {
              virtualAddressService: {
                mailingAddressAvailable: true,
                mailingAddressConfirmedByProvider: false,
                registeredOfficeAvailable: false,
                registeredOfficeConfirmedByProvider: false,
                gstRegistrationAvailable: false,
                gstConfirmedByProvider: false,
              },
            }
          : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg(data.message || "Failed to create listing.");
      return;
    }
    setMsg(`Created "${data.item.title}" in DRAFT. Approve & Publish to show publicly.`);
    setShowCreate(false);
    setTitle("");
    setSlug("");
    setMicroMarket("");
    setAddressLine("");
    setSummary("");
    setCapacityLabel("");
    await load();
  };

  const updateCity = async (id: string, body: Record<string, unknown>) => {
    setMsg("");
    const res = await fetch("/api/admin/cities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMsg(`Updated city ${data.item.name}.`);
      await load();
    } else {
      setMsg(data.message || "City update failed.");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2
            className="text-2xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Listings &amp; Cities
          </h2>
          <p className="text-xs text-[#F6EAD8]/70 mt-1">
            Only Approved &amp; Published listings appear publicly. Paused, Archived, Rejected, Draft, and Expired listings are hidden.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="px-4 py-2 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs font-mono uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showCreate ? "Close Form" : "New Listing"}</span>
        </button>
      </div>

      {msg && (
        <div className="p-3 bg-[#320700] border border-[#C59B6D]/50 text-xs text-[#C59B6D] font-mono">
          {msg}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateListing}
          className="bg-[#320700] border border-[#C59B6D]/45 p-6 space-y-4"
        >
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
            Create New Workspace Listing (Starts in DRAFT)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Listing Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
            />
            <input
              placeholder="URL Slug (auto if blank)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
            />
            <select
              value={vertical}
              onChange={(e) => setVertical(e.target.value)}
              className="bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
            >
              <option value="VIRTUAL_ADDRESS">Virtual Address</option>
              <option value="COWORKING">Coworking Space</option>
              <option value="MEETING_ROOM">Meeting Room</option>
              <option value="PRIVATE_OFFICE">Private Office</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Micro-Market (e.g. BKC)"
              value={microMarket}
              onChange={(e) => setMicroMarket(e.target.value)}
              className="bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
            />
            <input
              required
              placeholder="Capacity Label (e.g. 24 Seats)"
              value={capacityLabel}
              onChange={(e) => setCapacityLabel(e.target.value)}
              className="bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
            />
          </div>
          <input
            required
            placeholder="Full Street Address"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            className="w-full bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <textarea
            required
            rows={2}
            placeholder="Listing summary..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <button
            type="submit"
            className="px-5 py-2 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase tracking-wider font-semibold cursor-pointer"
          >
            Save Draft Listing
          </button>
        </form>
      )}

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("")}
          className={`px-3 py-1.5 text-xs font-mono border cursor-pointer ${
            statusFilter === ""
              ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
              : "bg-[#320700] text-[#F6EAD8]/80 border-[#F6EAD8]/20"
          }`}
        >
          All ({items.length})
        </button>
        {LISTING_STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setStatusFilter(s.value)}
            className={`px-3 py-1.5 text-xs font-mono border cursor-pointer ${
              statusFilter === s.value
                ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                : "bg-[#320700] text-[#F6EAD8]/80 border-[#F6EAD8]/20"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Listings Queue */}
      <div className="space-y-3">
        {items.map((l) => {
          const nextStatuses =
            LISTING_TRANSITIONS[l.status as keyof typeof LISTING_TRANSITIONS] || [];

          return (
            <div
              key={l.id}
              className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-3"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${statusBadgeClass(
                        getStatusTone(LISTING_STATUSES, l.status)
                      )}`}
                    >
                      {getStatusLabel(LISTING_STATUSES, l.status)}
                    </span>
                    <span className="text-[10px] font-mono text-[#C59B6D]">{l.vertical}</span>
                    <span className="text-[10px] font-mono text-[#F6EAD8]/60">
                      {l.city.name} • {l.microMarket}
                    </span>
                    {l.isPlaceholder && (
                      <span className="px-2 py-0.5 bg-[#4A0A00] border border-amber-400/40 text-amber-200 text-[10px] font-mono">
                        Placeholder
                      </span>
                    )}
                    {l.featured && (
                      <span className="px-2 py-0.5 bg-[#C59B6D] text-[#320700] text-[10px] font-mono font-semibold">
                        FEATURED
                      </span>
                    )}
                  </div>
                  <div className="text-base text-[#F6EAD8] font-medium">{l.title}</div>
                  <div className="text-xs text-[#F6EAD8]/65">/{l.slug}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateListing(l.id, { featured: !l.featured })}
                    className="px-3 py-1.5 border border-[#F6EAD8]/25 text-[10px] font-mono uppercase text-[#F6EAD8] hover:border-[#C59B6D] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Star className="w-3 h-3 text-[#C59B6D]" />
                    <span>{l.featured ? "Unfeature" : "Feature"}</span>
                  </button>
                  {nextStatuses.map((next) => (
                    <button
                      key={next}
                      type="button"
                      onClick={() => updateListing(l.id, { status: next })}
                      className="px-3 py-1.5 bg-[#4A0A00] border border-[#C59B6D]/45 hover:bg-[#C59B6D] hover:text-[#320700] text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      → {getStatusLabel(LISTING_STATUSES, next)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Separate Virtual Address Confirmation Toggles */}
              {l.vertical === "VIRTUAL_ADDRESS" && l.virtualAddressService && (
                <div className="p-3 bg-[#4A0A00]/65 border border-[#C59B6D]/25 flex flex-wrap items-center gap-4 text-[11px]">
                  <span className="font-mono uppercase text-[#C59B6D]">
                    Provider Confirmations:
                  </span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={l.virtualAddressService.mailingAddressConfirmedByProvider}
                      onChange={(e) =>
                        updateListing(l.id, {
                          virtualAddressService: {
                            ...l.virtualAddressService!,
                            mailingAddressConfirmedByProvider: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>Mailing Confirmed</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={l.virtualAddressService.registeredOfficeConfirmedByProvider}
                      onChange={(e) =>
                        updateListing(l.id, {
                          virtualAddressService: {
                            ...l.virtualAddressService!,
                            registeredOfficeConfirmedByProvider: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>Registered-Office Confirmed</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={l.virtualAddressService.gstConfirmedByProvider}
                      onChange={(e) =>
                        updateListing(l.id, {
                          virtualAddressService: {
                            ...l.virtualAddressService!,
                            gstConfirmedByProvider: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>GST Confirmed</span>
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Cities & Localities Manager */}
      <div className="pt-6 border-t border-[#F6EAD8]/15 space-y-4">
        <h3 className="text-sm font-mono uppercase tracking-wider text-[#C59B6D]">
          Launch Cities &amp; Localities
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cities.map((c) => (
            <div key={c.id} className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-base text-[#F6EAD8] font-medium">{c.name}</span>
                  <span className="ml-2 text-[10px] font-mono text-[#F6EAD8]/60">/{c.slug}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => updateCity(c.id, { isLaunchCity: !c.isLaunchCity, isPlaceholder: false })}
                    className={`px-2 py-1 border cursor-pointer ${
                      c.isLaunchCity
                        ? "bg-emerald-950/70 border-emerald-400/40 text-emerald-200"
                        : "bg-[#4A0A00] border-[#F6EAD8]/25 text-[#F6EAD8]/75"
                    }`}
                  >
                    {c.isLaunchCity ? "Launch City ✓" : "Mark Launch City"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCity(c.id, { isActive: !c.isActive })}
                    className="px-2 py-1 border border-[#F6EAD8]/25 text-[#F6EAD8]/80 cursor-pointer"
                  >
                    {c.isActive ? "Active" : "Hidden"}
                  </button>
                </div>
              </div>
              <div className="text-xs text-[#F6EAD8]/70">
                Localities: {c.localities.map((loc) => loc.name).join(", ") || "None"}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocalityInput[c.id] || ""}
                  onChange={(e) =>
                    setNewLocalityInput((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                  placeholder="Add locality / micro-market..."
                  className="flex-1 bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1 text-xs text-[#F6EAD8]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const name = newLocalityInput[c.id]?.trim();
                    if (!name) return;
                    updateCity(c.id, { newLocalityName: name });
                    setNewLocalityInput((prev) => ({ ...prev, [c.id]: "" }));
                  }}
                  className="px-3 py-1 bg-[#C59B6D] text-[#320700] text-[10px] font-mono uppercase font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
