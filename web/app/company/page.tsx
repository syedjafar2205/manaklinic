"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";

interface HospitalHealth {
  clinic_id: string;
  clinic_slug: string;
  hospital_name: string;
  city: string;
  state: string;
  is_online: boolean;
  whatsapp_connected: boolean;
  voice_ai_connected: boolean;
  active_doctors_count: number;
  active_shifts_count: number;
  last_automation_heartbeat: string | null;
}

// ClinicOS COMPANY (CEO) DASHBOARD — LIVE DATABASE ONLY, ZERO PATIENT PII
export default function ClinicOSCompanyDashboard() {
  const [records, setRecords] = useState<HospitalHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>("");

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Andhra Pradesh");
  const [phone, setPhone] = useState("+91");
  const [adminEmail, setAdminEmail] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadHealth() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/company/health", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load hospital health");
      setRecords(data.hospitals ?? []);
      if (!selectedSlug && data.hospitals?.[0]?.clinic_slug) {
        setSelectedSlug(data.hospitals[0].clinic_slug);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Database unavailable");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHealth();
  }, []);

  const selected = useMemo(
    () => records.find((r) => r.clinic_slug === selectedSlug) ?? records[0] ?? null,
    [records, selectedSlug]
  );

  async function handleProvision(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/company/hospitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          code,
          city,
          state: stateName,
          reception_phone_e164: phone,
          admin_email: adminEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Provision failed");
      setName("");
      setCode("");
      setCity("");
      setPhone("+91");
      setAdminEmail("");
      setShowAdd(false);
      await loadHealth();
      if (data.result?.code) setSelectedSlug(data.result.code);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Provision failed");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 font-bold text-slate-950">M</div>
            <div>
              <h1 className="text-base font-bold">ManaKlinic — Company Control Plane</h1>
              <p className="text-xs text-slate-400">Live Database · System Health Only · Zero Patient PII</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={loadHealth} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800">
              Refresh
            </button>
            <button onClick={() => setShowAdd((v) => !v)} className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400">
              + Add Hospital ({records.length})
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-4 text-xs text-rose-200">
            <strong>Live DB Error:</strong> {error}
          </div>
        )}

        {showAdd && (
          <form onSubmit={handleProvision} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-6">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Hospital Name *" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2" />
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE *" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-white" />
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City *" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State *" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91..." className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <button type="submit" disabled={creating} className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50 sm:col-span-2">
              {creating ? "Creating..." : "Create Live Hospital"}
            </button>
            <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Hospital Admin Email (optional)" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-4" />
          </form>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
            Loading live hospital health...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
            No hospitals provisioned in PostgreSQL yet. Click <strong>+ Add Hospital</strong> above to create your first live isolated hospital.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-2.5 lg:col-span-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Managed Hospitals ({records.length})
              </div>
              {records.map((h) => (
                <button
                  key={h.clinic_id}
                  onClick={() => setSelectedSlug(h.clinic_slug)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selected?.clinic_slug === h.clinic_slug
                      ? "border-emerald-500 bg-slate-900"
                      : "border-slate-800 bg-slate-900/40 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{h.hospital_name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${h.is_online ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                      {h.is_online ? "HEALTHY" : "OFFLINE"}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {h.city}, {h.state} · {h.active_doctors_count} doctors · {h.active_shifts_count} shifts
                  </div>
                </button>
              ))}
            </section>

            {selected && (
              <section className="rounded-xl border border-slate-800 bg-slate-900 p-6 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs text-emerald-400">/{selected.clinic_slug}</div>
                    <h2 className="mt-0.5 text-xl font-bold text-white">{selected.hospital_name}</h2>
                    <p className="text-xs text-slate-400">
                      Last heartbeat: {selected.last_automation_heartbeat ? new Date(selected.last_automation_heartbeat).toLocaleString("en-IN") : "No bookings yet"}
                    </p>
                  </div>
                  <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                    ZERO PII EXPOSED
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {[
                    ["AI Voice (Telugu + Hindi)", selected.voice_ai_connected],
                    ["WhatsApp Cloud API", selected.whatsapp_connected],
                    ["Shift Token Scheduler", selected.active_shifts_count > 0],
                  ].map(([label, ok]) => (
                    <div key={String(label)} className="rounded-lg border border-slate-800 bg-slate-950 p-3.5">
                      <div className="text-[11px] text-slate-400">{label}</div>
                      <div className={`mt-1 text-sm font-bold ${ok ? "text-emerald-400" : "text-amber-400"}`}>
                        {ok ? "● Connected" : "● Pending Setup"}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 border-t border-slate-800 pt-5">
                  <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Isolated Hospital Links
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Link href={`/h/${selected.clinic_slug}/reception`} className="rounded-lg bg-indigo-600 px-3 py-3 text-center text-xs font-bold text-white hover:bg-indigo-500">
                      Reception Dashboard ↗
                    </Link>
                    <Link href={`/h/${selected.clinic_slug}/doctor`} className="rounded-lg bg-purple-600 px-3 py-3 text-center text-xs font-bold text-white hover:bg-purple-500">
                      Doctor Dashboard ↗
                    </Link>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
