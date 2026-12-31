-- ============================================================================
-- ClinicOS Platform v2 — Complete Multi-Tenant Database Schema (PostgreSQL 16+)
-- Features: Multi-tenant RLS, Zero double-booking, Live queue, Medical reports,
--           Telugu/English AI voice call logs, Audit trail.
-- Timezone default: Asia/Kolkata (IST, UTC+05:30)
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
    CREATE TYPE appointment_status AS ENUM (
        'pending_payment', 'confirmed', 'checked_in', 'in_consultation',
        'completed', 'cancelled', 'no_show', 'rescheduled'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE booking_source AS ENUM ('whatsapp', 'ai_voice_call', 'walk_in', 'reception', 'web');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE payment_status_enum AS ENUM ('not_required', 'pending', 'paid', 'failed', 'refunded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE staff_role AS ENUM ('super_admin', 'admin', 'receptionist', 'doctor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM (
        'booking_confirmed', 'reminder_24h', 'reminder_2h', 'report_delivered',
        'cancelled', 'doctor_leave', 'rescheduled',
        'followup_7d', 'waitlist_alert', 'feedback_escalation'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE gender_enum AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- 1. Clinics / Hospitals (Tenants)
CREATE TABLE IF NOT EXISTS clinics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    preset_type TEXT NOT NULL DEFAULT 'multispecialty',
    address TEXT NOT NULL DEFAULT 'TBD',
    city TEXT NOT NULL DEFAULT 'Hyderabad',
    state TEXT NOT NULL DEFAULT 'Telangana',
    pincode TEXT,
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    google_maps_url TEXT,
    google_review_url TEXT,
    reception_phone_e164 TEXT NOT NULL,
    emergency_phone_e164 TEXT NOT NULL,
    default_language TEXT NOT NULL DEFAULT 'te-en',
    payment_mode TEXT NOT NULL DEFAULT 'pay_at_clinic'
        CHECK (payment_mode IN ('pay_at_clinic', 'advance_deposit', 'hybrid')),
    min_booking_lead_minutes INT NOT NULL DEFAULT 15 CHECK (min_booking_lead_minutes >= 0),
    cancel_cutoff_minutes INT NOT NULL DEFAULT 120 CHECK (cancel_cutoff_minutes >= 0),
    reschedule_cutoff_minutes INT NOT NULL DEFAULT 120 CHECK (reschedule_cutoff_minutes >= 0),
    no_show_grace_minutes INT NOT NULL DEFAULT 45 CHECK (no_show_grace_minutes >= 10),
    faq_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Clinic Channels (WhatsApp + AI Voice virtual phone routing)
CREATE TABLE IF NOT EXISTS clinic_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    whatsapp_phone_number_id TEXT UNIQUE,
    whatsapp_waba_id TEXT,
    voice_did_e164 TEXT UNIQUE,            -- +91 virtual number routed to Pipecat AI voice agent
    display_phone_e164 TEXT,
    meta_access_token_ref TEXT,
    razorpay_key_id TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Departments
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    name_telugu TEXT,
    default_slot_minutes INT NOT NULL DEFAULT 15 CHECK (default_slot_minutes IN (10, 15, 20, 30, 45, 60)),
    display_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, slug)
);

-- 4. Doctors
CREATE TABLE IF NOT EXISTS doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    qualification TEXT NOT NULL DEFAULT 'MBBS',
    room_floor TEXT NOT NULL DEFAULT 'Room 101',
    consultation_fee NUMERIC(10, 2) NOT NULL DEFAULT 500 CHECK (consultation_fee >= 0),
    advance_deposit_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (advance_deposit_amount >= 0),
    require_advance_payment BOOLEAN NOT NULL DEFAULT FALSE,
    avg_consult_minutes INT NOT NULL DEFAULT 12 CHECK (avg_consult_minutes BETWEEN 3 AND 60),
    phone_e164 TEXT,
    calendar_id TEXT,
    google_calendar_sync_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Doctor Schedules (0=Sun..6=Sat IST)
CREATE TABLE IF NOT EXISTS doctor_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_start TIME,
    break_end TIME,
    slot_duration_minutes INT NOT NULL DEFAULT 15,
    max_patients_per_slot SMALLINT NOT NULL DEFAULT 1,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (end_time > start_time)
);

-- 6. Doctor Leaves & Overrides
CREATE TABLE IF NOT EXISTS doctor_leaves_and_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    leave_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    reason TEXT,
    is_emergency BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Patients (Isolated per clinic)
