"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface ApptRow {
  id: string;
  booking_code: string;
  token_number: number;
  shift_name: "morning" | "evening";
  status: string;
  is_emergency_triage: boolean;
  clinical_note: string | null;
  doctor_followup_date: string | null;
}

export default function DoctorDashboardLive() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [clinicName, setClinicName] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [appointments, setAppointments] = useState<ApptRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [note, setNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setError(null);
    try {
      const res = await fetch(`/api/hospitals/${slug}/appointments`, { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setClinicName(data.clinic.name);
      const doc = data.doctors?.[0];
      if (doc) {
        setDoctorName(doc.name);
        const list = (data.appointments ?? []).filter((a: { doctor_id: string }) => a.doctor_id === doc.id);
        setAppointments(list);
        if (!selectedId && list[0]?.id) setSelectedId(list[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Database error");
    }
  }

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [slug]);

  const selected = appointments.find((a) => a.id === selectedId) ?? appointments[0];
  const completedCount = appointments.filter((a) => a.status === "completed").length;
  const waitingCount = appointments.filter((a) => a.status === "confirmed" || a.status === "checked_in" || a.status === "in_consultation").length;

  async function completeVisit() {
    if (!selected) return;
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/appointments/${selected.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "completed",
        clinical_note: note,
        doctor_followup_date: followUpDate || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to complete visit");
      return;
    }
    setNote("");
    setFollowUpDate("");
    setNotice(`Token #${selected.token_number} saved as completed in PostgreSQL.`);
    await loadData();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-purple-600">Live Doctor Dashboard</div>
            <h1 className="text-lg font-bold">{doctorName || "Doctor"} · {clinicName || slug}</h1>
          </div>
          <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/login"); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">Sign out</button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-6 py-6">
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">{error}</div>}
        {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-700">{notice}</div>}

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Total Today</div><div className="text-2xl font-bold">{appointments.length}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Completed</div><div className="text-2xl font-bold text-emerald-600">{completedCount}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Waiting</div><div className="text-2xl font-bold text-amber-600">{waitingCount}</div></div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <section className="space-y-2 lg:col-span-5">
            {appointments.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">No tokens queued yet today.</div>
            ) : (
              appointments.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`w-full rounded-xl border p-4 text-left ${selected?.id === a.id ? "border-purple-600 bg-purple-50/40" : "border-slate-200 bg-white"}`}
                >
                  <div className="flex justify-between">
                    <span className="font-bold">Token #{a.token_number} ({a.shift_name})</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase">{a.status.replace("_", " ")}</span>
                  </div>
                  {a.is_emergency_triage && <div className="mt-1 text-xs font-bold text-rose-600">● Emergency Flag</div>}
                </button>
              ))
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            {selected ? (
              <div className="space-y-4">
                <h2 className="text-xl font-bold">Token #{selected.token_number} <span className="font-mono text-xs text-slate-400">({selected.booking_code})</span></h2>
                <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Clinical note / prescription summary..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Doctor Follow-Up Date</label>
                  <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <button onClick={completeVisit} className="w-full rounded-lg bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700">
                  Save & Mark Visit Completed
                </button>
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-slate-400">No active token selected.</div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
