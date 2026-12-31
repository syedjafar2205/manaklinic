import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";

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

    const patch: Record<string, unknown> = { status };
    if (status === "checked_in") patch.checked_in_at = new Date().toISOString();
    if (status === "in_consultation") patch.consultation_started_at = new Date().toISOString();
    if (status === "completed") patch.completed_at = new Date().toISOString();
    if (status === "cancelled") patch.cancelled_at = new Date().toISOString();
    if (typeof body.clinical_note === "string") patch.clinical_note = body.clinical_note;
    if (body.doctor_followup_date) patch.doctor_followup_date = body.doctor_followup_date;

    const db = getSupabaseServer();
    const { data, error } = await db
      .from("appointments")
      .update(patch)
      .eq("id", id)
      .select("id, booking_code, status, patient_id, clinic_id, doctor_followup_date")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Appointment not found" }, { status: 404 });
    }

    // Optional live trigger to n8n WF-05 for WhatsApp Thank-You + Signed PDF report delivery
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
