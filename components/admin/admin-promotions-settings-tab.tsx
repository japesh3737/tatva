"use client";

import React, { useEffect, useState } from "react";

interface PromotionItem {
  id: string;
  title: string;
  code: string | null;
  promoType: string;
  placementSlot: string;
  isActive: boolean;
  isPlaceholder: boolean;
  listing: { title: string } | null;
}

interface LegalDocItem {
  id: string;
  slug: string;
  title: string;
  version: string;
  summary: string;
  bodyMarkdown: string;
  isPlaceholder: boolean;
}

interface AppSettingItem {
  id: string;
  key: string;
  label: string;
  category: string;
  valueJson: Record<string, unknown>;
  isPlaceholder: boolean;
}

export function AdminPromotionsSettingsTab() {
  const [promos, setPromos] = useState<PromotionItem[]>([]);
  const [legalDocs, setLegalDocs] = useState<LegalDocItem[]>([]);
  const [settings, setSettings] = useState<AppSettingItem[]>([]);
  const [msg, setMsg] = useState("");

  // New promotion form
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [promoType, setPromoType] = useState("FEATURED_PLACEMENT");
  const [placementSlot] = useState("HOMEPAGE_FEATURED");

  // Draft editors for legal & settings
  const [legalDrafts, setLegalDrafts] = useState<Record<string, LegalDocItem>>({});
  const [settingDrafts, setSettingDrafts] = useState<Record<string, string>>({});

  const load = async () => {
    const [resP, resS] = await Promise.all([
      fetch("/api/admin/promotions"),
      fetch("/api/admin/settings"),
    ]);
    const [dP, dS] = await Promise.all([resP.json(), resS.json()]);
    if (resP.ok && dP.success) setPromos(dP.items);
    if (resS.ok && dS.success) {
      setLegalDocs(dS.legalDocuments);
      setSettings(dS.appSettings);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/promotions").then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch("/api/admin/settings").then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
    ]).then(([pRes, sRes]) => {
      if (!active) return;
      if (pRes.ok && pRes.d.success) setPromos(pRes.d.items);
      if (sRes.ok && sRes.d.success) {
        setLegalDocs(sRes.d.legalDocuments);
        setSettings(sRes.d.appSettings);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        code: code || undefined,
        promoType,
        placementSlot,
        isPlaceholder: false,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMsg(`Created promotion "${title}".`);
      setTitle("");
      setCode("");
      await load();
    } else {
      setMsg(data.message || "Failed to create promotion.");
    }
  };

  const togglePromo = async (p: PromotionItem) => {
    const res = await fetch("/api/admin/promotions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, isActive: !p.isActive }),
    });
    if (res.ok) await load();
  };

  const saveLegalDoc = async (doc: LegalDocItem) => {
    setMsg("");
    const draft = legalDrafts[doc.id] || doc;
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "legal",
        id: doc.id,
        title: draft.title,
        version: draft.version,
        summary: draft.summary,
        bodyMarkdown: draft.bodyMarkdown,
        isPlaceholder: draft.isPlaceholder,
      }),
    });
    const data = await res.json();
    setMsg(res.ok ? `Saved ${doc.slug}.` : data.message || "Failed to save legal document.");
    await load();
  };

  const saveSetting = async (s: AppSettingItem) => {
    setMsg("");
    try {
      const raw = settingDrafts[s.id] ?? JSON.stringify(s.valueJson, null, 2);
      const parsedJson = JSON.parse(raw);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "setting",
          id: s.id,
          valueJson: parsedJson,
          isPlaceholder: false,
        }),
      });
      const data = await res.json();
      setMsg(res.ok ? `Saved setting ${s.key}.` : data.message || "Failed to save setting.");
      await load();
    } catch {
      setMsg(`Invalid JSON in setting ${s.key}.`);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2
          className="text-2xl font-normal text-[#F6EAD8]"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Promotions, Featured Placement &amp; Configurable Settings
        </h2>
        <p className="text-xs text-[#F6EAD8]/70 mt-1">
          Manage featured placements, promo offers, routing emails, SLAs, and legal notice documents.
        </p>
      </div>

      {msg && (
        <div className="p-3 bg-[#320700] border border-[#C59B6D]/50 text-xs text-[#C59B6D] font-mono">
          {msg}
        </div>
      )}

      {/* Promotions */}
      <div className="space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
          Promotions &amp; Featured Placement
        </h3>
        <form
          onSubmit={createPromo}
          className="bg-[#320700] border border-[#F6EAD8]/15 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <input
            required
            placeholder="Promotion Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <input
            placeholder="Promo Code (optional)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          />
          <select
            value={promoType}
            onChange={(e) => setPromoType(e.target.value)}
            className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-2 text-xs text-[#F6EAD8]"
          >
            <option value="FEATURED_PLACEMENT">Featured Placement</option>
            <option value="DISCOUNT">Discount</option>
            <option value="LAUNCH_OFFER">Launch Offer</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
          >
            Create
          </button>
        </form>

        <div className="space-y-2">
          {promos.map((p) => (
            <div
              key={p.id}
              className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="text-[#F6EAD8] font-medium">{p.title}</span>
                <span className="ml-2 font-mono text-[10px] text-[#C59B6D]">
                  {p.promoType} • {p.placementSlot}
                </span>
              </div>
              <button
                type="button"
                onClick={() => togglePromo(p)}
                className="px-3 py-1 border border-[#F6EAD8]/25 text-[10px] font-mono uppercase cursor-pointer"
              >
                {p.isActive ? "Active (Pause)" : "Paused (Activate)"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* App Settings (Routing & SLA) */}
      <div className="pt-4 border-t border-[#F6EAD8]/15 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
          Enquiry Routing &amp; SLA Settings
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {settings.map((s) => (
            <div key={s.id} className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#F6EAD8]">{s.label}</span>
                {s.isPlaceholder && (
                  <span className="px-2 py-0.5 bg-[#4A0A00] border border-amber-400/40 text-amber-200 text-[10px] font-mono">
                    Placeholder
                  </span>
                )}
              </div>
              <textarea
                rows={7}
                value={settingDrafts[s.id] ?? JSON.stringify(s.valueJson, null, 2)}
                onChange={(e) =>
                  setSettingDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))
                }
                className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 p-2.5 text-[11px] font-mono text-[#F6EAD8]"
              />
              <button
                type="button"
                onClick={() => saveSetting(s)}
                className="px-4 py-1.5 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
              >
                Save {s.key}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Legal Documents */}
      <div className="pt-4 border-t border-[#F6EAD8]/15 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
          Legal Texts (Privacy, Terms, Partner Agreement, Refund Policy)
        </h3>
        <div className="space-y-4">
          {legalDocs.map((doc) => {
            const draft = legalDrafts[doc.id] || doc;
            return (
              <div
                key={doc.id}
                className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#C59B6D]">/legal/{doc.slug}</span>
                  <label className="inline-flex items-center gap-2 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isPlaceholder}
                      onChange={(e) =>
                        setLegalDrafts((prev) => ({
                          ...prev,
                          [doc.id]: { ...draft, isPlaceholder: e.target.checked },
                        }))
                      }
                    />
                    <span>Mark as Placeholder</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    value={draft.title}
                    onChange={(e) =>
                      setLegalDrafts((prev) => ({
                        ...prev,
                        [doc.id]: { ...draft, title: e.target.value },
                      }))
                    }
                    className="sm:col-span-2 bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-1.5 text-xs text-[#F6EAD8]"
                  />
                  <input
                    value={draft.version}
                    onChange={(e) =>
                      setLegalDrafts((prev) => ({
                        ...prev,
                        [doc.id]: { ...draft, version: e.target.value },
                      }))
                    }
                    className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-3 py-1.5 text-xs text-[#F6EAD8]"
                  />
                </div>
                <textarea
                  rows={5}
                  value={draft.bodyMarkdown}
                  onChange={(e) =>
                    setLegalDrafts((prev) => ({
                      ...prev,
                      [doc.id]: { ...draft, bodyMarkdown: e.target.value },
                    }))
                  }
                  className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 p-2.5 text-xs text-[#F6EAD8]"
                />
                <button
                  type="button"
                  onClick={() => saveLegalDoc(doc)}
                  className="px-4 py-1.5 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
                >
                  Publish Legal Document
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
