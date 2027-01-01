import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    sdkId: process.env.PAYNOW_SDK_INTEGRATION_ID || "(missing)",
    legacyId: process.env.PAYNOW_INTEGRATION_ID || "(missing)",
    sdkKeyPrefix: (process.env.PAYNOW_SDK_INTEGRATION_KEY || "").slice(0, 4) || "(missing)",
    legacyKeyPrefix: (process.env.PAYNOW_INTEGRATION_KEY || "").slice(0, 4) || "(missing)",
    resultUrl: process.env.PAYNOW_RESULT_URL || "(missing)",
    returnUrl: process.env.PAYNOW_RETURN_URL || "(missing)",
  });
}
