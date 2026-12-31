import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";
import {
  SESSION_COOKIE_NAME,
  StaffRole,
  StaffSession,
  canAccessClinic,
  canAccessCompanyHealth,
} from "@/lib/guards";

export async function getSessionFromRequest(req: NextRequest): Promise<StaffSession | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const db = getSupabaseServer();
  const { data: userData, error: userErr } = await db.auth.getUser(token);
  if (userErr || !userData?.user) return null;

  const { data: staff, error: staffErr } = await db
    .from("staff_users")
    .select("id, clinic_id, role, full_name, email, doctor_id, active")
    .eq("auth_uid", userData.user.id)
    .eq("active", true)
    .maybeSingle();

  if (staffErr || !staff) return null;

  let clinicCode: string | null = null;
  if (staff.clinic_id) {
    const { data: clinicRow } = await db
      .from("clinics")
      .select("code")
      .eq("id", staff.clinic_id)
      .maybeSingle();
    clinicCode = clinicRow?.code ?? null;
  }

  return {
    authUid: userData.user.id,
    staffId: staff.id,
    email: staff.email,
    fullName: staff.full_name,
    role: staff.role as StaffRole,
    clinicId: staff.clinic_id ?? null,
    clinicCode,
    doctorId: staff.doctor_id ?? null,
  };
}

export function unauthorizedResponse(message = "Please sign in to continue.") {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbiddenResponse(message = "You do not have access to this hospital.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export async function requireSuperAdmin(req: NextRequest): Promise<StaffSession | NextResponse> {
  const session = await getSessionFromRequest(req);
  if (!session) return unauthorizedResponse();
  if (!canAccessCompanyHealth(session)) {
    return forbiddenResponse("Only ManaKlinic company admins can access system health.");
  }
  return session;
}

export async function requireClinicStaff(
  req: NextRequest,
  targetClinicId: string
): Promise<StaffSession | NextResponse> {
  const session = await getSessionFromRequest(req);
  if (!session) return unauthorizedResponse();
  if (!canAccessClinic(session, targetClinicId)) {
    return forbiddenResponse(
      session.role === "super_admin"
        ? "Company admins cannot view hospital patient data."
        : "You do not have access to this hospital."
    );
  }
  return session;
}
