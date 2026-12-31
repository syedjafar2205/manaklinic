-- ============================================================================
-- ManaKlinic Migration 04: Public Demo Requests + Staff Auth Index
-- ============================================================================

CREATE TABLE IF NOT EXISTS demo_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_name TEXT NOT NULL,
    hospital_name TEXT NOT NULL,
    phone_e164 TEXT NOT NULL CHECK (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
    city TEXT NOT NULL,
    doctor_count TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'scheduled', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_demo_requests_created ON demo_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_users_auth_uid ON staff_users(auth_uid) WHERE active = TRUE;

-- Lock demo_requests to server/super_admin only (never public read)
ALTER TABLE demo_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_demo_requests_superadmin ON demo_requests;
CREATE POLICY rls_demo_requests_superadmin ON demo_requests
    USING (
        EXISTS (
            SELECT 1 FROM staff_users su
            WHERE su.auth_uid = auth.uid()
              AND su.active = TRUE
              AND su.role = 'super_admin'
        )
    );
