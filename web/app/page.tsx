import Link from "next/link";
import { InteractiveCallStage } from "@/components/website/InteractiveCallStage";
import { DemoRequestForm } from "@/components/website/DemoRequestForm";

export default function ManaKlinicWebsite() {
  return (
    <div className="min-h-screen bg-[#f5f7f5] text-[#111c1a]">
      {/* Top navigation */}
      <header className="sticky top-0 z-30 border-b border-[#d4ddd8]/80 bg-[#f5f7f5]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="#top" className="text-lg font-semibold tracking-tight text-[#111c1a]">
            ManaKlinic
          </a>

          <nav className="hidden items-center gap-7 text-base font-normal text-[#4b5d58] md:flex">
            <a href="#how-it-works" className="hover:text-[#111c1a]">
              How it works
            </a>
            <a href="#sample-call" className="hover:text-[#111c1a]">
              Sample call
            </a>
            <a href="#dashboards" className="hover:text-[#111c1a]">
              Dashboards
            </a>
            <a href="#pricing" className="hover:text-[#111c1a]">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm font-medium text-[#4b5d58] hover:text-[#111c1a] sm:inline">
              Sign in
            </Link>
            <a href="#book-demo" className="mk-btn-primary px-5 py-2.5 text-sm">
              Book a demo
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Section 1: Opening stage */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="text-[clamp(2.5rem,5.2vw,4.25rem)] font-semibold leading-[1.06] tracking-tight text-[#111c1a]">
                Patients call in Telugu or Hindi. ManaKlinic books the shift token.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#4b5d58]">
                Every caller receives a WhatsApp confirmation with a live queue link, while each
                hospital runs on its own separate reception and doctor dashboard.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#book-demo" className="mk-btn-primary px-6 py-3.5 text-base">
                  Book a demo
                </a>
                <a href="#sample-call" className="mk-btn-secondary px-6 py-3.5 text-base">
                  Try sample call
                </a>
              </div>
            </div>

            {/* Dominant stage prop: single clean patient queue sheet */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-[330px] overflow-hidden rounded-[2.25rem] border border-[#111c1a]/12 bg-white p-3.5 shadow-[0_24px_60px_-24px_rgba(17,28,26,0.18)]">
                <div className="overflow-hidden rounded-[1.7rem] bg-[#f5f7f5]">
                  <div className="bg-[#0d5c4e] px-5 py-5 text-white">
                    <div className="text-xs text-white/80">Sample patient link</div>
                    <div className="mt-1 text-lg font-semibold">Morning shift queue</div>
                  </div>
                  <div className="space-y-4 bg-white p-5">
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-xs text-[#4b5d58]">Your token</div>
                        <div className="text-4xl font-semibold tracking-tight text-[#111c1a]">
                          #8
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-[#4b5d58]">Now serving</div>
                        <div className="text-2xl font-semibold text-[#0d5c4e]">#3</div>
                      </div>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#e6ede9]">
                      <div className="h-full w-2/5 rounded-full bg-[#0d5c4e]" />
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[#4b5d58]">Patients ahead</span>
                        <span className="font-medium">4</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4b5d58]">Estimated wait</span>
                        <span className="font-medium">About 48 min</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4b5d58]">Doctor room</span>
                        <span className="font-medium">Room 101</span>
                      </div>
                    </div>
                    <p className="border-t border-[#e6ede9] pt-3 text-xs text-[#4b5d58]">
                      Other patient names and phone numbers are never shown on this link.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: How one visit works */}
        <section id="how-it-works" className="border-t border-[#d4ddd8] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              One phone call carries the visit from booking to report delivery.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4b5d58]">
              Patients from nearby towns and villages do not need to install an app or type long
              messages.
            </p>

            <div className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <h3 className="text-lg font-semibold">Call in Telugu or Hindi</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                  The phone assistant hears the first sentence and replies in that language without
                  asking for a menu choice.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold">Get a shift token</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                  The booking matches the doctor’s morning or evening hours and stops when the
                  token cap is full.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold">Track from home</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                  A WhatsApp link shows the token number, how many patients are ahead, and an
                  estimated wait time.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold">Receive reports and follow-up</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                  After the visit, the patient gets a thank-you message, an expiring report link,
                  and the doctor’s next visit date.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Full-width interactive call stage */}
        <section id="sample-call" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Hear how ManaKlinic handles a call, a full shift, and an emergency.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4b5d58]">
              Select a scripted scenario below to see the response and how the patient’s live queue
              updates.
            </p>
          </div>
          <InteractiveCallStage />
        </section>

        {/* Section 4: Scale change — proportional shift capacity */}
        <section className="border-y border-[#d4ddd8] bg-[#e6ede9]/55 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  Doctor hours set the token limit automatically.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-[#4b5d58]">
                  Set separate caps for morning and evening shifts. Walk-ins, WhatsApp bookings,
                  and phone calls all draw from the same database lock so two patients never get
                  the same slot.
                </p>
              </div>

              <div className="space-y-6 rounded-3xl border border-[#d4ddd8] bg-white p-6 sm:p-8 lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-semibold">Morning shift</span>
                    <span className="text-sm text-[#4b5d58]">10:00 AM – 2:00 PM</span>
                  </div>
                  <div className="mt-3 flex h-10 overflow-hidden rounded-xl bg-[#f5f7f5]">
                    <div
                      className="flex items-center bg-[#0d5c4e] px-3 text-xs font-medium text-white"
                      style={{ width: "80%" }}
                    >
                      16 booked · 4 open
                    </div>
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-[#4b5d58]">
                    <span>Sample cap: 20 tokens</span>
                    <span>Average visit: 12 minutes</span>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-semibold">Evening shift</span>
                    <span className="text-sm text-[#4b5d58]">5:00 PM – 10:00 PM</span>
                  </div>
                  <div className="mt-3 flex h-10 overflow-hidden rounded-xl bg-[#f5f7f5]">
                    <div
                      className="flex items-center bg-[#1f7a68] px-3 text-xs font-medium text-white"
                      style={{ width: "44%" }}
                    >
                      11 booked
                    </div>
                    <div className="flex items-center px-3 text-xs text-[#4b5d58]">14 open</div>
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-[#4b5d58]">
                    <span>Sample cap: 25 tokens</span>
                    <span>Emergency override available at desk</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: What reception uses daily */}
        <section id="dashboards" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Built for daily work at the front desk.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4b5d58]">
                No extra charts or cluttered menus. Reception staff issue walk-in tokens, mark
                arrivals, flag urgent cases, and move patients into the doctor’s room in seconds.
              </p>
            </div>
            <div className="rounded-3xl border border-[#d4ddd8] bg-white p-6 sm:p-8 lg:col-span-7">
              <div className="divide-y divide-[#e6ede9]">
                {[
                  ["Instant walk-in token", "Creates the next shift token and stops automatically when the shift limit is reached."],
                  ["Emergency priority", "Flags urgent arrivals so staff can move them ahead without cancelling regular tokens."],
                  ["Live queue status", "Shows confirmed, checked-in, in-consultation, and no-show patients per doctor."],
                  ["Automatic reminders", "Sends scheduled WhatsApp reminders before the visit so fewer patients forget."],
                ].map(([title, desc]) => (
                  <div key={title} className="grid gap-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-12 sm:gap-4">
                    <div className="font-semibold text-[#111c1a] sm:col-span-5">{title}</div>
                    <p className="text-sm leading-relaxed text-[#4b5d58] sm:col-span-7">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: What doctors see */}
        <section className="border-t border-[#d4ddd8] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="order-2 rounded-3xl border border-[#d4ddd8] bg-[#f5f7f5] p-6 sm:p-8 lg:order-1 lg:col-span-7">
                <div className="grid grid-cols-3 gap-4 border-b border-[#d4ddd8] pb-5">
                  <div>
                    <div className="text-xs text-[#4b5d58]">Visited today</div>
                    <div className="mt-1 text-2xl font-semibold">14</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#4b5d58]">Waiting</div>
                    <div className="mt-1 text-2xl font-semibold">6</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#4b5d58]">Shift limit</div>
                    <div className="mt-1 text-2xl font-semibold">20</div>
                  </div>
                </div>
                <div className="mt-5 space-y-3 text-sm">
                  <div className="rounded-2xl bg-white p-4">
                    <div className="font-semibold">Token #5 · Morning shift</div>
                    <div className="mt-1 text-[#4b5d58]">
                      Write a short clinical note, pick the next follow-up date, and complete the
                      visit.
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#e6ede9] px-4 py-3 text-xs font-medium text-[#0d5c4e]">
                    Sample screen: completing a visit saves the follow-up date and sends the report
                    link on WhatsApp.
                  </div>
                </div>
              </div>

              <div className="order-1 lg:order-2 lg:col-span-5">
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  One quiet screen for doctors.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-[#4b5d58]">
                  Doctors see today’s visit count, waiting tokens, and shift cap. After the
                  consultation, they enter a brief note, choose a follow-up date, and send the
                  report directly to the patient’s WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Hospital isolation and privacy */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Every hospital stays separate.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4b5d58]">
              Hospital records are never mixed together, and ManaKlinic’s company health screen
              does not display patient names, phone numbers, or clinical notes.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#d4ddd8] bg-white p-6">
              <h3 className="text-lg font-semibold">Separate hospital links</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                Each hospital receives its own reception URL, doctor URL, and PostgreSQL
                row-level isolation keyed to its clinic ID.
              </p>
            </div>
            <div className="rounded-2xl border border-[#d4ddd8] bg-white p-6">
              <h3 className="text-lg font-semibold">Private report storage</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                Prescriptions and lab reports stay in a private storage bucket and go out through
                time-limited signed links.
              </p>
            </div>
            <div className="rounded-2xl border border-[#d4ddd8] bg-white p-6">
              <h3 className="text-lg font-semibold">Emergency bypass first</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                Calls mentioning chest pain, breathing trouble, or severe bleeding stop booking
                immediately and instruct the caller to dial 108 or 112.
              </p>
            </div>
            <div className="rounded-2xl border border-[#d4ddd8] bg-white p-6">
              <h3 className="text-lg font-semibold">No double-booking</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5d58]">
                Database locks prevent two callers—or a caller and a walk-in—from receiving the
                same slot or exceeding the shift limit.
              </p>
            </div>
          </div>
        </section>

        {/* Section 8: Straight pricing and demo request */}
        <section id="pricing" className="border-t border-[#d4ddd8] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Clear monthly plans.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4b5d58]">
              WhatsApp message charges from Meta and phone carrier minutes are billed directly to
              each hospital’s own account. All plans default to Pay at Clinic for rural callers.
            </p>

            <div className="mt-10 overflow-x-auto rounded-2xl border border-[#d4ddd8]">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-[#f5f7f5] text-[#4b5d58]">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Plan</th>
                    <th className="px-6 py-4 font-semibold">Best for</th>
                    <th className="px-6 py-4 font-semibold">One-time setup</th>
                    <th className="px-6 py-4 font-semibold">Monthly fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6ede9]">
                  <tr>
                    <td className="px-6 py-4 font-semibold">Starter</td>
                    <td className="px-6 py-4 text-[#4b5d58]">Single-doctor clinic with WhatsApp and live queue</td>
                    <td className="px-6 py-4">₹15,000</td>
                    <td className="px-6 py-4 font-semibold">₹3,999 / month</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold">Growth</td>
                    <td className="px-6 py-4 text-[#4b5d58]">2–5 doctors, shift caps, reminders, and follow-ups</td>
                    <td className="px-6 py-4">₹25,000</td>
                    <td className="px-6 py-4 font-semibold">₹6,999 / month</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold">Hospital</td>
                    <td className="px-6 py-4 text-[#4b5d58]">6+ doctors, Telugu/Hindi AI phone line, and report delivery</td>
                    <td className="px-6 py-4">₹45,000</td>
                    <td className="px-6 py-4 font-semibold">₹11,999 / month</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div
              id="book-demo"
              className="mt-14 space-y-6 rounded-3xl bg-[#0d5c4e] p-6 text-white sm:p-10"
            >
              <div className="max-w-xl">
                <h3 className="text-2xl font-semibold sm:text-3xl">
                  See ManaKlinic with your own hospital shifts.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  Share one contact number and your city. Bring one doctor’s morning and evening
                  timings and we will walk your staff through booking and check-in.
                </p>
              </div>
              <DemoRequestForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#d4ddd8] bg-[#f5f7f5] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-[#4b5d58] sm:px-8">
          <span>ManaKlinic — Clinic phone and queue automation</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="hover:text-[#111c1a]">
              Privacy notice
            </Link>
            <Link href="/login" className="hover:text-[#111c1a]">
              Staff sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
