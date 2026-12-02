import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildCapitalCitySnapshot } from "@/lib/capital-city-state.mjs";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter((item): item is Row => Boolean(item) && typeof item === "object" && !Array.isArray(item)) : [];
}

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "Sign in to access AutoAI Capital City." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (!session?.access_token || session.user.id !== userData.user.id) {
      return NextResponse.json(
        { error: "Your AutoAI session needs to be refreshed." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!projectUrl || !publishableKey) {
      return NextResponse.json(
        { error: "Capital City data connection is not configured." },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const upstream = await fetch(projectUrl.replace(/\/$/, "") + "/functions/v1/capital-city-readonly", {
      method: "GET",
      headers: {
        apikey: publishableKey,
        Authorization: "Bearer " + session.access_token,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const payload: unknown = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : "Capital City could not retrieve operational data.";
      return NextResponse.json(
        { error: message },
        { status: upstream.status === 401 ? 401 : upstream.status === 403 ? 403 : 502, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const data = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
    const snapshot = buildCapitalCitySnapshot({
      missions: rows(data.missions),
      tasks: rows(data.tasks),
      agents: rows(data.agents),
      approvals: rows(data.approvals),
      executions: rows(data.executions),
      verifications: rows(data.verifications),
      events: rows(data.events),
      opportunityCount: Number(data.opportunityCount ?? 0),
      memoryCount: Number(data.memoryCount ?? 0),
      systemState: rows(data.systemState),
      checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : undefined,
    });

    return NextResponse.json(snapshot, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "Vary": "Cookie",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Capital City is temporarily unable to load live operations." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
