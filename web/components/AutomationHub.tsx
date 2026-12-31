"use client";

import React, { useState } from "react";
import { WORKFLOW_CATALOG, WA_TEMPLATES } from "@/lib/catalog";

function simulateVoiceAI(input: string) {
  const lower = input.toLowerCase();
  const isTeluguScript = /[\u0c00-\u0c7f]/.test(input);
  const romanTeluguHints = ["kavali", "repu", "cheyandi", "naku", "namaskaram", "gunde", "noppi", "ellundi"];
  const isTelugu = isTeluguScript || romanTeluguHints.some((w) => lower.includes(w));
  const isEmergency = /chest pain|heart attack|breathing|bleeding|unconscious|suicide|poison|gunde noppi|గుండె నొప్పి|ఊపిరి|రక్తస్రావం/.test(lower);

  if (isEmergency) {
    return {
      lang: isTelugu ? "Telugu (auto-detected)" : "English (auto-detected)",
      intent: "EMERGENCY (Pre-Filter Halted)",
      badge: "bg-rose-100 text-rose-800 border-rose-200",
      reply: isTelugu
        ? "ఇది అత్యవసర పరిస్థితి. దయచేసి వెంటనే 108 లేదా 112 కు కాల్ చేసి సమీపంలోని ఆసుపత్రి ఎమర్జెన్సీ వార్డుకు వెళ్లండి."
        : "This sounds like a medical emergency. Please call 108 or 112 immediately or visit the nearest emergency room.",
      action: "Booking halted · Emergency desk alerted",
    };
  }
  return {
    lang: isTelugu ? "Telugu (auto-detected)" : "English (auto-detected)",
    intent: lower.includes("fee") || lower.includes("address") ? "FAQ" : "BOOK_APPOINTMENT",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    reply: isTelugu
      ? "నమస్కారం! మీకు రేపు ఉదయం 10:15 AM స్లాట్ ఖాళీగా ఉంది. టోకెన్ #4 బుక్ చేయబడింది — లైవ్ క్యూ లింక్ మీ WhatsApp కు పంపబడింది. ఫీజు ఆసుపత్రిలో చెల్లించవచ్చు."
      : "Namaste! Tomorrow 10:15 AM slot is available. Token #4 is booked — your live queue tracking link has been sent to WhatsApp. Pay at clinic when you arrive.",
    action: "WF-02 booked · Token #4 · WhatsApp queue link sent",
  };
}

export function AutomationHub() {
  const [sample, setSample] = useState("repu doctor appointment kavali");
  const [result, setResult] = useState(() => simulateVoiceAI("repu doctor appointment kavali"));

  const quickPrompts = [
    "repu doctor appointment kavali",
    "నమస్కారం, నాకు రేపు డాక్టర్ అపాయింట్మెంట్ కావాలి",
    "I need a dental slot tomorrow morning",
    "నాకు గుండె నొప్పి వస్తోంది",
    "Severe chest pain right now",
  ];

  return (
    <div className="space-y-6">
      {/* Live AI Voice Simulator for CEO Demos */}
      <section className="rounded-xl border border-indigo-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold">Live Telugu / English AI Voice Simulator</h3>
            <p className="text-xs text-slate-500">Auto-detects caller language without asking preference — demo this directly to hospital owners.</p>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">Pipecat + Sarvam AI Ready</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {quickPrompts.map((p) => (
            <button
              key={p}
              onClick={() => {
                setSample(p);
                setResult(simulateVoiceAI(p));
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-indigo-300"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            placeholder="Type what a village patient speaks in Telugu or English..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            onClick={() => setResult(simulateVoiceAI(sample))}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Test AI Reply
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-slate-200 px-2 py-0.5 font-semibold text-slate-700">{result.lang}</span>
            <span className={`rounded border px-2 py-0.5 font-semibold ${result.badge}`}>{result.intent}</span>
            <span className="text-slate-500">{result.action}</span>
          </div>
          <p className="mt-2 text-sm font-medium text-slate-900">&ldquo;{result.reply}&rdquo;</p>
        </div>
      </section>

      {/* 8 n8n Workflows Grid */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-800">Automation Engine — All 8 n8n Workflows</h3>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_CATALOG.map((wf) => (
            <div key={wf.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">{wf.id}</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{wf.status}</span>
              </div>
              <div className="mt-2 text-sm font-semibold">{wf.name}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">{wf.trigger}</div>
              <p className="mt-2 text-xs text-slate-600">{wf.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Meta WhatsApp Templates */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Meta WhatsApp Approved Templates (6)</div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr><th className="px-4 py-2.5">Template Name</th><th className="px-4 py-2.5">Category</th><th className="px-4 py-2.5">Purpose</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {WA_TEMPLATES.map((t) => (
              <tr key={t.name}>
                <td className="px-4 py-2.5 font-mono text-xs text-indigo-700">{t.name}</td>
                <td className="px-4 py-2.5"><span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{t.category}</span></td>
                <td className="px-4 py-2.5 text-xs text-slate-600">{t.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
