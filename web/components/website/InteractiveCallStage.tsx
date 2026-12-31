"use client";

import React, { useState } from "react";

type ScenarioId = "telugu" | "hindi" | "full" | "emergency";

interface Scenario {
  id: ScenarioId;
  buttonLabel: string;
  language: string;
  callerLine: string;
  replyLine: string;
  outcome: string;
  token: string;
  serving: string;
  ahead: string;
  wait: string;
  shift: string;
  urgent?: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    id: "telugu",
    buttonLabel: "Telugu booking",
    language: "Telugu detected from speech",
    callerLine: "నమస్కారం, నాకు రేపు ఉదయం డాక్టర్ అపాయింట్మెంట్ కావాలి.",
    replyLine:
      "రేపు ఉదయం షిఫ్ట్‌లో టోకెన్ #8 ఖాళీగా ఉంది. మీ టోకెన్ బుక్ చేయబడింది. లైవ్ క్యూ లింక్ మీ వాట్సాప్‌కు పంపబడింది.",
    outcome: "Confirmed · WhatsApp queue link sent · Pay at clinic",
    token: "#8",
    serving: "#3",
    ahead: "4 patients",
    wait: "About 48 minutes",
    shift: "Morning shift, 10:00 AM – 2:00 PM",
  },
  {
    id: "hindi",
    buttonLabel: "Hindi booking",
    language: "Hindi detected from speech",
    callerLine: "कल शाम 6 बजे डॉक्टर को दिखाना है।",
    replyLine:
      "कल शाम की शिफ्ट में टोकन #4 उपलब्ध है। आपका टोकन बुक हो गया है। लाइव क्यू लिंक आपके व्हाट्सएप पर भेज दिया है।",
    outcome: "Confirmed · WhatsApp queue link sent · Pay at clinic",
    token: "#4",
    serving: "#1",
    ahead: "2 patients",
    wait: "About 24 minutes",
    shift: "Evening shift, 5:00 PM – 10:00 PM",
  },
  {
    id: "full",
    buttonLabel: "Morning shift full",
    language: "Telugu detected from speech",
    callerLine: "ఈరోజు ఉదయం టోకెన్ దొరుకుతుందా?",
    replyLine:
      "ఈరోజు ఉదయం 20 టోకెన్లు పూర్తయ్యాయి. సాయంత్రం 5 గంటల షిఫ్ట్‌లో టోకెన్ #1 ఖాళీగా ఉంది. అది బుక్ చేయమంటారా?",
    outcome: "Overflow blocked at 20/20 · Evening shift offered",
    token: "Full",
    serving: "#14",
    ahead: "Shift cap reached",
    wait: "Next shift at 5:00 PM",
    shift: "Morning shift, 20 of 20 tokens taken",
  },
  {
    id: "emergency",
    buttonLabel: "Emergency call",
    language: "Telugu detected from speech",
    callerLine: "నాకు ఛాతీలో తీవ్రమైన నొప్పిగా ఉంది.",
    replyLine:
      "ఇది అత్యవసర పరిస్థితి. దయచేసి వెంటనే 108 లేదా 112 కు కాల్ చేసి సమీపంలోని ఎమర్జెన్సీ వార్డుకు వెళ్లండి.",
    outcome: "Booking stopped immediately · 108 and 112 given",
    token: "Stopped",
    serving: "Emergency",
    ahead: "Do not wait in queue",
    wait: "Call 108 or 112 now",
    shift: "No token created",
    urgent: true,
  },
];

export function InteractiveCallStage() {
  const [selectedId, setSelectedId] = useState<ScenarioId>("telugu");
  const active = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  return (
    <div className="rounded-3xl border border-[#d4ddd8] bg-white p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6ede9] pb-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scripted sample calls">
          {SCENARIOS.map((s) => {
            const isSelected = s.id === selectedId;
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(s.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  isSelected
                    ? s.urgent
                      ? "bg-[#9e2a22] text-white"
                      : "bg-[#0d5c4e] text-white"
                    : "bg-[#f5f7f5] text-[#111c1a] hover:bg-[#e6ede9]"
                }`}
              >
                {s.buttonLabel}
              </button>
            );
          })}
        </div>
        <span className="text-xs text-[#4b5d58]">Scripted sample</span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Call transcript side */}
        <div className="space-y-4 lg:col-span-7">
          <div className="text-sm font-medium text-[#4b5d58]">{active.language}</div>

          <div className="rounded-2xl bg-[#f5f7f5] p-4 sm:p-5">
            <div className="text-xs font-medium text-[#4b5d58]">Caller says</div>
            <p className="mt-1.5 text-lg font-medium leading-snug text-[#111c1a]">
              “{active.callerLine}”
            </p>
          </div>

          <div
            className={`rounded-2xl p-4 sm:p-5 ${
              active.urgent ? "bg-[#faecea]" : "bg-[#e6ede9]"
            }`}
          >
            <div
              className={`text-xs font-medium ${
                active.urgent ? "text-[#9e2a22]" : "text-[#0d5c4e]"
              }`}
            >
              ManaKlinic responds
            </div>
            <p className="mt-1.5 text-base font-medium leading-relaxed text-[#111c1a]">
              “{active.replyLine}”
            </p>
          </div>

          <div
            className={`text-sm font-medium ${
              active.urgent ? "text-[#9e2a22]" : "text-[#0d5c4e]"
            }`}
          >
            {active.outcome}
          </div>
        </div>

        {/* Synchronized live queue phone prop */}
        <div className="lg:col-span-5">
          <div className="mx-auto max-w-[300px] overflow-hidden rounded-[2rem] border border-[#111c1a]/15 bg-[#f5f7f5] p-3 shadow-sm">
            <div className="overflow-hidden rounded-[1.5rem] bg-white">
              <div
                className={`px-5 py-4 text-white ${
                  active.urgent ? "bg-[#9e2a22]" : "bg-[#0d5c4e]"
                }`}
              >
                <div className="text-xs text-white/80">Sample hospital queue</div>
                <div className="mt-0.5 text-base font-semibold">Live queue link</div>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#f5f7f5] p-3 text-center">
                    <div className="text-xs text-[#4b5d58]">Your token</div>
                    <div className="mt-1 text-2xl font-semibold text-[#111c1a]">
                      {active.token}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#f5f7f5] p-3 text-center">
                    <div className="text-xs text-[#4b5d58]">Now serving</div>
                    <div className="mt-1 text-2xl font-semibold text-[#111c1a]">
                      {active.serving}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#e6ede9] pt-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4b5d58]">Ahead</span>
                    <span className="font-medium text-[#111c1a]">{active.ahead}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4b5d58]">Wait</span>
                    <span className="font-medium text-[#111c1a]">{active.wait}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#f5f7f5] px-3 py-2 text-xs text-[#4b5d58]">
                  {active.shift}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
