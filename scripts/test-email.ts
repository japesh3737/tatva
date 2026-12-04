import { sendOperationalEmail } from "../lib/notifications";

async function main() {
  const result = await sendOperationalEmail({
    routingKey: "VIRTUAL_ADDRESS",
    subject: "[TATVA_OPS_TEST] Email Delivery Verification",
    fields: {
      Purpose: "Phase 4 Operations Email Delivery Check",
      Timestamp: new Date().toISOString(),
    },
  });

  console.log("Email test result:", JSON.stringify(result, null, 2));
  if (!result.delivered) {
    process.exitCode = 1;
  }
}

main();
