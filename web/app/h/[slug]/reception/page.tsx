"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface DoctorRow {
  id: string;
  name: string;
  room_floor: string;
  consultation_fee: number;
  departments?: { name?: string } | null;
}

interface ShiftRow {
  doctor_id: string;
  shift_name: "morning" | "evening";
  start_time: string;
  end_time: string;
  max_tokens: number;
}

interface ApptRow {
  id: string;
  booking_code: string;
  token_number: number;
  shift_name: "morning" | "evening";
  doctor_id: string;
  status: string;
  source: string;
  is_emergency_triage: boolean;
  patients?: { full_name?: string; phone_e164?: string } | null;
}

export default function HospitalReceptionLive() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [clinicName, setClinicName] = useState("");
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [appointments, setAppointments] = useState<ApptRow[]>([]);
  const [shift, setShift] = useState<"morning" | "evening">("morning");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("+91");
  const [walkInDocId, setWalkInDocId] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/hospitals/${slug}/appointments`, { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load hospital");
      setClinicName(data.clinic.name);
      setDoctors(data.doctors ?? []);
      setShifts(data.shifts ?? []);
      setAppointments(data.appointments ?? []);
      if (!walkInDocId && data.doctors?.[0]?.id) setWalkInDocId(data.doctors[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Database error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [slug]);

  async function addWalkIn(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch(`/api/hospitals/${slug}/walk-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patient_name: walkInName,
        phone_e164: walkInPhone,
        doctor_id: walkInDocId || doctors[0]?.id,
        shift_name: shift,
        is_emergency: isEmergency,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Booking failed");
      return;
    }
    setWalkInName("");
    setWalkInPhone("+91");
    setIsEmergency(false);
    setNotice(`Token #${data.booking.token_number} created (${data.booking.booking_code})`);
    await loadData();
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/appointments/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Update failed");
      return;
    }
    await loadData();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">Live Reception Dashboard</div>
            <h1 className="text-lg font-bold">{clinicName || slug}</h1>
          </div>
          <div className="flex items-center gap-2">
            {(["morning", "evening"] as const).map((s) => (
              <button key={s} onClick={() => setShift(s)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${shift === s ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                {s === "morning" ? "Morning (10–2)" : "Evening (5–10)"}
              </button>
            ))}
            <button onClick={loadData} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium">Refresh</button>
            <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/login"); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">Sign out</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-6 py-6">
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">{error}</div>}
        {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-700">{notice}</div>}

        <form onSubmit={addWalkIn} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-6">
          <input required value={walkInName} onChange={(e) => setWalkInName(e.target.value)} placeholder="Walk-In Patient Name *" className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
          <input required value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} placeholder="+91..." className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <select value={walkInDocId} onChange={(e) => setWalkInDocId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <label className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 text-xs font-semibold text-rose-700">
            <input type="checkbox" checked={isEmergency} onChange={(e) => setIsEmergency(e.target.checked)} /> Emergency
          </label>
          <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white">+ Issue Token</button>
        </form>

        {loading && appointments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">Loading live queue...</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {doctors.map((doc) => {
              const s = shifts.find((x) => x.doctor_id === doc.id && x.shift_name === shift);
              const maxTokens = s?.max_tokens ?? 25;
              const list = appointments.filter((a) => a.doctor_id === doc.id && a.shift_name === shift);
              const used = list.filter((a) => a.status !== "cancelled").length;
              return (
                <section key={doc.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-medium text-indigo-600">{doc.departments?.name} · {doc.room_floor}</div>
                      <h2 className="text-base font-bold">{doc.name}</h2>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-extrabold">{used}/{maxTokens}</div>
                      <div className="text-[10px] uppercase text-slate-400">Tokens</div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    {list.length === 0 ? (
                      <div className="rounded bg-slate-50 p-4 text-center text-xs text-slate-400">No bookings in this shift yet.</div>
                    ) : (
                      list.map((a) => (
                        <div key={a.id} className={`rounded-lg border p-3 ${a.is_emergency_triage ? "border-rose-300 bg-rose-50/50" : "border-slate-200"}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold">#{a.token_number} {a.patients?.full_name || "Patient"}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase">{a.status.replace("_", " ")}</span>
                          </div>
                          <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                            <span>{a.patients?.phone_e164} · {a.source}</span>
                            <Link href={`/t/${a.booking_code}`} className="text-indigo-600 hover:underline">Live Queue ↗</Link>
                          </div>
                          <div className="mt-2 flex gap-1.5">
                            {a.status === "confirmed" && <button onClick={() => updateStatus(a.id, "checked_in")} className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white">Check In</button>}
                            {(a.status === "confirmed" || a.status === "checked_in") && <button onClick={() => updateStatus(a.id, "in_consultation")} className="rounded bg-purple-600 px-2.5 py-1 text-[11px] font-semibold text-white">Send In</button>}
                            {a.status !== "completed" && a.status !== "cancelled" && <button onClick={() => updateStatus(a.id, "no_show")} className="rounded border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600">No-Show</button>}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
