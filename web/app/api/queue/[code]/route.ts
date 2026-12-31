import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";

// Strictly ZERO-PII live queue lookup calling PostgreSQL RPC `get_public_queue_status`
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const db = getSupabaseServer();
    const { data, error } = await db.rpc("get_public_queue_status", {
      p_booking_code: code.toUpperCase(),
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data?.found) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Queue lookup failed" },
      { status: 500 }
    );
  }
}
