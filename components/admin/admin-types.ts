export interface AdminUserInfo {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "OPS_MANAGER" | "FINANCE" | "REVIEWER" | "VIEWER";
  isActive?: boolean;
  lastLoginAt?: string | null;
}

export function statusBadgeClass(tone: "neutral" | "info" | "warning" | "success" | "danger") {
  switch (tone) {
    case "success":
      return "bg-emerald-950/70 border-emerald-400/40 text-emerald-200";
    case "warning":
      return "bg-amber-950/70 border-amber-400/40 text-amber-200";
    case "danger":
      return "bg-red-950/70 border-red-400/40 text-red-200";
    case "info":
      return "bg-sky-950/70 border-sky-400/40 text-sky-200";
    default:
      return "bg-[#320700] border-[#F6EAD8]/25 text-[#F6EAD8]/80";
  }
}

export function formatInrDecimal(
  amount: string | number | null | undefined,
  currency = "INR"
): string {
  if (amount === null || amount === undefined || amount === "") {
    return "Enquire for pricing";
  }
  const num = Number(amount);
  if (!Number.isFinite(num)) return "Enquire for pricing";
  const prefix = currency === "INR" ? "₹" : `${currency} `;
  return `${prefix}${num.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}
