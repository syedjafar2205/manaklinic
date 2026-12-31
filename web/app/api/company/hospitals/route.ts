import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, slugToCode } from "@/lib/supabase";

// Provisions a brand-new isolated hospital via PostgreSQL RPC `provision_new_clinic`
// and inserts default Morning (10-2, max 20) & Evening (5-10, max 25) shift caps.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const city = String(body.city || "").trim();
    const state = String(body.state || "Telangana").trim();
    const phone = String(body.reception_phone_e164 || "").trim();
    const adminEmail = String(body.admin_email || "").trim();

    if (!name || !phone) {
      return NextResponse.json(
        { error: "name and reception_phone_e164 are required" },
        { status: 400 }
      );
    }

    const code = slugToCode(body.code || name);
    const db = getSupabaseServer();

    const payload = {
      code,
      name,
      city: city || "Hyderabad",
      state,
      reception_phone_e164: phone,
      admin_email: adminEmail || undefined,
      whatsapp_phone_number_id: body.whatsapp_phone_number_id || null,
      voice_did_e164: body.voice_did_e164 || null,
      payment_mode: body.payment_mode || "pay_at_clinic",
      departments: body.departments || [
        {
          name: "General Medicine",
          slot_minutes: 15,
          doctors: [{ name: "Dr. Duty Physician", qualification: "MBBS, MD", fee: 500, room_floor: "Room 101" }],
        },
      ],
    };

    const { data, error } = await db.rpc("provision_new_clinic", { p_payload: payload });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const clinicId = data?.clinic_id;
    if (clinicId) {
      const { data: docs } = await db.from("doctors").select("id").eq("clinic_id", clinicId);
      if (docs && docs.length > 0) {
        const shiftRows = docs.flatMap((d) => [
          { clinic_id: clinicId, doctor_id: d.id, shift_name: "morning", start_time: "10:00", end_time: "14:00", max_tokens: 20 },
          { clinic_id: clinicId, doctor_id: d.id, shift_name: "evening", start_time: "17:00", end_time: "22:00", max_tokens: 25 },
        ]);
        await db.from("doctor_shifts").upsert(shiftRows, { onConflict: "doctor_id,shift_name" });
      }
    }

    return NextResponse.json({ success: true, result: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Provisioning failed" },
      { status: 500 }
    );
  }
}
