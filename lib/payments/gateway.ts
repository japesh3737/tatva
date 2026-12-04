import type { CommissionRule, PackageTier, VerticalType } from "@prisma/client";
import { prisma } from "@/lib/db";

// =============================================================================
// PAYMENT GATEWAY PLUG-IN POINT
// =============================================================================
// Business rule: Never mark a payment as PAID from a browser redirect/success URL.
// Real gateway confirmation must come from a signature-verified server webhook or
// explicit admin manual verification (`MANUALLY_VERIFIED` / `PAID` with reference).

export interface GatewayOrderRequest {
  referenceId: string;
  amountPaisa: number;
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
        "Record NEFT/UPI/RTGS/Cheque reference manually in Admin -> Payments after verifying bank settlement. Do not mark paid from a browser success page.",
    };
  }

  verifyWebhookSignature(): boolean {
    return false;
  }
}

export function getPaymentGatewayAdapter(): PaymentGatewayAdapter {
  // Future adapters (Razorpay / Cashfree / Stripe) plug in here once merchant keys are decided.
  return new ManualPaymentGateway();
}

// =============================================================================
// CONFIGURABLE COMMISSION CALCULATION (NO HARDCODED RATES)
// =============================================================================

export interface AppliedCommissionResult {
  ruleId: string | null;
  appliedRuleSnapshot: {
    ruleId: string | null;
    ruleName: string;
    rateType: string;
    rateBasisPoints: number | null;
    flatAmountPaisa: number | null;
    minCommissionPaisa: number | null;
    vertical: string | null;
    packageTier: string | null;
    isPlaceholder: boolean;
    evaluatedAt: string;
  };
  commissionAmountPaisa: number;
  netPartnerAmountPaisa: number;
}

export async function resolveCommissionRule(params: {
  vertical?: VerticalType | null;
  packageTier?: PackageTier | null;
  cityId?: string | null;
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

  // Pick the highest-priority rule matching vertical, packageTier, and cityId (null = wildcard)
  for (const rule of rules) {
    const verticalMatches = !rule.vertical || rule.vertical === params.vertical;
    const tierMatches = !rule.packageTier || rule.packageTier === params.packageTier;
    const cityMatches = !rule.cityId || rule.cityId === params.cityId;
    if (verticalMatches && tierMatches && cityMatches) {
      return rule;
    }
  }
  return null;
}

export function computeCommissionFromRule(
  grossAmountPaisa: number,
  rule: CommissionRule | null
): AppliedCommissionResult {
  if (!rule) {
    return {
      ruleId: null,
      appliedRuleSnapshot: {
        ruleId: null,
        ruleName: "NO_ACTIVE_RULE_CONFIGURED",
        rateType: "NONE",
        rateBasisPoints: 0,
        flatAmountPaisa: 0,
        minCommissionPaisa: null,
        vertical: null,
        packageTier: null,
        isPlaceholder: true,
        evaluatedAt: new Date().toISOString(),
      },
      commissionAmountPaisa: 0,
      netPartnerAmountPaisa: grossAmountPaisa,
    };
  }

  let commissionAmountPaisa = 0;
  if (rule.rateType === "PERCENTAGE" && typeof rule.rateBasisPoints === "number") {
    commissionAmountPaisa = Math.round((grossAmountPaisa * rule.rateBasisPoints) / 10_000);
  } else if (rule.rateType === "FLAT_INR" && typeof rule.flatAmountPaisa === "number") {
    commissionAmountPaisa = rule.flatAmountPaisa;
  }

  if (
    typeof rule.minCommissionPaisa === "number" &&
    commissionAmountPaisa < rule.minCommissionPaisa
  ) {
    commissionAmountPaisa = rule.minCommissionPaisa;
  }

  if (commissionAmountPaisa > grossAmountPaisa) {
    commissionAmountPaisa = grossAmountPaisa;
  }

  return {
    ruleId: rule.id,
    appliedRuleSnapshot: {
      ruleId: rule.id,
      ruleName: rule.name,
      rateType: rule.rateType,
      rateBasisPoints: rule.rateBasisPoints,
      flatAmountPaisa: rule.flatAmountPaisa,
      minCommissionPaisa: rule.minCommissionPaisa,
      vertical: rule.vertical,
      packageTier: rule.packageTier,
      isPlaceholder: rule.isPlaceholder,
      evaluatedAt: new Date().toISOString(),
    },
    commissionAmountPaisa,
    netPartnerAmountPaisa: Math.max(0, grossAmountPaisa - commissionAmountPaisa),
  };
}
