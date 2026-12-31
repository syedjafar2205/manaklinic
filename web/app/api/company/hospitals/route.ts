import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, slugToCode } from "@/lib/supabase";
import { requireSuperAdmin } from "@/lib/auth";
import { isValidE164 } from "@/lib/guards";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json();
    const name = String(body.name || "").trim();
    const city = String(body.city || "").trim();
    const state = String(body.state || "").trim();
    const phone = String(body.reception_phone_e164 || "").trim();
    const adminEmail = String(body.admin_email || "").trim().toLowerCase();

    if (!name) return NextResponse.json({ error: "Enter the hospital name." }, { status: 400 });
    if (!city) return NextResponse.json({ error: "Enter the city or town." }, { status: 400 });
    if (!state) return NextResponse.json({ error: "Enter the state." }, { status: 400 });
    if (!isValidE164(phone)) {
      return NextResponse.json(
        { error: "Enter a valid phone number starting with +91 (for example +919876543210)." },
        { status: 400 }
      );
    }

    const code = slugToCode(body.code || name);
    if (!code) return NextResponse.json({ error: "Enter a short hospital code." }, { status: 400 });

    const db = getSupabaseServer();
    const payload = {
      code,
      name,
      city,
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
