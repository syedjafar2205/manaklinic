-- ============================================================================
-- ClinicOS Migration 03: Shift-Based Token Caps + Zero-PII Company Health View
-- Enforces Morning (10:00-14:00, max 20-25) & Evening (17:00-22:00, max 25)
-- and exposes a strictly ZERO-PII health view for the ClinicOS CEO Dashboard.
-- ============================================================================

-- 1. Doctor Shifts with Hard Max Token Limits
CREATE TABLE IF NOT EXISTS doctor_shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    shift_name TEXT NOT NULL CHECK (shift_name IN ('morning', 'afternoon', 'evening')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_tokens INT NOT NULL DEFAULT 25 CHECK (max_tokens BETWEEN 1 AND 200),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (end_time > start_time),
    UNIQUE (doctor_id, shift_name)
);

-- Link appointments to explicit shift + doctor-chosen follow-up date
ALTER TABLE appointments
    ADD COLUMN IF NOT EXISTS shift_name TEXT DEFAULT 'morning' CHECK (shift_name IN ('morning', 'afternoon', 'evening')),
    ADD COLUMN IF NOT EXISTS is_emergency_triage BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS doctor_followup_date DATE,
    ADD COLUMN IF NOT EXISTS clinical_note TEXT;

-- 2. Atomic Shift-Based Token Allocator (blocks overflow beyond max_tokens)
CREATE OR REPLACE FUNCTION book_shift_token_atomic(
    p_clinic_id UUID,
    p_doctor_id UUID,
    p_patient_id UUID,
    p_date DATE,
    p_shift_name TEXT,
    p_source booking_source DEFAULT 'ai_voice_call',
    p_is_emergency BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
    success BOOLEAN,
    error_code TEXT,
    booking_code TEXT,
    token_number INT,
    tokens_remaining INT
)
LANGUAGE plpgsql AS $$
DECLARE
    v_max INT;
    v_used INT;
    v_next INT;
    v_code TEXT;
    v_clinic_code TEXT;
    v_dept_id UUID;
    v_start TIME;
    v_end TIME;
    v_slot_start TIMESTAMPTZ;
    v_slot_end TIMESTAMPTZ;
BEGIN
    SELECT ds.max_tokens, ds.start_time, ds.end_time, d.department_id, c.code
    INTO v_max, v_start, v_end, v_dept_id, v_clinic_code
    FROM doctor_shifts ds
    JOIN doctors d ON d.id = ds.doctor_id
    JOIN clinics c ON c.id = ds.clinic_id
    WHERE ds.doctor_id = p_doctor_id
      AND ds.clinic_id = p_clinic_id
      AND ds.shift_name = p_shift_name
      AND ds.active = TRUE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'SHIFT_NOT_FOUND', NULL::TEXT, NULL::INT, 0;
        RETURN;
    END IF;

    -- Lock per (doctor, date, shift) to prevent race-condition overflow
    PERFORM pg_advisory_xact_lock(hashtext(p_doctor_id::TEXT || '|' || p_date::TEXT || '|' || p_shift_name));

    SELECT COUNT(*), COALESCE(MAX(token_number), 0)
    INTO v_used, v_next
    FROM appointments
    WHERE doctor_id = p_doctor_id
      AND appointment_date = p_date
      AND shift_name = p_shift_name
      AND status NOT IN ('cancelled', 'rescheduled');

    IF v_used >= v_max AND NOT p_is_emergency THEN
        RETURN QUERY SELECT FALSE, 'SHIFT_FULL', NULL::TEXT, NULL::INT, 0;
        RETURN;
    END IF;

    v_next := v_next + 1;
    v_code := v_clinic_code || '-' || TO_CHAR(p_date, 'YYMMDD') || '-' ||
              UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));
    v_slot_start := (p_date::timestamp + v_start) AT TIME ZONE 'Asia/Kolkata';
    v_slot_end := (p_date::timestamp + v_end) AT TIME ZONE 'Asia/Kolkata';

    INSERT INTO appointments (
        booking_code, clinic_id, patient_id, doctor_id, department_id,
        appointment_date, shift_name, slot_start, slot_end,
        status, token_number, source, is_emergency_triage
    ) VALUES (
        v_code, p_clinic_id, p_patient_id, p_doctor_id, v_dept_id,
        p_date, p_shift_name, v_slot_start, v_slot_end,
        'confirmed', v_next, p_source, p_is_emergency
    );

    RETURN QUERY SELECT TRUE, NULL::TEXT, v_code, v_next, GREATEST(v_max - (v_used + 1), 0);
END;
$$;

-- 3. ClinicOS CEO Company Health View — STRICTLY ZERO PATIENT PII
CREATE OR REPLACE VIEW v_company_hospital_health AS
SELECT
    c.id AS clinic_id,
    c.code AS clinic_slug,
    c.name AS hospital_name,
    c.city,
    c.state,
    c.active AS is_online,
    cc.whatsapp_phone_number_id IS NOT NULL AS whatsapp_connected,
    cc.voice_did_e164 IS NOT NULL AS voice_ai_connected,
    (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id AND d.active = TRUE) AS active_doctors_count,
    (SELECT COUNT(*) FROM doctor_shifts s WHERE s.clinic_id = c.id AND s.active = TRUE) AS active_shifts_count,
    (SELECT MAX(a.updated_at) FROM appointments a WHERE a.clinic_id = c.id) AS last_automation_heartbeat
FROM clinics c
LEFT JOIN clinic_channels cc ON cc.clinic_id = c.id;
