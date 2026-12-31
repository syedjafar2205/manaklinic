"use client";

import React, { useState } from "react";

export function DemoRequestForm() {
  const [contactName, setContactName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [phone, setPhone] = useState("+91");
  const [city, setCity] = useState("");
  const [doctorCount, setDoctorCount] = useState("2–5 doctors");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSavedId(null);
    try {
      const res = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact_name: contactName,
          hospital_name: hospitalName,
          phone_e164: phone,
          city,
          doctor_count: doctorCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit your request.");
      setSavedId(data.id);
      setContactName("");
      setHospitalName("");
      setPhone("+91");
      setCity("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 rounded-3xl bg-white p-6 text-[#111c1a] sm:grid-cols-2">
      {error && (
        <div role="alert" className="rounded-xl border border-[#9e2a22]/30 bg-[#faecea] px-4 py-2.5 text-sm text-[#9e2a22] sm:col-span-2">
          {error}
        </div>
      )}
      {savedId && (
        <div className="rounded-xl border border-[#0d5c4e]/30 bg-[#e6ede9] px-4 py-2.5 text-sm text-[#0d5c4e] sm:col-span-2">
          Request saved (ref {savedId.slice(0, 8)}). We will contact you to schedule your hospital walkthrough.
        </div>
      )}

      <div>
        <label htmlFor="dr-name" className="mb-1 block text-xs font-medium text-[#4b5d58]">Your name</label>
        <input id="dr-name" required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Dr. Rajesh Mehta" className="w-full rounded-xl border border-[#d4ddd8] px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none" />
      </div>
      <div>
        <label htmlFor="dr-hosp" className="mb-1 block text-xs font-medium text-[#4b5d58]">Hospital name</label>
        <input id="dr-hosp" required value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} placeholder="Sri Sai Hospital" className="w-full rounded-xl border border-[#d4ddd8] px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none" />
      </div>
      <div>
        <label htmlFor="dr-phone" className="mb-1 block text-xs font-medium text-[#4b5d58]">Phone (+91)</label>
        <input id="dr-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" className="w-full rounded-xl border border-[#d4ddd8] px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none" />
      </div>
      <div>
        <label htmlFor="dr-city" className="mb-1 block text-xs font-medium text-[#4b5d58]">City or town</label>
        <input id="dr-city" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Nandyal" className="w-full rounded-xl border border-[#d4ddd8] px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none" />
      </div>
      <div>
        <label htmlFor="dr-size" className="mb-1 block text-xs font-medium text-[#4b5d58]">Doctors</label>
        <select id="dr-size" value={doctorCount} onChange={(e) => setDoctorCount(e.target.value)} className="w-full rounded-xl border border-[#d4ddd8] bg-white px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none">
          <option value="1 doctor">1 doctor</option>
          <option value="2–5 doctors">2–5 doctors</option>
          <option value="6+ doctors">6+ doctors</option>
        </select>
      </div>
      <div className="flex items-end">
        <button type="submit" disabled={loading} className="mk-btn-primary w-full py-2.5 text-sm disabled:opacity-60">
          {loading ? "Sending..." : "Request demo"}
        </button>
      </div>
    </form>
  );
}
