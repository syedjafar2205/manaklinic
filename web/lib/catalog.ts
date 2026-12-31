export const WORKFLOW_CATALOG = [
  { id: "WF-00", name: "1-Click Tenant Provisioner", trigger: "POST /tenants/provision", status: "Ready", desc: "Creates clinic, departments, doctors, Mon–Sat schedules, WhatsApp/Voice routing & audit log atomically." },
  { id: "WF-01", name: "WhatsApp Router & NLU", trigger: "POST /webhook/whatsapp", status: "Ready", desc: "HMAC-SHA256 verification, safety IF gate, dedup, opt-out, Telugu/English/Hinglish Text Classifier." },
  { id: "WF-02", name: "Atomic Booking & Queue Link", trigger: "POST /appointments/book", status: "Ready", desc: "Advisory-locked slot booking, sequential Token #, WhatsApp confirmation + live queue tracking URL." },
  { id: "WF-03", name: "Reminders & No-Show Engine", trigger: "Cron */15 IST", status: "Ready", desc: "Sends T-24h & T-2h Utility reminders and auto-marks missed visits after grace window." },
  { id: "WF-04", name: "Dashboard API & Leave Bulk Cancel", trigger: "GET/POST /dashboard/*", status: "Ready", desc: "Live queue endpoint and emergency doctor leave with automatic patient reschedule notifications." },
  { id: "WF-05", name: "Day-7 Follow-Up & Report PDFs", trigger: "Cron 10 AM + Webhook", status: "Ready", desc: "Day-7 health check-in, 4–5★ Google Review / 1–3★ Admin escalation, signed PDF report delivery." },
  { id: "WF-06", name: "Global Error Handler", trigger: "Error Trigger", status: "Active", desc: "Strips phones/emails (PII masking) and sends immediate webhook alerts on any failure." },
  { id: "WF-07", name: "Daily 9 PM Owner Summary", trigger: "Cron 9 PM IST", status: "Ready", desc: "Per-hospital totals, voice vs WhatsApp split, no-shows, and revenue collected." },
];

export const WA_TEMPLATES = [
  { name: "appointment_confirmed_v1", category: "UTILITY", purpose: "Token #, Booking ID, reporting time & live queue link" },
  { name: "appointment_reminder_24h_v1", category: "UTILITY", purpose: "Tomorrow reminder with Confirm / Reschedule / Cancel buttons" },
  { name: "appointment_reminder_2h_v1", category: "UTILITY", purpose: "2-hour alert with room/floor & Google Maps link" },
  { name: "appointment_cancelled_or_doctor_leave_v1", category: "UTILITY", purpose: "Emergency leave notice + 1-tap Reschedule Now" },
  { name: "day7_followup_and_feedback_v1", category: "UTILITY", purpose: "Health check-in + follow-up + 1–5 star rating" },
  { name: "waitlist_slot_available_v1", category: "UTILITY", purpose: "Instant alert when a cancelled slot opens up" },
];

export const SECURITY_LAYERS = [
  { title: "Row-Level Security (RLS)", detail: "Every query enforced by clinic_id — Hospital A cannot see Hospital B." },
  { title: "HMAC Webhook Signatures", detail: "Meta X-Hub-Signature-256 & Razorpay signatures verified; tampered calls dropped (401)." },
  { title: "TLS 1.3 & Private Ports", detail: "Caddy HTTPS only (80/443). Postgres, Redis & n8n stay isolated on private Docker network." },
  { title: "Zero-PII Queue & Signed PDFs", detail: "Public queue links mask all other patients; reports expire automatically via signed URLs." },
  { title: "AI Privacy & Safety Filter", detail: "No patient PII sent to LLMs. Telugu/English emergencies halt booking and return 108/112." },
  { title: "Immutable Audit Trail", detail: "Every booking, status change, leave toggle, and hospital creation is logged." },
];
