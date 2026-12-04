import type {
  CommissionRule,
  PackageTier,
  Prisma,
  VerticalType,
} from "@prisma/client";
import { prisma } from "@/lib/db";

// =============================================================================
// PAYMENT GATEWAY PLUG-IN POINT
// =============================================================================
// A payment may ONLY become PAID via an admin or a signature-verified gateway
// callback, never from client input or browser success redirects.

export interface GatewayOrderRequest {
  referenceId: string;
  amount: string; // Decimal string e.g. "5000.00"
  currency: string;
  customerEmail: string;
  notes?: string;
}

export interface GatewayOrderResponse {
  provider: string;
  gatewayOrderId: string;
  checkoutMode: "manual_offline" | "gateway_redirect";
  instructions: string;
}

export interface PaymentGatewayAdapter {
  readonly providerName: string;
  createOrder(req: GatewayOrderRequest): Promise<GatewayOrderResponse>;
  verifyWebhookSignature(payload: string, signatureHeader: string): boolean;
}

class ManualPaymentGateway implements PaymentGatewayAdapter {
  readonly providerName = "MANUAL";

  async createOrder(req: GatewayOrderRequest): Promise<GatewayOrderResponse> {
    return {
      provider: this.providerName,
      gatewayOrderId: `MANUAL-${req.referenceId}`,
      checkoutMode: "manual_offline",
      instructions:
        "Record bank UTR/NEFT/UPI/cheque reference manually in Admin -> Payments after verifying bank settlement.",
    };
  }

  verifyWebhookSignature(): boolean {
    return false;
  }
}

export function getPaymentGatewayAdapter(): PaymentGatewayAdapter {
  return new ManualPaymentGateway();
}

// =============================================================================
// CONFIGURABLE COMMISSION CALCULATION (Decimal Money, Immutable Snapshot)
// =============================================================================

export interface AppliedCommissionResult {
  ruleId: string | null;
  appliedRuleSnapshot: {
    ruleId: string | null;
    ruleName: string;
    basis: string;
    rateType: string;
    value: string;
    currency: string;
    minCommission: string | null;
    vertical: string | null;
    packageTier: string | null;
    transactionType: string | null;
    isPlaceholder: boolean;
    evaluatedAt: string;
  };
  commissionAmount: string; // 2 decimal places
  netPartnerAmount: string; // 2 decimal places
}

function toCents(val: Prisma.Decimal | number | string | null | undefined): number {
  if (val === null || val === undefined) return 0;
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function centsToDecimalString(cents: number): string {
  return (cents / 100).toFixed(2);
}

export async function resolveCommissionRule(params: {
  vertical?: VerticalType | null;
  partnerId?: string | null;
  packageTier?: PackageTier | null;
  packagePlanId?: string | null;
  cityId?: string | null;
  transactionType?: string | null;
}): Promise<CommissionRule | null> {
  const now = new Date();
  const rules = await prisma.commissionRule.findMany({
    where: {
      isActive: true,
      effectiveFrom: { lte: now },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }],
    },
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
  });

  for (const rule of rules) {
    const verticalMatches = !rule.vertical || rule.vertical === params.vertical;
    const partnerMatches = !rule.partnerId || rule.partnerId === params.partnerId;
    const tierMatches = !rule.packageTier || rule.packageTier === params.packageTier;
    const pkgMatches = !rule.packagePlanId || rule.packagePlanId === params.packagePlanId;
    const cityMatches = !rule.cityId || rule.cityId === params.cityId;
    const txTypeMatches =
      !rule.transactionType || rule.transactionType === params.transactionType;

    if (
      verticalMatches &&
      partnerMatches &&
      tierMatches &&
      pkgMatches &&
      cityMatches &&
      txTypeMatches
    ) {
      return rule;
    }
  }
  return null;
}

export function computeCommissionFromRule(
  grossAmount: Prisma.Decimal | number | string,
  rule: CommissionRule | null
): AppliedCommissionResult {
  const grossCents = Math.max(0, toCents(grossAmount));

  if (!rule) {
    return {
      ruleId: null,
      appliedRuleSnapshot: {
        ruleId: null,
        ruleName: "NO_ACTIVE_RULE_CONFIGURED",
        basis: "GROSS",
        rateType: "NONE",
        value: "0.0000",
        currency: "INR",
        minCommission: null,
        vertical: null,
        packageTier: null,
        transactionType: null,
        isPlaceholder: true,
        evaluatedAt: new Date().toISOString(),
      },
      commissionAmount: "0.00",
      netPartnerAmount: centsToDecimalString(grossCents),
    };
  }

  const ruleValueNum = Number(rule.value);
  let commissionCents = 0;

  if (rule.rateType === "PERCENTAGE") {
    commissionCents = Math.round((grossCents * ruleValueNum) / 100);
  } else if (rule.rateType === "FIXED") {
    commissionCents = toCents(rule.value);
  }

  const minCents = rule.minCommission ? toCents(rule.minCommission) : null;
  if (minCents !== null && commissionCents < minCents) {
    commissionCents = minCents;
  }

  if (commissionCents > grossCents) {
    commissionCents = grossCents;
  }

  return {
    ruleId: rule.id,
    appliedRuleSnapshot: {
      ruleId: rule.id,
      ruleName: rule.name,
      basis: rule.basis,
      rateType: rule.rateType,
      value: String(rule.value),
      currency: rule.currency,
      minCommission: rule.minCommission ? String(rule.minCommission) : null,
      vertical: rule.vertical,
      packageTier: rule.packageTier,
      transactionType: rule.transactionType,
      isPlaceholder: rule.isPlaceholder,
      evaluatedAt: new Date().toISOString(),
    },
    commissionAmount: centsToDecimalString(commissionCents),
    netPartnerAmount: centsToDecimalString(Math.max(0, grossCents - commissionCents)),
  };
}
