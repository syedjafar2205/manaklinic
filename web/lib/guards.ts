export type StaffRole = "super_admin" | "admin" | "receptionist" | "doctor";

export interface StaffSession {
  authUid: string;
  staffId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  clinicId: string | null;
  clinicCode: string | null;
  doctorId: string | null;
}

export const SESSION_COOKIE_NAME = "mk_access_token";

export const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["checked_in", "in_consultation", "no_show", "cancelled"],
  checked_in: ["in_consultation", "no_show", "cancelled"],
  in_consultation: ["completed", "cancelled"],
  completed: [],
  no_show: ["checked_in"],
  cancelled: [],
  rescheduled: [],
};

export function isValidE164(phone: string): boolean {
  return /^\+[1-9][0-9]{7,14}$/.test(phone.trim());
}

export function isAllowedTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return true;
  const next = ALLOWED_TRANSITIONS[fromStatus];
  return Array.isArray(next) && next.includes(toStatus);
}

export function canAccessCompanyHealth(session: StaffSession | null): boolean {
  return Boolean(session && session.role === "super_admin");
}

export function canAccessClinic(session: StaffSession | null, targetClinicId: string): boolean {
  if (!session) return false;
  if (session.role === "super_admin") return false; // CEO health-only view never enters hospital patient data
  return session.clinicId === targetClinicId;
}

export function canAccessDoctorView(
  session: StaffSession | null,
  targetClinicId: string,
  targetDoctorId: string
): boolean {
  if (!canAccessClinic(session, targetClinicId) || !session) return false;
  if (session.role === "admin") return true;
  if (session.role === "doctor") return session.doctorId === targetDoctorId;
  return false;
}

export function getHomePathForSession(session: StaffSession): string {
  if (session.role === "super_admin") return "/company";
  const slug = (session.clinicCode || "").toLowerCase();
  if (session.role === "doctor") return `/h/${slug}/doctor`;
  return `/h/${slug}/reception`;
}

export function assertNoPiiKeys(obj: Record<string, unknown>): void {
  const forbidden = ["patient_name", "full_name", "phone_e164", "phone", "clinical_note", "patients"];
  for (const key of forbidden) {
    if (key in obj) {
      throw new Error(`PII_KEY_FORBIDDEN:${key}`);
    }
  }
}
