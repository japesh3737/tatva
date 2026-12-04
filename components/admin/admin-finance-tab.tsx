"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  PAYMENT_STATUSES,
  PAYMENT_TRANSITIONS,
  getStatusLabel,
  getStatusTone,
} from "@/lib/workflows";
import { formatInrFromPaisa, statusBadgeClass } from "./admin-types";

interface PackagePlanItem {
  id: string;
  slug: string;
  name: string;
  tier: string;
  billingCycle: string;
  priceInrPaisa: number | null;
  listingLimit: number;
  featuredSlots: number;
  description: string;
  benefits: string[];
  isActive: boolean;
  isPlaceholder: boolean;
}

interface CommissionRuleItem {
  id: string;
  name: string;
  vertical: string | null;
  packageTier: string | null;
  rateType: string;
  rateBasisPoints: number | null;
  flatAmountPaisa: number | null;
  minCommissionPaisa: number | null;
  priority: number;
  isActive: boolean;
  isPlaceholder: boolean;
}

interface PaymentItem {
  id: string;
  referenceId: string;
  amountPaisa: number;
  paymentType: string;
  gatewayProvider: string;
  manualReference: string | null;
  paymentMethod: string | null;
  status: string;
  appliedCommissionSnapshot: { ruleName?: string; rateBasisPoints?: number } | null;
  createdAt: string;
}

interface LedgerItem {
  id: string;
  grossAmountPaisa: number;
  commissionAmountPaisa: number;
  netPartnerAmountPaisa: number;
  status: string;
  appliedRuleSnapshot: { ruleName?: string };
  payment: { referenceId: string; status: string };
}

