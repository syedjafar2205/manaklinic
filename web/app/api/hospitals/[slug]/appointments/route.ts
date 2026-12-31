import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, slugToCode } from "@/lib/supabase";
import { requireClinicStaff } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const code = slugToCode(slug);
    const db = getSupabaseServer();

    const { data: clinic, error: cErr } = await db
      .from("clinics")
      .select("id, code, name, city, state, reception_phone_e164, active")
      .eq("code", code)
      .single();

    if (cErr || !clinic) {
      return NextResponse.json({ error: `Hospital not found for code: ${code}` }, { status: 404 });
    }

    const auth = await requireClinicStaff(req, clinic.id);
    if (auth instanceof NextResponse) return auth;

    const [{ data: doctors }, { data: shifts }, { data: appointments }] = await Promise.all([
      db
        .from("doctors")
        .select("id, name, room_floor, consultation_fee, departments(name)")
        .eq("clinic_id", clinic.id)
        .eq("active", true)
        .order("name"),
      db
        .from("doctor_shifts")
        .select("doctor_id, shift_name, start_time, end_time, max_tokens")
        .eq("clinic_id", clinic.id)
        .eq("active", true),
      db
        .from("appointments")
        .select(
          "id, booking_code, token_number, shift_name, doctor_id, status, source, is_emergency_triage, clinical_note, doctor_followup_date, slot_start, patients(full_name, phone_e164)"
        )
        .eq("clinic_id", clinic.id)
        .eq("appointment_date", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }))
        .order("token_number", { ascending: true }),
    ]);

    const scopedAppointments =
      auth.role === "doctor" && auth.doctorId
        ? (appointments ?? []).filter((a) => a.doctor_id === auth.doctorId)
        : appointments ?? [];

    return NextResponse.json({
      clinic,
      role: auth.role,
      staffName: auth.fullName,
      doctors: doctors ?? [],
      shifts: shifts ?? [],
      appointments: scopedAppointments,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load hospital data" },
      { status: 500 }
    );
  }
}
