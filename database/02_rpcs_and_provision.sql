-- ============================================================================
-- ClinicOS Platform v2 — Atomic RPCs
-- 1. get_available_slots(p_doctor_id, p_date, p_is_walk_in)
-- 2. book_appointment_atomic(...)
-- 3. get_public_queue_status(p_booking_code)  <-- ZERO-PII LIVE QUEUE LINK
-- 4. provision_new_clinic(p_payload JSONB)    <-- 1-CLICK HOSPITAL CREATOR
-- ============================================================================

CREATE OR REPLACE FUNCTION get_available_slots(
    p_doctor_id UUID,
    p_date DATE,
    p_is_walk_in BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
    slot_start TIMESTAMPTZ,
    slot_end TIMESTAMPTZ,
    slot_label_ist TEXT,
    period TEXT
)
LANGUAGE plpgsql STABLE AS $$
DECLARE
    v_dow SMALLINT := EXTRACT(DOW FROM p_date)::SMALLINT;
    v_lead_mins INT;
    v_tz TEXT := 'Asia/Kolkata';
    v_cutoff TIMESTAMPTZ;
BEGIN
    SELECT c.min_booking_lead_minutes, c.timezone INTO v_lead_mins, v_tz
    FROM doctors d JOIN clinics c ON c.id = d.clinic_id
    WHERE d.id = p_doctor_id AND d.active = TRUE;

    IF NOT FOUND THEN RETURN; END IF;
    v_cutoff := CASE WHEN p_is_walk_in THEN NOW() - INTERVAL '5 minutes' ELSE NOW() + make_interval(mins => v_lead_mins) END;

    IF EXISTS (
        SELECT 1 FROM doctor_leaves_and_overrides l
        WHERE l.doctor_id = p_doctor_id AND l.leave_date = p_date AND l.start_time IS NULL AND l.end_time IS NULL
    ) THEN RETURN; END IF;

    RETURN QUERY
    WITH raw_slots AS (
        SELECT
            ((p_date::timestamp + gs)::timestamp AT TIME ZONE v_tz) AS s_start,
            ((p_date::timestamp + gs + make_interval(mins => ds.slot_duration_minutes))::timestamp AT TIME ZONE v_tz) AS s_end,
            gs::time AS s_time,
            (gs + make_interval(mins => ds.slot_duration_minutes))::time AS e_time
        FROM doctor_schedules ds
        CROSS JOIN LATERAL generate_series(
            ds.start_time::interval,
            ds.end_time::interval - make_interval(mins => ds.slot_duration_minutes),
            make_interval(mins => ds.slot_duration_minutes)
        ) AS gs
        WHERE ds.doctor_id = p_doctor_id AND ds.day_of_week = v_dow AND ds.active = TRUE
          AND (ds.break_start IS NULL OR NOT (gs::time < ds.break_end AND (gs + make_interval(mins => ds.slot_duration_minutes))::time > ds.break_start))
    )
    SELECT rs.s_start, rs.s_end, TO_CHAR(rs.s_start AT TIME ZONE v_tz, 'FMHH12:MI AM'),
           CASE WHEN EXTRACT(HOUR FROM (rs.s_start AT TIME ZONE v_tz)) < 12 THEN 'morning'
                WHEN EXTRACT(HOUR FROM (rs.s_start AT TIME ZONE v_tz)) < 17 THEN 'afternoon'
                ELSE 'evening' END
    FROM raw_slots rs
    WHERE rs.s_start >= v_cutoff
      AND NOT EXISTS (
          SELECT 1 FROM doctor_leaves_and_overrides l
          WHERE l.doctor_id = p_doctor_id AND l.leave_date = p_date AND l.start_time IS NOT NULL
            AND rs.s_time < l.end_time AND rs.e_time > l.start_time
      )
      AND NOT EXISTS (
          SELECT 1 FROM appointments a
          WHERE a.doctor_id = p_doctor_id AND a.slot_start = rs.s_start
            AND a.status NOT IN ('cancelled', 'rescheduled', 'no_show')
            AND (a.status <> 'pending_payment' OR a.hold_expires_at IS NULL OR a.hold_expires_at > NOW())
      )
    ORDER BY rs.s_start;
END;
$$;

