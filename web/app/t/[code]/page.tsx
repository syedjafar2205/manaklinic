"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";

interface QueueStatus {
  booking_code: string;
  clinic_name: string;
  doctor_name: string;
  department: string;
  room: string;
  token_number: number;
  current_serving_token: number;
  people_ahead: number;
  estimated_wait_minutes: number;
  estimated_arrival_ist: string;
  slot_label_ist: string;
  status: string;
}

// Live Zero-PII Patient Queue Page — fetches strictly from PostgreSQL RPC
export default function LivePatientQueuePage() {
  const params = useParams<{ code: string }>();
  const [data, setData] = useState<QueueStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadQueue() {
    try {
      const res = await fetch(`/api/queue/${params.code}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Booking not found");
      setData(json);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load queue");
    }
  }

  useEffect(() => {
    loadQueue();
    const timer = setInterval(loadQueue, 15000);
    return () => clearInterval(timer);
  }, [params.code]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        <div className="bg-emerald-600 p-5 text-white">
          <div className="text-[11px] font-semibold uppercase text-emerald-100">{data?.clinic_name || "ManaKlinic"}</div>
          <h1 className="mt-1 text-xl font-bold">Live Queue Tracker</h1>
          <div className="text-xs text-emerald-100">Booking ID: {params.code.toUpperCase()}</div>
        </div>

        <div className="space-y-4 p-5">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-700">{error}</div>
          ) : !data ? (
            <div className="p-6 text-center text-sm text-slate-400">Checking live queue...</div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-emerald-50 p-4">
                  <div className="text-[11px] font-medium text-emerald-700">Your Token</div>
                  <div className="mt-1 text-3xl font-extrabold text-emerald-900">#{data.token_number}</div>
                </div>
                <div className="rounded-xl bg-indigo-50 p-4">
                  <div className="text-[11px] font-medium text-indigo-700">Now Serving</div>
                  <div className="mt-1 text-3xl font-extrabold text-indigo-900">#{data.current_serving_token}</div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 text-sm">
                <div className="flex justify-between py-1"><span className="text-slate-500">Patients Ahead</span><span className="font-bold text-amber-600">{data.people_ahead}</span></div>
                <div className="flex justify-between py-1"><span className="text-slate-500">Est. Wait</span><span className="font-bold">~{data.estimated_wait_minutes} mins</span></div>
                <div className="flex justify-between py-1"><span className="text-slate-500">Reach By</span><span className="font-bold text-indigo-600">{data.estimated_arrival_ist} IST</span></div>
                <div className="mt-2 flex justify-between border-t border-slate-100 py-1 pt-2"><span className="text-slate-500">Doctor</span><span className="font-medium">{data.doctor_name}</span></div>
                <div className="flex justify-between py-1"><span className="text-slate-500">Room</span><span className="font-medium">{data.room}</span></div>
              </div>
              <p className="text-center text-[11px] text-slate-400">Auto-refreshes every 15s · Zero other patient PII shown.</p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
