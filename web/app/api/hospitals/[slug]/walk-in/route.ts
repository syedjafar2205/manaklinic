import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, slugToCode } from "@/lib/supabase";
import { requireClinicStaff } from "@/lib/auth";
import { isValidE164 } from "@/lib/guards";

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

    if (!fullName) return NextResponse.json({ error: "Enter the patient name." }, { status: 400 });
    if (!isValidE164(phone)) {
      return NextResponse.json(
        { error: "Enter a valid phone number starting with +91 (for example +919876543210)." },
        { status: 400 }
      );
    }
    if (!doctorId) return NextResponse.json({ error: "Select a doctor." }, { status: 400 });
    if (shiftName !== "morning" && shiftName !== "evening") {
      return NextResponse.json({ error: "Shift must be morning or evening." }, { status: 400 });
    }

    const db = getSupabaseServer();
    const { data: clinic, error: cErr } = await db
      .from("clinics")
      .select("id, active")
      .eq("code", code)
      .single();

    if (cErr || !clinic) return NextResponse.json({ error: "Hospital not found" }, { status: 404 });

    const auth = await requireClinicStaff(req, clinic.id);
    if (auth instanceof NextResponse) return auth;
    if (!clinic.active) {
      return NextResponse.json({ error: "This hospital is currently paused." }, { status: 403 });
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
      return NextResponse.json({ error: pErr?.message || "Patient save failed" }, { status: 500 });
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
      const msg =
        row?.error_code === "SHIFT_FULL"
          ? "This shift has reached its token limit. Switch shifts or mark Emergency."
          : row?.error_code || "BOOKING_REJECTED";
      return NextResponse.json({ error: msg, code: row?.error_code }, { status: 409 });
    }

    return NextResponse.json({ success: true, booking: row }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Walk-in creation failed" },
      { status: 500 }
    );
  }
}
