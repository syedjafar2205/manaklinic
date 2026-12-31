import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";
import { requireSuperAdmin } from "@/lib/auth";
import { assertNoPiiKeys } from "@/lib/guards";

// Strictly ZERO-PII endpoint for the ManaKlinic Company (CEO) Dashboard
export async function GET(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if (auth instanceof NextResponse) return auth;

    const db = getSupabaseServer();
    const { data, error } = await db
      .from("v_company_hospital_health")
      .select(
        "clinic_id, clinic_slug, hospital_name, city, state, is_online, whatsapp_connected, voice_ai_connected, active_doctors_count, active_shifts_count, last_automation_heartbeat"
      )
      .order("hospital_name", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const hospitals = (data ?? []).map((row) => {
      assertNoPiiKeys(row as Record<string, unknown>);
      return row;
    });

    return NextResponse.json({ hospitals });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database configuration error" },
      { status: 500 }
    );
  }
}