export function AdminFinanceTab({ mode }: { mode: "pricing" | "payments" }) {
  const [packages, setPackages] = useState<PackagePlanItem[]>([]);
  const [rules, setRules] = useState<CommissionRuleItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [ledgers, setLedgers] = useState<LedgerItem[]>([]);
  const [msg, setMsg] = useState("");

  // Package price drafts (in INR rupees)
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // New commission rule form
  const [ruleName, setRuleName] = useState("");
  const [ruleVertical, setRuleVertical] = useState("");
  const [ruleTier, setRuleTier] = useState("");
  const [ruleRateType, setRuleRateType] = useState<"PERCENTAGE" | "FLAT_INR">("PERCENTAGE");
  const [rulePercent, setRulePercent] = useState("10");
  const [ruleFlatInr, setRuleFlatInr] = useState("0");

  // New manual payment form
  const [payAmountInr, setPayAmountInr] = useState("5000");
  const [payPkgId, setPayPkgId] = useState("");
  const [payMethod, setPayMethod] = useState("NEFT / IMPS");
  const [payRef, setPayRef] = useState("");
  const [payStatus, setPayStatus] = useState("PENDING");
  const [verifyRefs, setVerifyRefs] = useState<Record<string, string>>({});

  const load = async () => {
    const [resPr, resPy] = await Promise.all([
      fetch("/api/admin/pricing"),
      fetch("/api/admin/payments"),
    ]);
    const [dPr, dPy] = await Promise.all([resPr.json(), resPy.json()]);
    if (resPr.ok && dPr.success) {
      setPackages(dPr.packages);
      setRules(dPr.commissionRules);
      if (!payPkgId && dPr.packages?.[0]?.id) setPayPkgId(dPr.packages[0].id);
    }
    if (resPy.ok && dPy.success) {
      setPayments(dPy.items);
      setLedgers(dPy.ledgers);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/pricing").then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch("/api/admin/payments").then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
    ]).then(([prRes, pyRes]) => {
      if (!active) return;
      if (prRes.ok && prRes.d.success) {
        setPackages(prRes.d.packages);
        setRules(prRes.d.commissionRules);
        if (!payPkgId && prRes.d.packages?.[0]?.id) setPayPkgId(prRes.d.packages[0].id);
      }
      if (pyRes.ok && pyRes.d.success) {
        setPayments(pyRes.d.items);
        setLedgers(pyRes.d.ledgers);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePackagePrice = async (pkg: PackagePlanItem) => {
    setMsg("");
    const raw = priceDrafts[pkg.id];
    const parsedInr = raw !== undefined && raw.trim() !== "" ? Number(raw) : null;
    if (parsedInr !== null && (Number.isNaN(parsedInr) || parsedInr < 0)) {
      setMsg("Enter a valid non-negative INR price.");
      return;
    }

    const res = await fetch("/api/admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "package",
        id: pkg.id,
        priceInrPaisa: parsedInr !== null ? Math.round(parsedInr * 100) : null,
        isPlaceholder: parsedInr === null ? pkg.isPlaceholder : false,
      }),
    });
    const data = await res.json();
    setMsg(res.ok ? `Saved package ${pkg.name}.` : data.message || "Error saving package.");
    await load();
  };

  const createRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "commission_create",
        name: ruleName,
        vertical: ruleVertical || null,
        packageTier: ruleTier || null,
        rateType: ruleRateType,
        rateBasisPoints:
          ruleRateType === "PERCENTAGE" ? Math.round(Number(rulePercent) * 100) : null,
        flatAmountPaisa:
          ruleRateType === "FLAT_INR" ? Math.round(Number(ruleFlatInr) * 100) : null,
        isPlaceholder: false,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMsg(`Created commission rule "${ruleName}".`);
      setRuleName("");
      await load();
    } else {
      setMsg(data.message || "Failed to create rule.");
    }
  };

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const amountPaisa = Math.round(Number(payAmountInr) * 100);
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amountPaisa,
        packagePlanId: payPkgId || undefined,
        paymentMethod: payMethod,
        manualReference: payRef,
        status: payStatus,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMsg(`Recorded payment ${data.item.referenceId} (${data.item.status}).`);
      setPayRef("");
      await load();
    } else {
      setMsg(data.message || "Failed to record payment.");
    }
  };

  const updatePaymentStatus = async (id: string, status: string) => {
    setMsg("");
    const res = await fetch(`/api/admin/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        manualReference: verifyRefs[id] || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMsg(`Payment updated to ${data.item.status}.`);
      await load();
    } else {
      setMsg(data.message || "Payment update failed.");
    }
  };

  return (
    <div className="space-y-8">
      {msg && (
        <div className="p-3 bg-[#320700] border border-[#C59B6D]/50 text-xs text-[#C59B6D] font-mono">
          {msg}
        </div>
      )}

      {mode === "pricing" ? (
        <>
          <div>
            <h2
              className="text-2xl font-normal text-[#F6EAD8]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Pricing, Packages &amp; Commission Rules
            </h2>
            <p className="text-xs text-[#F6EAD8]/70 mt-1">
              Edit Founding, Standard, and Premium packages and commission rules without code changes. Zero hardcoded rates; applied snapshots are locked on each transaction.
            </p>
          </div>

          {/* Packages */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {packages.map((pkg) => {
              const currentRupees =
                priceDrafts[pkg.id] ??
                (pkg.priceInrPaisa !== null ? String(pkg.priceInrPaisa / 100) : "");

              return (
                <div
                  key={pkg.id}
                  className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase text-[#C59B6D]">
                      {pkg.tier} • {pkg.billingCycle}
                    </span>
                    {pkg.isPlaceholder && (
                      <span className="px-2 py-0.5 bg-[#4A0A00] border border-amber-400/40 text-amber-200 text-[10px] font-mono">
                        Placeholder
                      </span>
                    )}
                  </div>
                  <div className="text-lg text-[#F6EAD8] font-medium">{pkg.name}</div>
                  <p className="text-xs text-[#F6EAD8]/70">{pkg.description}</p>
                  <div className="text-xs font-mono text-[#F6EAD8]/85">
                    Current: {formatInrFromPaisa(pkg.priceInrPaisa)}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Price in INR (e.g. 9999)"
                      value={currentRupees}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({ ...prev, [pkg.id]: e.target.value }))
                      }
                      className="flex-1 bg-[#4A0A00] border border-[#F6EAD8]/25 px-3 py-1.5 text-xs text-[#F6EAD8]"
                    />
                    <button
                      type="button"
                      onClick={() => savePackagePrice(pkg)}
                      className="px-3 py-1.5 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Commission Rules */}
          <div className="space-y-4 pt-4 border-t border-[#F6EAD8]/15">
            <h3 className="text-sm font-mono uppercase tracking-wider text-[#C59B6D]">
              Commission Rules
            </h3>

            <form
              onSubmit={createRule}
              className="bg-[#320700] border border-[#F6EAD8]/15 p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                  Rule Name *
                </label>
                <input
                  required
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="e.g. Standard Coworking 12%"
                  className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                  Vertical
                </label>
                <select
                  value={ruleVertical}
                  onChange={(e) => setRuleVertical(e.target.value)}
                  className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
                >
                  <option value="">All Verticals</option>
                  <option value="VIRTUAL_ADDRESS">Virtual Address</option>
                  <option value="COWORKING">Coworking</option>
                  <option value="MEETING_ROOM">Meeting Room</option>
                  <option value="PRIVATE_OFFICE">Private Office</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                  Package Tier
                </label>
                <select
                  value={ruleTier}
                  onChange={(e) => setRuleTier(e.target.value)}
                  className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
                >
                  <option value="">All Tiers</option>
                  <option value="FOUNDING">Founding</option>
                  <option value="STANDARD">Standard</option>
                  <option value="PREMIUM">Premium</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                  Rate ({ruleRateType === "PERCENTAGE" ? "%" : "INR"})
                </label>
                <div className="flex gap-1">
                  <select
                    value={ruleRateType}
                    onChange={(e) =>
                      setRuleRateType(e.target.value as "PERCENTAGE" | "FLAT_INR")
                    }
                    className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-1.5 py-1.5 text-[11px] text-[#F6EAD8]"
                  >
                    <option value="PERCENTAGE">%</option>
                    <option value="FLAT_INR">₹</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={ruleRateType === "PERCENTAGE" ? rulePercent : ruleFlatInr}
                    onChange={(e) =>
                      ruleRateType === "PERCENTAGE"
                        ? setRulePercent(e.target.value)
                        : setRuleFlatInr(e.target.value)
                    }
                    className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2 py-1.5 text-xs text-[#F6EAD8]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
              >
                Add Rule
              </button>
            </form>

            <div className="space-y-2">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="text-[#F6EAD8] font-medium">{r.name}</span>
                    {r.isPlaceholder && (
                      <span className="ml-2 px-1.5 py-0.5 bg-[#4A0A00] border border-amber-400/40 text-amber-200 text-[10px] font-mono">
                        Placeholder
                      </span>
                    )}
                    <div className="text-[11px] font-mono text-[#F6EAD8]/65 mt-0.5">
                      Vertical: {r.vertical || "ANY"} • Tier: {r.packageTier || "ANY"} •{" "}
                      {r.rateType === "PERCENTAGE"
                        ? `${((r.rateBasisPoints ?? 0) / 100).toFixed(2)}%`
                        : formatInrFromPaisa(r.flatAmountPaisa)}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-[#C59B6D]">
                    Priority {r.priority} • {r.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2
                className="text-2xl font-normal text-[#F6EAD8]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Payments &amp; Commission Ledger
              </h2>
              <p className="text-xs text-[#F6EAD8]/70 mt-1">
                Manual payment recording &amp; verification. Browser success redirects never mark a payment Paid; gateway adapter plug-in point is ready for future wiring.
              </p>
            </div>
            <a
              href="/api/admin/payments?format=csv"
              download
              className="px-4 py-2 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs font-mono uppercase tracking-wider font-semibold inline-flex items-center gap-2 self-start"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Payments CSV</span>
            </a>
          </div>

          {/* Record Manual Payment */}
          <form
            onSubmit={recordPayment}
            className="bg-[#320700] border border-[#C59B6D]/40 p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                Amount (INR) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={payAmountInr}
                onChange={(e) => setPayAmountInr(e.target.value)}
                className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                Package
              </label>
              <select
                value={payPkgId}
                onChange={(e) => setPayPkgId(e.target.value)}
                className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
              >
                <option value="">None</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                Method
              </label>
              <input
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                Bank / UTR Ref
              </label>
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="UTR / Cheque #"
                className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#F6EAD8]/70 mb-1">
                Initial Status
              </label>
              <select
                value={payStatus}
                onChange={(e) => setPayStatus(e.target.value)}
                className="w-full bg-[#4A0A00] border border-[#F6EAD8]/20 px-2.5 py-1.5 text-xs text-[#F6EAD8]"
              >
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#C59B6D] text-[#320700] text-xs font-mono uppercase font-semibold cursor-pointer"
            >
              Record
            </button>
          </form>

          {/* Payments Queue */}
          <div className="space-y-3">
            {payments.map((p) => {
              const nextStatuses =
                PAYMENT_TRANSITIONS[p.status as keyof typeof PAYMENT_TRANSITIONS] || [];

              return (
                <div
                  key={p.id}
                  className="bg-[#320700]/80 border border-[#F6EAD8]/15 p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[#C59B6D]">{p.referenceId}</span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${statusBadgeClass(
                            getStatusTone(PAYMENT_STATUSES, p.status)
                          )}`}
                        >
                          {getStatusLabel(PAYMENT_STATUSES, p.status)}
                        </span>
                        <span className="font-mono text-[#F6EAD8]">
                          {formatInrFromPaisa(p.amountPaisa)}
                        </span>
                      </div>
                      <div className="text-[#F6EAD8]/70 mt-1">
                        Gateway: {p.gatewayProvider} • Method: {p.paymentMethod || "Manual"} • Ref:{" "}
                        {p.manualReference || "None"} • Applied Rule:{" "}
                        {p.appliedCommissionSnapshot?.ruleName || "None"}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={verifyRefs[p.id] ?? p.manualReference ?? ""}
                        onChange={(e) =>
                          setVerifyRefs((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder="UTR / Ref"
                        className="bg-[#4A0A00] border border-[#F6EAD8]/20 px-2 py-1 text-[11px] text-[#F6EAD8] w-36"
                      />
                      {nextStatuses.map((next) => (
                        <button
                          key={next}
                          type="button"
                          onClick={() => updatePaymentStatus(p.id, next)}
                          className="px-2.5 py-1 bg-[#4A0A00] border border-[#C59B6D]/45 hover:bg-[#C59B6D] hover:text-[#320700] text-[10px] font-mono uppercase cursor-pointer"
                        >
                          → {getStatusLabel(PAYMENT_STATUSES, next)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Commission Ledger */}
          <div className="pt-4 border-t border-[#F6EAD8]/15 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#C59B6D]">
              Commission Ledger (Immutable Applied Rule Snapshots)
            </h3>
            {ledgers.length === 0 ? (
              <p className="text-xs text-[#F6EAD8]/60">No commission ledger entries yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {ledgers.map((l) => (
                  <div
                    key={l.id}
                    className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-3 flex flex-wrap justify-between gap-3 font-mono"
                  >
                    <span>
                      {l.payment.referenceId} ({l.status}) — Rule:{" "}
                      {l.appliedRuleSnapshot?.ruleName || "N/A"}
                    </span>
                    <span className="text-[#C59B6D]">
                      Gross {formatInrFromPaisa(l.grossAmountPaisa)} • Commission{" "}
                      {formatInrFromPaisa(l.commissionAmountPaisa)} • Net Partner{" "}
                      {formatInrFromPaisa(l.netPartnerAmountPaisa)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