CREATE OR REPLACE FUNCTION book_appointment_atomic(
    p_patient_id UUID,
    p_doctor_id UUID,
    p_slot_start TIMESTAMPTZ,
    p_source booking_source DEFAULT 'whatsapp',
    p_require_payment BOOLEAN DEFAULT FALSE,
    p_notes TEXT DEFAULT NULL,
    p_actor_id TEXT DEFAULT 'system:n8n'
)
RETURNS TABLE (
    success BOOLEAN,
    error_code TEXT,
    appointment_id UUID,
    booking_code TEXT,
    token_number INT,
    slot_start TIMESTAMPTZ,
    fee_amount NUMERIC,
    status appointment_status
)
LANGUAGE plpgsql AS $$
DECLARE
    v_clinic_id UUID; v_dept_id UUID; v_clinic_code TEXT; v_tz TEXT;
    v_fee NUMERIC(10, 2); v_deposit NUMERIC(10, 2); v_lead_mins INT;
    v_appt_date DATE; v_dow SMALLINT; v_duration INT; v_slot_end TIMESTAMPTZ;
    v_next_token INT; v_booking_code TEXT; v_new_id UUID;
    v_status appointment_status; v_payment_status payment_status_enum;
    v_hold_expires TIMESTAMPTZ := NULL;
BEGIN
    SELECT d.clinic_id, d.department_id, c.code, c.timezone,
           d.consultation_fee, d.advance_deposit_amount, c.min_booking_lead_minutes
    INTO v_clinic_id, v_dept_id, v_clinic_code, v_tz, v_fee, v_deposit, v_lead_mins
    FROM doctors d JOIN clinics c ON c.id = d.clinic_id
    WHERE d.id = p_doctor_id AND d.active = TRUE AND c.active = TRUE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'DOCTOR_NOT_FOUND', NULL::UUID, NULL::TEXT, NULL::INT, NULL::TIMESTAMPTZ, NULL::NUMERIC, NULL::appointment_status;
        RETURN;
    END IF;

    v_appt_date := (p_slot_start AT TIME ZONE v_tz)::DATE;
    v_dow := EXTRACT(DOW FROM v_appt_date)::SMALLINT;

    SELECT ds.slot_duration_minutes INTO v_duration
    FROM doctor_schedules ds
    WHERE ds.doctor_id = p_doctor_id AND ds.day_of_week = v_dow AND ds.active = TRUE
    LIMIT 1;

    IF v_duration IS NULL THEN v_duration := 15; END IF;
    v_slot_end := p_slot_start + make_interval(mins => v_duration);

    -- Guard 1: Enforce clinic minimum booking lead time (walk-ins exempt)
    IF p_source <> 'walk_in' AND p_slot_start < NOW() + make_interval(mins => v_lead_mins) THEN
        RETURN QUERY SELECT FALSE, 'SLOT_TOO_SOON', NULL::UUID, NULL::TEXT, NULL::INT, NULL::TIMESTAMPTZ, NULL::NUMERIC, NULL::appointment_status;
        RETURN;
    END IF;

    -- Guard 2: Reject bookings overlapping full-day or partial-day doctor leave
    IF EXISTS (
        SELECT 1 FROM doctor_leaves_and_overrides l
        WHERE l.doctor_id = p_doctor_id AND l.leave_date = v_appt_date
          AND (
              (l.start_time IS NULL AND l.end_time IS NULL)
              OR ((p_slot_start AT TIME ZONE v_tz)::TIME < l.end_time AND (v_slot_end AT TIME ZONE v_tz)::TIME > l.start_time)
          )
    ) THEN
        RETURN QUERY SELECT FALSE, 'DOCTOR_ON_LEAVE', NULL::UUID, NULL::TEXT, NULL::INT, NULL::TIMESTAMPTZ, NULL::NUMERIC, NULL::appointment_status;
        RETURN;
    END IF;

    PERFORM pg_advisory_xact_lock(hashtext(p_doctor_id::TEXT || '|' || p_slot_start::TEXT));
    PERFORM pg_advisory_xact_lock(hashtext(p_doctor_id::TEXT || '|' || v_appt_date::TEXT));

    -- Guard 3: Auto-release expired pending_payment holds on this slot
    UPDATE appointments
    SET status = 'cancelled', cancelled_at = NOW(), cancellation_reason = 'payment_hold_expired'
    WHERE doctor_id = p_doctor_id AND slot_start = p_slot_start
      AND status = 'pending_payment' AND hold_expires_at IS NOT NULL AND hold_expires_at <= NOW();

    IF EXISTS (
        SELECT 1 FROM appointments
        WHERE doctor_id = p_doctor_id AND slot_start = p_slot_start
          AND status NOT IN ('cancelled', 'rescheduled', 'no_show')
    ) THEN
        RETURN QUERY SELECT FALSE, 'SLOT_ALREADY_TAKEN', NULL::UUID, NULL::TEXT, NULL::INT, NULL::TIMESTAMPTZ, NULL::NUMERIC, NULL::appointment_status;
        RETURN;
    END IF;

    SELECT COALESCE(MAX(a.token_number), 0) + 1 INTO v_next_token
    FROM appointments a
    WHERE a.doctor_id = p_doctor_id AND a.appointment_date = v_appt_date
      AND a.status NOT IN ('cancelled', 'rescheduled');

    v_booking_code := v_clinic_code || '-' || TO_CHAR(v_appt_date, 'YYMMDD') || '-' ||
                      UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));

    v_status := CASE WHEN p_require_payment THEN 'pending_payment'::appointment_status ELSE 'confirmed'::appointment_status END;
    v_payment_status := CASE WHEN p_require_payment THEN 'pending'::payment_status_enum ELSE 'not_required'::payment_status_enum END;
    IF p_require_payment THEN
        v_hold_expires := NOW() + INTERVAL '10 minutes';
        v_fee := CASE WHEN v_deposit > 0 THEN v_deposit ELSE v_fee END;
    END IF;

    INSERT INTO appointments (
        booking_code, clinic_id, patient_id, doctor_id, department_id,
        appointment_date, slot_start, slot_end, status, token_number,
        source, fee_amount, payment_status, hold_expires_at, notes
    ) VALUES (
        v_booking_code, v_clinic_id, p_patient_id, p_doctor_id, v_dept_id,
        v_appt_date, p_slot_start, v_slot_end, v_status, v_next_token,
        p_source, v_fee, v_payment_status, v_hold_expires, p_notes
    ) RETURNING id INTO v_new_id;

    INSERT INTO audit_logs (clinic_id, actor_id, action, entity_type, entity_id, new_data)
    VALUES (v_clinic_id, p_actor_id, 'appointment.created', 'appointment', v_new_id::TEXT,
            jsonb_build_object('booking_code', v_booking_code, 'token', v_next_token, 'source', p_source));

    RETURN QUERY SELECT TRUE, NULL::TEXT, v_new_id, v_booking_code, v_next_token, p_slot_start, v_fee, v_status;
