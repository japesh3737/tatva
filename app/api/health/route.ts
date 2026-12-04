import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured, withDbRetry } from "@/lib/db";

export async function GET() {
  const configured = isDatabaseConfigured();
  let dbReachable = false;

  if (configured) {
    try {
      await withDbRetry(() => prisma.$queryRaw`SELECT 1`, 1);
      dbReachable = true;
    } catch {
      dbReachable = false;
    }
  }

  return NextResponse.json(
    {
      status: dbReachable ? "ok" : "degraded",
      databaseConfigured: configured,
      databaseReachable: dbReachable,
      storageDriver: process.env.PRIVATE_STORAGE_DRIVER || "local_private",
      malwareScanDriver: process.env.MALWARE_SCAN_DRIVER || "heuristic_only",
      paymentGatewayMode: process.env.PAYMENT_GATEWAY_PROVIDER || "manual",
      timestamp: new Date().toISOString(),
    },
    { status: dbReachable || !configured ? 200 : 503 }
  );
}