CREATE TABLE IF NOT EXISTS patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    phone_e164 TEXT NOT NULL CHECK (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
    full_name TEXT,
    age SMALLINT CHECK (age IS NULL OR (age BETWEEN 0 AND 125)),
    gender gender_enum,
    preferred_language TEXT NOT NULL DEFAULT 'auto',
    whatsapp_opted_in BOOLEAN NOT NULL DEFAULT TRUE,
    opted_out_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, phone_e164)
);

-- 8. Conversation Sessions (WhatsApp state machine)
CREATE TABLE IF NOT EXISTS conversation_sessions (
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    phone_e164 TEXT NOT NULL,
    current_state TEXT NOT NULL DEFAULT 'IDLE',
    selected_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    selected_doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
    selected_date DATE,
    selected_slot_start TIMESTAMPTZ,
    fallback_count SMALLINT NOT NULL DEFAULT 0,
    temp_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes'),
    PRIMARY KEY (clinic_id, phone_e164)
);

-- 9. Appointments (Zero double-booking partial unique index)
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code TEXT NOT NULL UNIQUE,
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    appointment_date DATE NOT NULL,
    slot_start TIMESTAMPTZ NOT NULL,
    slot_end TIMESTAMPTZ NOT NULL,
    status appointment_status NOT NULL DEFAULT 'confirmed',
    patient_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    token_number INT NOT NULL,
    source booking_source NOT NULL DEFAULT 'whatsapp',
    fee_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
    payment_status payment_status_enum NOT NULL DEFAULT 'not_required',
    hold_expires_at TIMESTAMPTZ,
    notes TEXT,
    checked_in_at TIMESTAMPTZ,
    consultation_started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    reminder_24h_sent_at TIMESTAMPTZ,
    reminder_2h_sent_at TIMESTAMPTZ,
    followup_7d_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (slot_end > slot_start)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_doctor_slot
ON appointments (doctor_id, slot_start)
WHERE status NOT IN ('cancelled', 'rescheduled', 'no_show');

CREATE UNIQUE INDEX IF NOT EXISTS uq_doctor_date_token
ON appointments (doctor_id, appointment_date, token_number)
WHERE status NOT IN ('cancelled', 'rescheduled');

-- 10. Medical Reports & Prescriptions (Private bucket object path + signed URL delivery)
CREATE TABLE IF NOT EXISTS medical_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    report_type TEXT NOT NULL DEFAULT 'prescription' CHECK (report_type IN ('prescription', 'lab_report', 'receipt', 'discharge_summary')),
    storage_path TEXT NOT NULL,           -- Private Supabase Storage bucket path (never public URL)
    sent_via_whatsapp_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. AI Voice Calls Log (Telugu / English auto-detected calls)
CREATE TABLE IF NOT EXISTS voice_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    caller_phone_e164 TEXT NOT NULL,
    detected_language TEXT NOT NULL DEFAULT 'unknown',
    duration_seconds INT NOT NULL DEFAULT 0,
    outcome TEXT NOT NULL DEFAULT 'initiated' CHECK (outcome IN ('initiated', 'booked', 'emergency_escalated', 'dropped', 'faq_answered')),
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Payments
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    razorpay_payment_link_id TEXT UNIQUE,
    razorpay_payment_id TEXT UNIQUE,
    amount NUMERIC(10, 2) NOT NULL,
    status payment_status_enum NOT NULL DEFAULT 'pending',
    payment_link_url TEXT,
    webhook_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Message Deduplication
CREATE TABLE IF NOT EXISTS message_deduplication (
    whatsapp_message_id TEXT PRIMARY KEY,
    clinic_id UUID,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Notifications Log
CREATE TABLE IF NOT EXISTS reminders_and_notifications_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    type notification_type NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    provider_message_id TEXT UNIQUE,
    error_message TEXT,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Feedback & Escalation
CREATE TABLE IF NOT EXISTS feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
    appointment_id UUID NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    escalated_to_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Staff Users (RBAC)
CREATE TABLE IF NOT EXISTS staff_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
    role staff_role NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    auth_uid UUID UNIQUE,
    doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID,
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    new_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Strict Row-Level Security (Hospital A can NEVER read Hospital B)
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_calls ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['appointments', 'patients', 'doctors', 'medical_reports', 'voice_calls'] LOOP
        EXECUTE format('DROP POLICY IF EXISTS rls_tenant_%I ON %I;', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY rls_tenant_%I ON %I USING (EXISTS (SELECT 1 FROM staff_users su WHERE su.auth_uid = auth.uid() AND su.active = TRUE AND (su.role = ''super_admin'' OR su.clinic_id = %I.clinic_id)));',
            tbl, tbl, tbl
        );
    END LOOP;
END $$;
