import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";
import { isValidE164 } from "@/lib/guards";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const contactName = String(body.contact_name || "").trim();
    const hospitalName = String(body.hospital_name || "").trim();
    const phone = String(body.phone_e164 || "").trim();
    const city = String(body.city || "").trim();
    const doctorCount = String(body.doctor_count || "").trim();

    if (!contactName) return NextResponse.json({ error: "Enter your name." }, { status: 400 });
    if (!hospitalName) return NextResponse.json({ error: "Enter your hospital or clinic name." }, { status: 400 });
    if (!isValidE164(phone)) {
      return NextResponse.json(
        { error: "Enter a valid phone number starting with +91 (for example +919876543210)." },
        { status: 400 }
      );
    }
    if (!city) return NextResponse.json({ error: "Enter your city or town." }, { status: 400 });

    const db = getSupabaseServer();
    const { data, error } = await db
      .from("demo_requests")
      .insert({
        contact_name: contactName,
        hospital_name: hospitalName,
        phone_e164: phone,
        city,
        doctor_count: doctorCount || null,
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Could not save request: ${error.message}. Run database/04_demo_requests_and_auth.sql in Supabase.` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, id: data.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save demo request." },
      { status: 500 }
    );
  }
}
