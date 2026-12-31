import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, slugToCode } from "@/lib/supabase";

// Real Walk-In Token Creation using atomic PostgreSQL RPC `book_shift_token_atomic`
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const code = slugToCode(slug);
    const body = await req.json();
    const fullName = String(body.patient_name || "").trim();
    const phone = String(body.phone_e164 || "").trim();
    const doctorId = String(body.doctor_id || "").trim();
    const shiftName = String(body.shift_name || "morning");
    const isEmergency = Boolean(body.is_emergency);

    if (!fullName || !phone || !doctorId) {
      return NextResponse.json(
        { error: "patient_name, phone_e164, and doctor_id are required" },
        { status: 400 }
      );
    }

    const db = getSupabaseServer();
    const { data: clinic, error: cErr } = await db
      .from("clinics")
      .select("id")
      .eq("code", code)
      .single();

    if (cErr || !clinic) {
      return NextResponse.json({ error: "Hospital not found" }, { status: 404 });
    }

    const { data: patient, error: pErr } = await db
      .from("patients")
      .upsert(
        { clinic_id: clinic.id, phone_e164: phone, full_name: fullName, whatsapp_opted_in: true },
        { onConflict: "clinic_id,phone_e164" }
      )
      .select("id")
      .single();

    if (pErr || !patient) {
      return NextResponse.json({ error: pErr?.message || "Patient upsert failed" }, { status: 500 });
    }

    const todayIst = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const { data: rpcRes, error: rpcErr } = await db.rpc("book_shift_token_atomic", {
      p_clinic_id: clinic.id,
      p_doctor_id: doctorId,
      p_patient_id: patient.id,
      p_date: todayIst,
      p_shift_name: shiftName,
      p_source: "walk_in",
      p_is_emergency: isEmergency,
    });

    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 500 });
    const row = Array.isArray(rpcRes) ? rpcRes[0] : rpcRes;
    if (!row?.success) {
      return NextResponse.json(
        { error: row?.error_code || "BOOKING_REJECTED", result: row },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, booking: row }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Walk-in creation failed" },
      { status: 500 }
    );
  }
}