END;
$$;

-- Zero-PII Public Live Queue Lookup (returns NO patient names/phones of anyone else)
CREATE OR REPLACE FUNCTION get_public_queue_status(p_booking_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_appt RECORD;
    v_current_token INT;
    v_people_ahead INT;
    v_est_wait_mins INT;
BEGIN
    SELECT a.booking_code, a.token_number, a.status, a.appointment_date, a.slot_start,
           a.doctor_id, a.fee_amount, a.payment_status,
           c.name AS clinic_name, c.city, c.reception_phone_e164,
           d.name AS doctor_name, d.room_floor, d.avg_consult_minutes,
           dept.name AS department_name
    INTO v_appt
    FROM appointments a
    JOIN clinics c ON c.id = a.clinic_id
    JOIN doctors d ON d.id = a.doctor_id
    JOIN departments dept ON dept.id = a.department_id
    WHERE UPPER(a.booking_code) = UPPER(p_booking_code)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('found', FALSE);
    END IF;

    SELECT COALESCE(MAX(token_number), 0) INTO v_current_token
    FROM appointments
    WHERE doctor_id = v_appt.doctor_id
      AND appointment_date = v_appt.appointment_date
      AND status IN ('in_consultation', 'completed');

    SELECT COUNT(*) INTO v_people_ahead
    FROM appointments
    WHERE doctor_id = v_appt.doctor_id
      AND appointment_date = v_appt.appointment_date
      AND token_number < v_appt.token_number
      AND status IN ('confirmed', 'checked_in', 'in_consultation');

    v_est_wait_mins := v_people_ahead * COALESCE(v_appt.avg_consult_minutes, 12);

    RETURN jsonb_build_object(
        'found', TRUE,
        'booking_code', v_appt.booking_code,
        'clinic_name', v_appt.clinic_name,
        'city', v_appt.city,
        'reception_phone', v_appt.reception_phone_e164,
        'doctor_name', v_appt.doctor_name,
        'department', v_appt.department_name,
        'room', v_appt.room_floor,
        'token_number', v_appt.token_number,
        'current_serving_token', v_current_token,
        'people_ahead', v_people_ahead,
        'estimated_wait_minutes', v_est_wait_mins,
        'estimated_arrival_ist', TO_CHAR((NOW() + make_interval(mins => v_est_wait_mins)) AT TIME ZONE 'Asia/Kolkata', 'FMHH12:MI AM'),
        'slot_label_ist', TO_CHAR(v_appt.slot_start AT TIME ZONE 'Asia/Kolkata', 'FMHH12:MI AM'),
        'status', v_appt.status,
        'fee_amount', v_appt.fee_amount,
        'payment_status', v_appt.payment_status
    );
END;
$$;

-- 1-Click Hospital Provisioning RPC
CREATE OR REPLACE FUNCTION provision_new_clinic(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql AS $$
DECLARE
    v_clinic_id UUID; v_dept JSONB; v_dept_id UUID; v_doc JSONB; v_doc_id UUID;
    v_day INT; v_depts INT := 0; v_docs INT := 0;
BEGIN
    INSERT INTO clinics (
        code, name, preset_type, city, state,
        reception_phone_e164, emergency_phone_e164, payment_mode
    ) VALUES (
        UPPER(p_payload->>'code'),
        p_payload->>'name',
        COALESCE(p_payload->>'preset_type', 'multispecialty'),
        COALESCE(p_payload->>'city', 'Hyderabad'),
        COALESCE(p_payload->>'state', 'Telangana'),
        p_payload->>'reception_phone_e164',
        COALESCE(p_payload->>'emergency_phone_e164', p_payload->>'reception_phone_e164'),
        COALESCE(p_payload->>'payment_mode', 'pay_at_clinic')
    ) RETURNING id INTO v_clinic_id;

    INSERT INTO clinic_channels (clinic_id, whatsapp_phone_number_id, voice_did_e164, display_phone_e164)
    VALUES (
        v_clinic_id,
        NULLIF(p_payload->>'whatsapp_phone_number_id', ''),
        NULLIF(p_payload->>'voice_did_e164', ''),
        p_payload->>'reception_phone_e164'
    );

    FOR v_dept IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'departments', '[]'::jsonb)) LOOP
        INSERT INTO departments (clinic_id, name, slug, default_slot_minutes, display_order)
        VALUES (
            v_clinic_id, v_dept->>'name',
            LOWER(REGEXP_REPLACE(v_dept->>'name', '[^a-zA-Z0-9]+', '_', 'g')),
            COALESCE((v_dept->>'slot_minutes')::INT, 15), v_depts + 1
        ) RETURNING id INTO v_dept_id;
        v_depts := v_depts + 1;

        FOR v_doc IN SELECT * FROM jsonb_array_elements(COALESCE(v_dept->'doctors', '[]'::jsonb)) LOOP
            INSERT INTO doctors (clinic_id, department_id, name, qualification, consultation_fee, room_floor)
            VALUES (
                v_clinic_id, v_dept_id, v_doc->>'name',
                COALESCE(v_doc->>'qualification', 'MBBS'),
                COALESCE((v_doc->>'fee')::NUMERIC, 500),
                COALESCE(v_doc->>'room_floor', 'Room 101')
            ) RETURNING id INTO v_doc_id;
            v_docs := v_docs + 1;

            FOR v_day IN 1..6 LOOP
                INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, break_start, break_end, slot_duration_minutes)
                VALUES (v_doc_id, v_day, '10:00', '18:00', '13:00', '14:00', COALESCE((v_dept->>'slot_minutes')::INT, 15));
            END LOOP;
        END LOOP;
    END LOOP;

    IF COALESCE(p_payload->>'admin_email', '') <> '' THEN
        INSERT INTO staff_users (clinic_id, role, full_name, email)
        VALUES (v_clinic_id, 'admin', COALESCE(p_payload->>'admin_name', 'Clinic Admin'), LOWER(p_payload->>'admin_email'));
    END IF;

    INSERT INTO audit_logs (clinic_id, actor_id, action, entity_type, entity_id, new_data)
    VALUES (v_clinic_id, 'superadmin', 'clinic.provisioned', 'clinic', v_clinic_id::TEXT,
            jsonb_build_object('code', UPPER(p_payload->>'code'), 'depts', v_depts, 'docs', v_docs));

    RETURN jsonb_build_object('success', TRUE, 'clinic_id', v_clinic_id, 'code', UPPER(p_payload->>'code'), 'departments_created', v_depts, 'doctors_created', v_docs);
END;
$$;
