import Link from "next/link";

export const metadata = {
  title: "Privacy Notice — ManaKlinic",
  description: "How ManaKlinic separates hospital records, protects patient data, and handles emergency calls.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f5f7f5] px-5 py-12 text-[#111c1a] sm:px-8">
      <div className="mx-auto max-w-3xl space-y-8 rounded-3xl border border-[#d4ddd8] bg-white p-8 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-base font-semibold">
            ManaKlinic
          </Link>
          <Link href="/login" className="text-sm font-medium text-[#0d5c4e] hover:underline">
            Sign in
          </Link>
        </div>

        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Privacy notice</h1>
          <p className="mt-2 text-sm text-[#4b5d58]">
            Plain summary of what ManaKlinic stores and how hospitals stay separated.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">What each hospital stores</h2>
          <p className="text-sm leading-relaxed text-[#4b5d58]">
            When a patient books an appointment by phone, WhatsApp, or walk-in, the hospital stores
            their name, phone number, chosen doctor, shift token, visit status, and optional
            doctor notes or report files. Each hospital owns its own records and controls staff
            access.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">What the ManaKlinic company view sees</h2>
          <p className="text-sm leading-relaxed text-[#4b5d58]">
            The company control plane shows system health only: whether a hospital is online,
            whether WhatsApp and phone automation are connected, doctor and shift counts, and the
            last heartbeat timestamp. It does not display patient names, phone numbers, or notes.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Public live queue link</h2>
          <p className="text-sm leading-relaxed text-[#4b5d58]">
            The tracking link sent on WhatsApp shows only the booking code, token number, shift
            hours, patients ahead, and estimated wait time. Other patients’ names and phone
            numbers are never shown.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Reports and opt-out</h2>
          <p className="text-sm leading-relaxed text-[#4b5d58]">
            Medical reports stay in private storage and are shared only through expiring signed
            links. Patients can reply STOP on WhatsApp at any time to stop automated reminders.
          </p>
        </section>

        <section className="rounded-2xl bg-[#faecea] p-5">
          <h2 className="text-base font-semibold text-[#9e2a22]">Medical emergencies</h2>
          <p className="mt-1 text-sm text-[#111c1a]">
            ManaKlinic does not diagnose symptoms, interpret lab results, or prescribe medicine.
            Calls involving chest pain, breathing trouble, severe bleeding, or unconsciousness are
            directed immediately to 108 or 112.
          </p>
        </section>
      </div>
    </main>
  );
}
