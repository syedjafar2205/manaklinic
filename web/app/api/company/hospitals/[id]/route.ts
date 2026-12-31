import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";
import { requireSuperAdmin } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSuperAdmin(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await context.params;
    const body = await req.json();
    if (typeof body.active !== "boolean") {
      return NextResponse.json({ error: "Field 'active' must be true or false." }, { status: 400 });
    }

    const db = getSupabaseServer();
    const { data, error } = await db
      .from("clinics")
      .update({ active: body.active })
      .eq("id", id)
      .select("id, code, active")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Hospital not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, clinic: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update hospital status." },
      { status: 500 }
    );
  }
}
