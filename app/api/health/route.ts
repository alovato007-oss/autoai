import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/lib/integration-status.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "autoai",
    timestamp: new Date().toISOString(),
    integrations: getIntegrationStatus(),
  });
}
