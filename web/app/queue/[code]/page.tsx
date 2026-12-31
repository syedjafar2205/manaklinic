import Link from "next/link";

// Zero-PII Public Live Patient Queue Tracking Page
// Production: fetches from PostgreSQL RPC `get_public_queue_status(code)`.
export default async function LiveQueuePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  // Demo fallback matching seeded appointment; replace with Supabase RPC call when live env is set
  const data = {
    bookingCode: code.toUpperCase(),
    clinicName: "Aapka Multispecialty Hospital",
    doctorName: "Dr. Rajesh Mehta",
    department: "General Medicine",
    room: "Room 101",
    tokenNumber: 2,
    currentServing: 1,
    peopleAhead: 1,
    estWaitMinutes: 12,
    estArrivalIst: "10:25 AM",
    paymentStatus: "Pay at Clinic (₹600)",
    status: "checked_in",
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        <div className="bg-indigo-600 p-5 text-white">
          <div className="text-xs font-medium uppercase tracking-wide text-indigo-100">{data.clinicName}</div>
          <h1 className="mt-1 text-lg font-bold">Live Queue Tracker</h1>
          <div className="mt-1 text-xs text-indigo-100">Booking ID: {data.bookingCode}</div>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-indigo-50 p-4">
              <div className="text-[11px] font-medium text-indigo-700">Your Token</div>
              <div className="mt-1 text-3xl font-extrabold text-indigo-900">#{data.tokenNumber}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-4">
              <div className="text-[11px] font-medium text-emerald-700">Now Serving</div>
              <div className="mt-1 text-3xl font-extrabold text-emerald-900">#{data.currentServing}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">People Ahead</span>
              <span className="font-bold text-amber-600">{data.peopleAhead} patient</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Estimated Wait</span>
              <span className="font-bold">~{data.estWaitMinutes} mins</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Reach By</span>
              <span className="font-bold text-indigo-600">{data.estArrivalIst} IST</span>
            </div>
            <div className="mt-2 border-t border-slate-100 pt-2 flex justify-between py-1">
              <span className="text-slate-500">Doctor</span>
              <span className="font-medium">{data.doctorName}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Room</span>
              <span className="font-medium">{data.room}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Payment</span>
              <span className="font-medium">{data.paymentStatus}</span>
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            For privacy, no other patient names or phone numbers are ever shown here.
            Digital prescription & reports arrive on your WhatsApp after the visit.
          </p>

          <Link href="/" className="block rounded-lg border border-slate-200 py-2 text-center text-xs font-medium text-slate-600 hover:bg-slate-50">
            ← Back to ClinicOS
          </Link>
        </div>
      </div>
    </main>
  );
}
