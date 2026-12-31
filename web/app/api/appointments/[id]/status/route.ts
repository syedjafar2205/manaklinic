import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";
import { requireClinicStaff } from "@/lib/auth";
import { isAllowedTransition } from "@/lib/guards";

const ALLOWED_STATUSES = new Set([
  "confirmed",
  "checked_in",
  "in_consultation",
  "completed",
  "no_show",
  "cancelled",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const status = String(body.status || "");

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid appointment status" }, { status: 400 });
    }

    const db = getSupabaseServer();
    const { data: existing, error: exErr } = await db
      .from("appointments")
      .select("id, clinic_id, doctor_id, status")
      .eq("id", id)
      .single();

    if (exErr || !existing) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const auth = await requireClinicStaff(req, existing.clinic_id);
    if (auth instanceof NextResponse) return auth;

    if (auth.role === "doctor" && auth.doctorId && existing.doctor_id !== auth.doctorId) {
      return NextResponse.json({ error: "Doctors can only update their own tokens." }, { status: 403 });
    }

    if (!isAllowedTransition(existing.status, status)) {
      return NextResponse.json(
        { error: `Cannot change status from ${existing.status} to ${status}.` },
        { status: 409 }
      );
    }

    const patch: Record<string, unknown> = { status };
    if (status === "checked_in") patch.checked_in_at = new Date().toISOString();
    if (status === "in_consultation") patch.consultation_started_at = new Date().toISOString();
    if (status === "completed") patch.completed_at = new Date().toISOString();
    if (status === "cancelled") patch.cancelled_at = new Date().toISOString();
    if (typeof body.clinical_note === "string") patch.clinical_note = body.clinical_note;
    if (body.doctor_followup_date) patch.doctor_followup_date = body.doctor_followup_date;

    const { data, error } = await db
      .from("appointments")
      .update(patch)
      .eq("id", id)
      .select("id, booking_code, status, patient_id, clinic_id, doctor_followup_date")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Update failed" }, { status: 500 });
    }

    const reportWebhook = process.env.N8N_REPORT_WEBHOOK_URL;
    if (status === "completed" && body.send_report && reportWebhook && body.signed_pdf_url && body.phone_e164) {
      await fetch(reportWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone_e164: body.phone_e164,
          signed_pdf_url: body.signed_pdf_url,
          filename: `${data.booking_code}.pdf`,
        }),
      });
    }

    return NextResponse.json({ success: true, appointment: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Status update failed" },
      { status: 500 }
    );
  }
}
