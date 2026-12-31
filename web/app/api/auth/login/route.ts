import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase";
import { SESSION_COOKIE_NAME, StaffRole, getHomePathForSession } from "@/lib/guards";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json({ error: "Enter your password." }, { status: 400 });
    }

    // Use a separate client for signInWithPassword so the service_role header
    // on `db` is never overwritten by the signed-in user's JWT.
    const authClient = getSupabaseServer();
    const { data: authData, error: authErr } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (authErr || !authData.session || !authData.user) {
      return NextResponse.json(
        { error: "Email or password did not match. Try again or reset your password." },
        { status: 401 }
      );
    }

    const db = getSupabaseServer();
    const { data: staff, error: staffErr } = await db
      .from("staff_users")
      .select("id, clinic_id, role, full_name, email, doctor_id, active")
      .eq("auth_uid", authData.user.id)
      .eq("active", true)
      .maybeSingle();

    if (staffErr) {
      return NextResponse.json(
        { error: `Role lookup failed: ${staffErr.message}` },
        { status: 500 }
      );
    }
    if (!staff) {
      return NextResponse.json(
        { error: "This account is not assigned to an active hospital role. Contact your admin." },
        { status: 403 }
      );
    }

    let clinicCode: string | null = null;
    if (staff.clinic_id) {
      const { data: clinicRow } = await db
        .from("clinics")
        .select("code")
        .eq("id", staff.clinic_id)
        .maybeSingle();
      clinicCode = clinicRow?.code ?? null;
    }

    const redirectTo = getHomePathForSession({
      authUid: authData.user.id,
      staffId: staff.id,
      email: staff.email,
      fullName: staff.full_name,
      role: staff.role as StaffRole,
      clinicId: staff.clinic_id ?? null,
      clinicCode,
      doctorId: staff.doctor_id ?? null,
    });

    const res = NextResponse.json({
      success: true,
      role: staff.role,
      fullName: staff.full_name,
      redirectTo,
    });

    res.cookies.set(SESSION_COOKIE_NAME, authData.session.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: authData.session.expires_in || 3600,
    });

    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed. Please try again." },
      { status: 500 }
    );
  }
}
