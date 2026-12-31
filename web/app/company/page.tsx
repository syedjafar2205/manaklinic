"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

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

// ManaKlinic Company (CEO) Control Plane — Authenticated, Health-Only, Zero Patient PII
export default function CompanyControlPlane() {
  const router = useRouter();
  const [records, setRecords] = useState<HospitalHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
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
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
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
      setNotice("Hospital provisioned. Copy the invite links below for that hospital's staff.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Provision failed");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(h: HospitalHealth) {
    setError(null);
    const res = await fetch(`/api/company/hospitals/${h.clinic_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !h.is_online }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update hospital status.");
      return;
    }
    setNotice(`${h.hospital_name} is now ${!h.is_online ? "active" : "paused"}.`);
    await loadHealth();
  }

  async function copyLink(path: string, label: string) {
    const full = `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(full);
    setNotice(`Copied ${label} link: ${full}`);
    setTimeout(() => setNotice(null), 4000);
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[#f5f7f5] text-[#111c1a]">
      <header className="border-b border-[#d4ddd8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <h1 className="text-base font-semibold">ManaKlinic — Company Health</h1>
            <p className="text-xs text-[#4b5d58]">System status only · Zero patient data shown here</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={loadHealth} className="mk-btn-secondary px-3.5 py-2 text-xs">
              Refresh
            </button>
            <button onClick={() => setShowAdd((v) => !v)} className="mk-btn-primary px-4 py-2 text-xs">
              Add hospital
            </button>
            <button onClick={signOut} className="mk-btn-secondary px-3.5 py-2 text-xs">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-6 py-6">
        {error && (
          <div role="alert" className="rounded-xl border border-[#9e2a22]/30 bg-[#faecea] p-4 text-xs text-[#9e2a22]">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-[#0d5c4e]/30 bg-[#e6ede9] p-4 text-xs text-[#0d5c4e]">
            {notice}
          </div>
        )}

        {showAdd && (
          <form onSubmit={handleProvision} className="grid gap-3 rounded-2xl border border-[#d4ddd8] bg-white p-5 sm:grid-cols-6">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Hospital name *" className="rounded-xl border border-[#d4ddd8] px-3 py-2 text-sm sm:col-span-2" />
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Short code *" className="rounded-xl border border-[#d4ddd8] px-3 py-2 text-sm uppercase" />
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City *" className="rounded-xl border border-[#d4ddd8] px-3 py-2 text-sm" />
            <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State *" className="rounded-xl border border-[#d4ddd8] px-3 py-2 text-sm" />
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91..." className="rounded-xl border border-[#d4ddd8] px-3 py-2 text-sm" />
            <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Hospital admin email (optional)" className="rounded-xl border border-[#d4ddd8] px-3 py-2 text-sm sm:col-span-4" />
            <button type="submit" disabled={creating} className="mk-btn-primary py-2 text-xs disabled:opacity-50 sm:col-span-2">
              {creating ? "Creating..." : "Create hospital"}
            </button>
          </form>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#d4ddd8] bg-white p-10 text-center text-sm text-[#4b5d58]">
            Loading hospital health...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border border-[#d4ddd8] bg-white p-10 text-center text-sm text-[#4b5d58]">
            No hospitals yet. Click <strong>Add hospital</strong> to create the first isolated instance.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-2.5 lg:col-span-5">
              {records.map((h) => (
                <button
                  key={h.clinic_id}
                  onClick={() => setSelectedSlug(h.clinic_slug)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selected?.clinic_slug === h.clinic_slug
                      ? "border-[#0d5c4e] bg-white"
                      : "border-[#d4ddd8] bg-white/60 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{h.hospital_name}</span>
                    <span className={`text-xs font-medium ${h.is_online ? "text-[#0d5c4e]" : "text-[#9e2a22]"}`}>
                      {h.is_online ? "Active" : "Paused"}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#4b5d58]">
                    {h.city}, {h.state} · {h.active_doctors_count} doctor(s) · {h.active_shifts_count} shift(s)
                  </div>
                </button>
              ))}
            </section>

            {selected && (
              <section className="rounded-2xl border border-[#d4ddd8] bg-white p-6 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#4b5d58]">Code: {selected.clinic_slug}</div>
                    <h2 className="mt-0.5 text-xl font-semibold">{selected.hospital_name}</h2>
                    <p className="text-xs text-[#4b5d58]">
                      Last heartbeat:{" "}
                      {selected.last_automation_heartbeat
                        ? new Date(selected.last_automation_heartbeat).toLocaleString("en-IN")
                        : "No bookings yet"}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleActive(selected)}
                    className="mk-btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    {selected.is_online ? "Pause hospital" : "Resume hospital"}
                  </button>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {[
                    ["AI phone line", selected.voice_ai_connected],
                    ["WhatsApp Cloud API", selected.whatsapp_connected],
                    ["Shift scheduler", selected.active_shifts_count > 0],
                  ].map(([label, ok]) => (
                    <div key={String(label)} className="rounded-xl bg-[#f5f7f5] p-3.5">
                      <div className="text-xs text-[#4b5d58]">{label}</div>
                      <div className={`mt-1 text-sm font-semibold ${ok ? "text-[#0d5c4e]" : "text-[#4b5d58]"}`}>
                        {ok ? "Connected" : "Pending setup"}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 border-t border-[#e6ede9] pt-5">
                  <p className="text-xs text-[#4b5d58]">
                    For privacy, company admins cannot open hospital patient queues directly. Copy
                    the login links below and share them with the hospital’s own staff.
                  </p>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => copyLink(`/h/${selected.clinic_slug.toLowerCase()}/reception`, "reception")}
                      className="mk-btn-secondary px-3 py-2.5 text-xs"
                    >
                      Copy reception URL
                    </button>
                    <button
                      type="button"
                      onClick={() => copyLink(`/h/${selected.clinic_slug.toLowerCase()}/doctor`, "doctor")}
                      className="mk-btn-secondary px-3 py-2.5 text-xs"
                    >
                      Copy doctor URL
                    </button>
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
